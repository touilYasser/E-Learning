const express = require('express');
const router = express.Router();
const specializationController = require('../controllers/specializationController');
const { protect, authorize } = require('../middleware/auth.middleware');

// Toutes les routes nécessitent une authentification
router.use(protect);

// Routes publiques (authentifiées)
router.get('/', specializationController.getAllSpecializations);
router.get('/:id', specializationController.getSpecializationById);

// Routes pour étudiants
router.post('/:id/enroll', authorize('student'), specializationController.enrollInSpecialization);

// Routes pour enseignants et admins
router.post('/', authorize('teacher', 'admin'), specializationController.createSpecialization);

module.exports = router;

