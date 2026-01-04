const Module = require('../models/Module');
const LessonProgress = require('../models/LessonProgress');
const Course = require('../models/Course');
const { isOwner } = require('../utils/idUtils');

// @desc    Obtenir tous les modules d'un cours
// @route   GET /api/courses/:courseId/modules
// @access  Private
exports.getCourseModules = async (req, res) => {
  try {
    const { courseId } = req.params;
    const studentId = req.user?.id?.toString() || req.query.studentId; // Utiliser l'utilisateur connecté par défaut

    // Vérifier que le cours existe
    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Cours non trouvé'
      });
    }

    // Pour les étudiants, vérifier l'inscription (mais ne pas bloquer si le cours est publié)
    if (req.user.role === 'student' && studentId) {
      const Enrollment = require('../models/postgres/Enrollment');
      // Essayer avec différents formats d'ID - utiliser req.user.id directement
      let enrollment = await Enrollment.findByStudentAndCourse(
        req.user.id,
        courseId.toString()
      );
      
      // Si pas trouvé, essayer avec parseInt
      if (!enrollment) {
        enrollment = await Enrollment.findByStudentAndCourse(
          parseInt(req.user.id) || req.user.id, 
          courseId.toString()
        );
      }
      
      // Si pas trouvé, essayer avec string
      if (!enrollment) {
        enrollment = await Enrollment.findByStudentAndCourse(
          String(req.user.id), 
          courseId.toString()
        );
      }
      
      // Pour les étudiants, l'inscription est REQUISE pour accéder au contenu
      if (!enrollment) {
        console.log(`[ModuleController] Accès refusé - Étudiant ${req.user.id} non inscrit au cours ${courseId}`)
        return res.status(403).json({
          success: false,
          message: 'Vous devez être inscrit à ce cours pour accéder au contenu. Veuillez vous inscrire depuis la page du cours.'
        });
      }
      
      // Vérifier que l'inscription est active
      const status = enrollment.statut?.toLowerCase();
      if (status && status !== 'actif' && status !== 'active' && status !== '') {
        console.log(`[ModuleController] Inscription inactive - Statut: ${status}`)
        return res.status(403).json({
          success: false,
          message: 'Votre inscription à ce cours n\'est pas active'
        });
      }
      
      console.log(`[ModuleController] ✅ Accès autorisé - Étudiant ${req.user.id} inscrit au cours ${courseId}`)
      
      console.log(`[ModuleController] Accès autorisé - Étudiant ${studentId} inscrit au cours ${courseId}`)
    }

    // Obtenir les modules
    const modules = await Module.find({ courseId, isPublished: true })
      .sort({ order: 1 })
      .lean();

    console.log(`[DEBUG] Modules trouvés pour le cours ${courseId}: ${modules.length}`);
    
    // Si un étudiant est spécifié, ajouter la progression
    if (studentId) {
      for (const module of modules) {
        for (const lesson of module.lessons) {
          const progress = await LessonProgress.findOne({
            studentId,
            courseId,
            moduleId: module._id,
            lessonId: lesson._id.toString()
          });

          lesson.progress = progress || {
            status: 'not_started',
            videoProgress: { currentTime: 0, watchedDuration: 0, isCompleted: false }
          };
        }

        // Calculer la progression du module
        const completedLessons = module.lessons.filter(
          l => l.progress?.status === 'completed'
        ).length;
        module.progress = {
          completed: completedLessons,
          total: module.lessons.length,
          percentage: module.lessons.length > 0
            ? Math.round((completedLessons / module.lessons.length) * 100)
            : 0
        };
      }
    }

    console.log(`[DEBUG] Réponse modules - count: ${modules.length}, modules avec leçons: ${modules.filter(m => m.lessons && m.lessons.length > 0).length}`);

    res.json({
      success: true,
      count: modules.length,
      data: { modules }
    });
  } catch (error) {
    console.error('Erreur lors de la récupération des modules:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des modules'
    });
  }
};

// @desc    Obtenir une leçon spécifique
// @route   GET /api/courses/:courseId/modules/:moduleId/lessons/:lessonId
// @access  Private
exports.getLesson = async (req, res) => {
  try {
    const { courseId, moduleId, lessonId } = req.params;
    const studentId = req.user.id.toString();

    // Vérifier l'inscription
    const Enrollment = require('../models/postgres/Enrollment');
    const enrollment = await Enrollment.findByStudentAndCourse(studentId, courseId);
    if (!enrollment && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Vous devez être inscrit à ce cours'
      });
    }

    // Obtenir le module et la leçon
    const module = await Module.findOne({ _id: moduleId, courseId });
    if (!module) {
      return res.status(404).json({
        success: false,
        message: 'Module non trouvé'
      });
    }

    const lesson = module.lessons.id(lessonId);
    if (!lesson) {
      return res.status(404).json({
        success: false,
        message: 'Leçon non trouvée'
      });
    }

    // Vérifier si la leçon est débloquée
    if (lesson.isLocked && req.user.role !== 'admin') {
      // Vérifier les conditions de déblocage
      const canAccess = await checkLessonUnlock(studentId, courseId, moduleId, lesson);
      if (!canAccess) {
        return res.status(403).json({
          success: false,
          message: 'Cette leçon est verrouillée. Complétez les leçons précédentes.'
        });
      }
    }

    // Obtenir ou créer la progression
    let progress = await LessonProgress.findOne({
      studentId,
      courseId,
      moduleId,
      lessonId
    });

    if (!progress) {
      progress = await LessonProgress.create({
        studentId,
        courseId,
        moduleId,
        lessonId,
        status: 'in_progress'
      });
    } else {
      // Mettre à jour la date d'accès
      progress.lastAccessedAt = new Date();
      await progress.save();
    }

    // Si c'est un quiz, obtenir les détails
    if (lesson.type === 'quiz' && lesson.content.quizId) {
      const Quiz = require('../models/Quiz');
      const quiz = await Quiz.findById(lesson.content.quizId);
      lesson.quiz = quiz;
    }

    res.json({
      success: true,
      data: {
        lesson: {
          ...lesson.toObject(),
          progress: {
            status: progress.status,
            videoProgress: progress.videoProgress,
            completedAt: progress.completedAt
          }
        }
      }
    });
  } catch (error) {
    console.error('Erreur lors de la récupération de la leçon:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération de la leçon'
    });
  }
};

// @desc    Mettre à jour la progression d'une leçon
// @route   PUT /api/courses/:courseId/modules/:moduleId/lessons/:lessonId/progress
// @access  Private/Student
exports.updateLessonProgress = async (req, res) => {
  try {
    const { courseId, moduleId, lessonId } = req.params;
    const { videoTime, watchedDuration, status } = req.body;
    const studentId = req.user.id.toString();

    let progress = await LessonProgress.findOne({
      studentId,
      courseId,
      moduleId,
      lessonId
    });

    if (!progress) {
      progress = await LessonProgress.create({
        studentId,
        courseId,
        moduleId,
        lessonId
      });
    }

    // Mettre à jour la progression vidéo
    if (videoTime !== undefined) {
      progress.videoProgress.currentTime = videoTime;
    }
    if (watchedDuration !== undefined) {
      progress.videoProgress.watchedDuration = watchedDuration;
    }
    if (status) {
      progress.status = status;
      if (status === 'completed') {
        progress.completedAt = new Date();
        progress.videoProgress.isCompleted = true;
      }
    }

    await progress.save();

    // Si la leçon est complétée, vérifier si le cours est complété pour générer le certificat
    if (status === 'completed') {
      try {
        const certificateAutoService = require('../services/certificateAutoService');
        await certificateAutoService.checkAfterLessonCompletion(studentId, courseId);
      } catch (error) {
        console.warn('Erreur vérification certificat (non-bloquant):', error.message);
      }
    }

    res.json({
      success: true,
      data: { progress }
    });
  } catch (error) {
    console.error('Erreur lors de la mise à jour de la progression:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour de la progression'
    });
  }
};

// Fonction helper pour vérifier le déblocage d'une leçon
async function checkLessonUnlock(studentId, courseId, moduleId, lesson) {
  if (!lesson.isLocked) return true;
  if (lesson.unlockCondition === 'manual') return false;

  if (lesson.unlockCondition === 'previous_completed') {
    // Vérifier que toutes les leçons précédentes sont complétées
    const module = await Module.findById(moduleId);
    const currentLessonIndex = module.lessons.findIndex(
      l => l._id.toString() === lesson._id.toString()
    );

    for (let i = 0; i < currentLessonIndex; i++) {
      const prevLesson = module.lessons[i];
      const prevProgress = await LessonProgress.findOne({
        studentId,
        courseId,
        moduleId,
        lessonId: prevLesson._id.toString()
      });

      if (!prevProgress || prevProgress.status !== 'completed') {
        return false;
      }
    }
    return true;
  }

  if (lesson.unlockCondition === 'quiz_passed') {
    // Vérifier que le quiz précédent est réussi
    // Implémentation à compléter selon les besoins
    return true;
  }

  return false;
}

// @desc    Créer un module (Teacher/Admin)
// @route   POST /api/courses/:courseId/modules
// @access  Private/Teacher/Admin
exports.createModule = async (req, res) => {
  try {
    const { courseId } = req.params;
    const { title, description, order } = req.body;

    // Vérifier que le cours existe et que l'utilisateur est l'enseignant
    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Cours non trouvé'
      });
    }

    if (!isOwner(course, req.user.id, 'teacherId') && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Vous n\'avez pas la permission de créer un module pour ce cours'
      });
    }

    const module = await Module.create({
      courseId,
      title,
      description,
      order: order || 0
    });

    res.status(201).json({
      success: true,
      message: 'Module créé avec succès',
      data: { module }
    });
  } catch (error) {
    console.error('Erreur lors de la création du module:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la création du module'
    });
  }
};

// @desc    Ajouter une leçon à un module (Teacher/Admin)
// @route   POST /api/courses/:courseId/modules/:moduleId/lessons
// @access  Private/Teacher/Admin
exports.addLesson = async (req, res) => {
  try {
    const { courseId, moduleId } = req.params;
    const lessonData = req.body;

    // Vérifier les permissions
    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Cours non trouvé'
      });
    }

    if (!isOwner(course, req.user.id, 'teacherId') && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Vous n\'avez pas la permission d\'ajouter une leçon'
      });
    }

    const module = await Module.findById(moduleId);
    if (!module || module.courseId.toString() !== courseId) {
      return res.status(404).json({
        success: false,
        message: 'Module non trouvé'
      });
    }

    module.lessons.push(lessonData);
    await module.save();

    res.status(201).json({
      success: true,
      message: 'Leçon ajoutée avec succès',
      data: {
        lesson: module.lessons[module.lessons.length - 1]
      }
    });
  } catch (error) {
    console.error('Erreur lors de l\'ajout de la leçon:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l\'ajout de la leçon'
    });
  }
};

