require('dotenv').config();
const { connectAllDBs } = require('../config/database');
const Course = require('../models/Course');
const Module = require('../models/Module');
const Enrollment = require('../models/postgres/Enrollment');
const Certificate = require('../models/Certificate');
const LessonProgress = require('../models/LessonProgress');
const Grade = require('../models/postgres/Grade');
const User = require('../models/postgres/User');
const { runQuery } = require('../config/neo4j');

/**
 * Script pour corriger toutes les incohérences de données
 */
async function fixDataConsistency() {
  try {
    console.log('🔧 Correction des incohérences de données...\n');
    await connectAllDBs();

    // 1. S'assurer que tous les cours publiés ont des modules
    console.log('📖 1. Vérification des modules pour tous les cours...');
    const courses = await Course.find({ isPublished: true });
    let modulesCreated = 0;
    let lessonsCreated = 0;

    for (const course of courses) {
      const existingModules = await Module.find({ courseId: course._id });
      if (existingModules.length === 0) {
        // Créer 3-5 modules avec 2-4 leçons chacun
        const moduleCount = Math.floor(Math.random() * 3) + 3;
        const moduleTitles = ['Introduction', 'Concepts Fondamentaux', 'Pratique et Applications', 'Cas d\'Usage Avancés', 'Projet Final'];

        for (let i = 0; i < moduleCount; i++) {
          const module = await Module.create({
            courseId: course._id,
            title: moduleTitles[i] || `Module ${i + 1}`,
            description: `Module ${i + 1} du cours ${course.title}`,
            order: i,
            isPublished: true,
            lessons: []
          });

          const lessonCount = Math.floor(Math.random() * 3) + 2;
          for (let j = 0; j < lessonCount; j++) {
            const lessonType = j % 2 === 0 ? 'video' : 'reading';
            module.lessons.push({
              title: `Leçon ${j + 1}: ${module.title}`,
              description: `Contenu de la leçon ${j + 1}`,
              type: lessonType,
              order: j,
              isLocked: j > 0,
              unlockCondition: j > 0 ? 'previous_completed' : 'manual',
              estimatedTime: Math.floor(Math.random() * 30) + 10,
              content: lessonType === 'video' 
                ? { videoUrl: `https://example.com/video-${course.slug}-${i}-${j}.mp4`, videoDuration: 600 }
                : { readingContent: `<h2>Contenu</h2><p>Leçon ${j + 1}</p>` },
              resources: []
            });
            lessonsCreated++;
          }
          await module.save();
          modulesCreated++;
        }
      }
    }
    console.log(`   ✅ ${modulesCreated} modules et ${lessonsCreated} leçons créés\n`);

    // 2. S'assurer que l'étudiant test est inscrit à tous les cours publiés
    console.log('👥 2. Vérification des inscriptions de l\'étudiant test...');
    const testStudent = await User.findByEmail('student@test.com');
    if (testStudent) {
      let enrollmentsCreated = 0;
      for (const course of courses) {
        const existing = await Enrollment.findByStudentAndCourse(testStudent.id, course._id.toString());
        if (!existing) {
          await Enrollment.create({
            idEtudiant: testStudent.id,
            idCours: course._id.toString()
          });
          enrollmentsCreated++;
        }
      }
      console.log(`   ✅ ${enrollmentsCreated} nouvelles inscriptions créées\n`);
    }

    // 3. Générer automatiquement les certificats pour les cours complétés
    console.log('🎓 3. Génération des certificats pour les cours complétés...');
    if (testStudent) {
      const enrollments = await Enrollment.findByStudent(testStudent.id);
      let certificatesCreated = 0;

      for (const enrollment of enrollments) {
        const courseId = enrollment.id_cours;
        const course = await Course.findById(courseId);
        if (!course) continue;

        // Vérifier si certificat existe déjà
        const existingCert = await Certificate.findOne({ 
          studentId: testStudent.id.toString(), 
          courseId 
        });
        if (existingCert) continue;

        // Vérifier si le cours est complété (tous les modules complétés)
        const modules = await Module.find({ courseId, isPublished: true });
        let allCompleted = true;
        let totalLessons = 0;
        let completedLessons = 0;

        for (const module of modules) {
          for (const lesson of module.lessons) {
            totalLessons++;
            const progress = await LessonProgress.findOne({
              studentId: testStudent.id.toString(),
              courseId,
              moduleId: module._id,
              lessonId: lesson._id.toString()
            });
            if (progress && progress.status === 'completed') {
              completedLessons++;
            } else {
              allCompleted = false;
            }
          }
        }

        // Si tous les modules sont complétés OU si le statut est "termine", générer le certificat
        if (allCompleted || enrollment.statut === 'termine' || completedLessons === totalLessons) {
          const grades = await Grade.findByStudentAndCourse(testStudent.id, courseId);
          const finalScore = grades.length > 0
            ? grades.reduce((sum, g) => sum + (g.pourcentage || 0), 0) / grades.length
            : 85; // Score par défaut

          const certificateNumber = `CERT-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
          await Certificate.create({
            studentId: testStudent.id.toString(),
            courseId,
            certificateNumber,
            completionDate: new Date(),
            finalScore: Math.round(finalScore * 100) / 100,
            verificationUrl: `/certificates/verify/${certificateNumber}`
          });
          certificatesCreated++;

          // Mettre à jour le statut de l'inscription
          if (enrollment.statut !== 'termine') {
            await Enrollment.updateStatus(testStudent.id, courseId, 'termine');
          }
        }
      }
      console.log(`   ✅ ${certificatesCreated} certificats générés\n`);
    }

    // 4. Synchroniser les données dans Neo4j
    console.log('🕸️  4. Synchronisation Neo4j...');
    if (testStudent) {
      const enrollments = await Enrollment.findByStudent(testStudent.id);
      let relationsCreated = 0;

      for (const enrollment of enrollments) {
        // Vérifier si la relation existe
        const existing = await runQuery(`
          MATCH (s:Etudiant {id: $studentId})-[r:INSCRIT_A]->(c:Cours {id: $courseId})
          RETURN r
        `, {
          studentId: testStudent.id.toString(),
          courseId: enrollment.id_cours
        });

        if (existing.length === 0) {
          await runQuery(`
            MERGE (s:Etudiant {id: $studentId})
            MERGE (c:Cours {id: $courseId})
            MERGE (s)-[r:INSCRIT_A]->(c)
            SET r.dateInscription = datetime()
          `, {
            studentId: testStudent.id.toString(),
            courseId: enrollment.id_cours
          });
          relationsCreated++;
        }

        // Si le cours est complété, créer la relation A_VALIDE
        const certificate = await Certificate.findOne({
          studentId: testStudent.id.toString(),
          courseId: enrollment.id_cours
        });

        if (certificate) {
          await runQuery(`
            MATCH (s:Etudiant {id: $studentId})
            MATCH (c:Cours {id: $courseId})
            MERGE (s)-[r:A_VALIDE]->(c)
            SET r.dateValidation = datetime(),
                r.score = $score
          `, {
            studentId: testStudent.id.toString(),
            courseId: enrollment.id_cours,
            score: certificate.finalScore
          });
        }
      }
      console.log(`   ✅ ${relationsCreated} relations créées dans Neo4j\n`);
    }

    // 5. Mettre à jour les stats des cours
    console.log('📊 5. Mise à jour des statistiques des cours...');
    for (const course of courses) {
      const courseEnrollments = await Enrollment.findByCourse(course._id.toString());
      const certificates = await Certificate.find({ courseId: course._id });
      
      course.stats.totalEnrollments = courseEnrollments.length;
      course.stats.nbValidations = certificates.length;
      course.enrolledStudents = courseEnrollments.map(e => e.id_etudiant.toString());
      await course.save();
    }
    console.log('   ✅ Statistiques mises à jour\n');

    console.log('🎉 Correction terminée avec succès!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Erreur:', error);
    process.exit(1);
  }
}

if (require.main === module) {
  fixDataConsistency();
}

module.exports = fixDataConsistency;

