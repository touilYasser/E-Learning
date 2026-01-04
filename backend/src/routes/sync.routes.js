const express = require('express');
const router = express.Router();
const syncController = require('../controllers/syncController');
const { protect, authorize } = require('../middleware/auth.middleware');

// Toutes les routes nécessitent une authentification admin
router.use(protect);
router.use(authorize('admin'));

// Routes de synchronisation
router.post('/user/:userId', syncController.syncUser);
router.post('/course/:courseId', syncController.syncCourse);
router.post('/enrollment/:enrollmentId', syncController.syncEnrollment);
router.post('/grade/:gradeId', syncController.syncGrade);
router.post('/exam/:examId', syncController.syncExam);
router.post('/all', syncController.syncAll);

module.exports = router;

