/**
 * Script de vérification complète pour la soutenance
 * Vérifie que toutes les fonctionnalités critiques fonctionnent
 */

require('dotenv').config();
const { connectAllDBs } = require('../config/database');
const Course = require('../models/Course');
const Exam = require('../models/Exam');
const Enrollment = require('../models/postgres/Enrollment');
const Grade = require('../models/postgres/Grade');
const User = require('../models/postgres/User');
const Student = require('../models/postgres/Student');
const { postgres } = require('../config/database');

async function verifyForPresentation() {
  try {
    console.log('🔍 Vérification complète pour la soutenance...\n');
    
    await connectAllDBs();
    console.log('✅ Bases de données connectées\n');

    const issues = [];
    const successes = [];

    // 1. Vérifier les utilisateurs
    console.log('1️⃣ Vérification des utilisateurs...');
    const users = await User.findAll();
    const students = await Student.findAll();
    console.log(`   ✅ ${users.length} utilisateurs, ${students.length} étudiants`);
    if (users.length === 0) {
      issues.push('❌ Aucun utilisateur dans la base de données');
    } else {
      successes.push(`✅ ${users.length} utilisateurs trouvés`);
    }

    // 2. Vérifier les cours
    console.log('\n2️⃣ Vérification des cours...');
    const courses = await Course.find({ isPublished: true });
    console.log(`   ✅ ${courses.length} cours publiés`);
    if (courses.length === 0) {
      issues.push('❌ Aucun cours publié');
    } else {
      successes.push(`✅ ${courses.length} cours publiés`);
      
      // Vérifier que chaque cours a des modules
      let coursesWithoutModules = 0;
      for (const course of courses) {
        const Module = require('../models/Module');
        const modules = await Module.find({ courseId: course._id });
        if (modules.length === 0) {
          coursesWithoutModules++;
          issues.push(`⚠️  Cours "${course.title}" n'a pas de modules`);
        }
      }
      if (coursesWithoutModules === 0) {
        successes.push('✅ Tous les cours ont des modules');
      }
    }

    // 3. Vérifier les examens
    console.log('\n3️⃣ Vérification des examens...');
    const exams = await Exam.find({ isPublished: true });
    console.log(`   ✅ ${exams.length} examens publiés`);
    if (exams.length === 0) {
      issues.push('⚠️  Aucun examen publié (optionnel mais recommandé)');
    } else {
      successes.push(`✅ ${exams.length} examens publiés`);
      
      // Vérifier que chaque examen a des questions
      let examsWithoutQuestions = 0;
      for (const exam of exams) {
        if (!exam.questions || exam.questions.length === 0) {
          examsWithoutQuestions++;
          issues.push(`❌ Examen "${exam.title}" n'a pas de questions`);
        }
      }
      if (examsWithoutQuestions === 0) {
        successes.push('✅ Tous les examens ont des questions');
      }
    }

    // 4. Vérifier les inscriptions
    console.log('\n4️⃣ Vérification des inscriptions...');
    const enrollments = await Enrollment.findAll();
    console.log(`   ✅ ${enrollments.length} inscriptions`);
    if (enrollments.length === 0) {
      issues.push('⚠️  Aucune inscription (les étudiants doivent s\'inscrire aux cours)');
    } else {
      successes.push(`✅ ${enrollments.length} inscriptions`);
    }

    // 5. Vérifier la cohérence des données
    console.log('\n5️⃣ Vérification de la cohérence...');
    let inconsistencies = 0;
    
    // Vérifier que chaque inscription a un cours valide
    for (const enrollment of enrollments) {
      const course = await Course.findById(enrollment.id_cours);
      if (!course) {
        inconsistencies++;
        issues.push(`❌ Inscription ${enrollment.id} référence un cours inexistant: ${enrollment.id_cours}`);
      }
    }
    
    // Vérifier que chaque note a un examen valide
    const grades = await Grade.findByStudent(1); // Récupérer quelques notes
    if (grades.length > 0) {
      for (const grade of grades.slice(0, 10)) { // Vérifier les 10 premières
        if (grade.id_examen) {
          const exam = await Exam.findById(grade.id_examen);
          if (!exam) {
            inconsistencies++;
            issues.push(`⚠️  Note ${grade.id} référence un examen inexistant: ${grade.id_examen}`);
          }
        }
      }
    }
    
    if (inconsistencies === 0) {
      successes.push('✅ Aucune incohérence détectée');
    }

    // 6. Vérifier les statistiques
    console.log('\n6️⃣ Vérification des statistiques...');
    for (const course of courses.slice(0, 5)) { // Vérifier les 5 premiers
      const courseEnrollments = await Enrollment.findByCourse(course._id.toString());
      const realEnrollments = courseEnrollments.filter(e => e.statut === 'actif' || !e.statut).length;
      
      if (course.stats?.totalEnrollments !== realEnrollments) {
        issues.push(`⚠️  Cours "${course.title}": stats.totalEnrollments (${course.stats?.totalEnrollments}) ne correspond pas aux inscriptions réelles (${realEnrollments})`);
      } else {
        successes.push(`✅ Statistiques cohérentes pour "${course.title}"`);
      }
    }

    // 7. Résumé
    console.log('\n' + '='.repeat(60));
    console.log('📊 RÉSUMÉ DE LA VÉRIFICATION');
    console.log('='.repeat(60));
    
    console.log('\n✅ Points positifs:');
    successes.forEach(s => console.log(`   ${s}`));
    
    if (issues.length > 0) {
      console.log('\n⚠️  Points à corriger:');
      issues.forEach(i => console.log(`   ${i}`));
    } else {
      console.log('\n🎉 Aucun problème détecté !');
    }
    
    console.log('\n' + '='.repeat(60));
    console.log(`📈 Score: ${successes.length} succès, ${issues.length} problèmes`);
    console.log('='.repeat(60));
    
    if (issues.length === 0) {
      console.log('\n✅ L\'application est prête pour la soutenance !');
      process.exit(0);
    } else {
      console.log('\n⚠️  Veuillez corriger les problèmes avant la soutenance.');
      process.exit(1);
    }
  } catch (error) {
    console.error('❌ Erreur lors de la vérification:', error);
    process.exit(1);
  }
}

if (require.main === module) {
  verifyForPresentation();
}

module.exports = { verifyForPresentation };

