const express = require('express');
const router = express.Router();
const certificateController = require('../controllers/certificateController');
const { protect, authorize } = require('../middleware/auth.middleware');

// Route publique pour la vérification
router.get('/verify/:certificateNumber', certificateController.verifyCertificate);

// Routes protégées
router.use(protect);

// Routes pour étudiants
router.post('/course/:courseId', authorize('student'), certificateController.generateCertificate);
router.get('/me', authorize('student'), certificateController.getMyCertificates);

module.exports = router;

