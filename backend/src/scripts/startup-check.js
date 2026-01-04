/**
 * Script de vérification et initialisation automatique au démarrage
 * Initialise automatiquement tout ce qui manque
 */

require('dotenv').config();
const postgres = require('../config/postgres');
const { connectMongoDB, mongoose } = require('../config/mongodb');
const { runQuery } = require('../config/neo4j');
const redis = require('../config/redis');
const { execSync } = require('child_process');
const path = require('path');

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

async function checkPostgreSQL() {
  try {
    // Vérifier si les tables existent
    const tablesCheck = await postgres.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name IN ('utilisateurs', 'etudiants', 'enseignants', 'inscriptions', 'notes')
    `);
    
    if (tablesCheck.rows.length < 5) {
      return { ok: false, message: 'Tables PostgreSQL manquantes' };
    }
    
    // Vérifier qu'il y a au moins un utilisateur
    const usersCheck = await postgres.query('SELECT COUNT(*) as count FROM utilisateurs');
    if (parseInt(usersCheck.rows[0].count) === 0) {
      return { ok: false, message: 'Aucun utilisateur dans PostgreSQL' };
    }
    
    return { ok: true };
  } catch (error) {
    return { ok: false, message: error.message };
  }
}

async function checkMongoDB() {
  try {
    const mongoose = require('mongoose');
    if (mongoose.connection.readyState !== 1) {
      await connectMongoDB({ exitOnError: false });
    }
    
    const Course = require('../models/Course');
    const courseCount = await Course.countDocuments();
    
    return { ok: true, count: courseCount };
  } catch (error) {
    return { ok: false, message: error.message };
  }
}

async function checkNeo4j() {
  try {
    await runQuery('RETURN 1');
    return { ok: true };
  } catch (error) {
    return { ok: false, message: error.message };
  }
}

async function checkRedis() {
  try {
    if (typeof redis.connect === 'function' && !redis.isOpen) {
      await redis.connect();
    }
    return { ok: redis.isOpen || false };
  } catch (error) {
    return { ok: false, message: 'Redis non disponible (optionnel)' };
  }
}

async function autoInit() {
  log('\n🔄 Initialisation automatique en cours...\n', 'cyan');
  log('   (Cela peut prendre quelques secondes)\n', 'blue');
  
  try {
    // Appeler le script d'initialisation complet
    const initScript = path.join(__dirname, 'init-all-databases.js');
    execSync(`node "${initScript}"`, { 
      stdio: 'inherit',
      cwd: path.join(__dirname, '../..')
    });
    
    // Vérifier et créer des cours si nécessaire
    try {
      const { connectAllDBs } = require('../config/database');
      await connectAllDBs();
      
      const Course = require('../models/Course');
      const courseCount = await Course.countDocuments();
      
      if (courseCount === 0) {
        log('\n📚 Aucun cours trouvé. Création automatique de données de test...', 'yellow');
        log('   (Exécution de npm run seed)\n', 'blue');
        
        const seedScript = path.join(__dirname, '../seeders/index.js');
        execSync(`node "${seedScript}"`, { 
          stdio: 'inherit',
          cwd: path.join(__dirname, '../..')
        });
        
        log('\n✅ Données de test créées avec succès!', 'green');
      } else {
        // Publier automatiquement les cours non publiés
        const unpublished = await Course.countDocuments({ isPublished: false });
        if (unpublished > 0) {
          await Course.updateMany(
            { isPublished: false },
            { $set: { isPublished: true, publishedAt: new Date() } }
          );
          log(`\n   ✅ ${unpublished} cours publiés automatiquement`, 'green');
        }
      }
    } catch (error) {
      log(`\n   ⚠️  Erreur lors de la création/publication des cours: ${error.message}`, 'yellow');
      log('   💡 Exécutez manuellement: npm run seed', 'blue');
    }
    
    log('\n✅ Initialisation automatique terminée!\n', 'green');
    return true;
  } catch (error) {
    log(`\n❌ Erreur lors de l'initialisation: ${error.message}`, 'red');
    log('💡 Essayez manuellement: npm run init-all puis npm run seed\n', 'yellow');
    return false;
  }
}

async function main() {
  log('\n🔍 Vérification de l\'état du projet...\n', 'bright');
  
  const results = {
    postgres: await checkPostgreSQL(),
    mongodb: await checkMongoDB(),
    neo4j: await checkNeo4j(),
    redis: await checkRedis()
  };
  
  let allOk = true;
  let needsInit = false;
  
  // Afficher les résultats
  log('📊 État des bases de données:', 'cyan');
  
  if (results.postgres.ok) {
    log('   ✅ PostgreSQL: OK', 'green');
  } else {
    log(`   ❌ PostgreSQL: ${results.postgres.message}`, 'red');
    allOk = false;
    needsInit = true;
  }
  
  if (results.mongodb.ok) {
    const courseCount = results.mongodb.count || 0;
    if (courseCount === 0) {
      log(`   ⚠️  MongoDB: OK mais aucun cours trouvé`, 'yellow');
      allOk = false;
      needsInit = true;
    } else {
      log(`   ✅ MongoDB: OK (${courseCount} cours)`, 'green');
    }
  } else {
    log(`   ❌ MongoDB: ${results.mongodb.message}`, 'red');
    allOk = false;
    needsInit = true;
  }
  
  if (results.neo4j.ok) {
    log('   ✅ Neo4j: OK', 'green');
  } else {
    log(`   ❌ Neo4j: ${results.neo4j.message}`, 'red');
    allOk = false;
    needsInit = true;
  }
  
  if (results.redis.ok) {
    log('   ✅ Redis: OK', 'green');
  } else {
    log('   ⚠️  Redis: Non disponible (optionnel)', 'yellow');
  }
  
  console.log('');
  
  if (allOk) {
    log('✅ Toutes les bases de données sont prêtes!', 'green');
    log('🚀 Démarrage du serveur...\n', 'cyan');
    process.exit(0);
  } else {
    log('⚠️  Initialisation automatique nécessaire\n', 'yellow');
    
    // Initialiser automatiquement
    const initSuccess = await autoInit();
    
    if (initSuccess) {
      log('✅ Tout est prêt! Le serveur va démarrer...\n', 'green');
      process.exit(0);
    } else {
      log('❌ Échec de l\'initialisation automatique', 'red');
      log('💡 Essayez manuellement: npm run init-all\n', 'yellow');
      process.exit(1);
    }
  }
}

if (require.main === module) {
  main().catch(error => {
    log(`\n❌ Erreur: ${error.message}`, 'red');
    process.exit(1);
  });
}

module.exports = { main };

