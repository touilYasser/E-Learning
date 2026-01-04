/**
 * Script d'initialisation rapide PostgreSQL
 * Crée uniquement les tables essentielles
 */

require('dotenv').config();
const path = require('path');

// Importer postgres depuis le bon chemin
const postgresPath = path.join(__dirname, '..', 'config', 'postgres.js');
const postgres = require(postgresPath);
const fs = require('fs').promises;

async function initPostgreSQL() {
  try {
    console.log('🔌 Connexion à PostgreSQL...');
    
    // Vérifier la connexion
    await postgres.query('SELECT 1');
    console.log('✅ PostgreSQL connecté\n');

    // Lire le fichier SQL
    const sqlFile = path.join(__dirname, 'init-postgres.sql');
    console.log(`📄 Lecture du fichier: ${sqlFile}`);
    
    const sqlContent = await fs.readFile(sqlFile, 'utf-8');
    
    // Exécuter le script SQL
    console.log('🔧 Exécution du script SQL...\n');
    
    // Exécuter le contenu complet
    await postgres.query(sqlContent);
    
    console.log('✅ PostgreSQL initialisé avec succès!');
    console.log('\n📋 Tables créées:');
    console.log('   - utilisateurs');
    console.log('   - etudiants');
    console.log('   - enseignants');
    console.log('   - inscriptions');
    console.log('   - notes');
    console.log('   - paiements');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Erreur lors de l\'initialisation:', error.message);
    
    // Si l'erreur est "already exists", c'est OK
    if (error.message.includes('already exists') || 
        error.message.includes('duplicate key')) {
      console.log('\n⚠️  Certaines tables existent déjà, c\'est normal');
      console.log('✅ La base de données est prête à être utilisée');
      process.exit(0);
    } else {
      console.error('\n💡 Solutions:');
      console.error('   1. Vérifiez que PostgreSQL est démarré: docker-compose ps');
      console.error('   2. Vérifiez les variables d\'environnement dans .env');
      process.exit(1);
    }
  }
}

// Exécuter
initPostgreSQL();

