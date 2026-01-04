const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { protect, authorize } = require('../middleware/auth.middleware');

// Toutes les routes nécessitent une authentification
router.use(protect);

// Routes pour tous les utilisateurs authentifiés
router.get('/me', userController.getMe);
router.put('/me', userController.updateMe);
router.put('/me/avatar', userController.updateAvatar);
router.get('/me/courses', userController.getMyCourses);

// Routes admin uniquement
router.get('/', authorize('admin'), userController.getAllUsers);
router.get('/:id', authorize('admin'), userController.getUserById);
router.put('/:id', authorize('admin'), userController.updateUser);
router.delete('/:id', authorize('admin'), userController.deleteUser);
router.put('/:id/activate', authorize('admin'), userController.activateUser);
router.put('/:id/deactivate', authorize('admin'), userController.deactivateUser);

// Routes pour étudiants
router.get('/students', authorize('admin', 'teacher'), userController.getAllStudents);
router.get('/students/:id', authorize('admin', 'teacher'), userController.getStudentById);

// Routes pour enseignants
router.get('/teachers', userController.getAllTeachers);
router.get('/teachers/:id', userController.getTeacherById);

module.exports = router;

