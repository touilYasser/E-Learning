const express = require('express');
const router = express.Router();
const examController = require('../controllers/examController');
const { protect, authorize } = require('../middleware/auth.middleware');

// Toutes les routes nécessitent une authentification
router.use(protect);

// IMPORTANT: Les routes spécifiques doivent être AVANT les routes génériques /:id
// Sinon Express va capturer /take, /submit, etc. comme des IDs

// Route pour obtenir tous les examens
router.get('/', (req, res, next) => {
  console.log('✅ [EXAM ROUTES] Route GET / MATCHÉE');
  console.log('   req.path:', req.path);
  console.log('   req.baseUrl:', req.baseUrl);
  console.log('   req.originalUrl:', req.originalUrl);
  examController.getAllExams(req, res, next);
});

// Route pour obtenir les examens d'un cours
router.get('/course/:courseId', (req, res, next) => {
  console.log('🔍 [ExamRoutes] Route GET /course/:courseId appelée');
  console.log('🔍 [ExamRoutes] Course ID:', req.params.courseId);
  console.log('🔍 [ExamRoutes] URL:', req.originalUrl);
  examController.getExamsByCourse(req, res).catch(next);
});

// Routes pour étudiants (AVANT /:id pour éviter les conflits)
router.get('/:id/take', authorize('student'), examController.getExamForTaking);
router.post('/:id/submit', authorize('student'), examController.submitExam);
router.get('/:id/submission', authorize('student'), examController.getMySubmission);
router.get('/:id/my-submissions', authorize('student'), examController.getMySubmissions);

// Routes pour enseignants (AVANT /:id pour éviter les conflits)
router.get('/:id/stats', authorize('teacher', 'admin'), examController.getExamStats);
router.get('/:id/submissions/:submissionId', authorize('teacher', 'admin'), examController.getSubmissionById);
router.put('/:id/submissions/:submissionId/grade', authorize('teacher', 'admin'), examController.gradeSubmission);
router.get('/:id/submissions', authorize('teacher', 'admin'), examController.getAllSubmissions);
router.put('/:id/publish', authorize('teacher', 'admin'), examController.publishExam);
router.put('/:id/unpublish', authorize('teacher', 'admin'), examController.unpublishExam);

// Routes pour enseignants (création/modification/suppression)
router.post('/', authorize('teacher', 'admin'), examController.createExam);
router.put('/:id', authorize('teacher', 'admin'), examController.updateExam);
router.delete('/:id', authorize('teacher', 'admin'), examController.deleteExam);

// Route générique pour obtenir un examen par ID (DOIT être en dernier)
router.get('/:id', examController.getExamById);

module.exports = router;
