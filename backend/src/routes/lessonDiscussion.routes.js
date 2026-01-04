const express = require('express');
const router = express.Router();
const lessonDiscussionController = require('../controllers/lessonDiscussionController');
const { protect } = require('../middleware/auth.middleware');

// Toutes les routes nécessitent une authentification
router.use(protect);

router.get('/lesson/:courseId/:moduleId/:lessonId', lessonDiscussionController.getLessonDiscussions);
router.post('/', lessonDiscussionController.createDiscussion);
router.post('/:id/replies', lessonDiscussionController.addReply);
router.put('/:id/replies/:replyId/best', lessonDiscussionController.markBestAnswer);
router.post('/:id/vote', lessonDiscussionController.vote);

module.exports = router;

