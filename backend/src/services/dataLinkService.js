const { runQuery } = require('../config/neo4j');
const redis = require('../config/redis');
const Course = require('../models/Course');
const Exam = require('../models/Exam');
const Enrollment = require('../models/postgres/Enrollment');
const Grade = require('../models/postgres/Grade');
const User = require('../models/postgres/User');
const Notification = require('../models/Notification');

/**
 * Helper pour utiliser Redis de manière sécurisée (optionnel)
 */
async function safeRedisOperation(operation, ...args) {
  try {
    // Vérifier si Redis est disponible et connecté
    if (typeof redis.connect === 'function') {
      // Si le client est fermé, essayer de se reconnecter
      if (!redis.isOpen) {
        try {
          await redis.connect();
          // Attendre un peu pour que la connexion soit établie
          await new Promise(resolve => setTimeout(resolve, 100));
        } catch (connectError) {
          // Si la reconnexion échoue, Redis n'est pas disponible
          return null;
        }
      }
      
      if (redis.isOpen) {
        return await redis[operation](...args);
      }
    }
    return null; // Redis non disponible, continuer sans erreur
  } catch (error) {
    // Ignorer les erreurs Redis (optionnel) - ne pas bloquer la synchronisation
    if (error.message && !error.message.includes('ClientClosedError')) {
      console.warn(`⚠️  Redis ${operation} failed (non-critical):`, error.message);
    }
    return null;
  }
}

/**
 * Service de liaison des données entre toutes les bases de données
 * Assure la cohérence et les relations entre PostgreSQL, MongoDB, Neo4j et Redis
 */
class DataLinkService {
  /**
   * Lier un utilisateur à toutes les bases de données
   */
  async linkUser(userId) {
    try {
      const user = await User.findById(userId);
      if (!user) throw new Error('User not found');

      // 1. Créer le nœud dans Neo4j (utiliser les labels français pour cohérence)
      if (user.role === 'student') {
        const student = await require('../models/postgres/Student').findById(userId);
        await runQuery(`
          MERGE (u:Etudiant {id: $id})
          SET u.email = $email,
              u.firstName = $firstName,
              u.lastName = $lastName,
              u.role = $role,
              u.isActive = $isActive
        `, {
          id: userId.toString(),
          email: user.email,
          firstName: user.first_name,
          lastName: user.last_name,
          role: user.role,
          isActive: user.is_active
        });
      } else if (user.role === 'teacher') {
        // Récupérer les infos supplémentaires de l'enseignant si disponibles
        const teacher = await require('../models/postgres/Teacher').findById(userId);
        
        await runQuery(`
          MERGE (u:Teacher {id: $id})
          SET u.email = $email,
              u.firstName = $firstName,
              u.lastName = $lastName,
              u.role = $role,
              u.isActive = $isActive,
              u.specialization = $specialization
        `, {
          id: userId.toString(),
          email: user.email,
          firstName: user.first_name,
          lastName: user.last_name,
          role: user.role,
          isActive: user.is_active,
          specialization: teacher?.specialization || null
        });
      } else if (user.role === 'admin') {
        await runQuery(`
          MERGE (u:Admin {id: $id})
          SET u.email = $email,
              u.firstName = $firstName,
              u.lastName = $lastName,
              u.role = $role
        `, {
          id: userId.toString(),
          email: user.email,
          firstName: user.first_name,
          lastName: user.last_name,
          role: user.role
        });
      }

      // 2. Mettre en cache dans Redis (optionnel)
      await safeRedisOperation('setEx',
        `user:${userId}`,
        3600,
        JSON.stringify({
          id: user.id,
          email: user.email,
          role: user.role,
          firstName: user.first_name,
          lastName: user.last_name
        })
      );

      return { success: true, message: 'User linked successfully' };
    } catch (error) {
      console.error(`Error linking user ${userId}:`, error);
      throw error;
    }
  }

  /**
   * Lier un cours à toutes les bases de données
   */
  async linkCourse(courseId) {
    try {
      const course = await Course.findById(courseId);
      if (!course) throw new Error('Course not found');

      // 1. Créer le nœud dans Neo4j (utiliser le label français Cours)
      await runQuery(`
        MERGE (c:Cours {id: $id})
        SET c.title = $title,
            c.description = $description,
            c.category = $category,
            c.level = $level,
            c.isPremium = $isPremium,
            c.isPublished = $isPublished,
            c.teacherId = $teacherId
      `, {
        id: courseId,
        title: course.title,
        description: course.description,
        category: course.category,
        level: course.level,
        isPremium: course.isPremium,
        isPublished: course.isPublished,
        teacherId: course.teacherId?.toString()
      });

      // 2. Lier le cours à l'enseignant dans Neo4j
      if (course.teacherId) {
        // D'abord s'assurer que l'enseignant existe dans Neo4j
        const teacher = await User.findById(parseInt(course.teacherId));
        if (teacher && teacher.role === 'teacher') {
          // Synchroniser l'enseignant s'il n'existe pas déjà
          await this.linkUser(parseInt(course.teacherId));
          
          // Créer la relation TEACHES (ENSEIGNE en français)
          await runQuery(`
            MATCH (t:Teacher {id: $teacherId}), (c:Cours {id: $courseId})
            MERGE (t)-[:ENSEIGNE]->(c)
          `, {
            teacherId: course.teacherId.toString(),
            courseId: courseId
          });
        } else {
          console.warn(`⚠️  Enseignant ${course.teacherId} référencé par le cours "${course.title}" n'existe pas ou n'est pas un enseignant`);
        }
      }

      // 3. Mettre à jour les statistiques depuis PostgreSQL
      const enrollments = await Enrollment.findByCourse(courseId);
      const activeEnrollments = enrollments.filter(e => e.statut === 'actif');
      
      await Course.findByIdAndUpdate(courseId, {
        'stats.totalEnrollments': activeEnrollments.length,
        'stats.activeEnrollments': activeEnrollments.length
      });

      // 4. Mettre en cache dans Redis (optionnel)
      await safeRedisOperation('setEx',
        `course:${courseId}`,
        1800,
        JSON.stringify({
          id: courseId,
          title: course.title,
          category: course.category,
          enrollments: activeEnrollments.length
        })
      );

      return { success: true, message: 'Course linked successfully' };
    } catch (error) {
      console.error(`Error linking course ${courseId}:`, error);
      throw error;
    }
  }

  /**
   * Lier une inscription à toutes les bases de données
   */
  async linkEnrollment(enrollmentId) {
    try {
      const enrollment = await Enrollment.findById(enrollmentId);
      if (!enrollment) throw new Error('Enrollment not found');

      // 1. Créer la relation dans Neo4j (utiliser les labels français)
      await runQuery(`
        MATCH (s:Etudiant {id: $studentId}), (c:Cours {id: $courseId})
        MERGE (s)-[r:INSCRIT_A]->(c)
        SET r.dateInscription = $enrollmentDate,
            r.statut = $status,
            r.progression = 0
      `, {
        studentId: enrollment.id_etudiant.toString(),
        courseId: enrollment.id_cours,
        enrollmentDate: enrollment.date_inscription?.toISOString() || new Date().toISOString(),
        status: enrollment.statut || 'actif'
      });

      // 2. Mettre à jour les statistiques du cours
      await this.linkCourse(enrollment.id_cours);

      // 3. Invalider les caches (optionnel)
      await safeRedisOperation('del', `student:${enrollment.id_etudiant}:courses`);
      await safeRedisOperation('del', `course:${enrollment.id_cours}:students`);
      await safeRedisOperation('del', `recommendations:${enrollment.id_etudiant}`);

      return { success: true, message: 'Enrollment linked successfully' };
    } catch (error) {
      console.error(`Error linking enrollment ${enrollmentId}:`, error);
      throw error;
    }
  }

  /**
   * Lier une note à toutes les bases de données
   */
  async linkGrade(gradeId) {
    try {
      const grade = await Grade.findById(gradeId);
      if (!grade) throw new Error('Grade not found');

      // 1. Mettre à jour la progression dans Neo4j si la note est >= 60%
      if (grade.pourcentage >= 60) {
        await runQuery(`
          MATCH (s:Etudiant {id: $studentId})-[r:INSCRIT_A]->(c:Cours {id: $courseId})
          DELETE r
          MERGE (s)-[completed:A_VALIDE]->(c)
          SET completed.date = $completionDate,
              completed.note = $score,
              completed.mention = CASE 
                WHEN $score >= 16 THEN 'Très Bien'
                WHEN $score >= 14 THEN 'Bien'
                WHEN $score >= 12 THEN 'Assez Bien'
                WHEN $score >= 10 THEN 'Passable'
                ELSE 'Insuffisant'
              END
        `, {
          studentId: grade.id_etudiant.toString(),
          courseId: grade.id_cours,
          completionDate: grade.date_examen?.toISOString() || new Date().toISOString(),
          score: grade.pourcentage
        });
      }

      // 2. Invalider les caches (optionnel)
      await safeRedisOperation('del', `student:${grade.id_etudiant}:grades`);
      await safeRedisOperation('del', `student:${grade.id_etudiant}:progress`);

      // 3. Créer une notification
      await Notification.create({
        userId: grade.id_etudiant,
        type: 'grade',
        title: 'Nouvelle note disponible',
        message: `Vous avez obtenu ${grade.pourcentage}% pour l'examen du cours ${grade.id_cours}`,
        data: {
          gradeId: grade.id,
          courseId: grade.id_cours,
          examId: grade.id_examen,
          score: grade.score,
          percentage: grade.pourcentage
        }
      });

      return { success: true, message: 'Grade linked successfully' };
    } catch (error) {
      console.error(`Error linking grade ${gradeId}:`, error);
      throw error;
    }
  }

  /**
   * Lier un examen à toutes les bases de données
   */
  async linkExam(examId) {
    try {
      const exam = await Exam.findById(examId);
      if (!exam) throw new Error('Exam not found');

      // 1. Lier l'examen au cours dans Neo4j
      if (exam.courseId) {
        await runQuery(`
          MATCH (c:Cours {id: $courseId})
          MERGE (e:Examen {id: $id})
          SET e.title = $title,
              e.description = $description,
              e.startDate = $startDate,
              e.endDate = $endDate
          MERGE (c)-[:A_EXAMEN]->(e)
        `, {
          id: examId,
          courseId: exam.courseId.toString(),
          title: exam.title,
          description: exam.description,
          startDate: exam.startDate?.toISOString(),
          endDate: exam.endDate?.toISOString()
        });
      }

      // 2. Créer des notifications pour les étudiants inscrits
      if (exam.isPublished && exam.courseId) {
        const enrollments = await Enrollment.findByCourse(exam.courseId.toString());
        const notifications = enrollments
          .filter(e => e.statut === 'actif')
          .map(e => ({
            userId: e.id_etudiant,
            type: 'exam',
            title: 'Nouvel examen disponible',
            message: `Un nouvel examen "${exam.title}" est maintenant disponible`,
            data: {
              examId: examId,
              courseId: exam.courseId.toString()
            }
          }));

        if (notifications.length > 0) {
          await Notification.insertMany(notifications);
        }
      }

      return { success: true, message: 'Exam linked successfully' };
    } catch (error) {
      console.error(`Error linking exam ${examId}:`, error);
      throw error;
    }
  }

  /**
   * Obtenir les données complètes d'un étudiant depuis toutes les bases
   */
  async getStudentCompleteData(studentId) {
    try {
      // 1. Données PostgreSQL
      const user = await User.findById(studentId);
      const student = await require('../models/postgres/Student').findById(studentId);
      const enrollments = await Enrollment.findByStudent(studentId);
      const grades = await Grade.findByStudent(studentId);

      // 2. Données MongoDB - Cours
      const courseIds = enrollments.map(e => e.id_cours);
      const courses = await Course.find({ _id: { $in: courseIds } })
        .select('title category level isPremium stats');

      // 3. Données Neo4j - Relations et recommandations
      const recommendations = await runQuery(`
        MATCH (s:Etudiant {id: $studentId})-[:INSCRIT_A]->(c1:Cours)
        MATCH (other:Etudiant)-[:INSCRIT_A]->(c1)
        WHERE other.id <> $studentId
        MATCH (other)-[:INSCRIT_A]->(c2:Cours)
        WHERE NOT (s)-[:INSCRIT_A|A_VALIDE]->(c2)
        AND c2.isPublished = true
        RETURN DISTINCT c2.id as courseId, COUNT(DISTINCT other) as score
        ORDER BY score DESC
        LIMIT 5
      `, { studentId: studentId.toString() });

      // 4. Données Redis - Cache (optionnel)
      const cachedProgress = await safeRedisOperation('get', `student:${studentId}:progress`);

      return {
        user,
        student,
        enrollments,
        grades,
        courses,
        recommendations: recommendations.map(r => r.courseId),
        cachedProgress: cachedProgress ? JSON.parse(cachedProgress) : null
      };
    } catch (error) {
      console.error(`Error getting complete student data for ${studentId}:`, error);
      throw error;
    }
  }

  /**
   * Synchroniser toutes les données (pour réparation)
   */
  async syncAllData() {
    try {
      console.log('🔄 Starting full data synchronization...');

      // 1. Synchroniser tous les utilisateurs
      const users = await User.findAll();
      for (const user of users) {
        await this.linkUser(user.id);
      }
      console.log(`✅ Synced ${users.length} users`);

      // 2. Synchroniser tous les cours
      const courses = await Course.find();
      for (const course of courses) {
        await this.linkCourse(course._id.toString());
      }
      console.log(`✅ Synced ${courses.length} courses`);

      // 3. Synchroniser toutes les inscriptions
      const enrollments = await Enrollment.findAll();
      for (const enrollment of enrollments) {
        await this.linkEnrollment(enrollment.id);
      }
      console.log(`✅ Synced ${enrollments.length} enrollments`);

      // 4. Synchroniser toutes les notes
      const grades = await Grade.findAll();
      for (const grade of grades) {
        await this.linkGrade(grade.id);
      }
      console.log(`✅ Synced ${grades.length} grades`);

      // 5. Synchroniser tous les examens
      const exams = await Exam.find();
      for (const exam of exams) {
        await this.linkExam(exam._id.toString());
      }
      console.log(`✅ Synced ${exams.length} exams`);

      console.log('✅ Full synchronization completed!');
      return { success: true, message: 'All data synchronized' };
    } catch (error) {
      console.error('Error in full synchronization:', error);
      throw error;
    }
  }
}

module.exports = new DataLinkService();

