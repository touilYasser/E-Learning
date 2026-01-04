const express = require('express');
const router = express.Router();
const quizController = require('../controllers/quizController');
const { protect, authorize } = require('../middleware/auth.middleware');

// Toutes les routes nécessitent une authentification
router.use(protect);

// Routes publiques (authentifiées)
router.get('/:id', quizController.getQuiz);

// Routes pour étudiants
router.post('/:id/submit', authorize('student'), quizController.submitQuiz);

// Routes pour enseignants et admins
router.post('/', authorize('teacher', 'admin'), quizController.createQuiz);

module.exports = router;

