const teacherAnalyticsService = require('../services/teacherAnalyticsService');
const progressService = require('../services/progressService');
const { authorize } = require('../middleware/auth.middleware');

// @desc    Obtenir les analytics d'un cours
// @route   GET /api/analytics/course/:courseId
// @access  Private/Teacher/Admin
exports.getCourseAnalytics = async (req, res) => {
  try {
    const { courseId } = req.params;
    const analytics = await teacherAnalyticsService.getCourseAnalytics(
      courseId,
      req.user.id
    );

    res.json({
      success: true,
      data: analytics
    });
  } catch (error) {
    console.error('Erreur lors de la récupération des analytics:', error);
    res.status(error.message.includes('unauthorized') ? 403 : 500).json({
      success: false,
      message: error.message || 'Erreur lors de la récupération des analytics'
    });
  }
};

// @desc    Obtenir les analytics globaux d'un enseignant
// @route   GET /api/analytics/teacher
// @access  Private/Teacher/Admin
exports.getTeacherAnalytics = async (req, res) => {
  try {
    const analytics = await teacherAnalyticsService.getTeacherAnalytics(req.user.id);

    res.json({
      success: true,
      data: analytics
    });
  } catch (error) {
    console.error('Erreur lors de la récupération des analytics enseignant:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des analytics'
    });
  }
};

// @desc    Obtenir la progression d'un étudiant (Admin)
// @route   GET /api/analytics/student/:studentId/progress
// @access  Private/Admin
exports.getStudentProgress = async (req, res) => {
  try {
    const { studentId } = req.params;
    
    // Vérifier que l'utilisateur est admin
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Accès refusé. Seuls les administrateurs peuvent voir la progression des étudiants.'
      });
    }

    const progress = await progressService.getStudentOverallProgress(studentId);

    res.json({
      success: true,
      data: progress
    });
  } catch (error) {
    console.error('Erreur lors de la récupération de la progression:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération de la progression'
    });
  }
};
