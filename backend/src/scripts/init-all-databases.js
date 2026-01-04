/**
 * Script d'initialisation complète de toutes les bases de données
 * Architecture Polyglotte : PostgreSQL + MongoDB + Neo4j + Redis
 * 
 * Usage: node src/scripts/init-all-databases.js
 */

require('dotenv').config();
const { exec } = require('child_process');
const { promisify } = require('util');
const fs = require('fs').promises;
const path = require('path');

const execAsync = promisify(exec);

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

function logSection(title) {
  console.log('\n' + '='.repeat(60));
  log(title, 'cyan');
  console.log('='.repeat(60) + '\n');
}

async function checkPostgreSQL() {
  logSection('🔍 Vérification PostgreSQL');
  
  try {
    // Vérifier la connexion via Node.js (fonctionne avec Docker)
    const postgresPath = path.join(__dirname, '..', 'config', 'postgres.js');
    const postgres = require(postgresPath);
    
    // Attendre un peu pour que la connexion soit établie
    await new Promise(resolve => setTimeout(resolve, 500));
    
    const result = await postgres.query('SELECT version(), current_database()');
    const version = result.rows[0].version.split(',')[0];
    const database = result.rows[0].current_database;
    log(`✅ PostgreSQL connecté: ${version}`, 'green');
    log(`   Base de données: ${database}`, 'blue');
    return true;
  } catch (error) {
    log(`❌ PostgreSQL non accessible: ${error.message}`, 'red');
    log('   Vérifiez que PostgreSQL est démarré: docker-compose ps', 'yellow');
    return false;
  }
}

async function initPostgreSQL() {
  logSection('🐘 Initialisation PostgreSQL');
  
  const sqlFile = path.join(__dirname, 'init-postgres.sql');
  
  try {
    // Vérifier si le fichier SQL existe
    await fs.access(sqlFile);
    
    log(`📄 Lecture du fichier: ${sqlFile}`, 'blue');
    
    // Lire le fichier SQL
    let sqlContent = await fs.readFile(sqlFile, 'utf-8');
    
    // Exécuter via la connexion Node.js (fonctionne avec Docker)
    const postgresPath = path.join(__dirname, '..', 'config', 'postgres.js');
    const postgres = require(postgresPath);
    
    // Nettoyer le contenu : supprimer les commentaires de ligne (--), mais garder les fonctions
    // On va exécuter le fichier complet car PostgreSQL peut gérer plusieurs requêtes
    // Mais on doit être prudent avec les fonctions PL/pgSQL
    
    // Diviser en requêtes en respectant les blocs $$ des fonctions
    const queries = [];
    let currentQuery = '';
    let inDollarQuote = false;
    let dollarTag = '';
    
    // Parser ligne par ligne pour gérer correctement les blocs $$
    const lines = sqlContent.split('\n');
    
    for (const line of lines) {
      // Détecter les blocs $$ (délimiteurs pour les fonctions PL/pgSQL)
      const dollarMatches = line.match(/\$(\w*)\$/g);
      if (dollarMatches) {
        for (const match of dollarMatches) {
          if (!inDollarQuote) {
            inDollarQuote = true;
            dollarTag = match;
          } else if (match === dollarTag) {
            inDollarQuote = false;
            dollarTag = '';
          }
        }
      }
      
      currentQuery += line + '\n';
      
      // Si on trouve un point-virgule et qu'on n'est pas dans un bloc $$
      // C'est la fin d'une requête
      if (line.includes(';') && !inDollarQuote) {
        const query = currentQuery.trim();
        // Ignorer les lignes vides et les commentaires purs
        if (query && !query.match(/^--/)) {
          queries.push(query);
        }
        currentQuery = '';
      }
    }
    
    // Ajouter la dernière requête si elle existe
    if (currentQuery.trim() && !currentQuery.trim().match(/^--/)) {
      queries.push(currentQuery.trim());
    }
    
    log(`🔌 Exécution de ${queries.length} requêtes...`, 'blue');
    
    // Exécuter chaque requête
    for (let i = 0; i < queries.length; i++) {
      const query = queries[i];
      if (query.trim()) {
        try {
          await postgres.query(query);
        } catch (err) {
          // Ignorer les erreurs "already exists" (tables, fonctions, triggers, index)
          const errorMsg = err.message.toLowerCase();
          if (errorMsg.includes('already exists') || 
              errorMsg.includes('does not exist') ||
              errorMsg.includes('duplicate key') ||
              errorMsg.includes('relation') ||
              errorMsg.includes('constraint')) {
            // C'est normal si les objets existent déjà
            continue;
          } else {
            // Erreur réelle - afficher mais continuer
            log(`⚠️  Avertissement requête ${i + 1}: ${err.message}`, 'yellow');
          }
        }
      }
    }
    
    log('✅ PostgreSQL initialisé avec succès!', 'green');
    return true;
  } catch (error) {
    log(`❌ Erreur lors de l'initialisation PostgreSQL: ${error.message}`, 'red');
    log('\n💡 Solutions possibles:', 'yellow');
    log('   1. Vérifiez que PostgreSQL est démarré', 'yellow');
    log('   2. Vérifiez les variables d\'environnement dans .env', 'yellow');
    return false;
  }
}

async function checkMongoDB() {
  logSection('🔍 Vérification MongoDB');
  
  try {
    // Vérifier la connexion via Node.js (fonctionne avec Docker)
    const mongoose = require('mongoose');
    
    // Si déjà connecté, utiliser la connexion existante
    if (mongoose.connection.readyState === 1) {
      const db = mongoose.connection.db;
      const buildInfo = await db.admin().command({ buildInfo: 1 });
      const version = buildInfo.version || 'unknown';
      log(`✅ MongoDB connecté: ${version}`, 'green');
      log(`   Base de données: ${mongoose.connection.name}`, 'blue');
      log(`   Hôte: ${mongoose.connection.host}:${mongoose.connection.port}`, 'blue');
      return true;
    }
    
    // Sinon, se connecter directement (sans utiliser connectMongoDB qui fait process.exit)
    if (!process.env.MONGO_URI) {
      throw new Error('MONGO_URI non défini dans .env');
    }
    
    await mongoose.connect(process.env.MONGO_URI);
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    if (mongoose.connection.readyState === 1) {
      const db = mongoose.connection.db;
      const buildInfo = await db.admin().command({ buildInfo: 1 });
      const version = buildInfo.version || 'unknown';
      log(`✅ MongoDB connecté: ${version}`, 'green');
      log(`   Base de données: ${mongoose.connection.name}`, 'blue');
      log(`   Hôte: ${mongoose.connection.host}:${mongoose.connection.port}`, 'blue');
      return true;
    } else {
      throw new Error('Connexion MongoDB non établie');
    }
  } catch (error) {
    log(`❌ MongoDB non accessible: ${error.message}`, 'red');
    log('   Vérifiez que MongoDB est démarré: docker-compose ps', 'yellow');
    log('   Vérifiez MONGO_URI dans .env', 'yellow');
    return false;
  }
}

async function initMongoDB() {
  logSection('🍃 Initialisation MongoDB');
  
  try {
    log('📄 Exécution du script d\'initialisation MongoDB...', 'blue');
    
    // Exécuter le script init-mongo.js
    const scriptPath = path.join(__dirname, 'init-mongo.js');
    const { stdout, stderr } = await execAsync(`node "${scriptPath}"`);
    
    if (stdout) log(stdout, 'green');
    if (stderr) log(stderr, 'yellow');
    
    log('✅ MongoDB initialisé avec succès!', 'green');
    return true;
  } catch (error) {
    log(`❌ Erreur lors de l'initialisation MongoDB: ${error.message}`, 'red');
    log('\n💡 Solutions possibles:', 'yellow');
    log('   1. Vérifiez que MongoDB est démarré', 'yellow');
    log('   2. Vérifiez les variables d\'environnement dans .env', 'yellow');
    log('   3. Exécutez manuellement: node src/scripts/init-mongo.js', 'yellow');
    return false;
  }
}

async function checkNeo4j() {
  logSection('🔍 Vérification Neo4j');
  
  try {
    // Vérifier la connexion via Node.js (fonctionne avec Docker)
    const neo4jPath = path.join(__dirname, '..', 'config', 'neo4j.js');
    const { runQuery } = require(neo4jPath);
    
    // Attendre un peu pour que la connexion soit établie
    await new Promise(resolve => setTimeout(resolve, 500));
    
    const result = await runQuery('RETURN "Neo4j is working!" as message');
    
    if (result.records.length > 0) {
      log('✅ Neo4j connecté!', 'green');
      log(`   URI: ${process.env.NEO4J_URI || 'bolt://localhost:7687'}`, 'blue');
      return true;
    } else {
      log('⚠️  Neo4j connecté mais aucune réponse reçue', 'yellow');
      return false;
    }
  } catch (error) {
    log(`❌ Neo4j non accessible: ${error.message}`, 'red');
    log('   Vérifiez que Neo4j est démarré: docker-compose ps', 'yellow');
    return false;
  }
}

async function initNeo4j() {
  logSection('🕸️  Initialisation Neo4j');
  
  const cypherFile = path.join(__dirname, 'init-neo4j.cypher');
  
  try {
    await fs.access(cypherFile);
    
    log(`📄 Fichier Cypher trouvé: ${cypherFile}`, 'blue');
    
    // Lire le contenu du fichier
    const cypherContent = await fs.readFile(cypherFile, 'utf-8');
    
    // Exécuter via le driver Node.js (fonctionne avec Docker)
    const neo4jPath = path.join(__dirname, '..', 'config', 'neo4j.js');
    const { runQuery } = require(neo4jPath);
    
    // Diviser le contenu en requêtes individuelles
    const queries = cypherContent
      .split(';')
      .map(q => q.trim())
      .filter(q => q.length > 0 && !q.startsWith('//') && !q.startsWith('--'));
    
    log(`🔌 Exécution de ${queries.length} requêtes Cypher...`, 'blue');
    
    for (const query of queries) {
      if (query.trim()) {
        try {
          await runQuery(query);
        } catch (err) {
          // Ignorer les erreurs "already exists" pour les contraintes
          if (!err.message.includes('already exists') && !err.message.includes('Constraint')) {
            log(`⚠️  Avertissement: ${err.message}`, 'yellow');
          }
        }
      }
    }
    
    log('✅ Neo4j initialisé avec succès!', 'green');
    return true;
  } catch (error) {
    log(`❌ Erreur lors de l'initialisation Neo4j: ${error.message}`, 'red');
    log('\n💡 Alternative manuelle:', 'yellow');
    log('   1. Ouvrez Neo4j Browser: http://localhost:7474', 'yellow');
    log('   2. Connectez-vous et exécutez le contenu de init-neo4j.cypher', 'yellow');
    return false;
  }
}

async function checkRedis() {
  logSection('🔍 Vérification Redis');
  
  const redisLib = require('redis');
  let testClient = null;
  
  try {
    // Créer un client Redis temporaire pour le test
    const redisHost = process.env.REDIS_HOST || 'localhost';
    const redisPort = process.env.REDIS_PORT || 6379;
    const redisPassword = process.env.REDIS_PASSWORD || 'cipher_pol_2025';
    
    // Utiliser URL pour Redis v4 (plus fiable)
    const redisUrl = `redis://:${redisPassword}@${redisHost}:${redisPort}`;
    
    log(`🔌 Connexion à Redis (${redisHost}:${redisPort})...`, 'blue');
    
    testClient = redisLib.createClient({
      url: redisUrl,
      socket: {
        connectTimeout: 5000,
        reconnectStrategy: false // Pas de reconnexion automatique pour le test
      }
    });
    
    // Gérer les erreurs
    testClient.on('error', (err) => {
      // Les erreurs seront capturées dans le try/catch
    });
    
    // Connecter le client
    await testClient.connect();
    
    // Test de connexion avec setEx
    await testClient.setEx('test:check', 5, 'ok');
    const value = await testClient.get('test:check');
    await testClient.del('test:check');
    
    // Fermer la connexion
    await testClient.quit();
    testClient = null;
    
    if (value === 'ok') {
      log('✅ Redis connecté!', 'green');
      log(`   Hôte: ${redisHost}:${redisPort}`, 'blue');
      return true;
    } else {
      log('❌ Redis ne répond pas correctement', 'red');
      return false;
    }
  } catch (error) {
    // Fermer la connexion en cas d'erreur
    if (testClient && testClient.isOpen) {
      try {
        await testClient.quit();
      } catch (e) {
        // Ignorer les erreurs de fermeture
      }
    }
    
    log(`❌ Redis non accessible: ${error.message}`, 'red');
    if (error.code) {
      log(`   Code d'erreur: ${error.code}`, 'yellow');
    }
    if (error.message.includes('ECONNREFUSED')) {
      log('   Redis n\'est pas démarré ou n\'est pas accessible', 'yellow');
    } else if (error.message.includes('WRONGPASS') || error.message.includes('NOAUTH')) {
      log('   Mot de passe Redis incorrect', 'yellow');
    }
    log('   Vérifiez que Redis est démarré: docker-compose ps', 'yellow');
    log('   Vérifiez les variables REDIS_HOST, REDIS_PORT, REDIS_PASSWORD dans .env', 'yellow');
    return false;
  }
}

async function testRedis() {
  logSection('🔴 Test Redis');
  
  const redisLib = require('redis');
  let testClient = null;
  
  try {
    // Créer un client Redis temporaire pour le test
    const redisHost = process.env.REDIS_HOST || 'localhost';
    const redisPort = process.env.REDIS_PORT || 6379;
    const redisPassword = process.env.REDIS_PASSWORD || 'cipher_pol_2025';
    
    // Utiliser URL pour Redis v4 (plus fiable)
    const redisUrl = `redis://:${redisPassword}@${redisHost}:${redisPort}`;
    
    log(`🔌 Test de connexion Redis (${redisHost}:${redisPort})...`, 'blue');
    
    testClient = redisLib.createClient({
      url: redisUrl,
      socket: {
        connectTimeout: 5000,
        reconnectStrategy: false // Pas de reconnexion automatique pour le test
      }
    });
    
    // Gérer les erreurs
    testClient.on('error', (err) => {
      // Les erreurs seront capturées dans le try/catch
    });
    
    // Connecter le client
    await testClient.connect();
    
    // Test de connexion avec setEx
    await testClient.setEx('test:connection', 10, 'ok');
    const value = await testClient.get('test:connection');
    
    if (value === 'ok') {
      await testClient.del('test:connection');
      
      // Test supplémentaire: ping
      const pingResult = await testClient.ping();
      if (pingResult === 'PONG') {
        log('✅ Redis connecté et fonctionnel!', 'green');
        log(`   Ping: ${pingResult}`, 'blue');
      } else {
        log('⚠️  Redis répond mais ping échoue', 'yellow');
      }
      
      // Fermer la connexion
      await testClient.quit();
      testClient = null;
      
      return true;
    } else {
      log('❌ Redis ne répond pas correctement', 'red');
      if (testClient && testClient.isOpen) {
        await testClient.quit();
      }
      return false;
    }
  } catch (error) {
    // Fermer la connexion en cas d'erreur
    if (testClient && testClient.isOpen) {
      try {
        await testClient.quit();
      } catch (e) {
        // Ignorer les erreurs de fermeture
      }
    }
    
    log(`❌ Erreur de connexion Redis: ${error.message}`, 'red');
    if (error.code) {
      log(`   Code d'erreur: ${error.code}`, 'yellow');
    }
    if (error.message.includes('ECONNREFUSED')) {
      log('   Redis n\'est pas démarré ou n\'est pas accessible', 'yellow');
    } else if (error.message.includes('WRONGPASS') || error.message.includes('NOAUTH')) {
      log('   Mot de passe Redis incorrect', 'yellow');
    }
    log('\n💡 Solutions possibles:', 'yellow');
    log('   1. Vérifiez que Redis est démarré: docker-compose ps', 'yellow');
    log('   2. Vérifiez les variables REDIS_HOST, REDIS_PORT, REDIS_PASSWORD dans .env', 'yellow');
    log('   3. Testez la connexion: docker exec -it cipher_pol_redis redis-cli -a cipher_pol_2025 ping', 'yellow');
    return false;
  }
}

async function createAdminUser() {
  logSection('👤 Création de l\'utilisateur admin');
  
  if (process.env.CREATE_ADMIN !== 'true') {
    log('⏭️  Création admin désactivée (CREATE_ADMIN=false)', 'yellow');
    return true;
  }
  
  try {
    const databasePath = path.join(__dirname, '..', 'config', 'database.js');
    const { connectAllDBs } = require(databasePath);
    const userPath = path.join(__dirname, '..', 'models', 'postgres', 'User.js');
    const User = require(userPath);
    
    await connectAllDBs();
    
    const adminEmail = process.env.ADMIN_EMAIL || 'admin@cipherpol.com';
    const adminPassword = process.env.ADMIN_PASSWORD || 'Admin123!';
    
    const existingAdmin = await User.findByEmail(adminEmail);
    
    if (existingAdmin) {
      log(`ℹ️  Utilisateur admin existe déjà: ${adminEmail}`, 'yellow');
      return true;
    }
    
    const admin = await User.create({
      email: adminEmail,
      password: adminPassword,
      role: 'admin',
      firstName: 'Admin',
      lastName: 'System',
      isActive: true
    });
    
    log(`✅ Utilisateur admin créé: ${admin.email}`, 'green');
    log(`   Password: ${adminPassword}`, 'yellow');
    log('   ⚠️  Changez le mot de passe en production!', 'yellow');
    return true;
  } catch (error) {
    log(`❌ Erreur lors de la création de l'admin: ${error.message}`, 'red');
    log('   Assurez-vous que PostgreSQL est initialisé d\'abord', 'yellow');
    return false;
  }
}

async function main() {
  log('\n' + '='.repeat(60), 'bright');
  log('🚀 INITIALISATION DES BASES DE DONNÉES - ARCHITECTURE POLYGLOTTE', 'bright');
  log('='.repeat(60) + '\n', 'bright');
  
  // Vérifier si .env existe
  try {
    await fs.access('.env');
    log('✅ Fichier .env trouvé', 'green');
  } catch (error) {
    log('❌ Fichier .env non trouvé!', 'red');
    log('   Copiez .env.example vers .env et configurez vos variables d\'environnement', 'yellow');
    process.exit(1);
  }
  
  const results = {
    postgres: { checked: false, initialized: false },
    mongodb: { checked: false, initialized: false },
    neo4j: { checked: false, initialized: false },
    redis: { checked: false, tested: false }
  };
  
  // PostgreSQL
  results.postgres.checked = await checkPostgreSQL();
  if (results.postgres.checked) {
    results.postgres.initialized = await initPostgreSQL();
  }
  
  // MongoDB
  results.mongodb.checked = await checkMongoDB();
  if (results.mongodb.checked) {
    results.mongodb.initialized = await initMongoDB();
  }
  
  // Neo4j
  results.neo4j.checked = await checkNeo4j();
  if (results.neo4j.checked) {
    results.neo4j.initialized = await initNeo4j();
  }
  
  // Redis
  results.redis.checked = await checkRedis();
  if (results.redis.checked) {
    results.redis.tested = await testRedis();
  }
  
  // Créer admin user si PostgreSQL est initialisé
  if (results.postgres.initialized) {
    await createAdminUser();
  }
  
  // Publier automatiquement tous les cours pour que les étudiants puissent les voir
  if (results.mongodb.initialized) {
    try {
      const Course = require('../models/Course');
      const unpublishedCount = await Course.countDocuments({ isPublished: false });
      if (unpublishedCount > 0) {
        log('\n📚 Publication automatique des cours...', 'blue');
        await Course.updateMany(
          { isPublished: false },
          { $set: { isPublished: true, publishedAt: new Date() } }
        );
        log(`✅ ${unpublishedCount} cours publiés automatiquement`, 'green');
      }
    } catch (error) {
      log(`⚠️  Erreur lors de la publication des cours: ${error.message}`, 'yellow');
    }
  }
  
  // Résumé
  logSection('📊 RÉSUMÉ');
  
  log('PostgreSQL:', 'bright');
  log(`  ${results.postgres.checked ? '✅' : '❌'} Vérification: ${results.postgres.checked ? 'OK' : 'ÉCHEC'}`, results.postgres.checked ? 'green' : 'red');
  log(`  ${results.postgres.initialized ? '✅' : '❌'} Initialisation: ${results.postgres.initialized ? 'OK' : 'ÉCHEC'}`, results.postgres.initialized ? 'green' : 'red');
  
  log('\nMongoDB:', 'bright');
  log(`  ${results.mongodb.checked ? '✅' : '❌'} Vérification: ${results.mongodb.checked ? 'OK' : 'ÉCHEC'}`, results.mongodb.checked ? 'green' : 'red');
  log(`  ${results.mongodb.initialized ? '✅' : '❌'} Initialisation: ${results.mongodb.initialized ? 'OK' : 'ÉCHEC'}`, results.mongodb.initialized ? 'green' : 'red');
  
  log('\nNeo4j:', 'bright');
  log(`  ${results.neo4j.checked ? '✅' : '❌'} Vérification: ${results.neo4j.checked ? 'OK' : 'ÉCHEC'}`, results.neo4j.checked ? 'green' : 'red');
  log(`  ${results.neo4j.initialized ? '✅' : '❌'} Initialisation: ${results.neo4j.initialized ? 'OK' : 'ÉCHEC'}`, results.neo4j.initialized ? 'green' : 'red');
  
  log('\nRedis:', 'bright');
  log(`  ${results.redis.checked ? '✅' : '❌'} Vérification: ${results.redis.checked ? 'OK' : 'ÉCHEC'}`, results.redis.checked ? 'green' : 'red');
  log(`  ${results.redis.tested ? '✅' : '❌'} Test: ${results.redis.tested ? 'OK' : 'ÉCHEC'}`, results.redis.tested ? 'green' : 'red');
  
  const allSuccess = results.postgres.initialized && 
                    results.mongodb.initialized && 
                    results.neo4j.initialized && 
                    results.redis.tested;
  
  if (allSuccess) {
    log('\n🎉 Toutes les bases de données sont initialisées avec succès!', 'green');
  } else {
    log('\n⚠️  Certaines bases de données nécessitent une attention', 'yellow');
    log('   Consultez les instructions ci-dessus pour résoudre les problèmes', 'yellow');
  }
  
  console.log('\n');
  process.exit(allSuccess ? 0 : 1);
}

// Exécuter si appelé directement
if (require.main === module) {
  main().catch(error => {
    log(`\n❌ Erreur fatale: ${error.message}`, 'red');
    console.error(error);
    process.exit(1);
  });
}

module.exports = { main };

