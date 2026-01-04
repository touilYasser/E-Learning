/**
 * Script pour supprimer TOUTES les données de test de toutes les bases de données
 * ATTENTION: Ce script supprime TOUTES les données, pas seulement les données de test
 */

require('dotenv').config();
const { connectAllDBs, postgres } = require('../config/database');
const mongoose = require('mongoose');
const { runQuery } = require('../config/neo4j');

async function clearAllData() {
  try {
    console.log('🗑️  Suppression de toutes les données...\n');
    console.log('⚠️  ATTENTION: Cette opération est IRRÉVERSIBLE !\n');
    console.log('='.repeat(60));
    
    await connectAllDBs();
    console.log('✅ Bases de données connectées\n');

    // 1. Supprimer toutes les données PostgreSQL
    console.log('1️⃣ Suppression des données PostgreSQL...');
    
    // Supprimer dans l'ordre pour respecter les contraintes de clés étrangères
    await postgres.query('DELETE FROM notes');
    console.log('   ✅ Notes supprimées');
    
    await postgres.query('DELETE FROM inscriptions');
    console.log('   ✅ Inscriptions supprimées');
    
    await postgres.query('DELETE FROM paiements');
    console.log('   ✅ Paiements supprimés');
    
    await postgres.query('DELETE FROM etudiants');
    console.log('   ✅ Étudiants supprimés');
    
    await postgres.query('DELETE FROM enseignants');
    console.log('   ✅ Enseignants supprimés');
    
    await postgres.query('DELETE FROM utilisateurs');
    console.log('   ✅ Utilisateurs supprimés');
    
    // Réinitialiser les séquences
    await postgres.query('ALTER SEQUENCE utilisateurs_id_seq RESTART WITH 1');
    console.log('   ✅ Séquences réinitialisées');

    // 2. Supprimer toutes les données MongoDB
    console.log('\n2️⃣ Suppression des données MongoDB...');
    
    const db = mongoose.connection.db;
    
    // Supprimer toutes les collections
    const collections = await db.listCollections().toArray();
    
    for (const collection of collections) {
      await db.collection(collection.name).deleteMany({});
      console.log(`   ✅ Collection "${collection.name}" vidée`);
    }

    // 3. Supprimer toutes les données Neo4j
    console.log('\n3️⃣ Suppression des données Neo4j...');
    
    try {
      // Supprimer toutes les relations
      await runQuery('MATCH ()-[r]-() DELETE r');
      console.log('   ✅ Relations supprimées');
      
      // Supprimer tous les nœuds
      await runQuery('MATCH (n) DELETE n');
      console.log('   ✅ Nœuds supprimés');
    } catch (neo4jError) {
      console.warn('   ⚠️  Erreur Neo4j (peut être normal si vide):', neo4jError.message);
    }

    // 4. Vérification finale
    console.log('\n4️⃣ Vérification finale...');
    
    const userCount = await postgres.query('SELECT COUNT(*) as count FROM utilisateurs');
    const courseCount = await mongoose.connection.db.collection('courses').countDocuments();
    
    console.log(`   ✅ Utilisateurs restants: ${userCount.rows[0].count}`);
    console.log(`   ✅ Cours restants: ${courseCount}`);
    
    console.log('\n' + '='.repeat(60));
    console.log('✅ Suppression terminée avec succès !');
    console.log('='.repeat(60));
    console.log('\n💡 Vous pouvez maintenant exécuter:');
    console.log('   npm run seed    (pour réinitialiser les données)');
    console.log('   npm run init-all (pour réinitialiser les bases de données)\n');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Erreur lors de la suppression:', error);
    process.exit(1);
  }
}

if (require.main === module) {
  // Demander confirmation
  const readline = require('readline');
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });
  
  rl.question('⚠️  Êtes-vous SÛR de vouloir supprimer TOUTES les données ? (tapez "OUI" pour confirmer): ', (answer) => {
    if (answer === 'OUI') {
      rl.close();
      clearAllData();
    } else {
      console.log('❌ Opération annulée');
      rl.close();
      process.exit(0);
    }
  });
}

module.exports = { clearAllData };

