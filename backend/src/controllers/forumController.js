const ForumPost = require('../models/ForumPost');
const Course = require('../models/Course');

// @desc    Obtenir tous les posts du forum
// @route   GET /api/forum
// @access  Private
exports.getAllPosts = async (req, res) => {
  try {
    const { limit, page, tags } = req.query;
    
    const query = {};
    if (tags) {
      query.tags = { $in: Array.isArray(tags) ? tags : [tags] };
    }
    
    const limitNum = parseInt(limit) || 20;
    const pageNum = parseInt(page) || 1;
    const skip = (pageNum - 1) * limitNum;
    
    // Trier : posts épinglés en premier, puis par date
    const posts = await ForumPost.find(query)
      .populate('courseId', 'title')
      .sort({ isPinned: -1, createdAt: -1 })
      .limit(limitNum)
      .skip(skip);
    
    // Enrichir avec les noms d'auteurs depuis PostgreSQL
    const enrichedPosts = await Promise.all(posts.map(async (post) => {
      const postObj = post.toObject();
      try {
        const { User } = require('../models/postgres/User');
        const author = await User.findById(post.authorId);
        if (author) {
          postObj.authorName = `${author.first_name} ${author.last_name}`;
        }
      } catch (err) {
        // Ignorer les erreurs de récupération d'auteur
      }
      return postObj;
    }));
    
    const total = await ForumPost.countDocuments(query);
    
    res.json({
      success: true,
      count: enrichedPosts.length,
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum),
      data: {
        posts: enrichedPosts
      }
    });
  } catch (error) {
    console.error('Erreur lors de la récupération des posts:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des posts'
    });
  }
};

// @desc    Obtenir les posts d'un cours
// @route   GET /api/forum/course/:courseId
// @access  Private
exports.getPostsByCourse = async (req, res) => {
  try {
    const { limit, page, tags } = req.query;
    
    const query = { courseId: req.params.courseId };
    if (tags) {
      query.tags = { $in: Array.isArray(tags) ? tags : [tags] };
    }
    
    const limitNum = parseInt(limit) || 20;
    const pageNum = parseInt(page) || 1;
    const skip = (pageNum - 1) * limitNum;
    
    // Trier : posts épinglés en premier, puis par date
    const posts = await ForumPost.find(query)
      .populate('courseId', 'title')
      .sort({ isPinned: -1, createdAt: -1 })
      .limit(limitNum)
      .skip(skip);
    
    // Enrichir avec les noms d'auteurs depuis PostgreSQL
    const enrichedPosts = await Promise.all(posts.map(async (post) => {
      const postObj = post.toObject();
      try {
        const { User } = require('../models/postgres/User');
        const author = await User.findById(post.authorId);
        if (author) {
          postObj.authorName = `${author.first_name} ${author.last_name}`;
        }
      } catch (err) {
        // Ignorer les erreurs de récupération d'auteur
      }
      return postObj;
    }));
    
    const total = await ForumPost.countDocuments(query);
    
    res.json({
      success: true,
      count: enrichedPosts.length,
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum),
      data: {
        posts: enrichedPosts
      }
    });
  } catch (error) {
    console.error('Erreur lors de la récupération des posts:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des posts'
    });
  }
};

// @desc    Obtenir un post par ID
// @route   GET /api/forum/posts/:id
// @access  Private
exports.getPostById = async (req, res) => {
  try {
    const post = await ForumPost.findById(req.params.id);
    
    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post non trouvé'
      });
    }
    
    // Incrémenter le nombre de vues
    post.views = (post.views || 0) + 1;
    await post.save();
    
    res.json({
      success: true,
      data: {
        post
      }
    });
  } catch (error) {
    console.error('Erreur lors de la récupération du post:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération du post'
    });
  }
};

// @desc    Créer un post
// @route   POST /api/forum/course/:courseId
// @access  Private
exports.createPost = async (req, res) => {
  try {
    const { title, content, tags } = req.body;
    
    if (!title || !content) {
      return res.status(400).json({
        success: false,
        message: 'Titre et contenu sont requis'
      });
    }
    
    // Vérifier que le cours existe
    const course = await Course.findById(req.params.courseId);
    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Cours non trouvé'
      });
    }
    
    const postData = {
      courseId: req.params.courseId,
      authorId: req.user.id.toString(),
      title,
      content,
      tags: tags || [],
      views: 0,
      likes: [],
      replies: [],
      isPinned: false,
      isClosed: false
    };
    
    const post = await ForumPost.create(postData);
    
    res.status(201).json({
      success: true,
      message: 'Post créé avec succès',
      data: {
        post
      }
    });
  } catch (error) {
    console.error('Erreur lors de la création du post:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la création du post',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Mettre à jour un post
// @route   PUT /api/forum/posts/:id
// @access  Private
exports.updatePost = async (req, res) => {
  try {
    const { title, content, tags } = req.body;
    
    const post = await ForumPost.findById(req.params.id);
    
    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post non trouvé'
      });
    }
    
    // Vérifier que l'utilisateur est l'auteur
    if (post.authorId !== req.user.id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Vous ne pouvez modifier que vos propres posts'
      });
    }
    
    const updateData = {};
    if (title !== undefined) updateData.title = title;
    if (content !== undefined) updateData.content = content;
    if (tags !== undefined) updateData.tags = tags;
    
    const updatedPost = await ForumPost.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    );
    
    res.json({
      success: true,
      message: 'Post mis à jour avec succès',
      data: {
        post: updatedPost
      }
    });
  } catch (error) {
    console.error('Erreur lors de la mise à jour du post:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour du post'
    });
  }
};

// @desc    Supprimer un post
// @route   DELETE /api/forum/posts/:id
// @access  Private
exports.deletePost = async (req, res) => {
  try {
    const post = await ForumPost.findById(req.params.id);
    
    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post non trouvé'
      });
    }
    
    // Vérifier que l'utilisateur est l'auteur ou admin
    if (post.authorId !== req.user.id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Vous ne pouvez supprimer que vos propres posts'
      });
    }
    
    await ForumPost.findByIdAndDelete(req.params.id);
    
    res.json({
      success: true,
      message: 'Post supprimé avec succès'
    });
  } catch (error) {
    console.error('Erreur lors de la suppression du post:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression du post'
    });
  }
};

// @desc    Répondre à un post
// @route   POST /api/forum/posts/:id/reply
// @access  Private
exports.replyToPost = async (req, res) => {
  try {
    const { content } = req.body;
    
    if (!content) {
      return res.status(400).json({
        success: false,
        message: 'Le contenu de la réponse est requis'
      });
    }
    
    const post = await ForumPost.findById(req.params.id);
    
    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post non trouvé'
      });
    }
    
    if (post.isClosed) {
      return res.status(403).json({
        success: false,
        message: 'Ce post est fermé'
      });
    }
    
    const reply = {
      _id: new require('mongoose').Types.ObjectId(),
      authorId: req.user.id.toString(),
      content,
      likes: [],
      isAccepted: false,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    post.replies.push(reply);
    await post.save();
    
    res.status(201).json({
      success: true,
      message: 'Réponse ajoutée avec succès',
      data: {
        reply
      }
    });
  } catch (error) {
    console.error('Erreur lors de l\'ajout de la réponse:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l\'ajout de la réponse',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Mettre à jour une réponse
// @route   PUT /api/forum/posts/:id/replies/:replyId
// @access  Private
exports.updateReply = async (req, res) => {
  try {
    const { content } = req.body;
    
    const post = await ForumPost.findById(req.params.id);
    
    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post non trouvé'
      });
    }
    
    const reply = post.replies.id(req.params.replyId);
    if (!reply) {
      return res.status(404).json({
        success: false,
        message: 'Réponse non trouvée'
      });
    }
    
    // Vérifier que l'utilisateur est l'auteur
    if (reply.authorId !== req.user.id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Vous ne pouvez modifier que vos propres réponses'
      });
    }
    
    reply.content = content;
    reply.updatedAt = new Date();
    await post.save();
    
    res.json({
      success: true,
      message: 'Réponse mise à jour avec succès',
      data: {
        reply
      }
    });
  } catch (error) {
    console.error('Erreur lors de la mise à jour de la réponse:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour de la réponse'
    });
  }
};

// @desc    Supprimer une réponse
// @route   DELETE /api/forum/posts/:id/replies/:replyId
// @access  Private
exports.deleteReply = async (req, res) => {
  try {
    const post = await ForumPost.findById(req.params.id);
    
    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post non trouvé'
      });
    }
    
    const reply = post.replies.id(req.params.replyId);
    if (!reply) {
      return res.status(404).json({
        success: false,
        message: 'Réponse non trouvée'
      });
    }
    
    // Vérifier que l'utilisateur est l'auteur ou admin
    if (reply.authorId !== req.user.id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Vous ne pouvez supprimer que vos propres réponses'
      });
    }
    
    post.replies.pull(req.params.replyId);
    await post.save();
    
    res.json({
      success: true,
      message: 'Réponse supprimée avec succès'
    });
  } catch (error) {
    console.error('Erreur lors de la suppression de la réponse:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression de la réponse'
    });
  }
};

// @desc    Liker un post
// @route   PUT /api/forum/posts/:id/like
// @access  Private
exports.likePost = async (req, res) => {
  try {
    const post = await ForumPost.findById(req.params.id);
    
    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post non trouvé'
      });
    }
    
    const userId = req.user.id.toString();
    const likeIndex = post.likes.indexOf(userId);
    
    if (likeIndex > -1) {
      // Retirer le like
      post.likes.splice(likeIndex, 1);
    } else {
      // Ajouter le like
      post.likes.push(userId);
    }
    
    await post.save();
    
    res.json({
      success: true,
      message: likeIndex > -1 ? 'Like retiré' : 'Post liké',
      data: {
        likes: post.likes.length,
        isLiked: likeIndex === -1
      }
    });
  } catch (error) {
    console.error('Erreur lors du like:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors du like'
    });
  }
};

// @desc    Liker une réponse
// @route   PUT /api/forum/posts/:id/replies/:replyId/like
// @access  Private
exports.likeReply = async (req, res) => {
  try {
    const post = await ForumPost.findById(req.params.id);
    
    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post non trouvé'
      });
    }
    
    const reply = post.replies.id(req.params.replyId);
    if (!reply) {
      return res.status(404).json({
        success: false,
        message: 'Réponse non trouvée'
      });
    }
    
    const userId = req.user.id.toString();
    const likeIndex = reply.likes.indexOf(userId);
    
    if (likeIndex > -1) {
      reply.likes.splice(likeIndex, 1);
    } else {
      reply.likes.push(userId);
    }
    
    await post.save();
    
    res.json({
      success: true,
      message: likeIndex > -1 ? 'Like retiré' : 'Réponse likée',
      data: {
        likes: reply.likes.length,
        isLiked: likeIndex === -1
      }
    });
  } catch (error) {
    console.error('Erreur lors du like:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors du like'
    });
  }
};

// @desc    Accepter une réponse (Teacher/Admin)
// @route   PUT /api/forum/posts/:id/accept-reply/:replyId
// @access  Private/Teacher/Admin
exports.acceptReply = async (req, res) => {
  try {
    const post = await ForumPost.findById(req.params.id);
    
    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post non trouvé'
      });
    }
    
    const reply = post.replies.id(req.params.replyId);
    if (!reply) {
      return res.status(404).json({
        success: false,
        message: 'Réponse non trouvée'
      });
    }
    
    // Vérifier que l'utilisateur est l'auteur du post ou admin
    if (post.authorId !== req.user.id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Seul l\'auteur du post peut accepter une réponse'
      });
    }
    
    // Désaccepter toutes les autres réponses
    post.replies.forEach(r => {
      r.isAccepted = r._id.toString() === req.params.replyId;
    });
    
    await post.save();
    
    res.json({
      success: true,
      message: 'Réponse acceptée avec succès',
      data: {
        reply
      }
    });
  } catch (error) {
    console.error('Erreur lors de l\'acceptation de la réponse:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l\'acceptation de la réponse'
    });
  }
};

// @desc    Épingler un post
// @route   PUT /api/forum/posts/:id/pin
// @access  Private/Teacher/Admin
exports.pinPost = async (req, res) => {
  try {
    const post = await ForumPost.findByIdAndUpdate(
      req.params.id,
      { isPinned: true },
      { new: true }
    );
    
    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post non trouvé'
      });
    }
    
    res.json({
      success: true,
      message: 'Post épinglé avec succès',
      data: {
        post
      }
    });
  } catch (error) {
    console.error('Erreur lors de l\'épinglage:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l\'épinglage du post'
    });
  }
};

// @desc    Fermer un post
// @route   PUT /api/forum/posts/:id/close
// @access  Private/Teacher/Admin
exports.closePost = async (req, res) => {
  try {
    const post = await ForumPost.findByIdAndUpdate(
      req.params.id,
      { isClosed: true },
      { new: true }
    );
    
    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post non trouvé'
      });
    }
    
    res.json({
      success: true,
      message: 'Post fermé avec succès',
      data: {
        post
      }
    });
  } catch (error) {
    console.error('Erreur lors de la fermeture:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la fermeture du post'
    });
  }
};

