require('dotenv').config();
const express = require('express');
const http = require('http');
const path = require('path');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { connectAllDBs } = require('./src/config/database');
const logger = require('./src/config/logger');
const requestLogger = require('./src/middleware/requestLogger.middleware');

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 5000;

// ============================================
// MIDDLEWARE
// ============================================

// Security
app.use(helmet());

// CORS
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  credentials: true
}));

// Request logging
try {
  app.use(requestLogger);
} catch (error) {
  console.warn('⚠️  Request logger non disponible:', error.message);
}

// Prometheus metrics
try {
  const metricsMiddleware = require('./src/middleware/metrics.middleware');
  app.use(metricsMiddleware);
} catch (error) {
  console.warn('⚠️  Metrics middleware non disponible:', error.message);
}

// Body parser
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Serve static files (uploads and reports)
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
// Créer le dossier reports s'il n'existe pas
const reportsDir = path.join(__dirname, 'uploads', 'reports');
if (!require('fs').existsSync(reportsDir)) {
  require('fs').mkdirSync(reportsDir, { recursive: true });
}

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Trop de requêtes depuis cette IP, veuillez réessayer plus tard.'
});
app.use('/api/', limiter);

// Middleware de debug pour voir toutes les requêtes API
app.use('/api', (req, res, next) => {
  console.log(`🔍 [SERVER] Requête ${req.method} ${req.originalUrl}`);
  console.log(`   Path: ${req.path}`);
  next();
});

// ============================================
// SWAGGER DOCUMENTATION
// ============================================

if (process.env.NODE_ENV !== 'production') {
  try {
    const swaggerUi = require('swagger-ui-express');
    const swaggerSpec = require('./src/config/swagger');
    
    app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
      customCss: '.swagger-ui .topbar { display: none }',
      customSiteTitle: 'Cipher Pol API Documentation'
    }));
  } catch (error) {
    console.warn('⚠️  Swagger UI non disponible:', error.message);
  }
}

// ============================================
// ROUTES
// ============================================

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// Prometheus metrics endpoint
app.get('/metrics', async (req, res) => {
  try {
    const { register } = require('./src/config/prometheus');
    res.set('Content-Type', register.contentType);
    res.end(await register.metrics());
  } catch (error) {
    console.warn('⚠️  Metrics endpoint error:', error.message);
    res.status(500).json({ error: 'Metrics not available' });
  }
});

// API Routes (chargement sécurisé)
const loadRoute = (path, routeName) => {
  try {
    return require(path);
  } catch (error) {
    console.warn(`⚠️  Route ${routeName} non disponible:`, error.message);
    return null;
  }
};

const routes = [
  { path: './src/routes/auth.routes', url: '/api/auth', name: 'auth' },
  { path: './src/routes/user.routes', url: '/api/users', name: 'users' },
  // IMPORTANT: course.routes doit être AVANT module.routes car module.routes utilise /api comme base
  // et pourrait intercepter /api/courses si enregistré avant
  // On enregistre course.routes en premier pour qu'il soit évalué avant module.routes
  { path: './src/routes/course.routes', url: '/api/courses', name: 'courses' },
  { path: './src/routes/exam.routes', url: '/api/exams', name: 'exams' },
  { path: './src/routes/grade.routes', url: '/api/grades', name: 'grades' },
  { path: './src/routes/message.routes', url: '/api/messages', name: 'messages' },
  { path: './src/routes/forum.routes', url: '/api/forum', name: 'forum' },
  { path: './src/routes/payment.routes', url: '/api/payments', name: 'payments' },
  { path: './src/routes/notification.routes', url: '/api/notifications', name: 'notifications' },
  { path: './src/routes/search.routes', url: '/api/search', name: 'search' },
  { path: './src/routes/sync.routes', url: '/api/sync', name: 'sync' },
  { path: './src/routes/analytics.routes', url: '/api/analytics', name: 'analytics' },
  { path: './src/routes/report.routes', url: '/api/reports', name: 'reports' },
  { path: './src/routes/certificate.routes', url: '/api/certificates', name: 'certificates' },
  { path: './src/routes/note.routes', url: '/api/notes', name: 'notes' },
  { path: './src/routes/learningPath.routes', url: '/api/learning-paths', name: 'learning-paths' },
  { path: './src/routes/specialization.routes', url: '/api/specializations', name: 'specializations' },
  { path: './src/routes/quiz.routes', url: '/api/quizzes', name: 'quizzes' },
  { path: './src/routes/lessonDiscussion.routes', url: '/api/discussions', name: 'discussions' },
  // IMPORTANT: module.routes ne doit PAS être enregistré avec /api comme base
  // car il intercepterait toutes les routes. On l'enregistrera manuellement après
];

routes.forEach(({ path, url, name }) => {
  const route = loadRoute(path, name);
  if (route) {
    // Ne pas enregistrer module.routes ici car il utilise /api comme base
    // et intercepterait toutes les routes. On l'enregistrera manuellement après.
    if (name === 'modules') {
      // On ne l'enregistre pas ici
      console.log(`⚠️ Route ${name} ignorée (sera enregistrée manuellement avec un chemin spécifique)`);
    } else {
      app.use(url, route);
    }
    // Toujours afficher pour les routes critiques
    if (name === 'reports' || name === 'courses' || name === 'exams' || name === 'modules') {
      console.log(`✅ Route ${name} enregistrée sur ${url}`);
      // Pour courses, vérifier que les routes sont bien chargées
      if (name === 'courses') {
        console.log(`   📋 Routes disponibles: GET ${url}/dashboard, GET ${url}/teacher/dashboard, GET ${url}/, GET ${url}/:id`);
      }
    } else if (process.env.NODE_ENV === 'development' && process.env.VERBOSE === 'true') {
      console.log(`✅ Route ${name} enregistrée sur ${url}`);
    }
  } else {
    // Toujours afficher les erreurs pour les routes critiques
    console.error(`❌ Route ${name} NON chargée (${path})`);
    if (name === 'reports') {
      console.error('⚠️  La route des rapports n\'a pas pu être chargée.');
      console.error('💡 Vérifiez que les dépendances sont installées: npm install pdfkit exceljs');
      console.error('💡 Vérifiez les erreurs ci-dessus pour plus de détails.');
    } else if (name === 'courses' || name === 'exams' || name === 'modules') {
      console.error(`⚠️  Route critique ${name} n'a pas pu être chargée!`);
      console.error(`   Path: ${path}`);
      console.error('💡 Vérifiez les erreurs ci-dessus pour plus de détails.');
    }
  }
});

// Enregistrer module.routes MANUELLEMENT avec un chemin spécifique pour éviter les conflits
// On l'enregistre APRÈS toutes les autres routes pour qu'il ne les intercepte pas
try {
  const moduleRoutes = require('./src/routes/module.routes');
  // Enregistrer uniquement pour les routes qui contiennent /modules
  // Le routeur module.routes utilise maintenant des chemins relatifs
  app.use('/api/courses/:courseId/modules', moduleRoutes);
  console.log('✅ Route modules enregistrée sur /api/courses/:courseId/modules');
} catch (error) {
  console.warn('⚠️  Route modules non disponible:', error.message);
}

// 404 handler
app.use('*', (req, res) => {
  // Ne pas logger les requêtes pour les fichiers statiques ou les routes connues
  if (!req.originalUrl.includes('/uploads') && !req.originalUrl.includes('/api-docs') && !req.originalUrl.includes('/metrics')) {
    console.log(`❌ Route non trouvée: ${req.method} ${req.originalUrl}`);
    console.log(`   Path: ${req.path}`);
    console.log(`   Base URL: ${req.baseUrl}`);
    console.log(`   Original URL: ${req.originalUrl}`);
    // Lister toutes les routes enregistrées pour debug
    if (req.originalUrl.includes('/courses/dashboard')) {
      console.log('⚠️  [DEBUG] Requête pour /courses/dashboard non trouvée');
      console.log('   Vérifiez que course.routes est bien enregistré sur /api/courses');
    }
  }
  res.status(404).json({
    success: false,
    message: 'Route non trouvée',
    path: req.originalUrl,
    method: req.method
  });
});

// Error handler
const errorHandler = require('./src/middleware/error.middleware');
app.use(errorHandler);

// ============================================
// SERVER START
// ============================================

async function startServer() {
  try {
    // Connecter toutes les bases de données (silencieux)
    try {
      await connectAllDBs();
    } catch (dbError) {
      console.error('⚠️  Erreur DB:', dbError.message);
    }
    
    // Initialiser Event Bus (optionnel, silencieux)
    try {
      const { initializeEventBus } = require('./src/events');
      await initializeEventBus();
    } catch (eventError) {
      // Silencieux
    }
    
    // Initialiser Socket.io (optionnel, silencieux)
    try {
      const SocketHandler = require('./src/socket/socketHandler');
      const socketHandler = new SocketHandler(server);
      app.set('socketHandler', socketHandler);
    } catch (socketError) {
      // Silencieux
    }
    
    // Démarrer les jobs automatiques (notifications d'examens)
    try {
      const examNotificationsJob = require('./src/jobs/examNotificationsJob');
      
      // Exécuter immédiatement au démarrage
      examNotificationsJob.run().catch(err => {
        console.warn('⚠️  Erreur job notifications initial:', err.message);
      });
      
      // Puis exécuter toutes les 6 heures (4 fois par jour)
      const NOTIFICATION_INTERVAL = 6 * 60 * 60 * 1000; // 6 heures en millisecondes
      setInterval(() => {
        examNotificationsJob.run().catch(err => {
          console.warn('⚠️  Erreur job notifications:', err.message);
        });
      }, NOTIFICATION_INTERVAL);
      
      if (process.env.NODE_ENV === 'development' && process.env.VERBOSE === 'true') {
        console.log('✅ Job de notifications d\'examens démarré (toutes les 6h)');
      }
    } catch (jobError) {
      console.warn('⚠️  Job de notifications non disponible:', jobError.message);
    }
    
    // Démarrer le serveur
    server.listen(PORT, () => {
      console.log(`🚀 Serveur démarré sur http://localhost:${PORT}`);
      if (process.env.NODE_ENV !== 'production') {
        console.log(`📚 API Docs: http://localhost:${PORT}/api-docs`);
      }
    });
  } catch (error) {
    console.error('❌ Erreur démarrage:', error.message);
    process.exit(1);
  }
}

// Gestion de l'arrêt propre
process.on('SIGTERM', async () => {
  console.log('👋 SIGTERM reçu, arrêt du serveur...');
  try {
    const { eventBus } = require('./src/events');
    if (eventBus && typeof eventBus.close === 'function') {
      await eventBus.close();
    }
  } catch (error) {
    console.warn('⚠️  Erreur lors de la fermeture de l\'Event Bus:', error.message);
  }
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('👋 SIGINT reçu, arrêt du serveur...');
  try {
    const { eventBus } = require('./src/events');
    if (eventBus && typeof eventBus.close === 'function') {
      await eventBus.close();
    }
  } catch (error) {
    console.warn('⚠️  Erreur lors de la fermeture de l\'Event Bus:', error.message);
  }
  process.exit(0);
});

// Démarrer le serveur avec gestion d'erreurs globale
startServer().catch((error) => {
  console.error('❌ Erreur fatale lors du démarrage:', error);
  console.error('Stack:', error.stack);
  process.exit(1);
});

// Gestion globale des erreurs non capturées
process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
  // Ne pas exit, juste logger
});

process.on('uncaughtException', (error) => {
  console.error('❌ Uncaught Exception:', error);
  console.error('Stack:', error.stack);
  process.exit(1);
});

