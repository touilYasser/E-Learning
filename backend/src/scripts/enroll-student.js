require('dotenv').config();
const { connectAllDBs } = require('../config/database');
const Course = require('../models/Course');
const Enrollment = require('../models/postgres/Enrollment');
const { postgres } = require('../config/database');

/**
 * Script pour inscrire un étudiant à tous les cours publiés
 */
async function enrollStudent() {
  try {
    console.log('📚 Inscription de l\'étudiant test à tous les cours...\n');

    // Connexion aux bases de données
    await connectAllDBs();

    // Trouver l'étudiant test
    const studentResult = await postgres.query(
      `SELECT u.id, u.email, e.id as etudiant_id 
       FROM utilisateurs u 
       JOIN etudiants e ON e.id = u.id 
       WHERE u.email = 'student@test.com'`
    );

    if (studentResult.rows.length === 0) {
      console.log('❌ Étudiant test non trouvé');
      process.exit(1);
    }

    const student = studentResult.rows[0];
    const studentId = student.id;
    console.log(`✅ Étudiant trouvé: ${student.email} (ID: ${studentId})\n`);

    // Récupérer tous les cours publiés
    const courses = await Course.find({ isPublished: true });
    console.log(`📚 ${courses.length} cours publiés trouvés\n`);

    let enrolled = 0;
    let alreadyEnrolled = 0;
    let errors = 0;

    for (const course of courses) {
      try {
        // Vérifier si déjà inscrit
        const existing = await Enrollment.findByStudentAndCourse(
          parseInt(studentId),
          course._id.toString()
        );

        if (existing) {
          console.log(`  ⏭️  Déjà inscrit: ${course.title}`);
          alreadyEnrolled++;
          continue;
        }

        // Inscrire l'étudiant
        await Enrollment.create({
          idEtudiant: parseInt(studentId),
          idCours: course._id.toString()
        });

        console.log(`  ✅ Inscrit: ${course.title}`);
        enrolled++;
      } catch (error) {
        console.log(`  ❌ Erreur pour ${course.title}: ${error.message}`);
        errors++;
      }
    }

    console.log(`\n🎉 Inscription terminée!`);
    console.log(`   - ${enrolled} nouvelles inscriptions`);
    console.log(`   - ${alreadyEnrolled} déjà inscrits`);
    console.log(`   - ${errors} erreurs`);

    process.exit(0);
  } catch (error) {
    console.error('❌ Erreur:', error);
    process.exit(1);
  }
}

if (require.main === module) {
  enrollStudent();
}

module.exports = enrollStudent;

