const Course = require('../models/Course');
const Exam = require('../models/Exam');
const Enrollment = require('../models/postgres/Enrollment');
const Grade = require('../models/postgres/Grade');
const Submission = require('../models/Submission');
const Certificate = require('../models/Certificate');
const LessonProgress = require('../models/LessonProgress');
const Module = require('../models/Module');

/**
 * Service d'analytics avancés pour les enseignants
 * Fournit des statistiques détaillées sur les cours, examens, étudiants, etc.
 */
class TeacherAnalyticsService {
  /**
   * Obtenir les analytics d'un cours spécifique
   */
  async getCourseAnalytics(courseId, teacherId) {
    try {
      const course = await Course.findById(courseId);
      if (!course || course.teacherId !== teacherId.toString()) {
        throw new Error('Course not found or unauthorized');
      }

      // Statistiques de base
      const enrollments = await Enrollment.findByCourse(courseId);
      const totalEnrollments = enrollments.length;
      const activeEnrollments = enrollments.filter(e => e.statut === 'actif').length;
      const completedEnrollments = enrollments.filter(e => e.statut === 'termine').length;

      // Statistiques de progression
      const modules = await Module.find({ courseId, isPublished: true });
      let totalLessons = 0;
      let totalCompletedLessons = 0;
      const studentProgress = {};

      for (const module of modules) {
        for (const lesson of module.lessons || []) {
          totalLessons++;
          const progresses = await LessonProgress.find({
            courseId,
            moduleId: module._id,
            lessonId: lesson._id.toString(),
            status: 'completed'
          });

          totalCompletedLessons += progresses.length;
          progresses.forEach(p => {
            if (!studentProgress[p.studentId]) {
              studentProgress[p.studentId] = { completed: 0, total: 0 };
            }
            studentProgress[p.studentId].completed++;
            studentProgress[p.studentId].total++;
          });
        }
      }

      // Calculer la progression moyenne
      const progressValues = Object.values(studentProgress);
      const averageProgress = progressValues.length > 0
        ? progressValues.reduce((sum, p) => sum + (p.completed / p.total * 100), 0) / progressValues.length
        : 0;

      // Statistiques des examens
      const exams = await Exam.find({ courseId, isPublished: true });
      const examStats = await Promise.all(exams.map(async (exam) => {
        const submissions = await Submission.find({ examId: exam._id });
        const passedSubmissions = submissions.filter(s => s.passed).length;
        const averageScore = submissions.length > 0
          ? submissions.reduce((sum, s) => sum + s.percentage, 0) / submissions.length
          : 0;

        return {
          examId: exam._id,
          title: exam.title,
          totalSubmissions: submissions.length,
          passedSubmissions,
          passRate: submissions.length > 0 ? (passedSubmissions / submissions.length) * 100 : 0,
          averageScore
        };
      }));

      // Statistiques des notes
      const grades = await Grade.findByCourse(courseId, {});
      const averageGrade = grades.length > 0
        ? grades.reduce((sum, g) => sum + (g.pourcentage || 0), 0) / grades.length
        : 0;

      // Statistiques des certificats
      const certificates = await Certificate.find({ courseId });
      const certificatesIssued = certificates.length;

      // Distribution des notes
      const gradeDistribution = {
        excellent: grades.filter(g => (g.pourcentage || 0) >= 90).length,
        good: grades.filter(g => (g.pourcentage || 0) >= 70 && (g.pourcentage || 0) < 90).length,
        average: grades.filter(g => (g.pourcentage || 0) >= 50 && (g.pourcentage || 0) < 70).length,
        poor: grades.filter(g => (g.pourcentage || 0) < 50).length
      };

      // Évolution des inscriptions (par mois)
      const enrollmentByMonth = {};
      enrollments.forEach(e => {
        const month = new Date(e.date_inscription).toISOString().slice(0, 7); // YYYY-MM
        enrollmentByMonth[month] = (enrollmentByMonth[month] || 0) + 1;
      });

      return {
        course: {
          id: course._id,
          title: course.title,
          category: course.category,
          level: course.level
        },
        enrollments: {
          total: totalEnrollments,
          active: activeEnrollments,
          completed: completedEnrollments,
          completionRate: totalEnrollments > 0 ? (completedEnrollments / totalEnrollments) * 100 : 0,
          byMonth: enrollmentByMonth
        },
        progress: {
          totalLessons,
          totalCompletedLessons,
          averageProgress: Math.round(averageProgress * 100) / 100,
          studentsWithProgress: Object.keys(studentProgress).length
        },
        exams: {
          total: exams.length,
          stats: examStats
        },
        grades: {
          total: grades.length,
          average: Math.round(averageGrade * 100) / 100,
          distribution: gradeDistribution
        },
        certificates: {
          issued: certificatesIssued,
          rate: totalEnrollments > 0 ? (certificatesIssued / totalEnrollments) * 100 : 0
        }
      };
    } catch (error) {
      console.error('Erreur lors de la récupération des analytics du cours:', error);
      throw error;
    }
  }

  /**
   * Obtenir les analytics globaux d'un enseignant
   */
  async getTeacherAnalytics(teacherId) {
    try {
      // Récupérer tous les cours de l'enseignant
      const courses = await Course.find({ teacherId: teacherId.toString() });
      const courseIds = courses.map(c => c._id);

      // Statistiques globales
      const totalCourses = courses.length;
      const publishedCourses = courses.filter(c => c.isPublished).length;
      const totalEnrollments = await Enrollment.countByCourses(courseIds);
      const totalExams = await Exam.countDocuments({ courseId: { $in: courseIds } });
      const totalGrades = await Grade.countByCourses(courseIds);
      const totalCertificates = await Certificate.countDocuments({ courseId: { $in: courseIds } });

      // Revenus (si cours payants)
      const Payment = require('../models/postgres/Payment');
      const payments = await Payment.findByTeacher(teacherId);
      const totalRevenue = payments
        .filter(p => p.statut === 'completed')
        .reduce((sum, p) => sum + (p.montant || 0), 0);

      // Analytics par cours
      const courseAnalytics = await Promise.all(
        courses.map(c => this.getCourseAnalytics(c._id, teacherId))
      );

      // Top cours par inscriptions
      const topCoursesByEnrollments = courseAnalytics
        .sort((a, b) => b.enrollments.total - a.enrollments.total)
        .slice(0, 5)
        .map(c => ({
          courseId: c.course.id,
          title: c.course.title,
          enrollments: c.enrollments.total
        }));

      // Top cours par taux de complétion
      const topCoursesByCompletion = courseAnalytics
        .sort((a, b) => b.enrollments.completionRate - a.enrollments.completionRate)
        .slice(0, 5)
        .map(c => ({
          courseId: c.course.id,
          title: c.course.title,
          completionRate: c.enrollments.completionRate
        }));

      return {
        overview: {
          totalCourses,
          publishedCourses,
          totalEnrollments,
          totalExams,
          totalGrades,
          totalCertificates,
          totalRevenue
        },
        topCourses: {
          byEnrollments: topCoursesByEnrollments,
          byCompletion: topCoursesByCompletion
        },
        courses: courseAnalytics
      };
    } catch (error) {
      console.error('Erreur lors de la récupération des analytics enseignant:', error);
      throw error;
    }
  }
}

module.exports = new TeacherAnalyticsService();

