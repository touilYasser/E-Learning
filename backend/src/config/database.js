const postgres = require('./postgres');
const { connectMongoDB, mongoose } = require('./mongodb');
const { driver, getSession, runQuery } = require('./neo4j');
const redis = require('./redis');
const fs = require('fs').promises;
const path = require('path');

/**
 * Crée les utilisateurs de test pour tous les rôles s'ils n'existent pas
 */
const ensureTestUserExists = async () => {
  try {
    const User = require('../models/postgres/User');
    
    // Liste des utilisateurs de test à créer
    const testUsers = [
      {
        email: 'admin@test.com',
        password: 'Admin123!',
        role: 'admin',
        firstName: 'Admin',
        lastName: 'Test',
        isActive: true
      },
      {
        email: 'teacher@test.com',
        password: 'Teacher123!',
        role: 'teacher',
        firstName: 'Teacher',
        lastName: 'Test',
        isActive: true
      },
      {
        email: 'student@test.com',
        password: 'Test123!',
        role: 'student',
        firstName: 'Student',
        lastName: 'Test',
        isActive: true
      }
    ];
    
    let createdCount = 0;
    
    for (const userData of testUsers) {
      try {
        const existingUser = await User.findByEmail(userData.email);
        if (!existingUser) {
          await User.create(userData);
          createdCount++;
        }
      } catch (error) {
        // Silencieux
      }
    }
    
    // Logs silencieux sauf si VERBOSE
    if (createdCount > 0 && process.env.VERBOSE === 'true') {
      console.log(`📋 Identifiants de test créés:`);
      testUsers.forEach(user => {
        console.log(`   ${user.role.toUpperCase()}: ${user.email} / ${user.password}`);
      });
    }
  } catch (error) {
    // Ignorer les erreurs silencieusement
  }
};

/**
 * Vérifie si la table utilisateurs existe dans PostgreSQL
 */
const checkPostgresTables = async () => {
  try {
    const result = await postgres.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'utilisateurs'
      );
    `);
    return result.rows[0].exists;
  } catch (error) {
    console.error('❌ Erreur lors de la vérification des tables PostgreSQL:', error.message);
    return false;
  }
};

/**
 * Initialise les tables PostgreSQL si elles n'existent pas
 */
const initPostgresTables = async () => {
  try {
    const sqlFile = path.join(__dirname, '..', 'scripts', 'init-postgres.sql');
    
    // Vérifier si le fichier existe
    try {
      await fs.access(sqlFile);
    } catch (error) {
      console.error(`❌ Fichier SQL non trouvé: ${sqlFile}`);
      return false;
    }
    
    // Log silencieux
    let sqlContent = await fs.readFile(sqlFile, 'utf-8');
    
    // Supprimer les commentaires de ligne (-- comment)
    // mais garder les commentaires dans les fonctions PL/pgSQL (entre $$)
    const lines = sqlContent.split('\n');
    const cleanedLines = [];
    let inDollarQuote = false;
    let dollarTag = '';
    
    for (let line of lines) {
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
      
      // Supprimer les commentaires de ligne seulement si on n'est pas dans un bloc $$
      if (!inDollarQuote && line.trim().startsWith('--')) {
        continue; // Ignorer cette ligne de commentaire
      }
      
      cleanedLines.push(line);
    }
    
    sqlContent = cleanedLines.join('\n');
    
    // Parser les requêtes en respectant les blocs $$
    const queries = [];
    let currentQuery = '';
    inDollarQuote = false;
    dollarTag = '';
    
    // Utiliser une regex plus robuste pour diviser les requêtes
    // On va chercher les points-virgules qui ne sont pas dans des blocs $$
    const chars = sqlContent.split('');
    let i = 0;
    
    while (i < chars.length) {
      const char = chars[i];
      currentQuery += char;
      
      // Détecter les blocs $$
      if (char === '$' && i < chars.length - 1) {
        // Vérifier si c'est le début ou la fin d'un bloc $$
        let dollarBlock = '';
        let j = i;
        while (j < chars.length && chars[j] === '$') {
          dollarBlock += chars[j];
          j++;
        }
        
        if (dollarBlock.length >= 2) {
          // C'est un bloc $$, trouver le tag
          const remaining = sqlContent.substring(i);
          const dollarMatch = remaining.match(/^\$(\w*)\$/);
          if (dollarMatch) {
            if (!inDollarQuote) {
              inDollarQuote = true;
              dollarTag = dollarMatch[0];
            } else if (dollarMatch[0] === dollarTag) {
              inDollarQuote = false;
              dollarTag = '';
            }
          }
        }
      }
      
      // Si on trouve un point-virgule et qu'on n'est pas dans un bloc $$
      if (char === ';' && !inDollarQuote) {
        const query = currentQuery.trim();
        if (query && query.length > 0) {
          queries.push(query);
        }
        currentQuery = '';
      }
      
      i++;
    }
    
    // Ajouter la dernière requête si elle existe
    if (currentQuery.trim() && currentQuery.trim().length > 0) {
      queries.push(currentQuery.trim());
    }
    
    // Filtrer les requêtes vides
    const validQueries = queries.filter(q => q.trim().length > 0 && !q.trim().match(/^\s*--/));
    
    // Log silencieux
    
    // Exécuter chaque requête dans une transaction pour garantir la cohérence
    const client = await postgres.connect();
    
    try {
      await client.query('BEGIN');
      
      let successCount = 0;
      let skipCount = 0;
      let errorCount = 0;
      
      for (let i = 0; i < validQueries.length; i++) {
        const query = validQueries[i].trim();
        if (!query || query.length === 0) continue;
        
        // Identifier le type de requête
        const queryUpper = query.toUpperCase();
        const isDropTable = queryUpper.startsWith('DROP TABLE');
        const isCreateTable = queryUpper.startsWith('CREATE TABLE');
        const isCreateIndex = queryUpper.startsWith('CREATE INDEX');
        const isCreateFunction = queryUpper.startsWith('CREATE OR REPLACE FUNCTION') || queryUpper.startsWith('CREATE FUNCTION');
        const isCreateTrigger = queryUpper.startsWith('CREATE TRIGGER') || queryUpper.startsWith('CREATE OR REPLACE TRIGGER');
        
        try {
          await client.query(query);
          successCount++;
          
          // Logs silencieux sauf si VERBOSE
          if (process.env.VERBOSE === 'true' && isCreateTable) {
            const tableName = query.match(/CREATE TABLE\s+(\w+)/i)?.[1];
            if (tableName) {
              console.log(`   ✅ Table créée: ${tableName}`);
            }
          }
        } catch (err) {
          const errorMsg = err.message.toLowerCase();
          
          // Erreurs à ignorer (normales)
          if (isDropTable && errorMsg.includes('does not exist')) {
            skipCount++;
            continue;
          } else if (errorMsg.includes('already exists')) {
            skipCount++;
            continue;
          } else if (errorMsg.includes('duplicate key') || errorMsg.includes('duplicate')) {
            skipCount++;
            continue;
          } else if (errorMsg.includes('relation') && errorMsg.includes('does not exist') && 
                     (isCreateIndex || isCreateTrigger)) {
            // Index ou trigger sur une table qui n'existe pas encore - peut arriver si l'ordre est mauvais
            console.warn(`⚠️  Requête ${i + 1} ignorée (dépendance manquante): ${err.message.split('\n')[0]}`);
            skipCount++;
            continue;
          } else {
            // Erreur réelle
            errorCount++;
            console.error(`❌ Erreur requête ${i + 1}: ${err.message.split('\n')[0]}`);
            console.error(`   Type: ${isCreateTable ? 'CREATE TABLE' : isCreateIndex ? 'CREATE INDEX' : isCreateTrigger ? 'CREATE TRIGGER' : 'AUTRE'}`);
            console.error(`   Requête: ${query.substring(0, 150)}...`);
          }
        }
      }
      
      await client.query('COMMIT');
      
      // Vérifier que les tables existent maintenant
      const tablesExist = await checkPostgresTables();
      if (!tablesExist) {
        if (process.env.VERBOSE === 'true') {
          console.error('❌ Tables non créées. Exécutez: npm run init-all');
        }
        return false;
      }
      return true;
    } catch (error) {
      await client.query('ROLLBACK');
      console.error('❌ Erreur dans la transaction, rollback effectué');
      throw error;
    } finally {
      client.release();
    }
  } catch (error) {
    console.error(`❌ Erreur lors de l'initialisation PostgreSQL: ${error.message}`);
    console.error(error.stack);
    return false;
  }
};

// Initialize all database connections
const connectAllDBs = async () => {
  const verbose = process.env.VERBOSE === 'true';
  try {
    // Test PostgreSQL connection (silencieux)
    try {
      await postgres.query('SELECT NOW()');
      
      // Vérifier si les tables existent
      const tablesExist = await checkPostgresTables();
      if (!tablesExist) {
        if (verbose) console.log('⚠️  Initialisation PostgreSQL...');
        const initialized = await initPostgresTables();
        if (!initialized && verbose) {
          console.error('❌ Échec initialisation. Exécutez: npm run init-all');
        }
      }
      
      // Créer un utilisateur de test s'il n'existe pas (silencieux)
      await ensureTestUserExists();
    } catch (err) {
      if (verbose) console.error('❌ PostgreSQL:', err.message);
    }
    
    // Connect MongoDB (silencieux)
    try {
      await connectMongoDB({ exitOnError: false });
    } catch (err) {
      if (verbose) console.error('❌ MongoDB:', err.message);
    }
    
    // Test Neo4j connection (silencieux)
    try {
      await driver.verifyConnectivity();
    } catch (err) {
      if (verbose) console.error('❌ Neo4j:', err.message);
    }
    
    // Redis connection (optional, silencieux)
    // Ne pas appeler connect() automatiquement - laisser Redis se connecter à la demande
    // Cela évite les boucles de reconnexion
    
    return {
      postgres,
      mongo: mongoose,
      neo4j: { driver, getSession, runQuery },
      redis
    };
  } catch (error) {
    if (verbose) console.error('❌ Erreur DB:', error.message);
    return {
      postgres: null,
      mongo: null,
      neo4j: null,
      redis: null
    };
  }
};

module.exports = {
  connectAllDBs,
  checkPostgresTables,
  initPostgresTables,
  postgres,
  mongo: mongoose,
  neo4j: { driver, getSession, runQuery },
  redis
};
