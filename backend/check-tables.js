require('dotenv').config();
const { postgres } = require('./src/config/database');

async function checkTables() {
  try {
    const result = await postgres.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
      ORDER BY table_name;
    `);
    
    console.log('📊 Tables dans PostgreSQL:');
    console.log('   Total:', result.rows.length);
    result.rows.forEach(row => {
      console.log('   -', row.table_name);
    });
    
    // Vérifier spécifiquement la table utilisateurs
    const userTableCheck = await postgres.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'utilisateurs'
      );
    `);
    
    console.log('\n🔍 Table "utilisateurs" existe:', userTableCheck.rows[0].exists);
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Erreur:', error.message);
    process.exit(1);
  }
}

checkTables();


