const {
  httpRequestCounter,
  httpRequestDuration
} = require('../config/prometheus');

/**
 * Middleware pour collecter les métriques Prometheus
 */
const metricsMiddleware = (req, res, next) => {
  const start = Date.now();
  const route = req.route ? req.route.path : req.path;

  // Incrémenter le compteur de requêtes
  res.on('finish', () => {
    const duration = (Date.now() - start) / 1000; // Convertir en secondes
    const statusCode = res.statusCode;

    // Enregistrer la métrique
    httpRequestCounter.inc({
      method: req.method,
      route: route || 'unknown',
      status_code: statusCode
    });

    // Enregistrer la durée
    httpRequestDuration.observe({
      method: req.method,
      route: route || 'unknown',
      status_code: statusCode
    }, duration);
  });

  next();
};

module.exports = metricsMiddleware;

