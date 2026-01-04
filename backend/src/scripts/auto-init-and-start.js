/**
 * Script d'initialisation automatique et démarrage
 * Exécute init-all automatiquement si nécessaire, puis démarre le serveur
 */

require('dotenv').config();
const { execSync, spawn } = require('child_process');
const path = require('path');
const postgres = require('../config/postgres');
const { connectMongoDB } = require('../config/mongodb');

const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m'
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

async function checkIfInitialized() {
  try {
    // Vérifier PostgreSQL
    const tablesCheck = await postgres.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name IN ('utilisateurs', 'etudiants', 'enseignants', 'inscriptions', 'notes')
    `);
    
    if (tablesCheck.rows.length < 5) {
      return { initialized: false, reason: 'Tables PostgreSQL manquantes' };
    }
    
    // Vérifier MongoDB
    await connectMongoDB({ exitOnError: false });
    
    return { initialized: true };
  } catch (error) {
    return { initialized: false, reason: error.message };
  }
}

async function runInit() {
  log('\n🔄 Initialisation des bases de données...\n', 'cyan');
  try {
    const initScript = path.join(__dirname, 'init-all-databases.js');
    execSync(`node "${initScript}"`, { 
      stdio: 'inherit',
      cwd: path.join(__dirname, '../..')
    });
    log('\n✅ Initialisation terminée!\n', 'green');
    return true;
  } catch (error) {
    log(`\n❌ Erreur lors de l'initialisation: ${error.message}\n`, 'red');
    return false;
  }
}


async function startServer() {
  log('\n🚀 Démarrage du serveur...\n', 'bright');
  log('   Le serveur va démarrer avec nodemon\n', 'blue');
  log('   Appuyez sur Ctrl+C pour arrêter\n', 'blue');
  
  // Démarrer nodemon
  const nodemon = spawn('npx', ['nodemon', 'server.js'], {
    stdio: 'inherit',
    shell: true,
    cwd: path.join(__dirname, '../..')
  });
  
  nodemon.on('error', (error) => {
    log(`\n❌ Erreur lors du démarrage: ${error.message}\n`, 'red');
    process.exit(1);
  });
  
  nodemon.on('exit', (code) => {
    process.exit(code);
  });
  
  // Gérer Ctrl+C
  process.on('SIGINT', () => {
    log('\n\n👋 Arrêt du serveur...\n', 'yellow');
    nodemon.kill();
    process.exit(0);
  });
}

async function main() {
  log('\n' + '='.repeat(60), 'bright');
  log('🎓 Cipher Pol E-Learning Platform', 'bright');
  log('='.repeat(60) + '\n', 'bright');
  
  // Vérifier l'état actuel
  log('🔍 Vérification de l\'état du projet...\n', 'cyan');
  const status = await checkIfInitialized();
  
  if (!status.initialized) {
    log(`⚠️  ${status.reason}\n`, 'yellow');
    const initSuccess = await runInit();
    if (!initSuccess) {
      log('\n❌ Impossible de continuer sans initialisation\n', 'red');
      process.exit(1);
    }
    log('✅ Bases de données initialisées!\n', 'green');
  } else {
    log('✅ Bases de données déjà initialisées!\n', 'green');
  }
  
  // Démarrer le serveur
  await startServer();
}

// Exécuter
main().catch((error) => {
  log(`\n❌ Erreur fatale: ${error.message}\n`, 'red');
  console.error(error);
  process.exit(1);
});

