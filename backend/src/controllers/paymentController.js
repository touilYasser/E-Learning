const Payment = require('../models/postgres/Payment');
const Enrollment = require('../models/postgres/Enrollment');
const Course = require('../models/Course');
const paymentService = require('../services/paymentService');

// @desc    Obtenir mes paiements
// @route   GET /api/payments/me
// @access  Private/Student
exports.getMyPayments = async (req, res) => {
  try {
    const { status, limit, page } = req.query;
    
    const filters = {};
    if (status) filters.statut = status;
    if (limit) filters.limit = parseInt(limit);
    
    const payments = await Payment.findByStudent(req.user.id, filters);
    
    res.json({
      success: true,
      count: payments.length,
      data: {
        payments
      }
    });
  } catch (error) {
    console.error('Erreur lors de la récupération des paiements:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des paiements'
    });
  }
};

// @desc    Obtenir un de mes paiements par ID
// @route   GET /api/payments/me/:id
// @access  Private/Student
exports.getMyPaymentById = async (req, res) => {
  try {
    const payment = await Payment.findById(req.params.id);
    
    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Paiement non trouvé'
      });
    }
    
    // Vérifier que le paiement appartient à l'utilisateur
    if (payment.id_etudiant !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Accès non autorisé'
      });
    }
    
    res.json({
      success: true,
      data: {
        payment
      }
    });
  } catch (error) {
    console.error('Erreur lors de la récupération du paiement:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération du paiement'
    });
  }
};

// @desc    Créer un paiement
// @route   POST /api/payments/course/:courseId
// @access  Private/Student
exports.createPayment = async (req, res) => {
  try {
    const { amount, currency, paymentMethod, metadata } = req.body;
    
    // Vérifier que le cours existe
    const course = await Course.findById(req.params.courseId);
    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Cours non trouvé'
      });
    }
    
    // Vérifier que l'étudiant n'est pas déjà inscrit
    const existingEnrollment = await Enrollment.findByStudentAndCourse(req.user.id, req.params.courseId);
    if (existingEnrollment) {
      return res.status(400).json({
        success: false,
        message: 'Vous êtes déjà inscrit à ce cours'
      });
    }
    
    // Utiliser le service de paiement
    const result = await paymentService.createPaymentSession(
      req.params.courseId,
      req.user.id,
      amount || course.price || 0,
      currency || 'XOF',
      paymentMethod || 'mobile_money'
    );
    
    res.status(201).json({
      success: true,
      message: result.isSimulation 
        ? 'Session de paiement créée (mode simulation)' 
        : 'Session de paiement créée',
      data: {
        payment: result.payment,
        sessionId: result.sessionId,
        paymentUrl: result.paymentUrl,
        isSimulation: result.isSimulation
      }
    });
  } catch (error) {
    console.error('Erreur lors de la création du paiement:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la création du paiement',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Vérifier un paiement
// @route   POST /api/payments/:id/verify
// @access  Private/Student
exports.verifyPayment = async (req, res) => {
  try {
    const payment = await Payment.findById(req.params.id);
    
    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Paiement non trouvé'
      });
    }
    
    // Vérifier que le paiement appartient à l'utilisateur
    if (payment.id_etudiant !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Accès non autorisé'
      });
    }
    
    // Utiliser le service de paiement pour vérifier et compléter
    const result = await paymentService.verifyAndCompletePayment(
      req.params.id,
      req.user.id
    );
    
    if (result.alreadyCompleted) {
      return res.json({
        success: true,
        message: `Paiement déjà ${payment.statut}`,
        data: {
          payment: result.payment
        }
      });
    }
    
    res.json({
      success: true,
      message: result.isSimulation 
        ? 'Paiement vérifié et inscription créée (mode simulation)' 
        : 'Paiement vérifié et inscription créée',
      data: {
        payment: result.payment,
        isSimulation: result.isSimulation
      }
    });
  } catch (error) {
    console.error('Erreur lors de la vérification du paiement:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la vérification du paiement'
    });
  }
};

// @desc    Obtenir tous les paiements (Admin)
// @route   GET /api/payments
// @access  Private/Admin
exports.getAllPayments = async (req, res) => {
  try {
    const { studentId, courseId, status, limit = 20, page = 1 } = req.query;
    const Payment = require('../models/postgres/Payment');
    const { postgres } = require('../config/database');
    
    // Construire la requête avec filtres
    let query = 'SELECT * FROM paiements WHERE 1=1';
    const values = [];
    let paramIndex = 1;
    
    if (studentId) {
      query += ` AND id_etudiant = $${paramIndex++}`;
      values.push(parseInt(studentId));
    }
    
    if (courseId) {
      query += ` AND id_cours = $${paramIndex++}`;
      values.push(courseId);
    }
    
    if (status) {
      query += ` AND statut = $${paramIndex++}`;
      values.push(status);
    }
    
    // Compter le total
    const countQuery = query.replace('SELECT *', 'SELECT COUNT(*) as total');
    const countResult = await postgres.query(countQuery, values);
    const total = parseInt(countResult.rows[0].total);
    
    // Pagination
    const limitNum = parseInt(limit);
    const pageNum = parseInt(page);
    const offset = (pageNum - 1) * limitNum;
    
    query += ` ORDER BY created_at DESC LIMIT $${paramIndex++} OFFSET $${paramIndex++}`;
    values.push(limitNum, offset);
    
    const result = await postgres.query(query, values);
    
    res.json({
      success: true,
      data: {
        payments: result.rows,
        pagination: {
          total,
          page: pageNum,
          limit: limitNum,
          totalPages: Math.ceil(total / limitNum)
        }
      }
    });
  } catch (error) {
    console.error('Erreur lors de la récupération des paiements:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des paiements'
    });
  }
};

// @desc    Obtenir les statistiques de paiement
// @route   GET /api/payments/statistics
// @access  Private/Admin
exports.getStatistics = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    const filters = {};
    if (startDate) filters.startDate = new Date(startDate);
    if (endDate) filters.endDate = new Date(endDate);
    
    const statistics = await Payment.getStatistics(filters);
    
    res.json({
      success: true,
      data: {
        statistics
      }
    });
  } catch (error) {
    console.error('Erreur lors de la récupération des statistiques:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des statistiques'
    });
  }
};

// @desc    Obtenir un paiement par ID (Admin)
// @route   GET /api/payments/:id
// @access  Private/Admin
exports.getPaymentById = async (req, res) => {
  try {
    const payment = await Payment.findById(req.params.id);
    
    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Paiement non trouvé'
      });
    }
    
    res.json({
      success: true,
      data: {
        payment
      }
    });
  } catch (error) {
    console.error('Erreur lors de la récupération du paiement:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération du paiement'
    });
  }
};

// @desc    Mettre à jour le statut d'un paiement
// @route   PUT /api/payments/:id/status
// @access  Private/Admin
exports.updatePaymentStatus = async (req, res) => {
  try {
    const { status, datePaiement } = req.body;
    
    if (!status || !['pending', 'completed', 'failed', 'refunded'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Statut invalide'
      });
    }
    
    const payment = await Payment.updateStatus(
      req.params.id,
      status,
      datePaiement ? new Date(datePaiement) : null
    );
    
    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Paiement non trouvé'
      });
    }
    
    // Si le paiement est complété, créer l'inscription si elle n'existe pas
    if (status === 'completed') {
      const existingEnrollment = await Enrollment.findByStudentAndCourse(
        payment.id_etudiant,
        payment.id_cours
      );
      
      if (!existingEnrollment) {
        await Enrollment.create({
          idEtudiant: payment.id_etudiant,
          idCours: payment.id_cours,
          dateInscription: new Date(),
          statut: 'active'
        });
      }
    }
    
    res.json({
      success: true,
      message: 'Statut du paiement mis à jour',
      data: {
        payment
      }
    });
  } catch (error) {
    console.error('Erreur lors de la mise à jour du statut:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour du statut'
    });
  }
};

// @desc    Rembourser un paiement
// @route   POST /api/payments/:id/refund
// @access  Private/Admin
exports.refundPayment = async (req, res) => {
  try {
    const payment = await Payment.refund(req.params.id);
    
    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Paiement non trouvé ou non remboursable'
      });
    }
    
    // Désactiver l'inscription si elle existe
    const enrollment = await Enrollment.findByStudentAndCourse(
      payment.id_etudiant,
      payment.id_cours
    );
    
    if (enrollment) {
      await Enrollment.update(enrollment.id, { statut: 'cancelled' });
    }
    
    res.json({
      success: true,
      message: 'Paiement remboursé avec succès',
      data: {
        payment
      }
    });
  } catch (error) {
    console.error('Erreur lors du remboursement:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors du remboursement'
    });
  }
};

