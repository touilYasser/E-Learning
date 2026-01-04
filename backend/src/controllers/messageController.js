const Conversation = require('../models/Conversation');
const Message = require('../models/Message');

// @desc    Obtenir mes conversations
// @route   GET /api/messages/conversations
// @access  Private
exports.getMyConversations = async (req, res) => {
  try {
    const conversations = await Conversation.find({
      participants: req.user.id.toString()
    })
    .sort({ updatedAt: -1 })
    .populate('lastMessage.senderId', 'first_name last_name avatar_url');
    
    res.json({
      success: true,
      count: conversations.length,
      data: {
        conversations
      }
    });
  } catch (error) {
    console.error('Erreur lors de la récupération des conversations:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des conversations'
    });
  }
};

// @desc    Créer une conversation
// @route   POST /api/messages/conversations
// @access  Private
exports.createConversation = async (req, res) => {
  try {
    const { participants, type, groupName, groupAvatar } = req.body;
    
    if (!participants || !Array.isArray(participants) || participants.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Au moins un participant est requis'
      });
    }
    
    // Ajouter l'utilisateur actuel aux participants
    const allParticipants = [...new Set([req.user.id.toString(), ...participants])];
    
    // Vérifier si une conversation existe déjà (pour les conversations directes)
    if (type === 'direct' && allParticipants.length === 2) {
      const existing = await Conversation.findOne({
        type: 'direct',
        participants: { $all: allParticipants, $size: allParticipants.length }
      });
      
      if (existing) {
        return res.json({
          success: true,
          message: 'Conversation existante',
          data: {
            conversation: existing
          }
        });
      }
    }
    
    const conversationData = {
      type: type || 'direct',
      participants: allParticipants,
      groupName,
      groupAvatar,
      adminId: type === 'group' ? req.user.id.toString() : undefined,
      lastMessage: null
    };
    
    const conversation = await Conversation.create(conversationData);
    
    res.status(201).json({
      success: true,
      message: 'Conversation créée avec succès',
      data: {
        conversation
      }
    });
  } catch (error) {
    console.error('Erreur lors de la création de la conversation:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la création de la conversation',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Obtenir une conversation par ID
// @route   GET /api/messages/conversations/:conversationId
// @access  Private
exports.getConversationById = async (req, res) => {
  try {
    const conversation = await Conversation.findById(req.params.conversationId);
    
    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: 'Conversation non trouvée'
      });
    }
    
    // Vérifier que l'utilisateur fait partie de la conversation
    if (!conversation.participants.includes(req.user.id.toString())) {
      return res.status(403).json({
        success: false,
        message: 'Accès non autorisé à cette conversation'
      });
    }
    
    res.json({
      success: true,
      data: {
        conversation
      }
    });
  } catch (error) {
    console.error('Erreur lors de la récupération de la conversation:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération de la conversation'
    });
  }
};

// @desc    Supprimer une conversation
// @route   DELETE /api/messages/conversations/:conversationId
// @access  Private
exports.deleteConversation = async (req, res) => {
  try {
    const conversation = await Conversation.findById(req.params.conversationId);
    
    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: 'Conversation non trouvée'
      });
    }
    
    // Vérifier les permissions (admin du groupe ou participant pour direct)
    if (conversation.type === 'group' && conversation.adminId !== req.user.id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Seul l\'administrateur peut supprimer cette conversation'
      });
    }
    
    // Supprimer les messages associés d'abord
    const Message = require('../models/Message');
    await Message.deleteMany({ conversationId: req.params.conversationId });
    
    // Puis supprimer la conversation
    await Conversation.findByIdAndDelete(req.params.conversationId);
    
    res.json({
      success: true,
      message: 'Conversation supprimée avec succès'
    });
  } catch (error) {
    console.error('Erreur lors de la suppression de la conversation:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression de la conversation'
    });
  }
};

// @desc    Obtenir les messages d'une conversation
// @route   GET /api/messages/conversations/:conversationId/messages
// @access  Private
exports.getMessages = async (req, res) => {
  try {
    const { limit, before } = req.query;
    
    // Vérifier que l'utilisateur fait partie de la conversation
    const conversation = await Conversation.findById(req.params.conversationId);
    if (!conversation || !conversation.participants.includes(req.user.id.toString())) {
      return res.status(403).json({
        success: false,
        message: 'Accès non autorisé à cette conversation'
      });
    }
    
    const query = { conversationId: req.params.conversationId };
    if (before) {
      query.createdAt = { $lt: new Date(before) };
    }
    
    const limitNum = parseInt(limit) || 50;
    
    const messages = await Message.find(query)
      .sort({ createdAt: -1 })
      .limit(limitNum)
      .populate('senderId', 'first_name last_name avatar_url')
      .sort({ createdAt: 1 }); // Inverser pour avoir les plus anciens en premier
    
    res.json({
      success: true,
      count: messages.length,
      data: {
        messages
      }
    });
  } catch (error) {
    console.error('Erreur lors de la récupération des messages:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des messages'
    });
  }
};

// @desc    Envoyer un message
// @route   POST /api/messages/conversations/:conversationId/messages
// @access  Private
exports.sendMessage = async (req, res) => {
  try {
    const { content, type, attachments } = req.body;
    
    if (!content && (!attachments || attachments.length === 0)) {
      return res.status(400).json({
        success: false,
        message: 'Le contenu ou les pièces jointes sont requis'
      });
    }
    
    // Vérifier que l'utilisateur fait partie de la conversation
    const conversation = await Conversation.findById(req.params.conversationId);
    if (!conversation || !conversation.participants.includes(req.user.id.toString())) {
      return res.status(403).json({
        success: false,
        message: 'Accès non autorisé à cette conversation'
      });
    }
    
    const messageData = {
      conversationId: req.params.conversationId,
      senderId: req.user.id.toString(),
      content,
      type: type || 'text',
      attachments: attachments || [],
      readBy: [{
        userId: req.user.id.toString(),
        readAt: new Date()
      }]
    };
    
    const message = await Message.create(messageData);
    
    // Mettre à jour le dernier message de la conversation
    await Conversation.findByIdAndUpdate(req.params.conversationId, {
      lastMessage: {
        content: content || 'Pièce jointe',
        senderId: req.user.id.toString(),
        sentAt: new Date()
      },
      updatedAt: new Date()
    });
    
    // Émettre un événement Socket.io pour les autres participants
    try {
      const app = require('../../server');
      const socketHandler = app.get('socketHandler');
      if (socketHandler && socketHandler.io) {
        // Envoyer à tous les participants de la conversation sauf l'expéditeur
        conversation.participants.forEach(participantId => {
          if (participantId !== req.user.id.toString()) {
            socketHandler.io.to(`user:${participantId}`).emit('newMessage', {
              conversationId: req.params.conversationId,
              message: {
                id: message._id,
                content: message.content,
                senderId: message.senderId,
                createdAt: message.createdAt
              }
            });
          }
        });
      }
    } catch (error) {
      console.warn('Socket.io not available for message:', error.message);
    }
    
    res.status(201).json({
      success: true,
      message: 'Message envoyé avec succès',
      data: {
        message: await Message.findById(message._id).populate('senderId', 'first_name last_name avatar_url')
      }
    });
  } catch (error) {
    console.error('Erreur lors de l\'envoi du message:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l\'envoi du message',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Marquer un message comme lu
// @route   PUT /api/messages/messages/:messageId/read
// @access  Private
exports.markAsRead = async (req, res) => {
  try {
    const message = await Message.findById(req.params.messageId);
    
    if (!message) {
      return res.status(404).json({
        success: false,
        message: 'Message non trouvé'
      });
    }
    
    // Vérifier que l'utilisateur fait partie de la conversation
    const conversation = await Conversation.findById(message.conversationId);
    if (!conversation || !conversation.participants.includes(req.user.id.toString())) {
      return res.status(403).json({
        success: false,
        message: 'Accès non autorisé'
      });
    }
    
    // Ajouter l'utilisateur à la liste des lecteurs s'il n'y est pas déjà
    const alreadyRead = message.readBy.some(
      reader => reader.userId === req.user.id.toString()
    );
    
    if (!alreadyRead) {
      message.readBy.push({
        userId: req.user.id.toString(),
        readAt: new Date()
      });
      await message.save();
    }
    
    res.json({
      success: true,
      message: 'Message marqué comme lu'
    });
  } catch (error) {
    console.error('Erreur lors du marquage du message:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors du marquage du message'
    });
  }
};

// @desc    Mettre à jour un message
// @route   PUT /api/messages/messages/:messageId
// @access  Private
exports.updateMessage = async (req, res) => {
  try {
    const { content } = req.body;
    
    const message = await Message.findById(req.params.messageId);
    
    if (!message) {
      return res.status(404).json({
        success: false,
        message: 'Message non trouvé'
      });
    }
    
    // Vérifier que l'utilisateur est l'expéditeur
    if (message.senderId.toString() !== req.user.id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Vous ne pouvez modifier que vos propres messages'
      });
    }
    
    message.content = content;
    message.isEdited = true;
    message.editedAt = new Date();
    await message.save();
    
    res.json({
      success: true,
      message: 'Message mis à jour avec succès',
      data: {
        message
      }
    });
  } catch (error) {
    console.error('Erreur lors de la mise à jour du message:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour du message'
    });
  }
};

// @desc    Supprimer un message
// @route   DELETE /api/messages/messages/:messageId
// @access  Private
exports.deleteMessage = async (req, res) => {
  try {
    const message = await Message.findById(req.params.messageId);
    
    if (!message) {
      return res.status(404).json({
        success: false,
        message: 'Message non trouvé'
      });
    }
    
    // Vérifier que l'utilisateur est l'expéditeur
    if (message.senderId.toString() !== req.user.id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Vous ne pouvez supprimer que vos propres messages'
      });
    }
    
    // Soft delete
    message.deletedAt = new Date();
    await message.save();
    
    res.json({
      success: true,
      message: 'Message supprimé avec succès'
    });
  } catch (error) {
    console.error('Erreur lors de la suppression du message:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression du message'
    });
  }
};

