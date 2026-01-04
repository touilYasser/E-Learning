const rateLimit = require('express-rate-limit');

/**
 * Rate limiting par endpoint
 * Outils gratuits - express-rate-limit
 */

// Rate limit général (déjà dans server.js)
// Ici on crée des limiters spécifiques pour certains endpoints

// Rate limit strict pour authentification
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 tentatives par IP
  message: 'Trop de tentatives de connexion, veuillez réessayer dans 15 minutes.',
  standardHeaders: true,
  legacyHeaders: false,
});

// Rate limit pour uploads
const uploadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 heure
  max: 10, // 10 uploads par heure
  message: 'Trop d\'uploads, veuillez réessayer plus tard.',
  standardHeaders: true,
  legacyHeaders: false,
});

// Rate limit pour recherche
const searchLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 30, // 30 recherches par minute
  message: 'Trop de recherches, veuillez ralentir.',
  standardHeaders: true,
  legacyHeaders: false,
});

// Rate limit pour API publique
const publicApiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // 100 requêtes
  message: 'Trop de requêtes, veuillez réessayer plus tard.',
  standardHeaders: true,
  legacyHeaders: false,
});

module.exports = {
  authLimiter,
  uploadLimiter,
  searchLimiter,
  publicApiLimiter
};

