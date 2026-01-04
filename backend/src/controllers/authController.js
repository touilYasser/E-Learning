const User = require('../models/postgres/User');
const Student = require('../models/postgres/Student');
const Teacher = require('../models/postgres/Teacher');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const emailService = require('../services/emailService');

// Générer un token JWT
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '7d'
  });
};

// @desc    Inscription d'un nouvel utilisateur
// @route   POST /api/auth/register
// @access  Public
exports.register = async (req, res) => {
  try {
    const { email, password, role, firstName, lastName, phone, bio, ...roleSpecificData } = req.body;

    // Validation
    if (!email || !password || !role) {
      return res.status(400).json({
        success: false,
        message: 'Email, mot de passe et rôle sont requis'
      });
    }

    // Vérifier si l'utilisateur existe déjà
    const existingUser = await User.findByEmail(email);
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'Cet email est déjà utilisé'
      });
    }

    // Créer l'utilisateur
    const userData = {
      email,
      password,
      role,
      firstName,
      lastName,
      phone,
      bio
    };

    const user = await User.create(userData);

    // Envoyer email de bienvenue
    const userName = `${firstName || ''} ${lastName || ''}`.trim() || email;
    emailService.sendWelcomeEmail(email, userName).catch(err => {
      console.warn('Erreur envoi email de bienvenue:', err);
      // Ne pas bloquer l'inscription si l'email échoue
    });

    // Créer le profil spécifique selon le rôle
    let studentProfile = null;
    if (role === 'student') {
      const { matricule, filiere, niveau } = roleSpecificData;
      // Le matricule sera généré automatiquement s'il n'est pas fourni
      studentProfile = await Student.create({
        id: user.id,
        matricule, // Optionnel - sera généré automatiquement si non fourni
        filiere,
        niveau
      });
      
      // Retourner le matricule généré dans la réponse
      user.matricule = studentProfile.matricule;
    } else if (role === 'teacher') {
      const { teacherId, specialization } = roleSpecificData;
      if (!teacherId) {
        return res.status(400).json({
          success: false,
          message: 'L\'ID enseignant est requis'
        });
      }
      await Teacher.create({
        id: user.id,
        teacherId,
        specialization,
        bio: roleSpecificData.bio
      });
    }

    // Générer le token
    const token = generateToken(user.id);

    // Mettre à jour la dernière connexion
    await User.updateLastLogin(user.id);

    // Lier automatiquement l'utilisateur à toutes les bases de données (async, ne bloque pas)
    const dataLinkService = require('../services/dataLinkService');
    dataLinkService.linkUser(user.id).catch(err => {
      console.warn('Erreur liaison utilisateur (non-bloquant):', err.message);
    });

    res.status(201).json({
      success: true,
      message: 'Inscription réussie',
      data: {
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
          matricule: user.matricule || (role === 'student' ? studentProfile?.matricule : undefined),
          firstName: user.first_name,
          lastName: user.last_name
        },
        token
      }
    });
  } catch (error) {
    console.error('Erreur lors de l\'inscription:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l\'inscription',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Connexion d'un utilisateur
// @route   POST /api/auth/login
// @access  Public
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validation
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email et mot de passe sont requis'
      });
    }

    // Vérifier si l'utilisateur existe
    const user = await User.findByEmail(email, true); // Inclure le mot de passe
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Identifiants invalides'
      });
    }

    // Vérifier si le compte est actif
    if (!user.is_active) {
      return res.status(401).json({
        success: false,
        message: 'Compte désactivé. Contactez l\'administrateur.'
      });
    }

    // Vérifier le mot de passe
    const isPasswordValid = await User.comparePassword(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Identifiants invalides'
      });
    }

    // Générer le token
    const token = generateToken(user.id);

    // Mettre à jour la dernière connexion
    await User.updateLastLogin(user.id);

    res.json({
      success: true,
      message: 'Connexion réussie',
      data: {
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
          firstName: user.first_name,
          lastName: user.last_name,
          avatarUrl: user.avatar_url
        },
        token
      }
    });
  } catch (error) {
    console.error('Erreur lors de la connexion:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la connexion',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Obtenir l'utilisateur connecté
// @route   GET /api/auth/me
// @access  Private
exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Utilisateur non trouvé'
      });
    }

    // Récupérer les données spécifiques au rôle
    let roleData = {};
    if (user.role === 'student') {
      const student = await Student.findById(user.id);
      roleData = student ? { matricule: student.matricule, filiere: student.filiere, niveau: student.niveau } : {};
    } else if (user.role === 'teacher') {
      const teacher = await Teacher.findById(user.id);
      roleData = teacher ? { teacherId: teacher.teacher_id, specialization: teacher.specialization } : {};
    }

    res.json({
      success: true,
      data: {
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
          firstName: user.first_name,
          lastName: user.last_name,
          avatarUrl: user.avatar_url,
          phone: user.phone,
          bio: user.bio,
          isActive: user.is_active,
          lastLogin: user.last_login,
          createdAt: user.created_at,
          ...roleData
        }
      }
    });
  } catch (error) {
    console.error('Erreur lors de la récupération du profil:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération du profil',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Déconnexion
// @route   POST /api/auth/logout
// @access  Private
exports.logout = async (req, res) => {
  try {
    const redis = require('../config/redis');
    const token = req.headers.authorization?.split(' ')[1];
    
    // Invalider le token dans Redis (blacklist)
    if (token) {
      try {
        const jwt = require('jsonwebtoken');
        const decoded = jwt.decode(token);
        if (decoded && decoded.exp) {
          // Calculer le TTL (temps restant avant expiration)
          const ttl = decoded.exp - Math.floor(Date.now() / 1000);
          if (ttl > 0) {
            await redis.setEx(`blacklist:token:${token}`, ttl, '1');
          }
        }
      } catch (error) {
        console.error('Error blacklisting token:', error);
      }
    }
    
    // Déconnecter Socket.io si connecté
    const socketHandler = req.app.get('socketHandler');
    if (socketHandler) {
      socketHandler.emitToUser(req.user.id.toString(), 'logout', { message: 'Vous avez été déconnecté' });
    }
    
    res.json({
      success: true,
      message: 'Déconnexion réussie'
    });
  } catch (error) {
    console.error('Erreur lors de la déconnexion:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la déconnexion'
    });
  }
};

// @desc    Rafraîchir le token
// @route   POST /api/auth/refresh-token
// @access  Private
exports.refreshToken = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    
    if (!user || !user.is_active) {
      return res.status(401).json({
        success: false,
        message: 'Utilisateur non autorisé'
      });
    }

    const token = generateToken(user.id);

    res.json({
      success: true,
      data: { token }
    });
  } catch (error) {
    console.error('Erreur lors du rafraîchissement du token:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors du rafraîchissement du token'
    });
  }
};

// @desc    Changer le mot de passe
// @route   PUT /api/auth/change-password
// @access  Private
exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Mot de passe actuel et nouveau mot de passe sont requis'
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Le nouveau mot de passe doit contenir au moins 6 caractères'
      });
    }

    const user = await User.findById(req.user.id, true);
    
    // Vérifier le mot de passe actuel
    const isPasswordValid = await User.comparePassword(currentPassword, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Mot de passe actuel incorrect'
      });
    }

    // Mettre à jour le mot de passe
    await User.updatePassword(req.user.id, newPassword);

    res.json({
      success: true,
      message: 'Mot de passe modifié avec succès'
    });
  } catch (error) {
    console.error('Erreur lors du changement de mot de passe:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors du changement de mot de passe'
    });
  }
};

// @desc    Mot de passe oublié
// @route   POST /api/auth/forgot-password
// @access  Public
exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Email requis'
      });
    }

    const user = await User.findByEmail(email);
    
    // Pour la sécurité, on retourne toujours un succès même si l'email n'existe pas
    if (!user) {
      return res.json({
        success: true,
        message: 'Si cet email existe, un lien de réinitialisation a été envoyé'
      });
    }

    // Générer un token de réinitialisation
    const resetToken = crypto.randomBytes(32).toString('hex');
    const hashedToken = crypto.createHash('sha256').update(resetToken).digest('hex');
    const expireDate = new Date(Date.now() + 60 * 60 * 1000); // 1 heure

    // Sauvegarder le token dans la base de données
    await User.setResetPasswordToken(user.id, hashedToken, expireDate);

    // Envoyer l'email (optionnel)
    const userName = `${user.first_name || ''} ${user.last_name || ''}`.trim() || user.email;
    try {
      await emailService.sendForgotPasswordEmail(user.email, userName, resetToken);
    } catch (emailError) {
      // Ne pas bloquer la requête si l'email échoue
      console.warn('⚠️ Erreur envoi email de réinitialisation:', emailError.message);
    }

    res.json({
      success: true,
      message: 'Si cet email existe, un lien de réinitialisation a été envoyé'
    });
  } catch (error) {
    console.error('Erreur lors de la demande de réinitialisation:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la demande de réinitialisation'
    });
  }
};

// @desc    Réinitialiser le mot de passe
// @route   POST /api/auth/reset-password/:token
// @access  Public
exports.resetPassword = async (req, res) => {
  try {
    const { token } = req.params;
    const { password } = req.body;

    if (!password || password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Le mot de passe doit contenir au moins 6 caractères'
      });
    }

    // Hasher le token pour la comparaison
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    // Trouver l'utilisateur avec ce token valide
    const user = await User.findByResetToken(hashedToken);
    
    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Token invalide ou expiré'
      });
    }

    // Mettre à jour le mot de passe
    await User.updatePassword(user.id, password);
    
    // Effacer le token
    await User.clearResetPasswordToken(user.id);

    // Envoyer email de confirmation (optionnel)
    const userName = `${user.first_name || ''} ${user.last_name || ''}`.trim() || user.email;
    try {
      await emailService.sendResetPasswordConfirmationEmail(user.email, userName);
    } catch (emailError) {
      // Ne pas bloquer la requête si l'email échoue
      console.warn('⚠️ Erreur envoi email de confirmation:', emailError.message);
    }

    res.json({
      success: true,
      message: 'Mot de passe réinitialisé avec succès'
    });
  } catch (error) {
    console.error('Erreur lors de la réinitialisation:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la réinitialisation du mot de passe'
    });
  }
};

