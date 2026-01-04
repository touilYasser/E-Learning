const Enrollment = require('../models/postgres/Enrollment');
const Course = require('../models/Course');
const { runQuery } = require('../config/neo4j');
const { postgres, redis } = require('../config/database');

class EnrollmentService {
  /**
   * Enroll student in a course
   */
  async enrollStudent(studentId, courseId) {
    // 1. Check if student exists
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
          console.log(`⚠️ [EnrollmentService] Étudiant ${user.id} existe dans utilisateurs mais pas dans etudiants. Création automatique...`);
          const Student = require('../models/postgres/Student');
          try {
            await Student.create({
              id: user.id,
              matricule: null, // Sera généré automatiquement
              filiere: null,
              niveau: null
            });
            console.log(`✅ [EnrollmentService] Étudiant ${user.id} créé dans etudiants`);
          } catch (createError) {
            console.error(`❌ [EnrollmentService] Erreur lors de la création de l'étudiant:`, createError);
            throw new Error('Impossible de créer le profil étudiant. Veuillez contacter l\'administrateur.');
          }
        } else {
          throw new Error('L\'utilisateur n\'est pas un étudiant');
        }
      } else {
        throw new Error('Student not found');
      }
    }

    // 2. Check if course exists
    const course = await Course.findById(courseId);
    if (!course) {
      throw new Error('Course not found');
    }

    // 3. Check if already enrolled
    const existing = await Enrollment.findByStudentAndCourse(studentId, courseId);
    if (existing) {
      throw new Error('Student already enrolled in this course');
    }

    const CompensationService = require('../utils/compensation');
    
    // 4. Create enrollment in PostgreSQL (transaction - ACID) with compensation
    const enrollment = await CompensationService.executeWithCompensation(
      // Main operation
      async () => {
        return await Enrollment.create({
          idEtudiant: studentId,
          idCours: courseId,
          dateInscription: new Date(),
          statut: 'active'
        });
      },
      // Compensation: delete enrollment if event emission fails
      async (context) => {
        if (context.enrollmentId) {
          await Enrollment.delete(context.enrollmentId);
          console.log(`Compensation: Deleted enrollment ${context.enrollmentId}`);
        }
      },
      { studentId, courseId }
    );

    // 5. Emit event for async synchronization (Neo4j + MongoDB + Redis)
    const { eventBus } = require('../events');
    eventBus.emit('enrollment.created', {
      studentId,
      courseId,
      enrollmentId: enrollment.id
    }).catch(err => {
      console.error('Error emitting enrollment.created event:', err);
      // Event emission failure doesn't rollback PostgreSQL (eventual consistency)
    });

    return enrollment;
  }

  /**
   * Unenroll student from a course
   */
  async unenrollStudent(studentId, courseId) {
    const enrollment = await Enrollment.findByStudentAndCourse(studentId, courseId);
    
    if (!enrollment) {
      throw new Error('Enrollment not found');
    }

    // Update status to cancelled
    await Enrollment.update(enrollment.id, { statut: 'cancelled' });

    // Emit event for async synchronization
    const { eventBus } = require('../events');
    eventBus.emit('enrollment.cancelled', {
      studentId,
      courseId
    }).catch(err => console.error('Error emitting enrollment.cancelled event:', err));

    return enrollment;
  }

  /**
   * Get student's enrolled courses
   */
  async getStudentCourses(studentId) {
    // Check cache
    try {
      const cached = await redis.get(`student:${studentId}:courses`);
      if (cached) {
        return JSON.parse(cached);
      }
    } catch (error) {
      console.error('Redis cache error:', error);
    }

    const enrollments = await Enrollment.findByStudent(studentId);
    const courseIds = enrollments
      .filter(e => e.statut === 'actif')
      .map(e => e.id_cours);

    const courses = await Course.find({
      _id: { $in: courseIds },
      isPublished: true
    });

    // Cache for 1 hour
    try {
      await redis.setEx(
        `student:${studentId}:courses`,
        3600,
        JSON.stringify(courses)
      );
    } catch (error) {
      console.error('Redis cache error:', error);
    }

    return courses;
  }

  /**
   * Get course enrollments
   */
  async getCourseEnrollments(courseId, filters = {}) {
    // Check cache
    try {
      const cached = await redis.get(`course:${courseId}:enrollments`);
      if (cached) {
        return JSON.parse(cached);
      }
    } catch (error) {
      console.error('Redis cache error:', error);
    }

    const enrollments = await Enrollment.findByCourse(courseId, filters);

    // Cache for 30 minutes
    try {
      await redis.setEx(
        `course:${courseId}:enrollments`,
        1800,
        JSON.stringify(enrollments)
      );
    } catch (error) {
      console.error('Redis cache error:', error);
    }

    return enrollments;
  }

  /**
   * Update enrollment progress
   */
  async updateProgress(studentId, courseId, progress) {
    const normalizedProgress = Math.min(100, Math.max(0, progress));
    
    // Emit event for async synchronization
    const { eventBus } = require('../events');
    eventBus.emit('enrollment.progress.updated', {
      studentId,
      courseId,
      progress: normalizedProgress
    }).catch(err => console.error('Error emitting enrollment.progress.updated event:', err));
  }
}

module.exports = new EnrollmentService();

