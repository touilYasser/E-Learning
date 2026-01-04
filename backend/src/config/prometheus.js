const client = require('prom-client');

/**
 * Configuration Prometheus pour métriques
 * Toutes les métriques sont gratuites et open-source
 */

// Créer un Registry par défaut
const register = new client.Registry();

// Ajouter les métriques par défaut (CPU, mémoire, etc.)
client.collectDefaultMetrics({ register });

// Métriques personnalisées

// Compteur de requêtes HTTP
const httpRequestCounter = new client.Counter({
  name: 'http_requests_total',
  help: 'Total number of HTTP requests',
  labelNames: ['method', 'route', 'status_code'],
  registers: [register]
});

// Histogramme de durée des requêtes
const httpRequestDuration = new client.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'status_code'],
  buckets: [0.1, 0.5, 1, 2, 5, 10], // Buckets en secondes
  registers: [register]
});

// Compteur d'erreurs
const errorCounter = new client.Counter({
  name: 'errors_total',
  help: 'Total number of errors',
  labelNames: ['type', 'endpoint'],
  registers: [register]
});

// Gauge de connexions actives
const activeConnections = new client.Gauge({
  name: 'active_connections',
  help: 'Number of active connections',
  registers: [register]
});

// Compteur d'événements Event Bus
const eventBusCounter = new client.Counter({
  name: 'eventbus_events_total',
  help: 'Total number of events published',
  labelNames: ['event_type', 'status'],
  registers: [register]
});

// Gauge de cache hits/misses
const cacheMetrics = new client.Gauge({
  name: 'cache_operations',
  help: 'Cache operations (hits/misses)',
  labelNames: ['operation', 'cache_key'],
  registers: [register]
});

// Compteur d'opérations base de données
const dbOperationCounter = new client.Counter({
  name: 'database_operations_total',
  help: 'Total number of database operations',
  labelNames: ['database', 'operation', 'status'],
  registers: [register]
});

// Histogramme de durée des opérations DB
const dbOperationDuration = new client.Histogram({
  name: 'database_operation_duration_seconds',
  help: 'Duration of database operations in seconds',
  labelNames: ['database', 'operation'],
  buckets: [0.01, 0.05, 0.1, 0.5, 1, 2],
  registers: [register]
});

// Gauge d'utilisateurs actifs
const activeUsers = new client.Gauge({
  name: 'active_users',
  help: 'Number of active users',
  labelNames: ['role'],
  registers: [register]
});

// Compteur d'emails envoyés
const emailCounter = new client.Counter({
  name: 'emails_sent_total',
  help: 'Total number of emails sent',
  labelNames: ['type', 'status'],
  registers: [register]
});

// Compteur d'uploads fichiers
const fileUploadCounter = new client.Counter({
  name: 'file_uploads_total',
  help: 'Total number of file uploads',
  labelNames: ['type', 'status', 'provider'],
  registers: [register]
});

module.exports = {
  register,
  httpRequestCounter,
  httpRequestDuration,
  errorCounter,
  activeConnections,
  eventBusCounter,
  cacheMetrics,
  dbOperationCounter,
  dbOperationDuration,
  activeUsers,
  emailCounter,
  fileUploadCounter
};

