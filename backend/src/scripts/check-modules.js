require('dotenv').config();
const { connectAllDBs } = require('../config/database');
const Course = require('../models/Course');
const Module = require('../models/Module');
const Enrollment = require('../models/postgres/Enrollment');

/**
 * Script pour vérifier les modules et l'inscription des étudiants
 */
async function checkModules() {
  try {
    console.log('🔍 Vérification des modules et inscriptions...\n');

    // Connexion aux bases de données
    await connectAllDBs();

    // Récupérer tous les cours publiés
    const courses = await Course.find({ isPublished: true }).limit(5);
    console.log(`📚 ${courses.length} cours publiés trouvés\n`);

    for (const course of courses) {
      console.log(`\n📖 Cours: ${course.title} (ID: ${course._id})`);
      
      // Vérifier les modules
      const modules = await Module.find({ courseId: course._id, isPublished: true });
      console.log(`   📦 Modules publiés: ${modules.length}`);
      
      if (modules.length > 0) {
        let totalLessons = 0;
        modules.forEach(module => {
          const lessonCount = module.lessons ? module.lessons.length : 0;
          totalLessons += lessonCount;
          console.log(`      - ${module.title}: ${lessonCount} leçons`);
        });
        console.log(`   📝 Total leçons: ${totalLessons}`);
      } else {
        console.log(`   ⚠️  Aucun module publié pour ce cours`);
      }

      // Vérifier les inscriptions
      try {
        const enrollments = await Enrollment.findByCourse(course._id.toString());
        console.log(`   👥 Étudiants inscrits: ${enrollments ? enrollments.length : 0}`);
        
        if (enrollments && enrollments.length > 0) {
          console.log(`   📧 Premier étudiant: ${enrollments[0].studentId}`);
        // Vérifier si l'étudiant test est inscrit
          const testStudent = enrollments.find(e => e.studentId && e.studentId.toString().includes('student'));
          if (testStudent) {
            console.log(`   ✅ Étudiant test trouvé: ${testStudent.studentId}`);
          }
        }
      } catch (error) {
        console.log(`   ⚠️  Erreur vérification inscriptions: ${error.message}`);
      }
    }

    // Vérifier spécifiquement l'étudiant test
    console.log(`\n\n🔍 Vérification de l'étudiant test (student@test.com)...`);
    try {
      const { Pool } = require('pg');
      const pool = new Pool({
        host: process.env.POSTGRES_HOST || 'localhost',
        port: process.env.POSTGRES_PORT || 5432,
        database: process.env.POSTGRES_DB || 'cipher_pol',
        user: process.env.POSTGRES_USER || 'postgres',
        password: process.env.POSTGRES_PASSWORD || 'postgres'
      });

      const studentResult = await pool.query(
        `SELECT u.id, u.email, e.id as etudiant_id 
         FROM utilisateurs u 
         LEFT JOIN etudiants e ON e.utilisateur_id = u.id 
         WHERE u.email = 'student@test.com'`
      );

      if (studentResult.rows.length > 0) {
        const student = studentResult.rows[0];
        console.log(`   ✅ Étudiant trouvé: ${student.email} (ID: ${student.id})`);
        console.log(`   📋 ID Étudiant: ${student.etudiant_id || 'N/A'}`);

        // Vérifier les inscriptions
        if (student.etudiant_id) {
          const enrollmentResult = await pool.query(
            `SELECT * FROM inscriptions WHERE etudiant_id = $1 LIMIT 5`,
            [student.etudiant_id]
          );
          console.log(`   📚 Inscriptions: ${enrollmentResult.rows.length}`);
          enrollmentResult.rows.forEach(enrollment => {
            console.log(`      - Cours ID: ${enrollment.cours_id}`);
          });
        }
      } else {
        console.log(`   ❌ Étudiant non trouvé`);
      }

      await pool.end();
    } catch (error) {
      console.log(`   ⚠️  Erreur: ${error.message}`);
    }

    process.exit(0);
  } catch (error) {
    console.error('❌ Erreur:', error);
    process.exit(1);
  }
}

if (require.main === module) {
  checkModules();
}

module.exports = checkModules;

