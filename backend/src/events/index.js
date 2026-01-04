const eventBus = require('./eventBus');
const {
  handleCourseCreated,
  handleCourseUpdated,
  handleCourseDeleted,
  handleCoursePublished
} = require('./handlers/courseHandlers');
const {
  handleEnrollmentCreated,
  handleEnrollmentCancelled,
  handleEnrollmentProgressUpdated
} = require('./handlers/enrollmentHandlers');
const {
  handleGradeCreated,
  handleGradeUpdated
} = require('./handlers/gradeHandlers');

/**
 * Initialize event bus and subscribe to all events
 */
async function initializeEventBus() {
  try {
    // Connect to RabbitMQ (optional)
    const connected = await eventBus.connect();
    
    // Subscribe to course events (toujours enregistrer les handlers, même en mode fallback)
    await eventBus.subscribe('course.created', handleCourseCreated);
    await eventBus.subscribe('course.updated', handleCourseUpdated);
    await eventBus.subscribe('course.deleted', handleCourseDeleted);
    await eventBus.subscribe('course.published', handleCoursePublished);

    // Subscribe to enrollment events
    await eventBus.subscribe('enrollment.created', handleEnrollmentCreated);
    await eventBus.subscribe('enrollment.cancelled', handleEnrollmentCancelled);
    await eventBus.subscribe('enrollment.progress.updated', handleEnrollmentProgressUpdated);

    // Subscribe to grade events
    await eventBus.subscribe('grade.created', handleGradeCreated);
    await eventBus.subscribe('grade.updated', handleGradeUpdated);

    if (connected) {
      console.log('✅ Event Bus initialized with all handlers (RabbitMQ connected)');
    } else {
      console.warn('⚠️  Event Bus initialisé en mode fallback (sans RabbitMQ)');
      console.warn('⚠️  Les événements seront traités directement');
    }
  } catch (error) {
    console.warn('⚠️  Erreur lors de l\'initialisation de l\'Event Bus:', error.message);
    console.warn('⚠️  L\'application continuera sans Event Bus');
  }
}

module.exports = {
  eventBus,
  initializeEventBus
};

