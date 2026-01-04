const { runQuery } = require('../config/neo4j');
const { postgres, mongo, redis } = require('../config/database');
const Course = require('../models/Course');
const Enrollment = require('../models/postgres/Enrollment');
const User = require('../models/postgres/User');
const Student = require('../models/postgres/Student');
const Teacher = require('../models/postgres/Teacher');

/**
 * Service de synchronisation entre les bases de données
 * Gère la cohérence éventuelle (eventual consistency) entre PostgreSQL, MongoDB, Neo4j et Redis
 */
class SyncService {
  /**
   * Synchroniser un utilisateur vers Neo4j
   */
  async syncUserToNeo4j(userId) {
    try {
      const user = await User.findById(userId);
      if (!user) {
        throw new Error('User not found');
      }

      if (user.role === 'student') {
        const student = await Student.findById(userId);
        if (student) {
          await runQuery(`
            MERGE (e:Etudiant {id: $id})
            SET e.nom = $lastName,
                e.prenom = $firstName,
                e.matricule = $matricule,
                e.filiere = $filiere,
                e.niveau = $niveau
          `, {
            id: userId.toString(),
            lastName: user.last_name,
            firstName: user.first_name,
            matricule: student.matricule,
            filiere: student.filiere,
            niveau: student.niveau
          });
        }
      } else if (user.role === 'teacher') {
        const teacher = await Teacher.findById(userId);
        if (teacher) {
          await runQuery(`
            MERGE (e:Enseignant {id: $id})
            SET e.nom = $lastName,
                e.prenom = $firstName,
                e.specialization = $specialization
          `, {
            id: userId.toString(),
            lastName: user.last_name,
            firstName: user.first_name,
            specialization: teacher.specialization
          });
        }
      }
    } catch (error) {
      console.error(`Error syncing user ${userId} to Neo4j:`, error);
      throw error;
    }
  }

  /**
   * Synchroniser un cours vers Neo4j
   */
  async syncCourseToNeo4j(courseId) {
    try {
      const course = await Course.findById(courseId);
      if (!course) {
        throw new Error('Course not found');
      }

      await runQuery(`
        MERGE (c:Cours {id: $id})
        SET c.titre = $title,
            c.description = $description,
            c.niveau = $level,
            c.categorie = $category
      `, {
        id: courseId,
        title: course.title,
        description: course.description,
        level: course.level,
        category: course.category
      });
    } catch (error) {
      console.error(`Error syncing course ${courseId} to Neo4j:`, error);
      throw error;
    }
  }

  /**
   * Synchroniser une inscription vers Neo4j
   */
  async syncEnrollmentToNeo4j(enrollmentId) {
    try {
      const enrollment = await Enrollment.findById(enrollmentId);
      if (!enrollment) {
        throw new Error('Enrollment not found');
      }

      await runQuery(`
        MATCH (s:Etudiant {id: $studentId}), (c:Cours {id: $courseId})
        MERGE (s)-[r:INSCRIT_A]->(c)
        SET r.dateInscription = datetime(),
            r.statut = $status
      `, {
        studentId: enrollment.id_etudiant.toString(),
        courseId: enrollment.id_cours,
        status: enrollment.statut
      });
    } catch (error) {
      console.error(`Error syncing enrollment ${enrollmentId} to Neo4j:`, error);
      throw error;
    }
  }

  /**
   * Synchroniser les statistiques d'un cours dans MongoDB
   */
  async syncCourseStats(courseId) {
    try {
      // Get enrollment count from PostgreSQL
      const enrollments = await Enrollment.findByCourse(courseId);
      const enrollmentCount = enrollments.filter(e => e.statut === 'active').length;

      // Update MongoDB
      await Course.findByIdAndUpdate(courseId, {
        'stats.totalEnrollments': enrollmentCount
      });
    } catch (error) {
      console.error(`Error syncing course stats for ${courseId}:`, error);
      throw error;
    }
  }

  /**
   * Invalider le cache Redis pour un étudiant
   */
  async invalidateStudentCache(studentId) {
    try {
      const keys = [
        `student:${studentId}:courses`,
        `student:${studentId}:grades`,
        `recommendations:${studentId}`,
        `notifications:${studentId}:unread`
      ];

      await Promise.all(keys.map(key => redis.del(key)));
    } catch (error) {
      console.error(`Error invalidating cache for student ${studentId}:`, error);
    }
  }

  /**
   * Invalider le cache Redis pour un cours
   */
  async invalidateCourseCache(courseId) {
    try {
      const keys = [
        `course:${courseId}:students`,
        `course:${courseId}:enrollments`,
        `course:${courseId}:exams`
      ];

      await Promise.all(keys.map(key => redis.del(key)));
    } catch (error) {
      console.error(`Error invalidating cache for course ${courseId}:`, error);
    }
  }

  /**
   * Synchronisation complète d'un étudiant (utilisé pour la réparation)
   */
  async syncStudentComplete(studentId) {
    try {
      // 1. Sync user to Neo4j
      await this.syncUserToNeo4j(studentId);

      // 2. Sync enrollments to Neo4j
      const enrollments = await Enrollment.findByStudent(studentId);
      for (const enrollment of enrollments) {
        await this.syncEnrollmentToNeo4j(enrollment.id);
      }

      // 3. Sync course stats
      const courseIds = [...new Set(enrollments.map(e => e.id_cours))];
      for (const courseId of courseIds) {
        await this.syncCourseStats(courseId);
      }

      // 4. Invalidate cache
      await this.invalidateStudentCache(studentId);

      return { success: true, message: 'Student synced successfully' };
    } catch (error) {
      console.error(`Error in complete sync for student ${studentId}:`, error);
      throw error;
    }
  }

  /**
   * Synchronisation complète d'un cours (utilisé pour la réparation)
   */
  async syncCourseComplete(courseId) {
    try {
      // 1. Sync course to Neo4j
      await this.syncCourseToNeo4j(courseId);

      // 2. Sync course stats
      await this.syncCourseStats(courseId);

      // 3. Sync enrollments to Neo4j
      const enrollments = await Enrollment.findByCourse(courseId);
      for (const enrollment of enrollments) {
        await this.syncEnrollmentToNeo4j(enrollment.id);
      }

      // 4. Invalidate cache
      await this.invalidateCourseCache(courseId);

      return { success: true, message: 'Course synced successfully' };
    } catch (error) {
      console.error(`Error in complete sync for course ${courseId}:`, error);
      throw error;
    }
  }
}

module.exports = new SyncService();

