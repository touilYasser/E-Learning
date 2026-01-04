const express = require('express');
const router = express.Router();
const forumController = require('../controllers/forumController');
const { protect, authorize } = require('../middleware/auth.middleware');

// Toutes les routes nécessitent une authentification
router.use(protect);

// Routes pour les posts
router.get('/', forumController.getAllPosts);
router.get('/course/:courseId', forumController.getPostsByCourse);
router.get('/posts/:id', forumController.getPostById);
router.post('/course/:courseId', forumController.createPost);
router.put('/posts/:id', forumController.updatePost);
router.delete('/posts/:id', forumController.deletePost);

// Routes pour les réponses
router.post('/posts/:id/reply', forumController.replyToPost);
router.put('/posts/:id/replies/:replyId', forumController.updateReply);
router.delete('/posts/:id/replies/:replyId', forumController.deleteReply);

// Routes pour les interactions
router.put('/posts/:id/like', forumController.likePost);
router.put('/posts/:id/replies/:replyId/like', forumController.likeReply);
router.put('/posts/:id/accept-reply/:replyId', authorize('teacher', 'admin'), forumController.acceptReply);
router.put('/posts/:id/pin', authorize('teacher', 'admin'), forumController.pinPost);
router.put('/posts/:id/close', authorize('teacher', 'admin'), forumController.closePost);

module.exports = router;

