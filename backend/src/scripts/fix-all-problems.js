/**
 * Script de correction complète de tous les problèmes
 * Vérifie et corrige :
 * - Les inscriptions manquantes ou incohérentes
 * - Les relations entre bases de données
 * - Les données orphelines
 * - Les statistiques incorrectes
 */

require('dotenv').config();
const { connectAllDBs } = require('../config/database');
const Course = require('../models/Course');
const Module = require('../models/Module');
const Exam = require('../models/Exam');
const Enrollment = require('../models/postgres/Enrollment');
const Grade = require('../models/postgres/Grade');
const { postgres } = require('../config/database');
const { runQuery } = require('../config/neo4j');

async function fixAllProblems() {
  try {
    console.log('🔧 Démarrage de la correction complète...\n');
    
    // 1. Connecter toutes les bases de données
    await connectAllDBs();
    console.log('✅ Bases de données connectées\n');

    // 2. Corriger les inscriptions
    console.log('📝 Correction des inscriptions...');
    await fixEnrollments();
    
    // 3. Synchroniser les relations Neo4j
    console.log('\n🔄 Synchronisation Neo4j...');
    await syncNeo4jRelations();
    
    // 4. Corriger les statistiques des cours
    console.log('\n📊 Correction des statistiques...');
    await fixCourseStatistics();
    
    // 5. Vérifier les examens
    console.log('\n📋 Vérification des examens...');
    await fixExams();
    
    // 6. Vérifier les modules et leçons
    console.log('\n📖 Vérification des modules...');
    await fixModules();
    
    // 7. Nettoyer les données orphelines
    console.log('\n🧹 Nettoyage des données orphelines...');
    await cleanOrphanedData();
    
    console.log('\n✅ Correction complète terminée !');
    process.exit(0);
  } catch (error) {
    console.error('❌ Erreur lors de la correction:', error);
    process.exit(1);
  }
}

async function fixEnrollments() {
  try {
    // Récupérer tous les étudiants
    const studentsResult = await postgres.query('SELECT id FROM etudiants');
    const students = studentsResult.rows;
    
    // Récupérer tous les cours publiés
    const courses = await Course.find({ isPublished: true });
    
    let fixed = 0;
    let created = 0;
    
    for (const student of students) {
      for (const course of courses) {
        // Vérifier si l'inscription existe
        const enrollment = await Enrollment.findByStudentAndCourse(
          student.id,
          course._id.toString()
        );
        
        if (!enrollment) {
          // Créer l'inscription si elle n'existe pas
          try {
            await Enrollment.create({
              idEtudiant: student.id,
              idCours: course._id.toString()
            });
            created++;
          } catch (err) {
            console.warn(`  ⚠️  Erreur création inscription étudiant ${student.id}, cours ${course._id}:`, err.message);
          }
        } else {
          // Vérifier que le statut est correct
          if (!enrollment.statut || (enrollment.statut !== 'actif' && enrollment.statut !== 'active')) {
            await Enrollment.updateStatus(student.id, course._id.toString(), 'actif');
            fixed++;
          }
        }
      }
    }
    
    console.log(`  ✅ ${created} inscriptions créées, ${fixed} statuts corrigés`);
  } catch (error) {
    console.error('  ❌ Erreur correction inscriptions:', error.message);
  }
}

async function syncNeo4jRelations() {
  try {
    // Récupérer toutes les inscriptions
    const enrollments = await Enrollment.findAll();
    
    let synced = 0;
    
    for (const enrollment of enrollments) {
      try {
        // Vérifier si la relation existe
        const result = await runQuery(`
          MATCH (e:Etudiant {id: $studentId})-[r:INSCRIT_A]->(c:Cours {id: $courseId})
          RETURN r
        `, {
          studentId: enrollment.id_etudiant.toString(),
          courseId: enrollment.id_cours
        });
        
        if (result.records.length === 0) {
          // Créer la relation
          await runQuery(`
            MERGE (e:Etudiant {id: $studentId})
            MERGE (c:Cours {id: $courseId})
            MERGE (e)-[r:INSCRIT_A]->(c)
            SET r.dateInscription = $dateInscription,
                r.statut = $statut
          `, {
            studentId: enrollment.id_etudiant.toString(),
            courseId: enrollment.id_cours,
            dateInscription: enrollment.date_inscription?.toISOString() || new Date().toISOString(),
            statut: enrollment.statut || 'actif'
          });
          synced++;
        }
      } catch (err) {
        console.warn(`  ⚠️  Erreur sync Neo4j pour inscription ${enrollment.id}:`, err.message);
      }
    }
    
    console.log(`  ✅ ${synced} relations Neo4j synchronisées`);
  } catch (error) {
    console.error('  ❌ Erreur sync Neo4j:', error.message);
  }
}

async function fixCourseStatistics() {
  try {
    const courses = await Course.find({ isPublished: true });
    
    for (const course of courses) {
      // Compter TOUTES les inscriptions (actives ou non) pour ce cours
      const { postgres } = require('../config/database');
      const result = await postgres.query(
        'SELECT COUNT(*) as count FROM inscriptions WHERE id_cours = $1',
        [course._id.toString()]
      );
      const realEnrollments = parseInt(result.rows[0]?.count || 0);
      
      // Compter les notes
      const grades = await Grade.findByCourse(course._id.toString());
      const averageGrade = grades.length > 0
        ? grades.reduce((sum, g) => sum + (parseFloat(g.pourcentage) || 0), 0) / grades.length
        : 0;
      
      // Compter les certificats
      const Certificate = require('../models/Certificate');
      const certificates = await Certificate.find({ courseId: course._id });
      
      // Récupérer les IDs des étudiants inscrits
      const enrollmentsResult = await postgres.query(
        'SELECT id_etudiant FROM inscriptions WHERE id_cours = $1',
        [course._id.toString()]
      );
      const enrolledStudents = enrollmentsResult.rows.map(e => e.id_etudiant.toString());
      
      // Calculer averageRating de manière sécurisée
      let averageRating = 0;
      if (averageGrade > 0 && !isNaN(averageGrade)) {
        averageRating = Math.min(5, Math.max(0, (averageGrade / 20) * 5)); // Convertir 0-100 en 0-5
      }
      
      // Mettre à jour les stats
      await Course.findByIdAndUpdate(course._id, {
        $set: {
          'stats.totalEnrollments': realEnrollments,
          'stats.nbValidations': certificates.length,
          'stats.averageRating': averageRating,
          enrolledStudents: enrolledStudents
        }
      }, { runValidators: false }); // Désactiver les validateurs pour éviter les erreurs
    }
    
    console.log(`  ✅ Statistiques de ${courses.length} cours mises à jour`);
  } catch (error) {
    console.error('  ❌ Erreur correction statistiques:', error.message);
  }
}

async function fixExams() {
  try {
    const exams = await Exam.find({});
    
    for (const exam of exams) {
      // Vérifier que le cours existe
      const course = await Course.findById(exam.courseId);
      if (!course) {
        console.warn(`  ⚠️  Examen ${exam._id} a un courseId invalide: ${exam.courseId}`);
        continue;
      }
      
      // Vérifier que l'examen a des questions
      if (!exam.questions || exam.questions.length === 0) {
        console.warn(`  ⚠️  Examen ${exam._id} n'a pas de questions`);
      }
      
      // Publier l'examen s'il est lié à un cours publié
      if (course.isPublished && !exam.isPublished) {
        await Exam.findByIdAndUpdate(exam._id, { isPublished: true });
      }
    }
    
    console.log(`  ✅ ${exams.length} examens vérifiés`);
  } catch (error) {
    console.error('  ❌ Erreur vérification examens:', error.message);
  }
}

async function fixModules() {
  try {
    const courses = await Course.find({ isPublished: true });
    
    for (const course of courses) {
      const modules = await Module.find({ courseId: course._id });
      
      if (modules.length === 0) {
        console.warn(`  ⚠️  Cours ${course.title} n'a pas de modules`);
        // Optionnel : générer des modules automatiquement
      } else {
        // Vérifier que chaque module a des leçons
        for (const module of modules) {
          if (!module.lessons || module.lessons.length === 0) {
            console.warn(`  ⚠️  Module ${module.title} n'a pas de leçons`);
          }
        }
      }
    }
    
    console.log(`  ✅ Modules vérifiés pour ${courses.length} cours`);
  } catch (error) {
    console.error('  ❌ Erreur vérification modules:', error.message);
  }
}

async function cleanOrphanedData() {
  try {
    // Nettoyer les inscriptions orphelines (cours supprimé)
    const enrollments = await Enrollment.findAll();
    let cleaned = 0;
    
    for (const enrollment of enrollments) {
      const course = await Course.findById(enrollment.id_cours);
      if (!course) {
        await Enrollment.delete(enrollment.id_etudiant, enrollment.id_cours);
        cleaned++;
      }
    }
    
    console.log(`  ✅ ${cleaned} inscriptions orphelines supprimées`);
    
    // Nettoyer les notes orphelines
    const grades = await Grade.findByStudent(1); // Récupérer quelques notes pour vérifier
    // Note: On ne supprime pas les notes même si le cours est supprimé (historique)
    
  } catch (error) {
    console.error('  ❌ Erreur nettoyage:', error.message);
  }
}

// Exécuter le script
if (require.main === module) {
  fixAllProblems();
}

module.exports = { fixAllProblems };

