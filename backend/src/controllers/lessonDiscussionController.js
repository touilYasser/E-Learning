const LessonDiscussion = require('../models/LessonDiscussion');

// @desc    Obtenir les discussions d'une leçon
// @route   GET /api/discussions/lesson/:courseId/:moduleId/:lessonId
// @access  Private
exports.getLessonDiscussions = async (req, res) => {
  try {
    const { courseId, moduleId, lessonId } = req.params;
    const { type, limit, page } = req.query;
    
    const query = { courseId, lessonId };
    if (moduleId) query.moduleId = moduleId;
    if (type) query.type = type;
    
    const limitNum = parseInt(limit) || 20;
    const pageNum = parseInt(page) || 1;
    const skip = (pageNum - 1) * limitNum;
    
    // Trier : épinglés en premier, puis par date
    const discussions = await LessonDiscussion.find(query)
      .sort({ isPinned: -1, createdAt: -1 })
      .limit(limitNum)
      .skip(skip)
      .lean();
    
    const total = await LessonDiscussion.countDocuments(query);
    
    res.json({
      success: true,
      count: discussions.length,
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum),
      data: { discussions }
    });
  } catch (error) {
    console.error('Erreur lors de la récupération des discussions:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des discussions'
    });
  }
};

// @desc    Créer une discussion
// @route   POST /api/discussions
// @access  Private
exports.createDiscussion = async (req, res) => {
  try {
    const { courseId, moduleId, lessonId, title, content, type, tags } = req.body;
    const authorId = req.user.id.toString();
    
    if (!courseId || !lessonId || !title || !content) {
      return res.status(400).json({
        success: false,
        message: 'Tous les champs requis doivent être remplis'
      });
    }
    
    const discussion = await LessonDiscussion.create({
      courseId,
      moduleId,
      lessonId,
      authorId,
      title,
      content,
      type: type || 'question',
      tags: tags || []
    });
    
    res.status(201).json({
      success: true,
      message: 'Discussion créée avec succès',
      data: { discussion }
    });
  } catch (error) {
    console.error('Erreur lors de la création de la discussion:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la création de la discussion'
    });
  }
};

// @desc    Ajouter une réponse
// @route   POST /api/discussions/:id/replies
// @access  Private
exports.addReply = async (req, res) => {
  try {
    const { id } = req.params;
    const { content } = req.body;
    const authorId = req.user.id.toString();
    
    if (!content) {
      return res.status(400).json({
        success: false,
        message: 'Le contenu de la réponse est requis'
      });
    }
    
    const discussion = await LessonDiscussion.findById(id);
    if (!discussion) {
      return res.status(404).json({
        success: false,
        message: 'Discussion non trouvée'
      });
    }
    
    discussion.replies.push({
      authorId,
      content
    });
    
    await discussion.save();
    
    res.status(201).json({
      success: true,
      message: 'Réponse ajoutée avec succès',
      data: {
        reply: discussion.replies[discussion.replies.length - 1]
      }
    });
  } catch (error) {
    console.error('Erreur lors de l\'ajout de la réponse:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l\'ajout de la réponse'
    });
  }
};

// @desc    Marquer une réponse comme meilleure réponse
// @route   PUT /api/discussions/:id/replies/:replyId/best
// @access  Private
exports.markBestAnswer = async (req, res) => {
  try {
    const { id, replyId } = req.params;
    const userId = req.user.id.toString();
    
    const discussion = await LessonDiscussion.findById(id);
    if (!discussion) {
      return res.status(404).json({
        success: false,
        message: 'Discussion non trouvée'
      });
    }
    
    // Vérifier que l'utilisateur est l'auteur de la discussion
    if (discussion.authorId !== userId && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Vous n\'avez pas la permission de marquer une réponse comme meilleure'
      });
    }
    
    // Réinitialiser toutes les meilleures réponses
    discussion.replies.forEach(reply => {
      reply.isBestAnswer = false;
    });
    
    // Marquer la réponse sélectionnée
    const reply = discussion.replies.id(replyId);
    if (!reply) {
      return res.status(404).json({
        success: false,
        message: 'Réponse non trouvée'
      });
    }
    
    reply.isBestAnswer = true;
    discussion.isResolved = true;
    
    await discussion.save();
    
    res.json({
      success: true,
      message: 'Meilleure réponse marquée avec succès',
      data: { discussion }
    });
  } catch (error) {
    console.error('Erreur lors du marquage de la meilleure réponse:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors du marquage de la meilleure réponse'
    });
  }
};

// @desc    Voter pour une discussion ou une réponse
// @route   POST /api/discussions/:id/vote
// @access  Private
exports.vote = async (req, res) => {
  try {
    const { id } = req.params;
    const { voteType, replyId } = req.body; // voteType: 'up' ou 'down'
    const userId = req.user.id.toString();
    
    const discussion = await LessonDiscussion.findById(id);
    if (!discussion) {
      return res.status(404).json({
        success: false,
        message: 'Discussion non trouvée'
      });
    }
    
    if (replyId) {
      // Voter pour une réponse
      const reply = discussion.replies.id(replyId);
      if (!reply) {
        return res.status(404).json({
          success: false,
          message: 'Réponse non trouvée'
        });
      }
      
      // Retirer le vote existant
      reply.upvotes = reply.upvotes.filter(v => v.userId !== userId);
      reply.downvotes = reply.downvotes.filter(v => v.userId !== userId);
      
      // Ajouter le nouveau vote
      if (voteType === 'up') {
        reply.upvotes.push({ userId });
      } else if (voteType === 'down') {
        reply.downvotes.push({ userId });
      }
    } else {
      // Voter pour la discussion
      discussion.upvotes = discussion.upvotes.filter(v => v.userId !== userId);
      
      if (voteType === 'up') {
        discussion.upvotes.push({ userId });
      }
    }
    
    await discussion.save();
    
    res.json({
      success: true,
      message: 'Vote enregistré avec succès',
      data: { discussion }
    });
  } catch (error) {
    console.error('Erreur lors du vote:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors du vote'
    });
  }
};

