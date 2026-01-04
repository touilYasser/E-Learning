const Course = require('../models/Course');
const Exam = require('../models/Exam');
const ForumPost = require('../models/ForumPost');

/**
 * Service de recherche avancée avec MongoDB text search
 */
class SearchService {
  /**
   * Rechercher des cours
   */
  async searchCourses(query, filters = {}) {
    const { category, level, minPrice, maxPrice, sortBy = 'relevance' } = filters;
    
    // Construire la requête de recherche
    const searchQuery = {
      $and: [
        {
          $or: [
            { title: { $regex: query, $options: 'i' } },
            { description: { $regex: query, $options: 'i' } },
            { tags: { $in: [new RegExp(query, 'i')] } }
          ]
        },
        { isPublished: true }
      ]
    };

    // Ajouter filtres
    if (category) {
      searchQuery.$and.push({ category });
    }
    if (level) {
      searchQuery.$and.push({ level });
    }
    if (minPrice !== undefined || maxPrice !== undefined) {
      const priceQuery = {};
      if (minPrice !== undefined) priceQuery.$gte = minPrice;
      if (maxPrice !== undefined) priceQuery.$lte = maxPrice;
      searchQuery.$and.push({ price: priceQuery });
    }

    // Options de tri
    let sortOptions = {};
    switch (sortBy) {
      case 'relevance':
        // Tri par pertinence (score de recherche)
        sortOptions = { score: { $meta: 'textScore' } };
        break;
      case 'newest':
        sortOptions = { createdAt: -1 };
        break;
      case 'oldest':
        sortOptions = { createdAt: 1 };
        break;
      case 'popular':
        sortOptions = { 'stats.totalEnrollments': -1 };
        break;
      case 'rating':
        sortOptions = { 'stats.averageRating': -1 };
        break;
      default:
        sortOptions = { createdAt: -1 };
    }

    const courses = await Course.find(searchQuery)
      .sort(sortOptions)
      .limit(20)
      .select('title description category level price stats thumbnail slug');

    return courses;
  }

  /**
   * Rechercher des examens
   */
  async searchExams(query, filters = {}) {
    const { courseId, isPublished } = filters;
    
    const searchQuery = {
      $and: [
        {
          $or: [
            { title: { $regex: query, $options: 'i' } },
            { description: { $regex: query, $options: 'i' } }
          ]
        }
      ]
    };

    if (courseId) {
      searchQuery.$and.push({ courseId });
    }
    if (isPublished !== undefined) {
      searchQuery.$and.push({ isPublished });
    }

    const exams = await Exam.find(searchQuery)
      .sort({ createdAt: -1 })
      .limit(20)
      .select('title description courseId startDate endDate duration isPublished');

    return exams;
  }

  /**
   * Rechercher dans le forum
   */
  async searchForum(query, filters = {}) {
    const { courseId, authorId, sortBy = 'recent' } = filters;
    
    const searchQuery = {
      $and: [
        {
          $or: [
            { title: { $regex: query, $options: 'i' } },
            { content: { $regex: query, $options: 'i' } }
          ]
        }
      ]
    };

    if (courseId) {
      searchQuery.$and.push({ courseId });
    }
    if (authorId) {
      searchQuery.$and.push({ authorId });
    }

    let sortOptions = {};
    switch (sortBy) {
      case 'recent':
        sortOptions = { createdAt: -1 };
        break;
      case 'popular':
        sortOptions = { 'stats.likes': -1 };
        break;
      case 'replies':
        sortOptions = { 'stats.replyCount': -1 };
        break;
      default:
        sortOptions = { createdAt: -1 };
    }

    const posts = await ForumPost.find(searchQuery)
      .sort(sortOptions)
      .limit(20)
      .select('title content courseId authorId stats createdAt');

    return posts;
  }

  /**
   * Recherche globale
   */
  async globalSearch(query, filters = {}) {
    const { type = 'all', limit = 10 } = filters;
    
    const results = {
      courses: [],
      exams: [],
      forumPosts: []
    };

    if (type === 'all' || type === 'courses') {
      results.courses = await this.searchCourses(query, { limit });
    }

    if (type === 'all' || type === 'exams') {
      results.exams = await this.searchExams(query, { limit });
    }

    if (type === 'all' || type === 'forum') {
      results.forumPosts = await this.searchForum(query, { limit });
    }

    return results;
  }
}

module.exports = new SearchService();

