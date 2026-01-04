const { runQuery } = require('../config/neo4j');
const redis = require('../config/redis');
const Course = require('../models/Course');
const Enrollment = require('../models/postgres/Enrollment');
const Grade = require('../models/postgres/Grade');
const Exam = require('../models/Exam');
const Submission = require('../models/Submission');

/**
 * Service de gestion de la progression des étudiants
 */
class ProgressService {
  /**
   * Obtenir la progression d'un étudiant dans un cours
   */
  async getCourseProgress(studentId, courseId) {
    try {
      // Vérifier le cache Redis
      const cacheKey = `progress:${studentId}:${courseId}`;
      const cached = await redis.get(cacheKey);
      if (cached) {
        return JSON.parse(cached);
      }

      // 1. Vérifier l'inscription (PostgreSQL)
      const enrollment = await Enrollment.findByStudentAndCourse(studentId, courseId);
      if (!enrollment) {
        return {
          enrolled: false,
          progress: 0,
          completed: false
        };
      }

      // 2. Obtenir les examens du cours (MongoDB)
      const exams = await Exam.find({
        courseId: courseId,
        isPublished: true
      }).select('_id title duration passingScore');

      // 3. Obtenir les soumissions (MongoDB)
      const examIds = exams.map(e => e._id.toString());
      const submissions = await Submission.find({
        studentId: studentId.toString(),
        examId: { $in: examIds }
      });

      // 4. Obtenir les notes (PostgreSQL)
      const grades = await Grade.findByStudentAndCourse(studentId, courseId);

      // 5. Calculer la progression
      const totalExams = exams.length;
      const completedExams = submissions.filter(s => s.passed).length;
      const progressPercentage = totalExams > 0 
        ? (completedExams / totalExams) * 100 
        : 0;

      // 6. Vérifier si le cours est complété (Neo4j)
      const completed = await runQuery(`
        MATCH (s:Student {id: $studentId})-[r:COMPLETED]->(c:Course {id: $courseId})
        RETURN count(r) > 0 as completed
      `, {
        studentId: studentId.toString(),
        courseId: courseId
      });

      const isCompleted = completed[0]?.completed || false;

      // 7. Calculer la moyenne
      const avgGrade = grades.length > 0
        ? grades.reduce((sum, g) => sum + g.pourcentage, 0) / grades.length
        : 0;

      const progress = {
        enrolled: true,
        enrollmentDate: enrollment.date_inscription,
        status: enrollment.statut,
        progress: Math.round(progressPercentage),
        completed: isCompleted,
        totalExams,
        completedExams,
        totalGrades: grades.length,
        averageGrade: Math.round(avgGrade * 100) / 100,
        exams: exams.map(exam => {
          const submission = submissions.find(s => s.examId.toString() === exam._id.toString());
          const grade = grades.find(g => g.id_examen === exam._id.toString());
          return {
            examId: exam._id.toString(),
            title: exam.title,
            duration: exam.duration,
            passingScore: exam.passingScore,
            submitted: !!submission,
            passed: submission?.passed || false,
            score: grade?.pourcentage || null,
            submissionDate: submission?.submittedAt || null
          };
        })
      };

      // Mettre en cache (5 minutes)
      await redis.setEx(cacheKey, 300, JSON.stringify(progress));

      return progress;
    } catch (error) {
      console.error(`Error getting course progress for student ${studentId}, course ${courseId}:`, error);
      throw error;
    }
  }

  /**
   * Obtenir la progression globale d'un étudiant
   */
  async getStudentOverallProgress(studentId) {
    try {
      const cacheKey = `progress:${studentId}:overall`;
      const cached = await redis.get(cacheKey);
      if (cached) {
        return JSON.parse(cached);
      }

      // 1. Obtenir toutes les inscriptions (PostgreSQL)
      const enrollments = await Enrollment.findByStudent(studentId);

      // 2. Obtenir tous les cours (MongoDB)
      const courseIds = enrollments.map(e => e.id_cours);
      const courses = await Course.find({ _id: { $in: courseIds } })
        .select('title category level');

      // 3. Calculer la progression pour chaque cours
      const courseProgresses = await Promise.all(
        courseIds.map(courseId => this.getCourseProgress(studentId, courseId))
      );

      // 4. Statistiques globales
      const totalCourses = enrollments.length;
      const completedCourses = courseProgresses.filter(p => p.completed).length;
      const activeCourses = courseProgresses.filter(p => p.enrolled && !p.completed).length;
      const overallProgress = totalCourses > 0
        ? (completedCourses / totalCourses) * 100
        : 0;

      // 5. Obtenir toutes les notes (PostgreSQL)
      const allGrades = await Grade.findByStudent(studentId);
      const overallAverage = allGrades.length > 0
        ? allGrades.reduce((sum, g) => sum + g.pourcentage, 0) / allGrades.length
        : 0;

      const progress = {
        totalCourses,
        completedCourses,
        activeCourses,
        overallProgress: Math.round(overallProgress),
        overallAverage: Math.round(overallAverage * 100) / 100,
        totalGrades: allGrades.length,
        courses: courses.map((course, index) => ({
          courseId: course._id.toString(),
          title: course.title,
          category: course.category,
          level: course.level,
          ...courseProgresses[index]
        }))
      };

      // Mettre en cache (10 minutes)
      await redis.setEx(cacheKey, 600, JSON.stringify(progress));

      return progress;
    } catch (error) {
      console.error(`Error getting overall progress for student ${studentId}:`, error);
      throw error;
    }
  }

  /**
   * Marquer un cours comme complété
   */
  async markCourseCompleted(studentId, courseId) {
    try {
      // 1. Vérifier que tous les examens sont passés
      const progress = await this.getCourseProgress(studentId, courseId);
      
      if (!progress.enrolled) {
        throw new Error('Student is not enrolled in this course');
      }

      if (progress.totalExams > 0 && progress.completedExams < progress.totalExams) {
        throw new Error('Not all exams are completed');
      }

      // 2. Créer la relation COMPLETED dans Neo4j
      await runQuery(`
        MATCH (s:Student {id: $studentId})-[r:ENROLLED_IN]->(c:Course {id: $courseId})
        DELETE r
        MERGE (s)-[completed:COMPLETED]->(c)
        SET completed.completionDate = datetime(),
            completed.finalScore = $finalScore
      `, {
        studentId: studentId.toString(),
        courseId: courseId,
        finalScore: progress.averageGrade
      });

      // 3. Mettre à jour le statut dans PostgreSQL
      await Enrollment.updateStatus(studentId, courseId, 'termine');

      // 4. Invalider les caches
      await redis.del(`progress:${studentId}:${courseId}`);
      await redis.del(`progress:${studentId}:overall`);
      await redis.del(`student:${studentId}:courses`);
      await redis.del(`recommendations:${studentId}`);

      return { success: true, message: 'Course marked as completed' };
    } catch (error) {
      console.error(`Error marking course as completed for student ${studentId}, course ${courseId}:`, error);
      throw error;
    }
  }

  /**
   * Mettre à jour la progression après une soumission d'examen
   */
  async updateProgressAfterSubmission(studentId, courseId, examId, passed) {
    try {
      // Invalider les caches
      await redis.del(`progress:${studentId}:${courseId}`);
      await redis.del(`progress:${studentId}:overall`);

      // Si l'examen est réussi et c'est le dernier, marquer le cours comme complété
      if (passed) {
        const progress = await this.getCourseProgress(studentId, courseId);
        if (progress.completedExams === progress.totalExams && progress.totalExams > 0) {
          await this.markCourseCompleted(studentId, courseId);
        }
      }

      return { success: true };
    } catch (error) {
      console.error(`Error updating progress after submission:`, error);
      // Ne pas échouer si la mise à jour de progression échoue
      return { success: false, error: error.message };
    }
  }
}

module.exports = new ProgressService();

