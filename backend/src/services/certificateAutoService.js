const Certificate = require('../models/Certificate');
const Course = require('../models/Course');
const Enrollment = require('../models/postgres/Enrollment');
const Grade = require('../models/postgres/Grade');
const MaterialProgress = require('../models/MaterialProgress');
const Exam = require('../models/Exam');
const Submission = require('../models/Submission');
const notificationService = require('./notificationService');

/**
 * Service de génération automatique de certificats
 * Génère automatiquement un certificat quand un étudiant complète un cours
 * Utilise la logique de progression : 60% contenu + 40% examen
 */
class CertificateAutoService {
  /**
   * Vérifier si un cours est complété et générer le certificat si nécessaire
   * La progression est calculée comme : 60% contenu + 40% examen
   */
  async checkAndGenerateCertificate(studentId, courseId) {
    try {
      // Normaliser les IDs - s'assurer que studentId est toujours en string
      // car il peut venir de PostgreSQL (number) ou MongoDB (string)
      const studentIdStr = String(studentId);
      const courseIdObj = typeof courseId === 'string' ? courseId : courseId.toString();
      
      console.log('🔍 [CertificateAutoService] checkAndGenerateCertificate appelé:', {
        studentIdOriginal: studentId,
        studentIdType: typeof studentId,
        studentIdStr,
        courseIdOriginal: courseId,
        courseIdObj
      });
      
      // Vérifier si un certificat existe déjà
      const existingCertificate = await Certificate.findOne({ 
        studentId: studentIdStr, 
        courseId: courseIdObj 
      });
      if (existingCertificate) {
        console.log('ℹ️ [CertificateAutoService] Certificat existe déjà:', existingCertificate._id);
        return { certificate: existingCertificate, alreadyExists: true };
      }

      // Vérifier l'inscription (essayer plusieurs formats d'ID)
      let enrollment = await Enrollment.findByStudentAndCourse(studentId, courseIdObj);
      if (!enrollment) {
        // Essayer avec studentId en number si c'était un string
        const studentIdNum = typeof studentId === 'string' ? parseInt(studentId) : studentId;
        if (!isNaN(studentIdNum)) {
          enrollment = await Enrollment.findByStudentAndCourse(studentIdNum, courseIdObj);
        }
      }
      // Ne plus bloquer sur l'inscription - on génère le certificat si la progression est à 100%
      // même si l'inscription n'est pas trouvée (peut être un problème de format d'ID)
      if (enrollment) {
        console.log('✅ [CertificateAutoService] Inscription trouvée, statut:', enrollment.statut);
      } else {
        console.warn('⚠️ [CertificateAutoService] Aucune inscription trouvée, mais on continue quand même');
      }

      // Vérifier que le cours existe
      const course = await Course.findById(courseIdObj);
      if (!course) {
        return { error: 'Course not found' };
      }

      // Calculer la progression selon la formule : 60% contenu + 40% examen
      
      // 1. Progression du contenu (60%)
      const totalMaterials = course?.materials?.length || 0;
      const materialProgresses = await MaterialProgress.find({
        studentId: studentIdStr,
        courseId: courseIdObj
      });
      
      const completedMaterials = materialProgresses.filter(mp => mp.status === 'completed').length;
      const materialProgressPercent = totalMaterials > 0 
        ? (completedMaterials / totalMaterials) * 100 
        : 0;
      
      // 2. Progression des examens (40%)
      const exams = await Exam.find({
        courseId: courseIdObj,
        isPublished: true
      });
      
      let examProgressPercent = 0;
      let submissions = []; // Déclarer submissions dans le scope parent
      let passedExams = 0;
      
      if (exams.length > 0) {
        const examIds = exams.map(e => e._id.toString());
        submissions = await Submission.find({
          studentId: studentIdStr,
          examId: { $in: examIds },
          status: 'graded' // Seulement les soumissions notées
        });
        
        // Calculer le pourcentage basé sur les examens validés (passed = true)
        passedExams = submissions.filter(s => s.passed === true).length;
        examProgressPercent = (passedExams / exams.length) * 100;
      } else {
        // Si pas d'examen, on considère que la partie examen est complétée
        examProgressPercent = 100;
      }
      
      // 3. Calculer la progression totale : 60% contenu + 40% examen
      const totalProgress = (materialProgressPercent * 0.6) + (examProgressPercent * 0.4);
      
      console.log('🔍 [CertificateAutoService] Calcul progression:', {
        studentId: studentIdStr,
        courseId: courseIdObj,
        materialProgress: Math.round(materialProgressPercent),
        examProgress: Math.round(examProgressPercent),
        totalProgress: Math.round(totalProgress),
        totalMaterials,
        completedMaterials,
        totalExams: exams.length,
        passedExams: passedExams
      });
      
      // 4. Vérifier si la progression atteint 100%
      const isCompleted = totalProgress >= 100;
      
      console.log('🔍 [CertificateAutoService] Vérification complétion:', {
        isCompleted,
        totalProgress: Math.round(totalProgress),
        threshold: 100,
        materialProgress: Math.round(materialProgressPercent),
        examProgress: Math.round(examProgressPercent),
        materialWeight: Math.round(materialProgressPercent * 0.6),
        examWeight: Math.round(examProgressPercent * 0.4)
      });
      
      if (isCompleted) {
        console.log('✅ [CertificateAutoService] CONDITIONS REMPLIES - Génération du certificat...');
        // Calculer le score final (moyenne des notes d'examen)
        // Essayer plusieurs formats d'ID pour studentId
        let grades = await Grade.findByStudentAndCourse(studentId, courseIdObj);
        if (!grades || grades.length === 0) {
          const studentIdNum = typeof studentId === 'string' ? parseInt(studentId) : studentId;
          if (!isNaN(studentIdNum)) {
            grades = await Grade.findByStudentAndCourse(studentIdNum, courseIdObj);
          }
        }
        const finalScore = grades.length > 0
          ? grades.reduce((sum, g) => sum + (g.pourcentage || 0), 0) / grades.length
          : 100;

        console.log('🔍 [CertificateAutoService] Score final calculé:', {
          gradesCount: grades.length,
          finalScore: Math.round(finalScore * 100) / 100
        });

        // Générer le certificat
        // Utiliser create() qui déclenchera le pre('save') hook
        const certificate = await Certificate.create({
          studentId: studentIdStr,
          courseId: courseIdObj,
          completionDate: new Date(),
          finalScore: Math.round(finalScore * 100) / 100
        });

        console.log('✅ [CertificateAutoService] Certificat créé:', {
          certificateId: certificate._id,
          certificateNumber: certificate.certificateNumber,
          studentId: studentIdStr,
          courseId: courseIdObj
        });

        // Mettre à jour les stats du cours
        await Course.findByIdAndUpdate(courseIdObj, {
          $inc: { 'stats.nbValidations': 1 }
        });

        // Mettre à jour le statut de l'inscription
        try {
          // Normaliser les IDs pour PostgreSQL
          const studentIdNum = typeof studentId === 'string' ? parseInt(studentId) : studentId;
          const courseIdStr = String(courseIdObj);
          
          console.log('🔍 [CertificateAutoService] Mise à jour statut inscription:', {
            studentId: studentIdNum,
            courseId: courseIdStr,
            statut: 'termine'
          });
          
          const updatedEnrollment = await Enrollment.updateStatus(studentIdNum, courseIdStr, 'termine');
          
          if (updatedEnrollment) {
            console.log('✅ [CertificateAutoService] Statut inscription mis à jour à "termine"');
          } else {
            console.warn('⚠️ [CertificateAutoService] Aucune inscription trouvée pour mise à jour');
          }
        } catch (enrollmentError) {
          console.error('❌ [CertificateAutoService] Erreur mise à jour statut inscription:', enrollmentError);
          // Ne pas bloquer la génération du certificat si la mise à jour échoue
        }

        // Invalider les caches du dashboard, de la progression et des certificats
        try {
          const CacheService = require('./cacheService');
          await CacheService.invalidateStudentDashboard(studentIdStr);
          await CacheService.invalidateCourseProgress(studentIdStr, courseIdObj);
          await CacheService.invalidateCertificates(studentIdStr);
          console.log('✅ [CertificateAutoService] Caches invalidés (dashboard, progression, certificats)');
        } catch (cacheError) {
          console.warn('⚠️ [CertificateAutoService] Erreur invalidation cache:', cacheError.message);
        }

        // Envoyer une notification
        try {
          await notificationService.createNotification(
            studentIdStr,
            'course',
            '🎉 Certificat obtenu !',
            `Félicitations ! Vous avez complété le cours "${course.title}" et obtenu votre certificat.`,
            courseIdObj,
            'Course',
            `/certificates/${certificate._id}`
          );
        } catch (error) {
          console.warn('Error sending certificate notification:', error.message);
        }

        console.log(`✅ Certificat généré automatiquement pour étudiant ${studentIdStr}, cours ${courseIdObj}`);
        return { certificate, generated: true };
      }

      return { 
        notCompleted: true, 
        progress: {
          materialProgress: Math.round(materialProgressPercent),
          examProgress: Math.round(examProgressPercent),
          totalProgress: Math.round(totalProgress),
          percentage: Math.round(totalProgress)
        }
      };
    } catch (error) {
      console.error('Erreur lors de la vérification/génération du certificat:', error);
      return { error: error.message };
    }
  }

  /**
   * Vérifier et générer les certificats après la complétion d'une leçon
   * À appeler après chaque leçon complétée
   */
  async checkAfterLessonCompletion(studentId, courseId) {
    return await this.checkAndGenerateCertificate(studentId, courseId);
  }

  /**
   * Vérifier et générer les certificats après la soumission d'un examen
   * À appeler après chaque examen réussi
   */
  async checkAfterExamSubmission(studentId, courseId) {
    return await this.checkAndGenerateCertificate(studentId, courseId);
  }
}

module.exports = new CertificateAutoService();

