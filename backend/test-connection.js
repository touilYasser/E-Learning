/**
 * Script de test de connexion à toutes les bases de données
 * Architecture Polyglotte : PostgreSQL + MongoDB + Neo4j + Redis
 * 
 * Usage: npm run test-connection
 */

require('dotenv').config();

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

async function testPostgreSQL() {
  logSection('🐘 Test PostgreSQL');
  
  try {
    const postgres = require('./src/config/postgres');
    
    const result = await postgres.query('SELECT version(), current_database(), current_user');
    const version = result.rows[0].version;
    const database = result.rows[0].current_database;
    const user = result.rows[0].current_user;
    
    log(`✅ PostgreSQL connecté!`, 'green');
    log(`   Base de données: ${database}`, 'blue');
    log(`   Utilisateur: ${user}`, 'blue');
    log(`   Version: ${version.split(',')[0]}`, 'blue');
    
    // Tester si les tables existent
    const tablesResult = await postgres.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
      ORDER BY table_name
    `);
    
    if (tablesResult.rows.length > 0) {
      log(`   Tables trouvées: ${tablesResult.rows.length}`, 'green');
      log(`   ${tablesResult.rows.map(r => r.table_name).join(', ')}`, 'blue');
    } else {
      log(`   ⚠️  Aucune table trouvée. Exécutez: npm run init-all`, 'yellow');
    }
    
    // Ne pas fermer le pool, il peut être réutilisé
    return true;
  } catch (error) {
    log(`❌ Erreur de connexion PostgreSQL: ${error.message}`, 'red');
    log('   Vérifiez que PostgreSQL est démarré et les credentials dans .env', 'yellow');
    return false;
  }
}

async function testMongoDB() {
  logSection('🍃 Test MongoDB');
  
  try {
    const { connectMongoDB, mongoose } = require('./src/config/mongodb');
    
    await connectMongoDB();
    
    // Attendre un peu pour que la connexion soit établie
    await new Promise(resolve => setTimeout(resolve, 500));
    
    // Test simple avec la base de données
    const db = mongoose.connection.db;
    
    // Tester avec une opération simple
    let collections = [];
    let version = 'unknown';
    
    try {
      // Essayer de lister les collections
      collections = await db.listCollections().toArray();
    } catch (e) {
      // Si l'authentification échoue, c'est probablement normal
      // MongoDB se connecte mais certaines opérations nécessitent auth
      log(`   ⚠️  Connexion établie mais authentification requise pour certaines opérations`, 'yellow');
      log(`   Vérifiez votre MONGO_URI dans .env (doit inclure username:password)`, 'yellow');
    }
    
    // Obtenir la version si possible
    try {
      const buildInfo = await db.admin().command({ buildInfo: 1 });
      version = buildInfo.version || 'unknown';
    } catch (e) {
      // Ignore si échoue
    }
    
    log(`✅ MongoDB connecté!`, 'green');
    log(`   Base de données: ${mongoose.connection.name}`, 'blue');
    log(`   Hôte: ${mongoose.connection.host}:${mongoose.connection.port}`, 'blue');
    if (version !== 'unknown') {
      log(`   Version: ${version}`, 'blue');
    }
    
    if (collections.length > 0) {
      log(`   Collections trouvées: ${collections.length}`, 'green');
      log(`   ${collections.map(c => c.name).join(', ')}`, 'blue');
    } else {
      log(`   ⚠️  Aucune collection trouvée.`, 'yellow');
    }
    
    await mongoose.connection.close();
    return true;
  } catch (error) {
    log(`❌ Erreur de connexion MongoDB: ${error.message}`, 'red');
    log('   Vérifiez que MongoDB est démarré et les credentials dans .env', 'yellow');
    return false;
  }
}

async function testNeo4j() {
  logSection('🕸️  Test Neo4j');
  
  try {
    const { runQuery } = require('./src/config/neo4j');
    
    // Test simple avec une requête qui fonctionne dans toutes les versions
    const result = await runQuery('RETURN "Neo4j is working!" as message, datetime() as currentTime');
    
    if (result.records.length > 0) {
      const record = result.records[0];
      const message = record.get('message');
      const currentTime = record.get('currentTime');
      
      log(`✅ Neo4j connecté!`, 'green');
      log(`   Message: ${message}`, 'blue');
      log(`   Heure actuelle: ${currentTime}`, 'blue');
      
      // Compter les nœuds
      try {
        const countResult = await runQuery('MATCH (n) RETURN count(n) as nodeCount');
        const nodeCount = countResult.records[0]?.get('nodeCount') || 0;
        log(`   Nœuds dans la base: ${nodeCount}`, 'blue');
      } catch (e) {
        // Ignore si la requête échoue
      }
      
      return true;
    } else {
      log(`⚠️  Neo4j connecté mais aucune réponse reçue`, 'yellow');
      return false;
    }
  } catch (error) {
    log(`❌ Erreur de connexion Neo4j: ${error.message}`, 'red');
    log('   Vérifiez que Neo4j est démarré et les credentials dans .env', 'yellow');
    log('   Neo4j Browser: http://localhost:7474', 'yellow');
    return false;
  }
}

async function testRedis() {
  logSection('🔴 Test Redis');
  
  try {
    const redis = require('./src/config/redis');
    
    // Attendre un peu pour la connexion
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Test de connexion
    await redis.set('test:connection', 'ok', 'EX', 10);
    const value = await redis.get('test:connection');
    
    if (value === 'ok') {
      await redis.del('test:connection');
      
      // Obtenir des informations
      const info = await redis.info('server');
      const versionMatch = info.match(/redis_version:([^\r\n]+)/);
      const version = versionMatch ? versionMatch[1] : 'unknown';
      
      log(`✅ Redis connecté!`, 'green');
      log(`   Version: ${version}`, 'blue');
      const redisHost = process.env.REDIS_HOST || 'localhost';
      const redisPort = process.env.REDIS_PORT || 6379;
      log(`   Hôte: ${redisHost}:${redisPort}`, 'blue');
      
      // Test de performance
      const start = Date.now();
      for (let i = 0; i < 100; i++) {
        await redis.set(`test:perf:${i}`, 'value');
        await redis.get(`test:perf:${i}`);
        await redis.del(`test:perf:${i}`);
      }
      const duration = Date.now() - start;
      log(`   Performance: 300 ops en ${duration}ms (${(300/duration*1000).toFixed(0)} ops/sec)`, 'blue');
      
      await redis.quit();
      return true;
    } else {
      log(`❌ Redis ne répond pas correctement`, 'red');
      await redis.quit();
      return false;
    }
  } catch (error) {
    log(`❌ Erreur de connexion Redis: ${error.message}`, 'red');
    log('   Vérifiez que Redis est démarré et les credentials dans .env', 'yellow');
    return false;
  }
}

async function main() {
  log('\n' + '='.repeat(60), 'bright');
  log('🧪 TEST DE CONNEXION - ARCHITECTURE POLYGLOTTE', 'bright');
  log('='.repeat(60) + '\n', 'bright');
  
  // Vérifier si .env existe
  try {
    const fs = require('fs');
    await fs.promises.access('.env');
    log('✅ Fichier .env trouvé\n', 'green');
  } catch (error) {
    log('❌ Fichier .env non trouvé!', 'red');
    log('   Copiez .env.example vers .env et configurez vos variables d\'environnement\n', 'yellow');
    process.exit(1);
  }
  
  const results = {
    postgres: false,
    mongodb: false,
    neo4j: false,
    redis: false
  };
  
  // Tester chaque base de données
  results.postgres = await testPostgreSQL();
  results.mongodb = await testMongoDB();
  results.neo4j = await testNeo4j();
  results.redis = await testRedis();
  
  // Résumé
  logSection('📊 RÉSUMÉ DES CONNEXIONS');
  
  log('PostgreSQL:', 'bright');
  log(`  ${results.postgres ? '✅' : '❌'} ${results.postgres ? 'Connecté' : 'Échec'}`, results.postgres ? 'green' : 'red');
  
  log('\nMongoDB:', 'bright');
  log(`  ${results.mongodb ? '✅' : '❌'} ${results.mongodb ? 'Connecté' : 'Échec'}`, results.mongodb ? 'green' : 'red');
  
  log('\nNeo4j:', 'bright');
  log(`  ${results.neo4j ? '✅' : '❌'} ${results.neo4j ? 'Connecté' : 'Échec'}`, results.neo4j ? 'green' : 'red');
  
  log('\nRedis:', 'bright');
  log(`  ${results.redis ? '✅' : '❌'} ${results.redis ? 'Connecté' : 'Échec'}`, results.redis ? 'green' : 'red');
  
  const allConnected = results.postgres && results.mongodb && results.neo4j && results.redis;
  
  if (allConnected) {
    log('\n🎉 Toutes les bases de données sont connectées!', 'green');
    log('   Vous pouvez maintenant initialiser les bases de données:', 'blue');
    log('   npm run init-all\n', 'bright');
  } else {
    log('\n⚠️  Certaines bases de données ne sont pas connectées', 'yellow');
    log('   Consultez les messages ci-dessus pour résoudre les problèmes\n', 'yellow');
  }
  
  process.exit(allConnected ? 0 : 1);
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
