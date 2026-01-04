/**
 * Script de migration pour ajouter les champs reset password
 * Usage: node src/scripts/migrate-reset-password.js
 */

require('dotenv').config();
const { postgres } = require('../config/database');
const fs = require('fs').promises;
const path = require('path');

async function migrate() {
  try {
    console.log('🔌 Connexion à PostgreSQL...');
    await postgres.query('SELECT NOW()');
    console.log('✅ Connexion PostgreSQL réussie\n');

    // Vérifier si la table utilisateurs existe
    console.log('🔍 Vérification de l\'existence de la table utilisateurs...');
    const tableCheck = await postgres.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'utilisateurs'
      );
    `);
    
    if (!tableCheck.rows[0].exists) {
      console.error('❌ La table "utilisateurs" n\'existe pas !');
      console.error('💡 Vous devez d\'abord exécuter : npm run init-all');
      console.error('   Cela créera toutes les tables nécessaires.\n');
      process.exit(1);
    }
    console.log('✅ Table utilisateurs trouvée\n');

    console.log('📝 Exécution de la migration...');
    const sqlPath = path.join(__dirname, 'add-reset-password-fields.sql');
    const sql = await fs.readFile(sqlPath, 'utf-8');

    await postgres.query(sql);
    console.log('✅ Migration exécutée avec succès\n');

    // Vérifier que les colonnes existent
    const checkQuery = `
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'utilisateurs' 
      AND column_name IN ('reset_password_token', 'reset_password_expire')
    `;
    const result = await postgres.query(checkQuery);
    
    if (result.rows.length === 2) {
      console.log('✅ Vérification réussie : Les colonnes existent');
      console.log('   - reset_password_token');
      console.log('   - reset_password_expire\n');
    } else {
      console.warn('⚠️  Certaines colonnes manquent :', result.rows.map(r => r.column_name));
    }

    console.log('🎉 Migration terminée avec succès !');
    process.exit(0);
  } catch (error) {
    console.error('❌ Erreur lors de la migration:', error.message);
    console.error(error);
    process.exit(1);
  }
}

migrate();

