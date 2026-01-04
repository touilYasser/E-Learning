require('dotenv').config();
const { connectAllDBs } = require('../config/database');
const Course = require('../models/Course');
const Module = require('../models/Module');

/**
 * Génère automatiquement des modules et des leçons pour tous les cours publiés
 */
async function generateCourseModules() {
  try {
    console.log('🌱 Génération des modules et leçons pour les cours...\n');

    // Connexion à MongoDB
    await connectAllDBs();

    // Récupérer tous les cours publiés
    const courses = await Course.find({ isPublished: true });
    console.log(`📚 ${courses.length} cours trouvés\n`);

    let totalModules = 0;
    let totalLessons = 0;

    for (const course of courses) {
      // Vérifier si le cours a déjà des modules
      const existingModules = await Module.find({ courseId: course._id });
      if (existingModules.length > 0) {
        console.log(`  ⏭️  Cours "${course.title}" a déjà ${existingModules.length} module(s), ignoré`);
        continue;
      }

      // Générer 3-5 modules par cours
      const moduleCount = Math.floor(Math.random() * 3) + 3; // 3-5 modules
      const moduleTitles = [
        'Introduction',
        'Concepts Fondamentaux',
        'Pratique et Applications',
        'Cas d\'Usage Avancés',
        'Projet Final'
      ];

      for (let i = 0; i < moduleCount; i++) {
        const moduleTitle = moduleTitles[i] || `Module ${i + 1}`;
        const module = await Module.create({
          courseId: course._id,
          title: moduleTitle,
          description: `Module ${i + 1} du cours ${course.title}`,
          order: i,
          isPublished: true,
          lessons: []
        });

        // Générer 2-4 leçons par module
        const lessonCount = Math.floor(Math.random() * 3) + 2; // 2-4 leçons
        const lessonTypes = ['video', 'reading', 'video', 'reading', 'quiz'];
        
        for (let j = 0; j < lessonCount; j++) {
          const lessonType = lessonTypes[j % lessonTypes.length];
          const lessonData = {
            title: `Leçon ${j + 1}: ${moduleTitle}`,
            description: `Contenu de la leçon ${j + 1} du module ${moduleTitle}`,
            type: lessonType,
            order: j,
            isLocked: j > 0, // La première leçon est débloquée, les autres nécessitent la complétion de la précédente
            unlockCondition: j > 0 ? 'previous_completed' : 'manual',
            estimatedTime: Math.floor(Math.random() * 30) + 10, // 10-40 minutes
            content: {}
          };

          // Ajouter du contenu selon le type
          if (lessonType === 'video') {
            lessonData.content = {
              videoUrl: `https://example.com/videos/${course.slug}-module-${i}-lesson-${j}.mp4`,
              videoDuration: (Math.floor(Math.random() * 1800) + 600), // 10-40 minutes en secondes
              subtitles: []
            };
          } else if (lessonType === 'reading') {
            lessonData.content = {
              readingContent: `<h2>Contenu de lecture</h2><p>Ceci est le contenu de la leçon ${j + 1} du module ${moduleTitle}.</p><p>Vous apprendrez les concepts importants de ${course.title}.</p>`,
              readingUrl: null
            };
          } else if (lessonType === 'quiz') {
            lessonData.content = {
              quizId: null // Peut être lié à un quiz existant
            };
          }

          // Ajouter quelques ressources
          lessonData.resources = [
            {
              type: 'pdf',
              title: `Ressource ${j + 1}`,
              url: `https://example.com/resources/${course.slug}-module-${i}-lesson-${j}.pdf`
            }
          ];

          module.lessons.push(lessonData);
          totalLessons++;
        }

        await module.save();
        totalModules++;
      }

      console.log(`  ✅ Cours "${course.title}": ${moduleCount} modules, ${moduleCount * lessonCount} leçons créées`);
    }

    console.log(`\n🎉 Génération terminée!`);
    console.log(`   - ${totalModules} modules créés`);
    console.log(`   - ${totalLessons} leçons créées`);

    process.exit(0);
  } catch (error) {
    console.error('❌ Erreur lors de la génération des modules:', error);
    process.exit(1);
  }
}

// Exécuter si appelé directement
if (require.main === module) {
  generateCourseModules();
}

module.exports = generateCourseModules;


