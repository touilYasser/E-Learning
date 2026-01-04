// Vérifier que le service peut être chargé
let reportService;
try {
  reportService = require('../services/reportService');
} catch (error) {
  console.error('❌ Erreur lors du chargement de reportService:', error.message);
  // Créer un stub pour éviter les erreurs
  reportService = {
    generateGlobalReportPDF: async () => {
      throw new Error('Le service de rapports n\'a pas pu être chargé. Vérifiez les dépendances.');
    },
    generateStudentProgressReport: async () => {
      throw new Error('Le service de rapports n\'a pas pu être chargé. Vérifiez les dépendances.');
    }
  };
}

// @desc    Générer un rapport global (PDF ou Excel)
// @route   POST /api/reports/generate
// @access  Private/Admin
exports.generateGlobalReport = async (req, res) => {
  try {
    const { format = 'pdf' } = req.body; // 'pdf' ou 'excel'

    if (!['pdf', 'excel'].includes(format)) {
      return res.status(400).json({
        success: false,
        message: 'Format invalide. Utilisez "pdf" ou "excel"'
      });
    }

    const report = await reportService.generateGlobalReportPDF(format);

    res.json({
      success: true,
      message: 'Rapport généré avec succès',
      data: {
        filename: report.filename,
        url: report.url,
        downloadUrl: `${req.protocol}://${req.get('host')}${report.url}`
      }
    });
  } catch (error) {
    console.error('Erreur lors de la génération du rapport:', error);
    console.error('Stack:', error.stack);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la génération du rapport',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
      details: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
};

// @desc    Générer un rapport de progression pour un étudiant
// @route   POST /api/reports/student/:studentId
// @access  Private/Admin
exports.generateStudentProgressReport = async (req, res) => {
  try {
    const { studentId } = req.params;
    const { format = 'pdf' } = req.body;

    if (!['pdf', 'excel'].includes(format)) {
      return res.status(400).json({
        success: false,
        message: 'Format invalide. Utilisez "pdf" ou "excel"'
      });
    }

    const report = await reportService.generateStudentProgressReport(studentId, format);

    res.json({
      success: true,
      message: 'Rapport de progression généré avec succès',
      data: {
        filename: report.filename,
        url: report.url,
        downloadUrl: `${req.protocol}://${req.get('host')}${report.url}`
      }
    });
  } catch (error) {
    console.error('Erreur lors de la génération du rapport de progression:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Erreur lors de la génération du rapport',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

