const { Pool } = require('pg');

const postgres = new Pool({
  host: process.env.POSTGRES_HOST || 'localhost',
  port: process.env.POSTGRES_PORT || 5432,
  user: process.env.POSTGRES_USER || 'admin',
  password: process.env.POSTGRES_PASSWORD || 'cipher_pol_2025',
  database: process.env.POSTGRES_DB || 'cipher_pol',
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000, // 10 secondes pour Docker
});

// Handle connection events
postgres.on('connect', () => {
  console.log('✅ PostgreSQL connected');
});

postgres.on('error', (err) => {
  console.error('❌ PostgreSQL connection error:', err);
});

// Test connection (asynchrone, ne bloque pas le démarrage)
postgres.query('SELECT NOW()', (err, res) => {
  if (err) {
    // Ne pas afficher d'erreur ici, elle sera gérée lors de la première requête
    // console.error('❌ Error connecting to PostgreSQL:', err.message);
  } else {
    console.log('✅ PostgreSQL connection successful');
  }
});

// Graceful shutdown
process.on('SIGINT', async () => {
  await postgres.end();
  console.log('👋 PostgreSQL connection closed');
  process.exit(0);
});

module.exports = postgres;

