const dataLinkService = require('../services/dataLinkService');

// @desc    Synchroniser un utilisateur
// @route   POST /api/sync/user/:userId
// @access  Private/Admin
exports.syncUser = async (req, res) => {
  try {
    const result = await dataLinkService.linkUser(req.params.userId);
    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Synchroniser un cours
// @route   POST /api/sync/course/:courseId
// @access  Private/Admin
exports.syncCourse = async (req, res) => {
  try {
    const result = await dataLinkService.linkCourse(req.params.courseId);
    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Synchroniser une inscription
// @route   POST /api/sync/enrollment/:enrollmentId
// @access  Private/Admin
exports.syncEnrollment = async (req, res) => {
  try {
    const result = await dataLinkService.linkEnrollment(req.params.enrollmentId);
    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Synchroniser une note
// @route   POST /api/sync/grade/:gradeId
// @access  Private/Admin
exports.syncGrade = async (req, res) => {
  try {
    const result = await dataLinkService.linkGrade(req.params.gradeId);
    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Synchroniser un examen
// @route   POST /api/sync/exam/:examId
// @access  Private/Admin
exports.syncExam = async (req, res) => {
  try {
    const result = await dataLinkService.linkExam(req.params.examId);
    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Synchroniser toutes les données
// @route   POST /api/sync/all
// @access  Private/Admin
exports.syncAll = async (req, res) => {
  try {
    const result = await dataLinkService.syncAllData();
    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

