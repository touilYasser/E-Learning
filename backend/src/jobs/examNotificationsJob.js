const examNotificationService = require('../services/examNotificationService');

/**
 * Job pour envoyer les notifications d'examens
 * À exécuter quotidiennement pour notifier les deadlines et examens à venir
 */
class ExamNotificationsJob {
  /**
   * Exécuter le job de notifications
   */
  async run() {
    try {
      console.log('📧 [JOB] Démarrage des notifications d\'examens...');
      
      // Notifier les deadlines approchantes
      await examNotificationService.notifyUpcomingDeadlines();
      
      // Notifier les examens qui commencent bientôt
      await examNotificationService.notifyUpcomingExams();
      
      console.log('✅ [JOB] Notifications d\'examens terminées');
    } catch (error) {
      console.error('❌ [JOB] Erreur lors des notifications d\'examens:', error);
    }
  }
}

// Si exécuté directement (pour tests), lancer le job
if (require.main === module) {
  const job = new ExamNotificationsJob();
  job.run().then(() => {
    console.log('✅ Job terminé');
    process.exit(0);
  }).catch(error => {
    console.error('❌ Erreur job:', error);
    process.exit(1);
  });
}

module.exports = new ExamNotificationsJob();

