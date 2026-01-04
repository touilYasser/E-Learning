const nodemailer = require('nodemailer');
const fs = require('fs').promises;
const path = require('path');

/**
 * Service d'envoi d'emails
 * Utilise Nodemailer avec Gmail SMTP (gratuit)
 */
class EmailService {
  constructor() {
    this.transporter = null;
    this.initializeTransporter();
  }

  /**
   * Initialise le transporteur email
   */
  initializeTransporter() {
    // Vérifier si les credentials sont configurés
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
      console.warn('⚠️ Email service non configuré: EMAIL_USER et EMAIL_PASS manquants');
      console.warn('💡 Pour activer les emails, configurez EMAIL_USER et EMAIL_PASS dans .env');
      this.transporter = null;
      return;
    }

    try {
      // Configuration Gmail SMTP (gratuit)
      this.transporter = nodemailer.createTransport({
        host: process.env.EMAIL_HOST || 'smtp.gmail.com',
        port: parseInt(process.env.EMAIL_PORT || '587'),
        secure: false, // true pour 465, false pour autres ports
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASS // App Password depuis Google Account
        }
      });

      // Vérifier la connexion (asynchrone, ne bloque pas le démarrage)
      this.transporter.verify((error, success) => {
        if (error) {
          console.warn('⚠️ Email service: Erreur de vérification:', error.message);
          console.warn('💡 Vérifiez vos credentials EMAIL_USER et EMAIL_PASS dans .env');
          this.transporter = null; // Désactiver le transporteur en cas d'erreur
        } else {
          console.log('✅ Email service configuré et prêt');
        }
      });
    } catch (error) {
      console.warn('⚠️ Email service: Erreur d\'initialisation:', error.message);
      this.transporter = null;
    }
  }

  /**
   * Charge un template email
   */
  async loadTemplate(templateName, variables = {}) {
    try {
      const templatePath = path.join(__dirname, '../templates/email', `${templateName}.html`);
      let html = await fs.readFile(templatePath, 'utf-8');
      
      // Remplacer les variables
      Object.keys(variables).forEach(key => {
        const regex = new RegExp(`{{${key}}}`, 'g');
        html = html.replace(regex, variables[key]);
      });
      
      return html;
    } catch (error) {
      console.error(`❌ Erreur chargement template ${templateName}:`, error);
      // Template par défaut si fichier non trouvé
      return this.getDefaultTemplate(templateName, variables);
    }
  }

  /**
   * Template par défaut si fichier non trouvé
   */
  getDefaultTemplate(templateName, variables) {
    const templates = {
      'forgot-password': `
        <h2>Réinitialisation de mot de passe</h2>
        <p>Bonjour {{name}},</p>
        <p>Vous avez demandé à réinitialiser votre mot de passe.</p>
        <p>Cliquez sur le lien suivant : <a href="{{resetLink}}">{{resetLink}}</a></p>
        <p>Ce lien expire dans 1 heure.</p>
        <p>Si vous n'avez pas fait cette demande, ignorez cet email.</p>
      `,
      'reset-password': `
        <h2>Mot de passe réinitialisé</h2>
        <p>Bonjour {{name}},</p>
        <p>Votre mot de passe a été réinitialisé avec succès.</p>
        <p>Si vous n'avez pas fait cette action, contactez immédiatement le support.</p>
      `,
      'welcome': `
        <h2>Bienvenue sur Cipher Pol E-Learning !</h2>
        <p>Bonjour {{name}},</p>
        <p>Votre compte a été créé avec succès.</p>
        <p>Commencez votre parcours d'apprentissage dès maintenant !</p>
      `,
      'notification': `
        <h2>{{title}}</h2>
        <p>{{message}}</p>
      `
    };

    let html = templates[templateName] || '<p>{{message}}</p>';
    Object.keys(variables).forEach(key => {
      html = html.replace(new RegExp(`{{${key}}}`, 'g'), variables[key]);
    });

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #4CAF50; color: white; padding: 20px; text-align: center; }
          .content { padding: 20px; background: #f9f9f9; }
          .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Cipher Pol E-Learning</h1>
          </div>
          <div class="content">
            ${html}
          </div>
          <div class="footer">
            <p>&copy; 2025 Cipher Pol. Tous droits réservés.</p>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  /**
   * Envoie un email
   */
  async sendEmail({ to, subject, html, text }) {
    // Vérifier si le service email est configuré
    if (!this.transporter || !process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
      // Ne pas logger en mode production pour éviter le spam
      if (process.env.NODE_ENV !== 'production') {
        console.warn('⚠️ Email service non configuré. Email non envoyé à:', to);
      }
      return { success: false, message: 'Email service non configuré' };
    }

    try {
      const info = await this.transporter.sendMail({
        from: `"Cipher Pol E-Learning" <${process.env.EMAIL_USER}>`,
        to,
        subject: subject || 'Notification Cipher Pol',
        html: html || text,
        text: text || html?.replace(/<[^>]*>/g, '') // Version texte sans HTML
      });

      console.log('✅ Email envoyé:', info.messageId);
      return { success: true, messageId: info.messageId };
    } catch (error) {
      console.error('❌ Erreur envoi email:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Envoie un email de réinitialisation de mot de passe
   */
  async sendForgotPasswordEmail(userEmail, userName, resetToken) {
    const resetLink = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/reset-password/${resetToken}`;
    
    const html = await this.loadTemplate('forgot-password', {
      name: userName || 'Utilisateur',
      resetLink
    });

    return await this.sendEmail({
      to: userEmail,
      subject: 'Réinitialisation de votre mot de passe - Cipher Pol',
      html
    });
  }

  /**
   * Envoie un email de confirmation de réinitialisation
   */
  async sendResetPasswordConfirmationEmail(userEmail, userName) {
    const html = await this.loadTemplate('reset-password', {
      name: userName || 'Utilisateur'
    });

    return await this.sendEmail({
      to: userEmail,
      subject: 'Mot de passe réinitialisé - Cipher Pol',
      html
    });
  }

  /**
   * Envoie un email de bienvenue
   */
  async sendWelcomeEmail(userEmail, userName) {
    const html = await this.loadTemplate('welcome', {
      name: userName || 'Utilisateur'
    });

    return await this.sendEmail({
      to: userEmail,
      subject: 'Bienvenue sur Cipher Pol E-Learning !',
      html
    });
  }

  /**
   * Envoie une notification par email
   */
  async sendNotificationEmail(userEmail, title, message) {
    const html = await this.loadTemplate('notification', {
      title,
      message
    });

    return await this.sendEmail({
      to: userEmail,
      subject: title,
      html
    });
  }
}

module.exports = new EmailService();

