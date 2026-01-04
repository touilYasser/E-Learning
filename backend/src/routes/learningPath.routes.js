const express = require('express');
const router = express.Router();
const learningPathController = require('../controllers/learningPathController');
const { protect, authorize } = require('../middleware/auth.middleware');

// Toutes les routes nécessitent une authentification
router.use(protect);

// Routes publiques (authentifiées)
router.get('/', learningPathController.getAllLearningPaths);
router.get('/:id', learningPathController.getLearningPathById);

// Routes pour étudiants
router.post('/:id/enroll', authorize('student'), learningPathController.enrollInLearningPath);

// Routes pour enseignants et admins
router.post('/', authorize('teacher', 'admin'), learningPathController.createLearningPath);

module.exports = router;

