const express = require('express');
const router = express.Router();
const courseController = require('../controllers/courseController');
const { protect, authorize } = require('../middleware/auth.middleware');
const { uploadCourseThumbnail } = require('../middleware/upload.middleware');

// Toutes les routes nécessitent une authentification
router.use(protect);

// Routes publiques (authentifiées)
// IMPORTANT: Les routes spécifiques doivent être définies AVANT les routes paramétrées
router.get('/dashboard', authorize('student'), (req, res, next) => {
  console.log('✅ [COURSE ROUTES] Route /dashboard MATCHÉE');
  console.log('   req.path:', req.path);
  console.log('   req.baseUrl:', req.baseUrl);
  courseController.getStudentDashboard(req, res, next);
});
router.get('/teacher/dashboard', authorize('teacher', 'admin'), (req, res, next) => {
  console.log('✅ [COURSE ROUTES] Route /teacher/dashboard MATCHÉE');
  console.log('   req.path:', req.path);
  console.log('   req.baseUrl:', req.baseUrl);
  courseController.getTeacherDashboard(req, res, next);
});
router.get('/admin/all', authorize('admin'), courseController.getAllCoursesAdmin);
router.get('/recommendations', courseController.getRecommendations);
router.get('/', (req, res, next) => {
  console.log('✅ [COURSE ROUTES] Route GET / MATCHÉE');
  console.log('   req.path:', req.path);
  console.log('   req.baseUrl:', req.baseUrl);
  console.log('   req.originalUrl:', req.originalUrl);
  courseController.getAllCourses(req, res, next);
});
router.get('/:id', courseController.getCourseById);
router.get('/:id/materials', courseController.getCourseMaterials);

// Routes pour étudiants
router.post('/:id/enroll', authorize('student'), courseController.enrollInCourse);
router.delete('/:id/enroll', authorize('student'), courseController.unenrollFromCourse);
router.get('/:id/progress', authorize('student'), courseController.getCourseProgress);
router.put('/:id/materials/:materialId/progress', authorize('student'), courseController.updateMaterialProgress);

// Routes pour enseignants
router.post('/', authorize('teacher', 'admin'), uploadCourseThumbnail, courseController.createCourse);
router.put('/:id', authorize('teacher', 'admin'), uploadCourseThumbnail, courseController.updateCourse);
router.delete('/:id', authorize('teacher', 'admin'), courseController.deleteCourse);
router.post('/:id/materials', authorize('teacher', 'admin'), courseController.addMaterial);
router.delete('/:id/materials/:materialId', authorize('teacher', 'admin'), courseController.removeMaterial);
router.put('/:id/publish', authorize('teacher', 'admin'), courseController.publishCourse);
router.put('/:id/unpublish', authorize('teacher', 'admin'), courseController.unpublishCourse);

// Routes pour admin (déjà définie plus haut)
// router.get('/admin/all', authorize('admin'), courseController.getAllCoursesAdmin);
router.get('/:id/students', authorize('teacher', 'admin'), courseController.getCourseStudents);
router.get('/:id/stats', authorize('teacher', 'admin'), courseController.getCourseStats);

module.exports = router;

