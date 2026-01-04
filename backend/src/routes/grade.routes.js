const express = require('express');
const router = express.Router();
const gradeController = require('../controllers/gradeController');
const { protect, authorize } = require('../middleware/auth.middleware');

// Toutes les routes nécessitent une authentification
router.use(protect);

// Routes pour étudiants
router.get('/me', authorize('student'), gradeController.getMyGrades);
router.get('/me/course/:courseId', authorize('student'), gradeController.getMyGradesByCourse);
router.get('/me/transcript', authorize('student'), gradeController.getMyTranscript);

// Routes pour enseignants et admin
router.get('/', authorize('teacher', 'admin'), gradeController.getAllGrades);
router.get('/course/:courseId', authorize('teacher', 'admin'), gradeController.getGradesByCourse);
router.get('/student/:studentId', authorize('teacher', 'admin'), gradeController.getGradesByStudent);
router.get('/:id', authorize('teacher', 'admin'), gradeController.getGradeById);
router.post('/', authorize('teacher', 'admin'), gradeController.createGrade);
router.put('/:id', authorize('teacher', 'admin'), gradeController.updateGrade);
router.delete('/:id', authorize('admin'), gradeController.deleteGrade);

module.exports = router;

