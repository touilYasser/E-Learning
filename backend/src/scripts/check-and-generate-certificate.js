/**
 * Script pour vérifier et générer un certificat pour un étudiant
 * Usage: node src/scripts/check-and-generate-certificate.js <studentId> <courseId>
 */

require('dotenv').config();
const mongoose = require('mongoose');
const certificateAutoService = require('../services/certificateAutoService');
const Certificate = require('../models/Certificate');
const Course = require('../models/Course');
const MaterialProgress = require('../models/MaterialProgress');
const Exam = require('../models/Exam');
const Submission = require('../models/Submission');

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ MongoDB connecté');
  } catch (error) {
    console.error('❌ Erreur connexion MongoDB:', error);
    process.exit(1);
  }
};

const checkAndGenerate = async (studentId, courseId) => {
  try {
    console.log('\n🔍 Vérification de l\'état actuel...\n');
    
    // 1. Vérifier si le cours existe
    const course = await Course.findById(courseId);
    if (!course) {
      console.error('❌ Cours non trouvé:', courseId);
      return;
    }
    console.log('✅ Cours trouvé:', course.title);
    
    // 2. Vérifier si un certificat existe déjà
    const existingCert = await Certificate.findOne({ 
      studentId: String(studentId), 
      courseId: courseId 
    });
    if (existingCert) {
      console.log('ℹ️ Certificat existe déjà:', existingCert.certificateNumber);
      console.log('   Date:', existingCert.completionDate);
      console.log('   Score:', existingCert.finalScore);
      return;
    }
    
    // 3. Vérifier la progression du contenu
    const totalMaterials = course.materials?.length || 0;
    const materialProgresses = await MaterialProgress.find({
      studentId: String(studentId),
      courseId: courseId
    });
    const completedMaterials = materialProgresses.filter(mp => mp.status === 'completed').length;
    const materialProgressPercent = totalMaterials > 0 
      ? (completedMaterials / totalMaterials) * 100 
      : 0;
    
    console.log('📊 Progression contenu:', {
      totalMaterials,
      completedMaterials,
      percent: Math.round(materialProgressPercent)
    });
    
    // 4. Vérifier la progression des examens
    const exams = await Exam.find({
      courseId: courseId,
      isPublished: true
    });
    
    let examProgressPercent = 0;
    if (exams.length > 0) {
      const examIds = exams.map(e => e._id.toString());
      const submissions = await Submission.find({
        studentId: String(studentId),
        examId: { $in: examIds },
        status: 'graded'
      });
      
      const passedExams = submissions.filter(s => s.passed === true).length;
      examProgressPercent = (passedExams / exams.length) * 100;
      
      console.log('📊 Progression examens:', {
        totalExams: exams.length,
        passedExams,
        percent: Math.round(examProgressPercent)
      });
      
      // Afficher les détails des soumissions
      submissions.forEach(sub => {
        const exam = exams.find(e => e._id.toString() === sub.examId.toString());
        console.log(`   - ${exam?.title || 'Examen'}: ${sub.passed ? '✅ Réussi' : '❌ Échoué'} (${sub.percentage}%) - Status: ${sub.status}`);
      });
    } else {
      examProgressPercent = 100;
      console.log('📊 Pas d\'examen, progression examen = 100%');
    }
    
    // 5. Calculer la progression totale
    const totalProgress = (materialProgressPercent * 0.6) + (examProgressPercent * 0.4);
    console.log('\n📊 Progression totale:', {
      contenu: Math.round(materialProgressPercent * 0.6),
      examen: Math.round(examProgressPercent * 0.4),
      total: Math.round(totalProgress)
    });
    
    // 6. Générer le certificat si la progression est à 100%
    if (totalProgress >= 100) {
      console.log('\n✅ Progression 100% atteinte, génération du certificat...\n');
      const result = await certificateAutoService.checkAndGenerateCertificate(
        String(studentId),
        courseId
      );
      
      if (result.generated) {
        console.log('✅ Certificat généré avec succès!');
        console.log('   Numéro:', result.certificate.certificateNumber);
        console.log('   Score:', result.certificate.finalScore);
      } else if (result.alreadyExists) {
        console.log('ℹ️ Certificat existe déjà');
      } else if (result.notCompleted) {
        console.log('⚠️ Cours non complété:', result.progress);
      } else if (result.error) {
        console.error('❌ Erreur:', result.error);
      }
    } else {
      console.log('\n⚠️ Progression insuffisante pour générer le certificat');
      console.log('   Progression requise: 100%');
      console.log('   Progression actuelle:', Math.round(totalProgress) + '%');
    }
    
  } catch (error) {
    console.error('❌ Erreur:', error);
    console.error('   Stack:', error.stack);
  }
};

const main = async () => {
  const args = process.argv.slice(2);
  
  if (args.length < 2) {
    console.log('Usage: node check-and-generate-certificate.js <studentId> <courseId>');
    console.log('Exemple: node check-and-generate-certificate.js 1 6957da2e3c4bc245dd3e2ec7');
    process.exit(1);
  }
  
  const [studentId, courseId] = args;
  
  await connectDB();
  await checkAndGenerate(studentId, courseId);
  
  await mongoose.connection.close();
  console.log('\n✅ Script terminé');
  process.exit(0);
};

main();

