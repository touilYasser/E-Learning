const express = require('express');
const router = express.Router();
const analyticsController = require('../controllers/analyticsController');
const { protect, authorize } = require('../middleware/auth.middleware');

router.use(protect);

router.get('/course/:courseId', authorize('teacher', 'admin'), analyticsController.getCourseAnalytics);
router.get('/teacher', authorize('teacher', 'admin'), analyticsController.getTeacherAnalytics);
router.get('/student/:studentId/progress', authorize('admin'), analyticsController.getStudentProgress);

module.exports = router;
