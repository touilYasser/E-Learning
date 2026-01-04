/**
 * Script pour réinitialiser le mot de passe d'un utilisateur
 * Usage: node src/scripts/reset-user-password.js <email> <nouveau_mot_de_passe>
 * 
 * Exemple:
 * node src/scripts/reset-user-password.js student@test.com NouveauMotDePasse123!
 */

require('dotenv').config();
const { connectAllDBs } = require('../config/database');
const User = require('../models/postgres/User');

async function resetUserPassword() {
  try {
    const email = process.argv[2];
    const newPassword = process.argv[3];

    if (!email || !newPassword) {
      console.log('\n❌ Usage: node reset-user-password.js <email> <nouveau_mot_de_passe>\n');
      console.log('Exemple:');
      console.log('  node reset-user-password.js student@test.com NouveauMotDePasse123!\n');
      process.exit(1);
    }

    if (newPassword.length < 6) {
      console.log('\n❌ Le mot de passe doit contenir au moins 6 caractères\n');
      process.exit(1);
    }

    console.log('🔌 Connexion aux bases de données...');
    await connectAllDBs();

    // Vérifier si l'utilisateur existe
    const user = await User.findByEmail(email);
    if (!user) {
      console.log(`\n❌ Utilisateur non trouvé: ${email}\n`);
      process.exit(1);
    }

    console.log(`\n👤 Utilisateur trouvé:`);
    console.log(`   Email: ${user.email}`);
    console.log(`   Rôle: ${user.role}`);
    console.log(`   Nom: ${user.first_name} ${user.last_name}`);

    // Réinitialiser le mot de passe
    console.log('\n🔄 Réinitialisation du mot de passe...');
    await User.updatePassword(user.id, newPassword);

    console.log(`\n✅ Mot de passe réinitialisé avec succès pour ${email}`);
    console.log(`\n📋 Nouveau mot de passe: ${newPassword}`);
    console.log(`\n⚠️  Notez ce mot de passe en lieu sûr !`);
    console.log(`\n🔐 Vous pouvez maintenant vous connecter avec:`);
    console.log(`   Email: ${email}`);
    console.log(`   Password: ${newPassword}\n`);

    process.exit(0);
  } catch (error) {
    console.error('\n❌ Erreur lors de la réinitialisation du mot de passe:');
    console.error(error.message);
    if (process.env.NODE_ENV === 'development') {
      console.error(error.stack);
    }
    process.exit(1);
  }
}

// Exécuter si appelé directement
if (require.main === module) {
  resetUserPassword();
}

module.exports = { resetUserPassword };

