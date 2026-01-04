const express = require('express');
const router = express.Router();
const searchService = require('../services/searchService');
const { protect } = require('../middleware/auth.middleware');
const { searchLimiter } = require('../middleware/rateLimit.middleware');

// @route   GET /api/search
// @desc    Recherche globale
// @access  Private
router.get('/', searchLimiter, protect, async (req, res) => {
  try {
    const { q, type, limit } = req.query;
    
    if (!q || q.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Query de recherche requise'
      });
    }

    const results = await searchService.globalSearch(q, { type, limit: parseInt(limit) || 10 });
    
    res.json({
      success: true,
      data: results
    });
  } catch (error) {
    console.error('Erreur recherche globale:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la recherche'
    });
  }
});

// @route   GET /api/search/courses
// @desc    Rechercher des cours
// @access  Public
router.get('/courses', searchLimiter, async (req, res) => {
  try {
    const { q, category, level, minPrice, maxPrice, sortBy } = req.query;
    
    if (!q) {
      return res.status(400).json({
        success: false,
        message: 'Query de recherche requise'
      });
    }

    const courses = await searchService.searchCourses(q, {
      category,
      level,
      minPrice: minPrice ? parseFloat(minPrice) : undefined,
      maxPrice: maxPrice ? parseFloat(maxPrice) : undefined,
      sortBy
    });
    
    res.json({
      success: true,
      count: courses.length,
      data: { courses }
    });
  } catch (error) {
    console.error('Erreur recherche cours:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la recherche de cours'
    });
  }
});

// @route   GET /api/search/exams
// @desc    Rechercher des examens
// @access  Private
router.get('/exams', protect, async (req, res) => {
  try {
    const { q, courseId, isPublished } = req.query;
    
    if (!q) {
      return res.status(400).json({
        success: false,
        message: 'Query de recherche requise'
      });
    }

    const exams = await searchService.searchExams(q, {
      courseId,
      isPublished: isPublished === 'true'
    });
    
    res.json({
      success: true,
      count: exams.length,
      data: { exams }
    });
  } catch (error) {
    console.error('Erreur recherche examens:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la recherche d\'examens'
    });
  }
});

// @route   GET /api/search/forum
// @desc    Rechercher dans le forum
// @access  Private
router.get('/forum', protect, async (req, res) => {
  try {
    const { q, courseId, authorId, sortBy } = req.query;
    
    if (!q) {
      return res.status(400).json({
        success: false,
        message: 'Query de recherche requise'
      });
    }

    const posts = await searchService.searchForum(q, {
      courseId,
      authorId,
      sortBy
    });
    
    res.json({
      success: true,
      count: posts.length,
      data: { posts }
    });
  } catch (error) {
    console.error('Erreur recherche forum:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la recherche dans le forum'
    });
  }
});

module.exports = router;

