/**
 * Script pour générer un hash bcrypt pour un mot de passe
 * Usage: node src/scripts/generate-password-hash.js <mot_de_passe>
 * 
 * Exemple:
 * node src/scripts/generate-password-hash.js MonMotDePasse123!
 * 
 * Ce script est utile pour générer un hash à utiliser dans pgAdmin
 */

require('dotenv').config();
const bcrypt = require('bcrypt');

async function generateHash() {
  try {
    const password = process.argv[2];

    if (!password) {
      console.log('\n❌ Usage: node generate-password-hash.js <mot_de_passe>\n');
      console.log('Exemple:');
      console.log('  node generate-password-hash.js MonMotDePasse123!\n');
      process.exit(1);
    }

    console.log('\n🔄 Génération du hash bcrypt...\n');
    
    const hash = await bcrypt.hash(password, 10);

    console.log('✅ Hash généré avec succès!\n');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('📋 Hash bcrypt:');
    console.log(hash);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    console.log('📝 Requête SQL pour pgAdmin:');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log(`UPDATE utilisateurs`);
    console.log(`SET password = '${hash}',`);
    console.log(`    updated_at = CURRENT_TIMESTAMP`);
    console.log(`WHERE email = 'VOTRE_EMAIL@example.com';`);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    console.log('💡 Instructions:');
    console.log('   1. Copiez le hash ci-dessus');
    console.log('   2. Remplacez VOTRE_EMAIL@example.com par l\'email de l\'utilisateur');
    console.log('   3. Exécutez la requête dans pgAdmin\n');

    process.exit(0);
  } catch (error) {
    console.error('\n❌ Erreur lors de la génération du hash:');
    console.error(error.message);
    if (process.env.NODE_ENV === 'development') {
      console.error(error.stack);
    }
    process.exit(1);
  }
}

// Exécuter si appelé directement
if (require.main === module) {
  generateHash();
}

module.exports = { generateHash };

