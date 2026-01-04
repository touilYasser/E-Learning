const { postgres, mongo, neo4j, redis } = require('../config/database');
const Course = require('../models/Course');
const Enrollment = require('../models/postgres/Enrollment');
const { runQuery } = require('../config/neo4j');

class CourseService {
  // Enroll a student in a course
  async enrollStudent(studentId, courseId) {
    // 1. Check if student exists (PostgreSQL)
    // Essayer plusieurs formats d'ID
    let studentCheck = await postgres.query(
      'SELECT id FROM etudiants WHERE id = $1',
      [studentId]
    );
    
    // Si pas trouvé, essayer avec string
    if (studentCheck.rows.length === 0) {
      studentCheck = await postgres.query(
        'SELECT id FROM etudiants WHERE id = $1',
        [String(studentId)]
      );
    }
    
    // Si toujours pas trouvé, essayer avec number
    if (studentCheck.rows.length === 0 && typeof studentId === 'string') {
      studentCheck = await postgres.query(
        'SELECT id FROM etudiants WHERE id = $1',
        [parseInt(studentId)]
      );
    }
    
    // Si l'étudiant n'existe pas dans etudiants, vérifier s'il existe dans utilisateurs
    if (studentCheck.rows.length === 0) {
      const userCheck = await postgres.query(
        'SELECT id, role FROM utilisateurs WHERE id = $1 OR id = $2 OR id = $3',
        [studentId, String(studentId), typeof studentId === 'string' ? parseInt(studentId) : studentId]
      );
      
      if (userCheck.rows.length > 0) {
        const user = userCheck.rows[0];
        // Si l'utilisateur existe et est un étudiant, créer l'entrée dans etudiants
        if (user.role === 'student') {
          console.log(`⚠️ [CourseService] Étudiant ${user.id} existe dans utilisateurs mais pas dans etudiants. Création automatique...`);
          const Student = require('../models/postgres/Student');
          try {
            await Student.create({
              id: user.id,
              matricule: null, // Sera généré automatiquement
              filiere: null,
              niveau: null
            });
            console.log(`✅ [CourseService] Étudiant ${user.id} créé dans etudiants`);
          } catch (createError) {
            console.error(`❌ [CourseService] Erreur lors de la création de l'étudiant:`, createError);
            throw new Error('Impossible de créer le profil étudiant. Veuillez contacter l\'administrateur.');
          }
        } else {
          throw new Error('L\'utilisateur n\'est pas un étudiant');
        }
      } else {
        throw new Error('Student not found');
      }
    }

    // 2. Check if course exists (MongoDB)
    const course = await Course.findById(courseId);
    if (!course) {
      throw new Error('Course not found');
    }

    // 3. Check if course is published
    if (!course.isPublished) {
      throw new Error('Course is not published');
    }

    // 4. Check if already enrolled - essayer plusieurs formats
    let existing = await Enrollment.findByStudentAndCourse(studentId, courseId);
    if (!existing) {
      existing = await Enrollment.findByStudentAndCourse(String(studentId), courseId);
    }
    if (!existing && typeof studentId === 'string') {
      existing = await Enrollment.findByStudentAndCourse(parseInt(studentId), courseId);
    }
    if (existing) {
      throw new Error('Student already enrolled in this course');
    }

    // 5. For premium courses, check if payment is completed
    if (course.isPremium && course.price > 0) {
      const Payment = require('../models/postgres/Payment');
      const payment = await Payment.findByStudentAndCourse(studentId, courseId);
      
      if (!payment || payment.statut !== 'completed') {
        throw new Error('Payment required for this premium course');
      }
    }

    // 4. Transaction PostgreSQL (ACID integrity)
    const enrollment = await Enrollment.create({ 
      idEtudiant: studentId, 
      idCours: courseId 
    });

    // 5. Lier automatiquement l'inscription à toutes les bases de données
    const dataLinkService = require('../services/dataLinkService');
    try {
      await dataLinkService.linkEnrollment(enrollment.id);
    } catch (err) {
      console.warn('Erreur liaison inscription (non-bloquant):', err.message);
      // Continue même si la liaison échoue (eventual consistency)
    }

    // 6. Update MongoDB stats (synchronisé pour cohérence immédiate)
    try {
      await Course.findByIdAndUpdate(courseId, {
        $inc: { 'stats.totalEnrollments': 1 },
        $addToSet: { enrolledStudents: studentId.toString() }
      });
    } catch (error) {
      console.error('Error updating MongoDB stats:', error);
      // Ne pas throw, mais log l'erreur
    }

    // 7. Invalidate Redis cache
    try {
      await redis.del(`student:${studentId}:courses`);
      await redis.del(`course:${courseId}:students`);
      await redis.del(`recommendations:${studentId}`);
    } catch (error) {
      // Redis optionnel, ignorer silencieusement
    }

    return enrollment;
  }

  // Get course recommendations for a student
  async getCourseRecommendations(studentId, limit = 5) {
    const CacheService = require('./cacheService');
    
    // 1. Check Redis cache
    const cached = await CacheService.getCachedRecommendations(studentId);
    if (cached) {
      return cached;
    }

    // 2. Get recommendations from Neo4j
    let courseIds = [];
    try {
      const result = await runQuery(`
        MATCH (s:Etudiant {id: $studentId})-[:A_VALIDE]->(c1:Cours)
        MATCH (c1)-[:RECOMMANDE_APRES]->(c2:Cours)
        WHERE NOT (s)-[:INSCRIT_A|A_VALIDE]->(c2)
        AND c2.isPublished = true
        RETURN c2.id AS courseId, COUNT(*) AS score
        ORDER BY score DESC
        LIMIT toInteger($limit)
      `, { studentId, limit: parseInt(limit) || 5 });

      courseIds = result.records.map(r => r.get('courseId'));
    } catch (error) {
      console.error('Neo4j query error:', error);
      // If Neo4j fails, return empty array
      return [];
    }

    // 3. Get course details from MongoDB
    const courses = await Course.find({
      _id: { $in: courseIds },
      isPublished: true
    }).limit(limit);

    // 4. Cache results
    await CacheService.cacheRecommendations(studentId, courses);

    return courses;
  }

  // Get student dashboard data
  async getStudentDashboard(studentId) {
    const CacheService = require('./cacheService');
    
    // Check cache first
    const cached = await CacheService.getCachedStudentDashboard(studentId);
    if (cached) {
      return cached;
    }
    
    // Run queries in parallel for better performance
    const [profile, grades, enrollments, recommendations] = await Promise.all([
      // PostgreSQL: Student profile
      postgres.query(`
        SELECT u.*, e.matricule, e.filiere, e.niveau
        FROM utilisateurs u
        JOIN etudiants e ON u.id = e.id
        WHERE u.id = $1
      `, [studentId]),

      // PostgreSQL: Recent grades
      postgres.query(`
        SELECT n.id_cours, n.score, n.date_examen
        FROM notes n
        WHERE n.id_etudiant = $1
        ORDER BY n.date_examen DESC
        LIMIT 5
      `, [studentId]),

      // PostgreSQL: Enrollments
      Enrollment.findByStudent(studentId),

      // Neo4j + MongoDB: Recommendations
      this.getCourseRecommendations(studentId, 3)
    ]);

    // Get course details from MongoDB for enrolled courses
    const courseIds = enrollments.map(e => e.id_cours);
    
    // Convertir les IDs de cours en ObjectId pour MongoDB
    const mongoose = require('mongoose');
    const validCourseIds = courseIds
      .filter(id => mongoose.Types.ObjectId.isValid(id))
      .map(id => new mongoose.Types.ObjectId(id));
    
    const courses = await Course.find({
      _id: { $in: validCourseIds },
      isPublished: true
    });

    // Get available exams for enrolled courses (tous les examens publiés)
    const Exam = require('../models/Exam');
    const Submission = require('../models/Submission');
    
    const upcomingExamsRaw = await Exam.find({
      courseId: { $in: validCourseIds },
      isPublished: true
    })
      .select('title courseId duration')
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('courseId', 'title');
    
    // Enrichir avec les soumissions pour afficher le statut
    const examIds = upcomingExamsRaw.map(e => e._id.toString());
    const submissions = await Submission.find({
      studentId: studentId.toString(),
      examId: { $in: examIds }
    });
    
    const upcomingExams = upcomingExamsRaw.map(exam => {
      const examObj = exam.toObject();
      const submission = submissions.find(s => s.examId.toString() === exam._id.toString());
      examObj.hasSubmission = !!submission;
      examObj.submissionStatus = submission?.status || null;
      examObj.isPassed = submission?.passed || false;
      return examObj;
    });

    // Calculate GPA from grades (only valid percentages)
    const allGrades = await postgres.query(`
      SELECT score, pourcentage
      FROM notes
      WHERE id_etudiant = $1 AND pourcentage IS NOT NULL
    `, [studentId]);
    
    let gpa = 0;
    if (allGrades.rows.length > 0) {
      const validGrades = allGrades.rows.filter(g => {
        const pct = parseFloat(g.pourcentage);
        return !isNaN(pct) && isFinite(pct) && pct >= 0 && pct <= 100;
      });
      
      if (validGrades.length > 0) {
        gpa = validGrades.reduce((sum, g) => sum + parseFloat(g.pourcentage), 0) / validGrades.length;
      }
    }

    // Calculer la progression pour chaque cours (60% matériaux + 40% examen)
    const MaterialProgress = require('../models/MaterialProgress');
    // Submission est déjà déclaré plus haut (ligne 230)
    const coursesWithProgress = await Promise.all(
      courses.map(async (course) => {
        // 1. Calculer la progression des matériaux (60% du total)
        const totalMaterials = course.materials?.length || 0;
        let materialProgressPercent = 0;
        
        if (totalMaterials > 0) {
          const materialProgresses = await MaterialProgress.find({
            studentId: studentId.toString(),
            courseId: course._id.toString()
          });
          
          const completedMaterials = materialProgresses.filter(mp => mp.status === 'completed').length;
          materialProgressPercent = (completedMaterials / totalMaterials) * 100;
        }
        
        // 2. Calculer la progression des examens (40% du total)
        const exams = await Exam.find({
          courseId: course._id,
          isPublished: true
        });
        
        let examProgressPercent = 0;
        if (exams.length > 0) {
          const examIds = exams.map(e => e._id.toString());
          const submissions = await Submission.find({
            studentId: studentId.toString(),
            examId: { $in: examIds }
          });
          
          // Seulement les soumissions notées (status = 'graded') et validées (passed = true)
          const passedExams = submissions.filter(s => s.status === 'graded' && s.passed === true).length;
          examProgressPercent = (passedExams / exams.length) * 100;
        }
        
        // 3. Calculer la progression totale : 60% matériaux + 40% examen
        const totalProgress = (materialProgressPercent * 0.6) + (examProgressPercent * 0.4);
        
        return {
          ...course.toObject(),
          progress: Math.round(totalProgress),
          materialProgress: Math.round(materialProgressPercent),
          examProgress: Math.round(examProgressPercent)
        };
      })
    );

    // Compter les cours complétés (certificats OU inscriptions avec statut "termine" OU progression 100%)
    const Certificate = require('../models/Certificate');
    const certificates = await Certificate.find({ studentId: studentId.toString() });
    const completedEnrollments = enrollments.filter(e => e.statut === 'termine').length;
    // Aussi compter les cours avec progression 100% (même sans certificat généré)
    // Utiliser le maximum entre certificats, inscriptions terminées, et cours à 100%
    const coursesAt100Percent = coursesWithProgress.filter(c => c.progress >= 100).length;
    const completedCourses = Math.max(certificates.length, completedEnrollments, coursesAt100Percent);
    
    console.log('🔍 [getStudentDashboard] Cours complétés:', {
      certificates: certificates.length,
      completedEnrollments,
      coursesAt100Percent,
      completedCourses,
      totalCourses: courses.length
    });

    // Calculer la progression moyenne
    const averageProgress = coursesWithProgress.length > 0
      ? Math.round(coursesWithProgress.reduce((sum, c) => sum + (c.progress || 0), 0) / coursesWithProgress.length)
      : 0;

    const dashboardData = {
      profile: profile.rows[0],
      recentGrades: grades.rows,
      enrolledCourses: coursesWithProgress, // Cours avec progression calculée
      completedCourses, // Nombre de cours complétés (cohérent)
      upcomingExams: upcomingExams || [],
      gpa: Math.round(gpa * 100) / 100, // Arrondir à 2 décimales
      averageProgress, // Progression moyenne calculée côté serveur
      recommendations
    };
    
    // Cache dashboard
    await CacheService.cacheStudentDashboard(studentId, dashboardData);
    
    return dashboardData;
  }

  // Get teacher dashboard data
  async getTeacherDashboard(teacherId) {
    const CacheService = require('./cacheService');
    const Exam = require('../models/Exam');
    const Enrollment = require('../models/postgres/Enrollment');
    
    // Check cache first
    const cached = await CacheService.getCachedTeacherDashboard(teacherId);
    if (cached) {
      return cached;
    }
    
    const teacherIdStr = String(teacherId);
    const teacherIdNum = parseInt(teacherId);
    
    // Run queries in parallel
    const [courses, exams, enrollments] = await Promise.all([
      // MongoDB: Teacher's courses (published and unpublished)
      // Utiliser $or pour gérer les cas où teacherId peut être string ou number
      Course.find({
        $or: [
          { teacherId: teacherIdStr },
          { teacherId: teacherIdNum }
        ]
      })
        .select('-materials')
        .sort({ createdAt: -1 }),
      
      // MongoDB: Teacher's exams
      // Utiliser $or pour gérer les cas où createdBy peut être string ou number
      Exam.find({
        $or: [
          { createdBy: teacherIdStr },
          { createdBy: teacherIdNum }
        ]
      })
        .select('-questions')
        .sort({ createdAt: -1 }),
      
      // PostgreSQL: All enrollments for teacher's courses
      Enrollment.findAll()
    ]);
    
    // Get course IDs
    const courseIds = courses.map(c => c._id.toString());
    
    // Filter enrollments for teacher's courses
    const myEnrollments = enrollments.filter(e => courseIds.includes(e.id_cours));
    
    // Calculate statistics
    // Compter les étudiants uniques (pas les inscriptions multiples)
    const uniqueStudents = [...new Set(myEnrollments.map(e => e.id_etudiant))];
    const totalStudents = uniqueStudents.length;
    
    // Compter les examens en attente de correction (avec soumissions non notées)
    const Submission = require('../models/Submission');
    let pendingExams = 0;
    let totalSubmissions = 0;
    
    try {
      // Récupérer toutes les soumissions pour les examens de l'enseignant
      const examIds = exams.map(e => e._id.toString());
      const allSubmissions = await Submission.find({
        examId: { $in: examIds }
      });
      
      totalSubmissions = allSubmissions.length;
      
      // Compter les soumissions en attente (status = 'pending')
      const pendingSubmissions = allSubmissions.filter(s => s.status === 'pending');
      
      // Compter les examens qui ont au moins une soumission en attente
      const examsWithPending = new Set(pendingSubmissions.map(s => s.examId.toString()));
      pendingExams = examsWithPending.size;
      
      console.log('🔍 [TeacherDashboard] Examens en attente:', {
        totalExams: exams.length,
        totalSubmissions,
        pendingSubmissions: pendingSubmissions.length,
        pendingExams
      });
    } catch (err) {
      console.warn('⚠️  Erreur calcul pendingExams:', err.message);
      // Continuer avec pendingExams = 0
    }
    
    // averageRating est pour les évaluations (1-5), pas pour les notes
    // Calculer la moyenne des évaluations réelles des cours
    let totalRating = 0;
    let coursesWithRatings = 0;
    
    for (const course of courses) {
      // Utiliser la note moyenne stockée dans stats.averageRating (évaluations 1-5)
      const courseRating = course.stats?.averageRating || 0;
      if (courseRating > 0) {
        totalRating += courseRating;
        coursesWithRatings++;
      }
    }
    
    const averageRating = coursesWithRatings > 0 ? totalRating / coursesWithRatings : 0;
    
    const dashboardData = {
      myCourses: courses,
      totalCourses: courses.length,
      totalExams: exams.length,
      totalStudents,
      pendingExams,
      totalSubmissions, // Nombre total de soumissions
      averageRating
    };
    
    // Cache dashboard
    await CacheService.cacheTeacherDashboard(teacherId, dashboardData);
    
    return dashboardData;
  }
}

module.exports = new CourseService();

