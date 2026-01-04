const path = require('path');
require('dotenv').config();
const postgres = require('../config/postgres');
const User = require('../models/postgres/User');
const Teacher = require('../models/postgres/Teacher');

async function createTestTeacher() {
  try {
    console.log('🔌 Test de connexion à PostgreSQL...');
    // Tester la connexion
    try {
      await postgres.query('SELECT NOW()');
      console.log('✅ Connexion PostgreSQL réussie');
    } catch (err) {
      console.error('❌ Impossible de se connecter à PostgreSQL:', err.message);
      process.exit(1);
    }
    
    const teacherEmail = 'teacher@example.com';
    const teacherPassword = 'password123';
    
    // Vérifier si l'utilisateur existe déjà
    const existingUser = await User.findByEmail(teacherEmail);
    
    if (existingUser) {
      console.log(`ℹ️  L'utilisateur ${teacherEmail} existe déjà.`);
      console.log(`   ID: ${existingUser.id}`);
      console.log(`   Rôle: ${existingUser.role}`);
      
      // Vérifier si c'est un teacher
      if (existingUser.role === 'teacher') {
        const teacherProfile = await Teacher.findById(existingUser.id);
        if (teacherProfile) {
          console.log('✅ Profil teacher trouvé:');
          console.log(`   Teacher ID: ${teacherProfile.teacher_id}`);
          console.log(`   Spécialisation: ${teacherProfile.specialization || 'N/A'}`);
        } else {
          console.log('⚠️  Profil teacher manquant, création...');
          await Teacher.create({
            id: existingUser.id,
            teacherId: `TCH-${existingUser.id}`,
            specialization: 'Informatique',
            bio: 'Enseignant de test'
          });
          console.log('✅ Profil teacher créé');
        }
      } else {
        console.log(`⚠️  L'utilisateur existe mais avec le rôle: ${existingUser.role}`);
        console.log('   Pour créer un cours, vous devez vous connecter avec un compte teacher ou admin.');
      }
      
      console.log(`\n📝 Identifiants de connexion:`);
      console.log(`   Email: ${teacherEmail}`);
      console.log(`   Password: ${teacherPassword}`);
      process.exit(0);
    }
    
    // Créer l'utilisateur teacher
    console.log(`\n👤 Création de l'utilisateur teacher...`);
    const newUser = await User.create({
      email: teacherEmail,
      password: teacherPassword,
      role: 'teacher',
      firstName: 'John',
      lastName: 'Teacher',
      isActive: true
    });
    
    console.log(`✅ Utilisateur créé: ${newUser.email} (ID: ${newUser.id})`);
    
    // Créer le profil teacher
    console.log(`\n👨‍🏫 Création du profil teacher...`);
    const teacherProfile = await Teacher.create({
      id: newUser.id,
      teacherId: `TCH-${newUser.id}`,
      specialization: 'Informatique',
      bio: 'Enseignant de test pour le développement'
    });
    
    console.log(`✅ Profil teacher créé:`);
    console.log(`   Teacher ID: ${teacherProfile.teacher_id}`);
    console.log(`   Spécialisation: ${teacherProfile.specialization}`);
    
    console.log(`\n📝 Identifiants de connexion:`);
    console.log(`   Email: ${teacherEmail}`);
    console.log(`   Password: ${teacherPassword}`);
    console.log(`\n✅ Vous pouvez maintenant vous connecter et créer des cours!`);
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Erreur:', error.message);
    console.error(error);
    process.exit(1);
  }
}

// Exécuter le script
if (require.main === module) {
  createTestTeacher();
}

module.exports = createTestTeacher;

