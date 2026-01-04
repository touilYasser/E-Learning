const express = require('express');
const router = express.Router();

// Vérifier que le contrôleur peut être chargé
let reportController;
try {
  reportController = require('../controllers/reportController');
} catch (error) {
  console.error('❌ Erreur lors du chargement de reportController:', error.message);
  // Exporter un router vide avec une route d'erreur
  router.post('/generate', (req, res) => {
    res.status(500).json({
      success: false,
      message: 'Le module de rapports n\'a pas pu être chargé. Vérifiez les dépendances (pdfkit, exceljs).',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  });
  module.exports = router;
  return;
}

const { protect, authorize } = require('../middleware/auth.middleware');

router.use(protect);

// Générer un rapport global (Admin)
router.post('/generate', authorize('admin'), reportController.generateGlobalReport);

// Générer un rapport de progression pour un étudiant (Admin)
router.post('/student/:studentId', authorize('admin'), reportController.generateStudentProgressReport);

module.exports = router;

