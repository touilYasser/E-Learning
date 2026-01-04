/**
 * Script pour créer un utilisateur de test
 * Usage: node src/scripts/create-test-user.js
 */

require('dotenv').config();
const bcrypt = require('bcrypt');
const { connectAllDBs } = require('../config/database');
const User = require('../models/postgres/User');

async function createTestUser() {
  try {
    console.log('🔌 Connexion aux bases de données...');
    await connectAllDBs();
    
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
    
    console.log(`\n👤 Création des utilisateurs de test...\n`);
    
    let createdCount = 0;
    let existingCount = 0;
    
    for (const userData of testUsers) {
      try {
        const existingUser = await User.findByEmail(userData.email);
        if (existingUser) {
          console.log(`ℹ️  ${userData.role.toUpperCase()} existe déjà: ${userData.email}`);
          existingCount++;
        } else {
          const user = await User.create(userData);
          console.log(`✅ ${userData.role.toUpperCase()} créé: ${userData.email}`);
          createdCount++;
        }
      } catch (error) {
        console.error(`❌ Erreur lors de la création de ${userData.role}: ${error.message}`);
      }
    }
    
    console.log(`\n📋 Identifiants de connexion:`);
    console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
    testUsers.forEach(user => {
      console.log(`   ${user.role.toUpperCase().padEnd(8)}: ${user.email.padEnd(20)} / ${user.password}`);
    });
    console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
    
    if (createdCount > 0) {
      console.log(`\n✅ ${createdCount} utilisateur(s) créé(s) avec succès!`);
    }
    if (existingCount > 0) {
      console.log(`ℹ️  ${existingCount} utilisateur(s) existait déjà`);
    }
    console.log(`\n⚠️  Changez les mots de passe en production!`);
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Erreur lors de la création de l\'utilisateur:', error.message);
    console.error(error.stack);
    process.exit(1);
  }
}

// Exécuter si appelé directement
if (require.main === module) {
  createTestUser();
}

module.exports = { createTestUser };

