const LearningPath = require('../models/LearningPath');
const Course = require('../models/Course');
const Enrollment = require('../models/postgres/Enrollment');

// @desc    Obtenir tous les parcours d'apprentissage
// @route   GET /api/learning-paths
// @access  Private
exports.getAllLearningPaths = async (req, res) => {
  try {
    const { category, level, limit, page } = req.query;
    
    const query = { isPublished: true };
    if (category) query.category = category;
    if (level) query.level = level;
    
    const limitNum = parseInt(limit) || 10;
    const pageNum = parseInt(page) || 1;
    const skip = (pageNum - 1) * limitNum;
    
    const learningPaths = await LearningPath.find(query)
      .populate('courses.courseId', 'title slug category level isPremium price')
      .limit(limitNum)
      .skip(skip)
      .sort({ createdAt: -1 });
    
    const total = await LearningPath.countDocuments(query);
    
    res.json({
      success: true,
      count: learningPaths.length,
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum),
      data: { learningPaths }
    });
  } catch (error) {
    console.error('Erreur lors de la récupération des parcours:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des parcours'
    });
  }
};

// @desc    Obtenir un parcours par ID
// @route   GET /api/learning-paths/:id
// @access  Private
exports.getLearningPathById = async (req, res) => {
  try {
    const { id } = req.params;
    const studentId = req.user?.id?.toString();
    
    const learningPath = await LearningPath.findById(id)
      .populate('courses.courseId', 'title slug description category level isPremium price stats');
    
    if (!learningPath) {
      return res.status(404).json({
        success: false,
        message: 'Parcours non trouvé'
      });
    }
    
    // Si un étudiant est connecté, ajouter la progression
    if (studentId && req.user.role === 'student') {
      const isEnrolled = learningPath.enrolledStudents.includes(studentId);
      learningPath.isEnrolled = isEnrolled;
      
      if (isEnrolled) {
        // Calculer la progression
        let completedCourses = 0;
        for (const courseItem of learningPath.courses) {
          const enrollment = await Enrollment.findByStudentAndCourse(
            studentId,
            courseItem.courseId._id.toString()
          );
          if (enrollment && enrollment.statut === 'termine') {
            completedCourses++;
          }
        }
        
        learningPath.progress = {
          completed: completedCourses,
          total: learningPath.courses.length,
          percentage: learningPath.courses.length > 0
            ? Math.round((completedCourses / learningPath.courses.length) * 100)
            : 0
        };
      }
    }
    
    res.json({
      success: true,
      data: { learningPath }
    });
  } catch (error) {
    console.error('Erreur lors de la récupération du parcours:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération du parcours'
    });
  }
};

// @desc    S'inscrire à un parcours
// @route   POST /api/learning-paths/:id/enroll
// @access  Private/Student
exports.enrollInLearningPath = async (req, res) => {
  try {
    const { id } = req.params;
    const studentId = req.user.id.toString();
    
    const learningPath = await LearningPath.findById(id);
    if (!learningPath) {
      return res.status(404).json({
        success: false,
        message: 'Parcours non trouvé'
      });
    }
    
    if (learningPath.enrolledStudents.includes(studentId)) {
      return res.status(400).json({
        success: false,
        message: 'Vous êtes déjà inscrit à ce parcours'
      });
    }
    
    // S'inscrire à tous les cours du parcours
    const enrollmentResults = [];
    for (const courseItem of learningPath.courses) {
      if (courseItem.isRequired) {
        try {
          const Enrollment = require('../models/postgres/Enrollment');
          const enrollment = await Enrollment.findByStudentAndCourse(
            studentId,
            courseItem.courseId.toString()
          );
          
          if (!enrollment) {
            await Enrollment.create({
              idEtudiant: parseInt(studentId),
              idCours: courseItem.courseId.toString()
            });
            enrollmentResults.push({ courseId: courseItem.courseId, enrolled: true });
          } else {
            enrollmentResults.push({ courseId: courseItem.courseId, enrolled: false, reason: 'Déjà inscrit' });
          }
        } catch (error) {
          enrollmentResults.push({ courseId: courseItem.courseId, enrolled: false, error: error.message });
        }
      }
    }
    
    // Ajouter l'étudiant au parcours
    learningPath.enrolledStudents.push(studentId);
    learningPath.stats.totalEnrollments++;
    await learningPath.save();
    
    res.status(201).json({
      success: true,
      message: 'Inscription au parcours réussie',
      data: {
        learningPath,
        enrollments: enrollmentResults
      }
    });
  } catch (error) {
    console.error('Erreur lors de l\'inscription au parcours:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l\'inscription au parcours'
    });
  }
};

// @desc    Créer un parcours (Teacher/Admin)
// @route   POST /api/learning-paths
// @access  Private/Teacher/Admin
exports.createLearningPath = async (req, res) => {
  try {
    const { title, description, courses, category, level, estimatedDuration } = req.body;
    
    if (!title || !description || !courses || courses.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Tous les champs requis doivent être remplis'
      });
    }
    
    const learningPath = await LearningPath.create({
      title,
      description,
      courses: courses.map((course, index) => ({
        courseId: course.courseId,
        order: course.order || index + 1,
        isRequired: course.isRequired !== undefined ? course.isRequired : true
      })),
      category,
      level,
      estimatedDuration: estimatedDuration || 0,
      isPublished: false
    });
    
    res.status(201).json({
      success: true,
      message: 'Parcours créé avec succès',
      data: { learningPath }
    });
  } catch (error) {
    console.error('Erreur lors de la création du parcours:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la création du parcours'
    });
  }
};

