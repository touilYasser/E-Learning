require('dotenv').config();
const fs = require('fs').promises;
const path = require('path');
const { postgres } = require('./src/config/database');

async function initPostgreSQL() {
  try {
    const sqlFile = path.join(__dirname, 'src', 'scripts', 'init-postgres.sql');
    console.log('📄 Lecture du fichier SQL...');
    
    const sqlContent = await fs.readFile(sqlFile, 'utf-8');
    
    console.log('🔌 Exécution du script SQL complet...');
    
    // Exécuter tout le fichier en une seule fois
    await postgres.query(sqlContent);
    
    console.log('✅ PostgreSQL initialisé avec succès!');
    
    // Vérifier les tables créées
    const result = await postgres.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
      ORDER BY table_name;
    `);
    
    console.log('\n📊 Tables créées:');
    result.rows.forEach(row => {
      console.log('   ✅', row.table_name);
    });
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Erreur:', error.message);
    console.error('Stack:', error.stack);
    process.exit(1);
  }
}

initPostgreSQL();


