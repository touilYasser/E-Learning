const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/paymentController');
const { protect, authorize } = require('../middleware/auth.middleware');

// Toutes les routes nécessitent une authentification
router.use(protect);

// Routes pour étudiants
router.get('/me', authorize('student'), paymentController.getMyPayments);
router.get('/me/:id', authorize('student'), paymentController.getMyPaymentById);
router.post('/course/:courseId', authorize('student'), paymentController.createPayment);
router.post('/:id/verify', authorize('student'), paymentController.verifyPayment);

// Routes pour admin
router.get('/', authorize('admin'), paymentController.getAllPayments);
router.get('/statistics', authorize('admin'), paymentController.getStatistics);
router.get('/:id', authorize('admin'), paymentController.getPaymentById);
router.put('/:id/status', authorize('admin'), paymentController.updatePaymentStatus);
router.post('/:id/refund', authorize('admin'), paymentController.refundPayment);

module.exports = router;

