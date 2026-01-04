require('dotenv').config();
const { connectAllDBs } = require('../config/database');
const Course = require('../models/Course');
const Module = require('../models/Module');
const Exam = require('../models/Exam');
const LearningPath = require('../models/LearningPath');
const Certificate = require('../models/Certificate');
const Enrollment = require('../models/postgres/Enrollment');
const Grade = require('../models/postgres/Grade');
const LessonProgress = require('../models/LessonProgress');
const User = require('../models/postgres/User');
const { runQuery } = require('../config/neo4j');

/**
 * Script complet pour corriger tous les problèmes de cohérence
 */
async function fixAllIssues() {
  try {
    console.log('🔧 Correction de tous les problèmes...\n');
    await connectAllDBs();

    // 1. Corriger les noms des examens pour qu'ils correspondent aux notes
    console.log('📝 1. Correction des noms des examens...');
    const exams = await Exam.find({});
    let examsFixed = 0;
    
    for (const exam of exams) {
      const course = await Course.findById(exam.courseId);
      if (course && exam.title && !exam.title.includes(course.title)) {
        // Extraire le numéro de l'examen du titre actuel
        const match = exam.title.match(/Examen (\d+)/);
        const examNumber = match ? match[1] : '1';
        
        exam.title = `Examen ${examNumber} - ${course.title}`;
        exam.description = `Examen pour le cours ${course.title}`;
        await exam.save();
        examsFixed++;
      }
    }
    console.log(`   ✅ ${examsFixed} examens corrigés\n`);

    // 2. S'assurer que tous les examens ont des questions
    console.log('❓ 2. Vérification des questions des examens...');
    let examsWithQuestions = 0;
    for (const exam of exams) {
      // Vérifier si les questions sont vraiment vides ou manquantes
      const hasValidQuestions = exam.questions && Array.isArray(exam.questions) && exam.questions.length > 0;
      if (!hasValidQuestions) {
        // Générer des questions par défaut
        const questionCount = Math.floor(Math.random() * 10) + 5;
        const questions = [];
        
        for (let j = 0; j < questionCount; j++) {
          const points = [1, 2, 3, 5][Math.floor(Math.random() * 4)];
          const optionCount = 4;
          const options = [];
          const correctIndex = Math.floor(Math.random() * optionCount);
          
          for (let k = 0; k < optionCount; k++) {
            options.push({
              text: `Option ${k + 1}`,
              isCorrect: k === correctIndex
            });
          }
          
          questions.push({
            type: 'mcq',
            question: `Question ${j + 1}: Quel est le concept principal abordé dans ce cours ?`,
            options,
            points,
            order: j,
            difficulty: 'medium',
            explanation: 'La réponse correcte est l\'option sélectionnée.'
          });
        }
        
        exam.questions = questions;
        await exam.save();
        examsWithQuestions++;
      }
    }
    console.log(`   ✅ ${examsWithQuestions} examens avec questions ajoutées\n`);

    // 3. Créer des parcours d'apprentissage
    console.log('🛤️  3. Création des parcours d\'apprentissage...');
    const existingPaths = await LearningPath.find({});
    if (existingPaths.length === 0) {
      const courses = await Course.find({ isPublished: true });
      
      // Grouper les cours par catégorie
      const coursesByCategory = {};
      courses.forEach(course => {
        if (!coursesByCategory[course.category]) {
          coursesByCategory[course.category] = [];
        }
        coursesByCategory[course.category].push(course);
      });

      let pathsCreated = 0;
      for (const [category, categoryCourses] of Object.entries(coursesByCategory)) {
        if (categoryCourses.length >= 3) {
          // Créer un parcours pour cette catégorie
          const pathCourses = categoryCourses.slice(0, 5).map((course, index) => ({
            courseId: course._id,
            order: index + 1,
            isRequired: index < 3 // Les 3 premiers sont requis
          }));

          const estimatedDuration = pathCourses.length * 20; // 20h par cours en moyenne
          const level = categoryCourses[0].level || 'Intermediate';

          await LearningPath.create({
            title: `Parcours ${category}`,
            description: `Parcours complet pour maîtriser ${category}. Ce parcours comprend ${pathCourses.length} cours progressifs.`,
            courses: pathCourses,
            category,
            level,
            estimatedDuration,
            isPublished: true,
            stats: {
              totalEnrollments: 0,
              completionRate: 0
            }
          });
          pathsCreated++;
        }
      }
      console.log(`   ✅ ${pathsCreated} parcours créés\n`);
    } else {
      console.log(`   ⏭️  ${existingPaths.length} parcours existent déjà\n`);
    }

    // 4. Générer des certificats pour les cours complétés
    console.log('🎓 4. Génération des certificats pour les cours complétés...');
    const testStudent = await User.findByEmail('student@test.com');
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

        // Vérifier si le cours est complété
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

        // Si tous les modules sont complétés OU si le statut est "termine" OU si l'étudiant a des notes
        let grades = [];
        try {
          grades = await Grade.findByStudentAndCourse(testStudent.id, courseId.toString());
        } catch (error) {
          // Ignorer les erreurs
        }
        const hasGrades = grades && grades.length > 0;
        
        // Générer un certificat si l'étudiant a des notes (même sans compléter tous les modules)
        if (allCompleted || enrollment.statut === 'termine' || hasGrades) {
          let finalScore = 85; // Score par défaut
          if (grades.length > 0) {
            const totalPercentage = grades.reduce((sum, g) => {
              const pct = parseFloat(g.pourcentage) || 0;
              return sum + pct;
            }, 0);
            finalScore = totalPercentage / grades.length;
            // S'assurer que le score est valide
            if (isNaN(finalScore) || !isFinite(finalScore)) {
              finalScore = 85;
            }
          }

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

    // 5. S'assurer que tous les cours ont des modules
    console.log('📖 5. Vérification des modules pour tous les cours...');
    const courses = await Course.find({ isPublished: true });
    let modulesCreated = 0;
    let lessonsCreated = 0;

    for (const course of courses) {
      const existingModules = await Module.find({ courseId: course._id });
      if (existingModules.length === 0) {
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

    // 6. Synchroniser Neo4j
    console.log('🕸️  6. Synchronisation Neo4j...');
    if (testStudent) {
      const enrollments = await Enrollment.findByStudent(testStudent.id);
      let relationsCreated = 0;

      for (const enrollment of enrollments) {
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

    console.log('🎉 Tous les problèmes ont été corrigés!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Erreur:', error);
    process.exit(1);
  }
}

if (require.main === module) {
  fixAllIssues();
}

module.exports = fixAllIssues;

