// Charger les variables d'environnement
require('dotenv').config();

// Vérifier les variables d'environnement requises
const requiredEnvVars = ['MONGO_URI', 'POSTGRES_HOST', 'NEO4J_URI'];
const missingVars = requiredEnvVars.filter(varName => !process.env[varName]);

if (missingVars.length > 0) {
  console.error('❌ Variables d\'environnement manquantes:');
  missingVars.forEach(varName => {
    console.error(`   - ${varName}`);
  });
  console.error('\n💡 Créez un fichier .env dans le dossier backend avec les variables suivantes:');
  console.error('   MONGO_URI=mongodb://admin:cipher_pol_2025@localhost:27017/cipher_pol?authSource=admin');
  console.error('   POSTGRES_HOST=localhost');
  console.error('   NEO4J_URI=bolt://localhost:7687');
  console.error('\n   Voir E-Learning/docs/CONTEXT.md pour la configuration complète.\n');
  process.exit(1);
}

const seedPostgres = require('./seedPostgres');
const seedMongo = require('./seedMongo');
const seedNeo4j = require('./seedNeo4j');
const { connectAllDBs } = require('../config/database');

/**
 * Script principal pour générer toutes les données de test
 */
const seedAll = async () => {
  try {
    console.log('🌱 Démarrage du seeding...\n');

    // Connexion à toutes les bases de données
    console.log('📡 Connexion aux bases de données...');
    await connectAllDBs();
    console.log('✅ Connexions établies\n');

    // Seed PostgreSQL
    console.log('📊 Seeding PostgreSQL...');
    const postgresData = await seedPostgres();
    console.log('✅ PostgreSQL seedé\n');

    // Seed MongoDB
    console.log('🍃 Seeding MongoDB...');
    await seedMongo(postgresData);
    console.log('✅ MongoDB seedé\n');

    // Seed Neo4j
    console.log('🕸️  Seeding Neo4j...');
    await seedNeo4j(postgresData);
    console.log('✅ Neo4j seedé\n');

    // Publier automatiquement tous les cours pour que les étudiants puissent les voir
    console.log('📚 Publication automatique des cours...');
    try {
      const Course = require('../models/Course');
      const result = await Course.updateMany(
        { isPublished: false },
        { $set: { isPublished: true, publishedAt: new Date() } }
      );
      console.log(`✅ ${result.modifiedCount} cours publiés automatiquement\n`);
    } catch (error) {
      console.warn(`⚠️  Erreur lors de la publication des cours: ${error.message}\n`);
    }

    // Générer automatiquement des modules et leçons pour tous les cours
    console.log('📖 Génération des modules et leçons...');
    try {
      const Course = require('../models/Course');
      const Module = require('../models/Module');
      
      const courses = await Course.find({ isPublished: true });
      let totalModules = 0;
      let totalLessons = 0;

      for (const course of courses) {
        // Vérifier si le cours a déjà des modules
        const existingModules = await Module.find({ courseId: course._id });
        if (existingModules.length > 0) {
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
          const lessonTypes = ['video', 'reading', 'video', 'reading'];
          
          for (let j = 0; j < lessonCount; j++) {
            const lessonType = lessonTypes[j % lessonTypes.length];
            const lessonData = {
              title: `Leçon ${j + 1}: ${moduleTitle}`,
              description: `Contenu de la leçon ${j + 1} du module ${moduleTitle}`,
              type: lessonType,
              order: j,
              isLocked: j > 0,
              unlockCondition: j > 0 ? 'previous_completed' : 'manual',
              estimatedTime: Math.floor(Math.random() * 30) + 10,
              content: {}
            };

            // Ajouter du contenu selon le type
            if (lessonType === 'video') {
              lessonData.content = {
                videoUrl: `https://example.com/videos/${course.slug}-module-${i}-lesson-${j}.mp4`,
                videoDuration: Math.floor(Math.random() * 1800) + 600,
                subtitles: []
              };
            } else if (lessonType === 'reading') {
              lessonData.content = {
                readingContent: `<h2>Contenu de lecture</h2><p>Ceci est le contenu de la leçon ${j + 1} du module ${moduleTitle}.</p><p>Vous apprendrez les concepts importants de ${course.title}.</p>`
              };
            }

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
      }

      console.log(`✅ ${totalModules} modules et ${totalLessons} leçons générés\n`);
    } catch (error) {
      console.warn(`⚠️  Erreur lors de la génération des modules: ${error.message}\n`);
    }

    // S'assurer que l'étudiant test est inscrit à tous les cours publiés
    console.log('🔗 Liaison logique des données - Inscription étudiant test...');
    try {
      const Course = require('../models/Course');
      const Enrollment = require('../models/postgres/Enrollment');
      const User = require('../models/postgres/User');
      
      // Trouver l'étudiant test
      const testStudent = await User.findByEmail('student@test.com');
      if (testStudent) {
        const courses = await Course.find({ isPublished: true });
        let enrolledCount = 0;
        
        for (const course of courses) {
          const existing = await Enrollment.findByStudentAndCourse(
            parseInt(testStudent.id),
            course._id.toString()
          );
          
          if (!existing) {
            await Enrollment.create({
              idEtudiant: parseInt(testStudent.id),
              idCours: course._id.toString()
            });
            enrolledCount++;
          }
        }
        
        console.log(`✅ Étudiant test inscrit à ${enrolledCount} nouveaux cours\n`);
      }
    } catch (error) {
      console.warn(`⚠️  Erreur lors de l'inscription de l'étudiant test: ${error.message}\n`);
    }

    // Synchroniser toutes les données entre les bases
    console.log('🔄 Synchronisation des données entre toutes les bases...');
    try {
      const dataLinkService = require('../services/dataLinkService');
      await dataLinkService.syncAllData();
      console.log('✅ Données synchronisées entre PostgreSQL, MongoDB et Neo4j\n');
    } catch (error) {
      console.warn(`⚠️  Erreur lors de la synchronisation: ${error.message}\n`);
    }

    // Corriger tous les problèmes de cohérence
    console.log('🔧 Correction finale de tous les problèmes...');
    try {
      const fixAllIssues = require('../scripts/fix-all-issues');
      await fixAllIssues();
      console.log('✅ Tous les problèmes corrigés\n');
    } catch (error) {
      console.warn(`⚠️  Erreur lors de la correction: ${error.message}\n`);
    }

    // Corriger toutes les statistiques
    console.log('📊 Correction des statistiques...');
    try {
      const fixStatistics = require('../scripts/fix-statistics');
      await fixStatistics();
      console.log('✅ Statistiques corrigées\n');
    } catch (error) {
      console.warn(`⚠️  Erreur lors de la correction des statistiques: ${error.message}\n`);
    }

    console.log('🎉 Seeding terminé avec succès!');
    console.log('\n📝 Résumé:');
    console.log(`   - ${postgresData.users.length} utilisateurs créés`);
    console.log(`   - ${postgresData.students.length} étudiants créés`);
    console.log(`   - ${postgresData.teachers.length} enseignants créés`);
    console.log(`   - ${postgresData.enrollments.length} inscriptions créées`);
    console.log(`   - ${postgresData.grades.length} notes créées`);
    console.log(`   - ${postgresData.payments.length} paiements créés`);

    process.exit(0);
  } catch (error) {
    console.error('❌ Erreur lors du seeding:', error);
    process.exit(1);
  }
};

// Exécuter si appelé directement
if (require.main === module) {
  seedAll();
}

module.exports = seedAll;

