const Payment = require('../models/postgres/Payment');
const Enrollment = require('../models/postgres/Enrollment');
const Course = require('../models/Course');

/**
 * Service de paiement gratuit (simulation)
 * Facilement remplaçable par un service réel (Stripe, PayPal, etc.)
 */
class PaymentService {
  /**
   * Créer une session de paiement
   * En mode simulation, retourne directement un paiement "completed"
   * Pour un service réel, créerait une session Stripe/PayPal/etc.
   */
  async createPaymentSession(courseId, studentId, amount, currency = 'XOF', paymentMethod = 'mobile_money') {
    const course = await Course.findById(courseId);
    if (!course) {
      throw new Error('Course not found');
    }

    // Vérifier que l'étudiant n'est pas déjà inscrit
    const existingEnrollment = await Enrollment.findByStudentAndCourse(studentId, courseId);
    if (existingEnrollment) {
      throw new Error('Student already enrolled in this course');
    }

    // Générer un ID de transaction unique
    const transactionId = `TXN-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    // Créer le paiement en statut "pending"
    const payment = await Payment.create({
      idEtudiant: studentId,
      idCours: courseId,
      montant: amount || course.price || 0,
      devise: currency,
      methodePaiement: paymentMethod,
      transactionId,
      statut: 'pending',
      metadata: {
        courseTitle: course.title,
        courseSlug: course.slug,
        paymentMethod
      }
    });

    // En mode simulation, on simule le paiement immédiatement
    // Pour un service réel, on retournerait ici l'URL de redirection vers le service de paiement
    if (process.env.PAYMENT_MODE === 'simulation' || !process.env.PAYMENT_PROVIDER) {
      // Simulation : marquer comme complété après 2 secondes
      return {
        payment,
        sessionId: transactionId,
        paymentUrl: null, // Pas d'URL externe en simulation
        isSimulation: true,
        message: 'Mode simulation activé - Le paiement sera automatiquement validé'
      };
    }

    // Pour un service réel (exemple avec Stripe)
    // return await this.createStripeSession(payment, course);
    
    // Pour un service réel (exemple avec PayPal)
    // return await this.createPayPalSession(payment, course);

    return {
      payment,
      sessionId: transactionId,
      paymentUrl: null,
      isSimulation: true
    };
  }

  /**
   * Vérifier et compléter un paiement
   * En mode simulation, valide automatiquement
   * Pour un service réel, vérifierait avec l'API du service de paiement
   */
  async verifyAndCompletePayment(paymentId, studentId) {
    const payment = await Payment.findById(paymentId);

    if (!payment) {
      throw new Error('Payment not found');
    }

    if (payment.id_etudiant !== studentId) {
      throw new Error('Unauthorized access to this payment');
    }

    if (payment.statut === 'completed') {
      return { payment, alreadyCompleted: true };
    }

    // En mode simulation, valider automatiquement
    if (process.env.PAYMENT_MODE === 'simulation' || !process.env.PAYMENT_PROVIDER) {
      // Simuler un délai de traitement
      await new Promise(resolve => setTimeout(resolve, 1000));

      const updatedPayment = await Payment.updateStatus(
        paymentId,
        'completed',
        new Date()
      );

      // Créer l'inscription automatiquement
      await this.createEnrollmentAfterPayment(updatedPayment);

      return {
        payment: updatedPayment,
        isSimulation: true,
        message: 'Paiement validé (mode simulation)'
      };
    }

    // Pour un service réel (exemple avec Stripe)
    // const stripePayment = await this.verifyStripePayment(payment.transaction_id);
    // if (stripePayment.status === 'succeeded') {
    //   await Payment.updateStatus(paymentId, 'completed', new Date());
    //   await this.createEnrollmentAfterPayment(updatedPayment);
    // }

    // Pour un service réel (exemple avec PayPal)
    // const paypalPayment = await this.verifyPayPalPayment(payment.transaction_id);
    // if (paypalPayment.status === 'COMPLETED') {
    //   await Payment.updateStatus(paymentId, 'completed', new Date());
    //   await this.createEnrollmentAfterPayment(updatedPayment);
    // }

    throw new Error('Payment verification not implemented for real payment provider');
  }

  /**
   * Créer l'inscription après paiement réussi
   */
  async createEnrollmentAfterPayment(payment) {
    // Vérifier si l'inscription existe déjà
    const existingEnrollment = await Enrollment.findByStudentAndCourse(
      payment.id_etudiant,
      payment.id_cours
    );

    if (existingEnrollment) {
      return existingEnrollment;
    }

    // Créer l'inscription
    const enrollment = await Enrollment.create({
      idEtudiant: payment.id_etudiant,
      idCours: payment.id_cours,
      dateInscription: new Date(),
      statut: 'active'
    });

    // Lier dans toutes les bases de données
    const dataLinkService = require('./dataLinkService');
    try {
      await dataLinkService.linkEnrollment(enrollment.id);
    } catch (err) {
      console.warn('Erreur liaison inscription (non-bloquant):', err.message);
    }

    // Mettre à jour les stats MongoDB
    try {
      const Course = require('../models/Course');
      await Course.findByIdAndUpdate(payment.id_cours, {
        $inc: { 'stats.totalEnrollments': 1 },
        $addToSet: { enrolledStudents: payment.id_etudiant.toString() }
      });
    } catch (error) {
      console.error('Error updating MongoDB stats:', error);
    }

    // Envoyer une notification
    try {
      const notificationService = require('./notificationService');
      const course = await Course.findById(payment.id_cours);
      await notificationService.createNotification(
        payment.id_etudiant,
        'payment',
        'Paiement réussi',
        `Votre paiement pour le cours "${course.title}" a été validé. Vous êtes maintenant inscrit !`,
        payment.id_cours,
        'Course',
        `/courses/${payment.id_cours}`
      );
    } catch (error) {
      console.warn('Error sending notification:', error.message);
    }

    return enrollment;
  }

  /**
   * Exemple d'intégration avec Stripe (à décommenter et configurer)
   */
  /*
  async createStripeSession(payment, course) {
    const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
    
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [{
        price_data: {
          currency: payment.devise.toLowerCase(),
          product_data: {
            name: course.title,
            description: course.description
          },
          unit_amount: payment.montant * 100 // Stripe utilise les centimes
        },
        quantity: 1
      }],
      mode: 'payment',
      success_url: `${process.env.FRONTEND_URL}/courses/${course._id}?payment=success`,
      cancel_url: `${process.env.FRONTEND_URL}/courses/${course._id}?payment=cancelled`,
      metadata: {
        paymentId: payment.id.toString(),
        courseId: course._id.toString(),
        studentId: payment.id_etudiant.toString()
      }
    });

    // Mettre à jour le paiement avec l'ID de session Stripe
    await Payment.update(payment.id, {
      transactionId: session.id,
      metadata: { ...payment.metadata, stripeSessionId: session.id }
    });

    return {
      payment,
      sessionId: session.id,
      paymentUrl: session.url,
      isSimulation: false
    };
  }

  async verifyStripePayment(sessionId) {
    const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    return session;
  }
  */

  /**
   * Exemple d'intégration avec PayPal (à décommenter et configurer)
   */
  /*
  async createPayPalSession(payment, course) {
    const paypal = require('@paypal/checkout-server-sdk');
    
    const environment = new paypal.core.SandboxEnvironment(
      process.env.PAYPAL_CLIENT_ID,
      process.env.PAYPAL_CLIENT_SECRET
    );
    const client = new paypal.core.PayPalHttpClient(environment);

    const request = new paypal.orders.OrdersCreateRequest();
    request.prefer("return=representation");
    request.requestBody({
      intent: 'CAPTURE',
      purchase_units: [{
        amount: {
          currency_code: payment.devise,
          value: payment.montant.toString()
        },
        description: course.title
      }],
      application_context: {
        return_url: `${process.env.FRONTEND_URL}/courses/${course._id}?payment=success`,
        cancel_url: `${process.env.FRONTEND_URL}/courses/${course._id}?payment=cancelled`
      }
    });

    const order = await client.execute(request);
    
    await Payment.update(payment.id, {
      transactionId: order.result.id,
      metadata: { ...payment.metadata, paypalOrderId: order.result.id }
    });

    return {
      payment,
      sessionId: order.result.id,
      paymentUrl: order.result.links.find(link => link.rel === 'approve').href,
      isSimulation: false
    };
  }

  async verifyPayPalPayment(orderId) {
    const paypal = require('@paypal/checkout-server-sdk');
    
    const environment = new paypal.core.SandboxEnvironment(
      process.env.PAYPAL_CLIENT_ID,
      process.env.PAYPAL_CLIENT_SECRET
    );
    const client = new paypal.core.PayPalHttpClient(environment);

    const request = new paypal.orders.OrdersGetRequest(orderId);
    const order = await client.execute(request);
    return order.result;
  }
  */
}

module.exports = new PaymentService();

