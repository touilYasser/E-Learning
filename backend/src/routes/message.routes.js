const express = require('express');
const router = express.Router();
const messageController = require('../controllers/messageController');
const { protect } = require('../middleware/auth.middleware');

// Toutes les routes nécessitent une authentification
router.use(protect);

// Routes pour les conversations
router.get('/conversations', messageController.getMyConversations);
router.post('/conversations', messageController.createConversation);
router.get('/conversations/:conversationId', messageController.getConversationById);
router.delete('/conversations/:conversationId', messageController.deleteConversation);

// Routes pour les messages
router.get('/conversations/:conversationId/messages', messageController.getMessages);
router.post('/conversations/:conversationId/messages', messageController.sendMessage);
router.put('/messages/:messageId/read', messageController.markAsRead);
router.put('/messages/:messageId', messageController.updateMessage);
router.delete('/messages/:messageId', messageController.deleteMessage);

module.exports = router;

