/**
 * Script unifié pour gérer les enseignants : vérifier, diagnostiquer et créer
 * Remplace: check-teachers.js, fix-teachers.js, create-teachers.js
 */

require('dotenv').config();
const { connectAllDBs } = require('../config/database');
const postgres = require('../config/postgres');
const { runQuery } = require('../config/neo4j');
const Course = require('../models/Course');
const User = require('../models/postgres/User');
const Teacher = require('../models/postgres/Teacher');
const dataLinkService = require('../services/dataLinkService');
const bcrypt = require('bcrypt');

const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m'
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function logSection(title) {
  console.log('\n' + '='.repeat(70));
  log(title, 'cyan');
  console.log('='.repeat(70) + '\n');
}

async function createTeacher(id, firstName, lastName, email, specialization) {
  try {
    const existingUser = await User.findById(id);
    
    if (existingUser) {
      if (existingUser.role !== 'teacher') {
        await User.update(id, { role: 'teacher' });
        log(`   ✅ Utilisateur ${id} mis à jour avec role='teacher'`, 'green');
      }
      
      const existingTeacher = await Teacher.findById(id);
      if (!existingTeacher) {
        await Teacher.create({
          id: id,
          teacherId: `TCH${id.toString().padStart(3, '0')}`,
          specialization: specialization || 'Général',
          bio: `Enseignant ${firstName} ${lastName}`
        });
        log(`   ✅ Entrée créée dans la table enseignants pour ID ${id}`, 'green');
      }
      return { id, created: false, updated: true };
    } else {
      const defaultPassword = 'Teacher123!';
      const hashedPassword = await bcrypt.hash(defaultPassword, 10);
      const teacherEmail = email || `teacher${id}@cipherpol.com`;
      
      const userQuery = `
        INSERT INTO utilisateurs (id, email, password, role, first_name, last_name, is_active)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        RETURNING id, email, role, first_name, last_name
      `;
      
      const userResult = await postgres.query(userQuery, [
        id, teacherEmail, hashedPassword, 'teacher', firstName, lastName, true
      ]);
      
      const user = userResult.rows[0];
      
      await Teacher.create({
        id: user.id,
        teacherId: `TCH${user.id.toString().padStart(3, '0')}`,
        specialization: specialization || 'Général',
        bio: `Enseignant ${firstName} ${lastName}`
      });
      
      log(`   ✅ Enseignant créé: ID ${user.id}, Email: ${user.email}, Password: ${defaultPassword}`, 'green');
      return { id: user.id, created: true, updated: false };
    }
  } catch (error) {
    log(`   ❌ Erreur lors de la création de l'enseignant ${id}: ${error.message}`, 'red');
    throw error;
  }
}

async function main() {
  const args = process.argv.slice(2);
  const action = args[0] || 'check'; // check, fix, create
  
  log('\n' + '='.repeat(70), 'bright');
  log('👨‍🏫 GESTION DES ENSEIGNANTS', 'bright');
  log('='.repeat(70) + '\n', 'bright');
  
  try {
    await connectAllDBs();
    log('✅ Toutes les bases de données sont connectées\n', 'green');
    
    // 1. Vérifier les enseignants
    logSection('🔍 Vérification des enseignants');
    
    const allTeachers = await postgres.query(`
      SELECT id, email, first_name, last_name, role, is_active
      FROM utilisateurs
      WHERE role = 'teacher'
      ORDER BY id
    `);
    
    const teachersWithEntry = await Teacher.findAll();
    const neo4jTeachers = await runQuery(`
      MATCH (t:Teacher)
      RETURN t.id as id, t.email as email, t.firstName as firstName, t.lastName as lastName
      ORDER BY t.id
    `);
    
    log(`📊 PostgreSQL: ${allTeachers.rows.length} enseignants`, 'blue');
    log(`📊 Table enseignants: ${teachersWithEntry.length} entrées`, 'blue');
    log(`📊 Neo4j: ${neo4jTeachers.records.length} enseignants`, 'blue');
    
    // 2. Analyser les cours pour trouver les enseignants manquants
    const courses = await Course.find();
    const teacherIds = new Set();
    const missingTeachers = [];
    const existingTeachers = [];
    
    for (const course of courses) {
      if (course.teacherId) {
        const teacherId = parseInt(course.teacherId);
        teacherIds.add(teacherId);
        
        const user = await User.findById(teacherId);
        if (!user || user.role !== 'teacher') {
          missingTeachers.push({
            courseId: course._id.toString(),
            courseTitle: course.title,
            teacherId: teacherId,
            reason: user ? `role='${user.role}'` : 'N\'existe pas'
          });
        } else {
          existingTeachers.push({ courseId: course._id.toString(), teacherId });
        }
      }
    }
    
    log(`\n📚 Analyse des cours:`, 'blue');
    log(`   - ${teacherIds.size} IDs d'enseignants uniques référencés`, 'cyan');
    log(`   - ${existingTeachers.length} enseignants valides`, 'green');
    log(`   - ${missingTeachers.length} enseignants manquants ou invalides`, missingTeachers.length > 0 ? 'red' : 'green');
    
    if (missingTeachers.length > 0 && action === 'check') {
      logSection('❌ Enseignants manquants détectés');
      missingTeachers.slice(0, 10).forEach(m => {
        log(`   - "${m.courseTitle}" → Enseignant ${m.teacherId}: ${m.reason}`, 'yellow');
      });
      if (missingTeachers.length > 10) {
        log(`   ... et ${missingTeachers.length - 10} autres`, 'yellow');
      }
      log('\n💡 Pour corriger, exécutez: npm run manage-teachers create', 'cyan');
    }
    
    // 3. Actions selon le paramètre
    if (action === 'create' && missingTeachers.length > 0) {
      logSection('👨‍🏫 Création des enseignants manquants');
      
      const teacherNames = {
        7: { firstName: 'Sophie', lastName: 'Martin', specialization: 'Développement Web' },
        9: { firstName: 'Pierre', lastName: 'Dubois', specialization: 'Architecture Logicielle' },
        11: { firstName: 'Marie', lastName: 'Lefebvre', specialization: 'Cloud Computing' },
        12: { firstName: 'Jean', lastName: 'Bernard', specialization: 'Programmation' },
        16: { firstName: 'Claire', lastName: 'Moreau', specialization: 'Intelligence Artificielle' },
        17: { firstName: 'Antoine', lastName: 'Petit', specialization: 'Sécurité Informatique' },
        21: { firstName: 'Isabelle', lastName: 'Garcia', specialization: 'DevOps' },
        22: { firstName: 'Thomas', lastName: 'Roux', specialization: 'Bases de Données' },
        26: { firstName: 'Camille', lastName: 'Simon', specialization: 'Microservices' },
        29: { firstName: 'Nicolas', lastName: 'Laurent', specialization: 'NoSQL' },
        30: { firstName: 'Julie', lastName: 'Michel', specialization: 'Algorithmes' }
      };
      
      const uniqueMissingIds = [...new Set(missingTeachers.map(m => m.teacherId))];
      let created = 0;
      let updated = 0;
      
      for (const teacherId of uniqueMissingIds) {
        try {
          const names = teacherNames[teacherId] || {
            firstName: `Enseignant${teacherId}`,
            lastName: 'Nom',
            specialization: 'Général'
          };
          
          const result = await createTeacher(
            teacherId,
            names.firstName,
            names.lastName,
            `teacher${teacherId}@cipherpol.com`,
            names.specialization
          );
          
          if (result.created) created++;
          if (result.updated) updated++;
        } catch (error) {
          log(`   ❌ Erreur pour enseignant ${teacherId}: ${error.message}`, 'red');
        }
      }
      
      log(`\n✅ ${created} enseignants créés`, 'green');
      log(`✅ ${updated} enseignants mis à jour`, 'green');
      
      // Synchroniser vers Neo4j
      logSection('🔄 Synchronisation vers Neo4j');
      const uniqueTeacherIds = [...new Set(existingTeachers.map(t => t.teacherId))];
      let synced = 0;
      
      for (const teacherId of uniqueTeacherIds) {
        try {
          await dataLinkService.linkUser(teacherId);
          synced++;
        } catch (error) {
          log(`   ❌ Erreur pour enseignant ${teacherId}: ${error.message}`, 'red');
        }
      }
      
      log(`✅ ${synced} enseignants synchronisés vers Neo4j`, 'green');
      
      // Synchroniser les relations TEACHES
      logSection('🔄 Synchronisation des relations TEACHES');
      let relationsCreated = 0;
      
      for (const { courseId } of existingTeachers) {
        try {
          await dataLinkService.linkCourse(courseId);
          relationsCreated++;
        } catch (error) {
          // Ignorer les erreurs silencieusement
        }
      }
      
      log(`✅ Relations TEACHES créées pour ${relationsCreated} cours`, 'green');
    }
    
    logSection('✅ TERMINÉ');
    log('💡 Commandes disponibles:', 'cyan');
    log('   npm run manage-teachers        (vérifier seulement)', 'blue');
    log('   npm run manage-teachers create (créer et corriger)\n', 'blue');
    
  } catch (error) {
    log(`\n❌ Erreur fatale: ${error.message}`, 'red');
    console.error(error);
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

module.exports = { main };


