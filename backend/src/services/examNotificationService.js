const Exam = require('../models/Exam');
const Enrollment = require('../models/postgres/Enrollment');
const Course = require('../models/Course');
const notificationService = require('./notificationService');

/**
 * Service de notifications pour les examens
 * Envoie des notifications pour :
 * - Nouveaux examens publiés
 * - Deadlines approchantes
 * - Examens commençant bientôt
 */
class ExamNotificationService {
  /**
   * Notifier tous les étudiants inscrits d'un nouveau examen
   */
  async notifyNewExam(examId) {
    try {
      const exam = await Exam.findById(examId).populate('courseId', 'title slug');
      if (!exam || !exam.isPublished) {
        return;
      }

      // Récupérer tous les étudiants inscrits au cours
      const enrollments = await Enrollment.findByCourse(exam.courseId._id.toString());
      
      if (!enrollments || enrollments.length === 0) {
        return;
      }

      // Créer les notifications en bulk
      const notificationsData = enrollments
        .filter(e => e.statut === 'actif')
        .map(enrollment => ({
          userId: enrollment.id_etudiant.toString(),
          type: 'exam',
          title: 'Nouvel examen disponible',
          message: `Un nouvel examen "${exam.title}" est maintenant disponible pour le cours "${exam.courseId.title}"`,
          relatedId: examId.toString(),
          relatedModel: 'Exam',
          actionUrl: `/exams/${examId}/take`,
          isRead: false
        }));

      if (notificationsData.length > 0) {
        await notificationService.createBulkNotifications(notificationsData);
        console.log(`✅ ${notificationsData.length} notifications envoyées pour le nouvel examen ${examId}`);
      }
    } catch (error) {
      console.error('Erreur lors de la notification du nouvel examen:', error);
    }
  }

  /**
   * Notifier les étudiants des deadlines approchantes
   * À exécuter via un cron job quotidien
   */
  async notifyUpcomingDeadlines() {
    try {
      const now = new Date();
      const tomorrow = new Date(now);
      tomorrow.setDate(tomorrow.getDate() + 1);
      const in3Days = new Date(now);
      in3Days.setDate(in3Days.getDate() + 3);

      // Trouver les examens qui se terminent dans les prochaines 24h ou 3 jours
      const exams = await Exam.find({
        isPublished: true,
        endDate: {
          $gte: now,
          $lte: in3Days
        }
      }).populate('courseId', 'title slug');

      if (exams.length === 0) {
        return;
      }

      const notificationsData = [];

      for (const exam of exams) {
        // Récupérer les étudiants inscrits
        const enrollments = await Enrollment.findByCourse(exam.courseId._id.toString());
        
        for (const enrollment of enrollments) {
          if (enrollment.statut !== 'actif') continue;

          // Vérifier si l'étudiant a déjà passé l'examen
          const Submission = require('../models/Submission');
          const existingSubmission = await Submission.findOne({
            studentId: enrollment.id_etudiant.toString(),
            examId: exam._id.toString()
          });

          // Ne notifier que si l'étudiant n'a pas encore passé l'examen
          if (!existingSubmission) {
            const daysUntilDeadline = Math.ceil((exam.endDate - now) / (1000 * 60 * 60 * 24));
            let message = '';
            let title = '';

            if (daysUntilDeadline <= 1) {
              title = '⚠️ Deadline imminente !';
              message = `L'examen "${exam.title}" se termine dans moins de 24h. Ne manquez pas cette opportunité !`;
            } else if (daysUntilDeadline <= 3) {
              title = '⏰ Deadline approchante';
              message = `L'examen "${exam.title}" se termine dans ${daysUntilDeadline} jour(s). Pensez à le passer !`;
            }

            if (message) {
              notificationsData.push({
                userId: enrollment.id_etudiant.toString(),
                type: 'exam',
                title,
                message,
                relatedId: exam._id.toString(),
                relatedModel: 'Exam',
                actionUrl: `/exams/${exam._id}/take`,
                isRead: false
              });
            }
          }
        }
      }

      if (notificationsData.length > 0) {
        await notificationService.createBulkNotifications(notificationsData);
        console.log(`✅ ${notificationsData.length} notifications de deadline envoyées`);
      }
    } catch (error) {
      console.error('Erreur lors de la notification des deadlines:', error);
    }
  }

  /**
   * Notifier les étudiants des examens qui commencent bientôt
   */
  async notifyUpcomingExams() {
    try {
      const now = new Date();
      const in1Hour = new Date(now.getTime() + 60 * 60 * 1000);
      const in24Hours = new Date(now.getTime() + 24 * 60 * 60 * 1000);

      // Trouver les examens qui commencent dans les prochaines 24h
      const exams = await Exam.find({
        isPublished: true,
        startDate: {
          $gte: in1Hour,
          $lte: in24Hours
        }
      }).populate('courseId', 'title slug');

      if (exams.length === 0) {
        return;
      }

      const notificationsData = [];

      for (const exam of exams) {
        const enrollments = await Enrollment.findByCourse(exam.courseId._id.toString());
        
        for (const enrollment of enrollments) {
          if (enrollment.statut !== 'actif') continue;

          const hoursUntilStart = Math.ceil((exam.startDate - now) / (1000 * 60 * 60));
          let message = '';
          let title = '';

          if (hoursUntilStart <= 1) {
            title = '🚀 Examen disponible maintenant !';
            message = `L'examen "${exam.title}" est maintenant disponible. Vous pouvez le commencer !`;
          } else if (hoursUntilStart <= 24) {
            title = '📅 Examen disponible bientôt';
            message = `L'examen "${exam.title}" sera disponible dans ${hoursUntilStart} heure(s).`;
          }

          if (message) {
            notificationsData.push({
              userId: enrollment.id_etudiant.toString(),
              type: 'exam',
              title,
              message,
              relatedId: exam._id.toString(),
              relatedModel: 'Exam',
              actionUrl: `/exams/${exam._id}/take`,
              isRead: false
            });
          }
        }
      }

      if (notificationsData.length > 0) {
        await notificationService.createBulkNotifications(notificationsData);
        console.log(`✅ ${notificationsData.length} notifications d'examens à venir envoyées`);
      }
    } catch (error) {
      console.error('Erreur lors de la notification des examens à venir:', error);
    }
  }
}

module.exports = new ExamNotificationService();

