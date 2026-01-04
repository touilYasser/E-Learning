const express = require('express');
const router = express.Router();
const moduleController = require('../controllers/moduleController');
const { protect, authorize } = require('../middleware/auth.middleware');

// Toutes les routes nécessitent une authentification
router.use(protect);

// Routes publiques (authentifiées)
// IMPORTANT: Ces routes sont maintenant enregistrées sur /api/courses/:courseId/modules
// donc le chemin dans le routeur est relatif à ce chemin de base
router.get('/', moduleController.getCourseModules); // Devient /api/courses/:courseId/modules
router.get('/:moduleId/lessons/:lessonId', moduleController.getLesson); // Devient /api/courses/:courseId/modules/:moduleId/lessons/:lessonId
router.put('/:moduleId/lessons/:lessonId/progress', authorize('student'), moduleController.updateLessonProgress);

// Routes pour enseignants et admins
router.post('/', authorize('teacher', 'admin'), moduleController.createModule); // Devient /api/courses/:courseId/modules
router.post('/:moduleId/lessons', authorize('teacher', 'admin'), moduleController.addLesson); // Devient /api/courses/:courseId/modules/:moduleId/lessons

module.exports = router;
