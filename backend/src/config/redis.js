const redis = require('redis');

const redisClient = redis.createClient({
  host: process.env.REDIS_HOST || 'localhost',
  port: process.env.REDIS_PORT || 6379,
  password: process.env.REDIS_PASSWORD || 'cipher_pol_2025',
  socket: {
    reconnectStrategy: (retries) => {
      if (retries > 10) {
        console.warn('⚠️  Redis: Trop de tentatives de reconnexion, abandon...');
        return false; // Arrêter les tentatives
      }
      return Math.min(retries * 100, 3000); // Délai exponentiel jusqu'à 3s
    },
    connectTimeout: 5000 // Timeout de 5 secondes
  }
});

let isConnected = false;
let connectionPromise = null;

redisClient.on('error', (err) => {
  // Log silencieux sauf si VERBOSE (évite les spams de reconnexion)
  if (process.env.VERBOSE === 'true') {
    console.error('❌ Redis Error:', err.message);
  }
  isConnected = false;
});

redisClient.on('connect', () => {
  // Silencieux
});

redisClient.on('ready', () => {
  // Silencieux
  isConnected = true;
});

redisClient.on('end', () => {
  // Silencieux
  isConnected = false;
});

// Fonction pour connecter Redis de manière asynchrone
const connectRedis = async () => {
  if (connectionPromise) {
    return connectionPromise;
  }
  
  connectionPromise = (async () => {
    try {
      if (!redisClient.isOpen && !redisClient.isReady) {
        await redisClient.connect();
        // Log silencieux sauf si VERBOSE
        if (process.env.VERBOSE === 'true') {
          console.log('✅ Redis connected');
        }
        isConnected = true;
      }
      return true;
    } catch (error) {
      // Log silencieux sauf si VERBOSE
      if (process.env.VERBOSE === 'true') {
        console.warn('⚠️  Redis non disponible:', error.message);
      }
      isConnected = false;
      return false;
    }
  })();
  
  return connectionPromise;
};

// Wrapper pour les méthodes Redis qui gère les erreurs gracieusement
const safeRedisCall = async (method, ...args) => {
  try {
    // Ne pas reconnecter automatiquement à chaque appel (évite les boucles)
    if (redisClient.isOpen || redisClient.isReady) {
      return await redisClient[method](...args);
    }
    return null;
  } catch (error) {
    // Log silencieux sauf si VERBOSE
    if (process.env.VERBOSE === 'true') {
      console.warn(`⚠️  Redis ${method} error:`, error.message);
    }
    return null;
  }
};

// Graceful shutdown (silencieux)
process.on('SIGINT', async () => {
  if (redisClient.isOpen) {
    await redisClient.quit();
  }
});

process.on('SIGTERM', async () => {
  if (redisClient.isOpen) {
    await redisClient.quit();
  }
});

// Exporter le client et les helpers
module.exports = Object.assign(redisClient, {
  connect: connectRedis,
  isConnected: () => isConnected,
  safeGet: (...args) => safeRedisCall('get', ...args),
  safeSet: (...args) => safeRedisCall('set', ...args),
  safeDel: (...args) => safeRedisCall('del', ...args),
  safeSetEx: (...args) => safeRedisCall('setEx', ...args),
  safeKeys: (...args) => safeRedisCall('keys', ...args)
});

