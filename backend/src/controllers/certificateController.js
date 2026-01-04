const Certificate = require('../models/Certificate');
const Course = require('../models/Course');
const Enrollment = require('../models/postgres/Enrollment');
const Grade = require('../models/postgres/Grade');
const LessonProgress = require('../models/LessonProgress');
const Module = require('../models/Module');

// @desc    Générer un certificat pour un étudiant
// @route   POST /api/certificates/course/:courseId
// @access  Private/Student
exports.generateCertificate = async (req, res) => {
  try {
    const { courseId } = req.params;
    const studentId = req.user.id.toString();

    // Vérifier l'inscription
    const enrollment = await Enrollment.findByStudentAndCourse(studentId, courseId);
    if (!enrollment) {
      return res.status(403).json({
        success: false,
        message: 'Vous devez être inscrit à ce cours'
      });
    }

    // Vérifier si un certificat existe déjà
    const existingCertificate = await Certificate.findOne({ studentId, courseId });
    if (existingCertificate) {
      return res.json({
        success: true,
        message: 'Certificat déjà généré',
        data: { certificate: existingCertificate }
      });
    }

    // Vérifier que le cours est complété
    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Cours non trouvé'
      });
    }

    // Vérifier la complétion (tous les modules complétés)
    const modules = await Module.find({ courseId, isPublished: true });
    let allModulesCompleted = true;
    let totalLessons = 0;
    let completedLessons = 0;

    for (const module of modules) {
      for (const lesson of module.lessons) {
        totalLessons++;
        const progress = await LessonProgress.findOne({
          studentId,
          courseId,
          moduleId: module._id,
          lessonId: lesson._id.toString()
        });

        if (progress && progress.status === 'completed') {
          completedLessons++;
        } else {
          allModulesCompleted = false;
        }
      }
    }

    if (!allModulesCompleted && totalLessons > 0) {
      return res.status(400).json({
        success: false,
        message: 'Vous devez compléter tous les modules pour obtenir le certificat',
        progress: {
          completed: completedLessons,
          total: totalLessons,
          percentage: Math.round((completedLessons / totalLessons) * 100)
        }
      });
    }

    // Calculer le score final
    const grades = await Grade.findByStudentAndCourse(studentId, courseId);
    const finalScore = grades.length > 0
      ? grades.reduce((sum, g) => sum + g.pourcentage, 0) / grades.length
      : 100;

    // Générer le certificat
    const certificate = await Certificate.create({
      studentId,
      courseId,
      completionDate: new Date(),
      finalScore: Math.round(finalScore * 100) / 100
    });

    // Mettre à jour les stats du cours
    await Course.findByIdAndUpdate(courseId, {
      $inc: { 'stats.nbValidations': 1 }
    });

    res.status(201).json({
      success: true,
      message: 'Certificat généré avec succès',
      data: { certificate }
    });
  } catch (error) {
    console.error('Erreur lors de la génération du certificat:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la génération du certificat'
    });
  }
};

// @desc    Obtenir les certificats d'un étudiant
// @route   GET /api/certificates/me
// @access  Private/Student
exports.getMyCertificates = async (req, res) => {
  try {
    // Normaliser l'ID de l'étudiant (peut être number ou string)
    const studentId = String(req.user.id);
    const studentIdNum = typeof req.user.id === 'string' ? parseInt(req.user.id) : req.user.id;
    
    console.log('🔍 [getMyCertificates] Recherche certificats:', {
      studentId,
      studentIdNum,
      userId: req.user.id,
      userIdType: typeof req.user.id
    });

    // Chercher avec les deux formats possibles (string et number converti en string)
    let certificates = await Certificate.find({
      $or: [
        { studentId: studentId },
        { studentId: String(studentIdNum) }
      ]
    })
      .populate('courseId', 'title slug category level')
      .sort({ issuedAt: -1 });

    console.log('✅ [getMyCertificates] Certificats trouvés:', certificates.length);

    // Vérifier automatiquement les certificats manquants pour les cours complétés
    try {
      const Enrollment = require('../models/postgres/Enrollment');
      const Course = require('../models/Course');
      const certificateAutoService = require('../services/certificateAutoService');
      
      console.log('🔍 [getMyCertificates] Début vérification automatique des certificats...');
      
      // Obtenir tous les cours où l'étudiant est inscrit (essayer plusieurs formats)
      let enrollments = [];
      try {
        enrollments = await Enrollment.findByStudent(studentIdNum);
      } catch (e1) {
        try {
          enrollments = await Enrollment.findByStudent(studentId);
        } catch (e2) {
          console.warn('⚠️ [getMyCertificates] Impossible de récupérer les inscriptions:', e2.message);
        }
      }
      
      console.log(`📚 [getMyCertificates] Inscriptions trouvées: ${enrollments.length}`);
      
      if (enrollments.length > 0) {
        const courseIds = enrollments.map(e => e.id_cours).filter(id => id);
        console.log(`📚 [getMyCertificates] IDs de cours:`, courseIds);
        
        if (courseIds.length > 0) {
          const courses = await Course.find({ _id: { $in: courseIds } });
          console.log(`📚 [getMyCertificates] Cours trouvés: ${courses.length}`);
          
          // Pour chaque cours, vérifier si un certificat devrait exister
          for (const course of courses) {
            const courseIdStr = course._id.toString();
            
            // Vérifier si un certificat existe déjà pour ce cours
            const existingCert = certificates.find(c => {
              if (!c.courseId) return false;
              const certCourseId = c.courseId._id ? c.courseId._id.toString() : c.courseId.toString();
              return certCourseId === courseIdStr;
            });
            
            if (!existingCert) {
              // Pas de certificat, vérifier si on peut en générer un
              console.log(`\n🔍 [getMyCertificates] Vérification certificat manquant pour cours: ${course.title} (${courseIdStr})`);
              
              try {
                const result = await certificateAutoService.checkAndGenerateCertificate(
                  studentId,
                  courseIdStr
                );
                
                console.log(`📊 [getMyCertificates] Résultat vérification:`, {
                  generated: result.generated,
                  alreadyExists: result.alreadyExists,
                  notCompleted: result.notCompleted,
                  error: result.error,
                  progress: result.progress
                });
                
                if (result.generated) {
                  console.log(`✅ [getMyCertificates] Certificat généré automatiquement pour: ${course.title}`);
                  // Recharger les certificats pour inclure le nouveau
                  certificates = await Certificate.find({
                    $or: [
                      { studentId: studentId },
                      { studentId: String(studentIdNum) }
                    ]
                  })
                    .populate('courseId', 'title slug category level')
                    .sort({ issuedAt: -1 });
                } else if (result.notCompleted) {
                  console.log(`ℹ️ [getMyCertificates] Cours non complété: ${course.title} (${result.progress?.percentage || 0}%)`);
                } else if (result.error) {
                  console.warn(`⚠️ [getMyCertificates] Erreur vérification certificat pour ${course.title}:`, result.error);
                } else {
                  console.log(`ℹ️ [getMyCertificates] Certificat non généré pour ${course.title} (raison inconnue)`);
                }
              } catch (checkError) {
                console.error(`❌ [getMyCertificates] Erreur vérification certificat pour ${course.title}:`, checkError);
                console.error('   Stack:', checkError.stack);
                // Continuer avec les autres cours même en cas d'erreur
              }
            } else {
              console.log(`✅ [getMyCertificates] Certificat existe déjà pour: ${course.title}`);
            }
          }
        }
      } else {
        console.log('⚠️ [getMyCertificates] Aucune inscription trouvée pour cet étudiant');
      }
    } catch (autoCheckError) {
      console.error('❌ [getMyCertificates] Erreur vérification automatique:', autoCheckError);
      console.error('   Stack:', autoCheckError.stack);
      // Ne pas bloquer la réponse même si la vérification automatique échoue
    }

    res.json({
      success: true,
      count: certificates.length,
      data: { certificates }
    });
  } catch (error) {
    console.error('❌ [getMyCertificates] Erreur lors de la récupération des certificats:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des certificats'
    });
  }
};

// @desc    Vérifier un certificat
// @route   GET /api/certificates/verify/:certificateNumber
// @access  Public
exports.verifyCertificate = async (req, res) => {
  try {
    const { certificateNumber } = req.params;

    const certificate = await Certificate.findOne({ certificateNumber })
      .populate('courseId', 'title slug category level');

    if (!certificate) {
      return res.status(404).json({
        success: false,
        message: 'Certificat non trouvé'
      });
    }

    // Obtenir les informations de l'étudiant (sans données sensibles)
    const User = require('../models/postgres/User');
    const user = await User.findById(certificate.studentId);

    res.json({
      success: true,
      data: {
        certificate: {
          certificateNumber: certificate.certificateNumber,
          issuedAt: certificate.issuedAt,
          completionDate: certificate.completionDate,
          finalScore: certificate.finalScore,
          course: certificate.courseId,
          student: {
            name: `${user.first_name} ${user.last_name}`
          }
        }
      }
    });
  } catch (error) {
    console.error('Erreur lors de la vérification du certificat:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la vérification du certificat'
    });
  }
};

