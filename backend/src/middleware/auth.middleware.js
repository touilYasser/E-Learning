const jwt = require('jsonwebtoken');
const User = require('../models/postgres/User');

exports.protect = async (req, res, next) => {
  try {
    // Debug: Log la requête pour les examens aussi
    if (req.path.includes('/courses') || req.path.includes('/exams')) {
      console.log(`🔐 [AUTH] Requête ${req.method} ${req.path}`);
      console.log(`   Authorization header: ${req.headers.authorization ? 'Présent' : 'Absent'}`);
    }
    
    let token;
    
    if (req.headers.authorization?.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }
    
    if (!token) {
      console.log(`❌ [AUTH] Token manquant pour ${req.path}`);
      return res.status(401).json({ 
        success: false, 
        message: 'Accès non autorisé' 
      });
    }
    
    // Vérifier si le token est blacklisté
    const redis = require('../config/redis');
    try {
      // Utiliser safeGet si disponible, sinon get avec gestion d'erreur
      const blacklisted = redis.safeGet 
        ? await redis.safeGet(`blacklist:token:${token}`)
        : await redis.get(`blacklist:token:${token}`).catch(() => null);
      if (blacklisted) {
        return res.status(401).json({ 
          success: false, 
          message: 'Token invalide (déconnexion)' 
        });
      }
    } catch (error) {
      // Continue si Redis n'est pas disponible
      // Ignorer silencieusement
    }
    
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Récupérer utilisateur depuis PostgreSQL
    const user = await User.findById(decoded.id);
    
    if (!user) {
      return res.status(401).json({ 
        success: false, 
        message: 'Utilisateur non trouvé' 
      });
    }
    
    if (!user.is_active) {
      return res.status(401).json({ 
        success: false, 
        message: 'Compte désactivé' 
      });
    }
    
    req.user = user;
    next();
  } catch (error) {
    res.status(401).json({ 
      success: false, 
      message: 'Token invalide' 
    });
  }
};

exports.authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      console.log(`❌ [AUTH] authorize: req.user est undefined pour ${req.path}`);
      return res.status(401).json({
        success: false,
        message: 'Non authentifié'
      });
    }
    if (!roles.includes(req.user.role)) {
      console.log(`❌ [AUTH] Accès refusé pour ${req.path}: rôle ${req.user.role} non autorisé (requis: ${roles.join(', ')})`);
      return res.status(403).json({
        success: false,
        message: 'Vous n\'avez pas les permissions nécessaires'
      });
    }
    console.log(`✅ [AUTH] authorize: accès autorisé pour ${req.path} avec rôle ${req.user.role}`);
    next();
  };
};

