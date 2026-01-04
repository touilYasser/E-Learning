const express = require('express');
const router = express.Router();
const noteController = require('../controllers/noteController');
const { protect, authorize } = require('../middleware/auth.middleware');

// Toutes les routes nécessitent une authentification
router.use(protect);
router.use(authorize('student'));

router.post('/', noteController.createNote);
router.get('/', noteController.getMyNotes);
router.put('/:id', noteController.updateNote);
router.delete('/:id', noteController.deleteNote);

module.exports = router;

