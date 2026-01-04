const Specialization = require('../models/Specialization');
const Course = require('../models/Course');
const Enrollment = require('../models/postgres/Enrollment');

// @desc    Obtenir toutes les spécialisations
// @route   GET /api/specializations
// @access  Private
exports.getAllSpecializations = async (req, res) => {
  try {
    const { category, level, limit, page } = req.query;
    
    const query = { isPublished: true };
    if (category) query.category = category;
    if (level) query.level = level;
    
    const limitNum = parseInt(limit) || 10;
    const pageNum = parseInt(page) || 1;
    const skip = (pageNum - 1) * limitNum;
    
    const specializations = await Specialization.find(query)
      .populate('courses.courseId', 'title slug category level isPremium price stats')
      .limit(limitNum)
      .skip(skip)
      .sort({ createdAt: -1 });
    
    const total = await Specialization.countDocuments(query);
    
    res.json({
      success: true,
      count: specializations.length,
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum),
      data: { specializations }
    });
  } catch (error) {
    console.error('Erreur lors de la récupération des spécialisations:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des spécialisations'
    });
  }
};

// @desc    Obtenir une spécialisation par ID
// @route   GET /api/specializations/:id
// @access  Private
exports.getSpecializationById = async (req, res) => {
  try {
    const { id } = req.params;
    const studentId = req.user?.id?.toString();
    
    const specialization = await Specialization.findById(id)
      .populate('courses.courseId', 'title slug description category level isPremium price stats');
    
    if (!specialization) {
      return res.status(404).json({
        success: false,
        message: 'Spécialisation non trouvée'
      });
    }
    
    // Si un étudiant est connecté, ajouter la progression
    if (studentId && req.user.role === 'student') {
      const isEnrolled = specialization.enrolledStudents.includes(studentId);
      specialization.isEnrolled = isEnrolled;
      
      if (isEnrolled) {
        // Calculer la progression
        let completedCourses = 0;
        for (const courseItem of specialization.courses) {
          const enrollment = await Enrollment.findByStudentAndCourse(
            studentId,
            courseItem.courseId._id.toString()
          );
          if (enrollment && enrollment.statut === 'termine') {
            completedCourses++;
          }
        }
        
        specialization.progress = {
          completed: completedCourses,
          total: specialization.courses.length,
          percentage: specialization.courses.length > 0
            ? Math.round((completedCourses / specialization.courses.length) * 100)
            : 0
        };
      }
    }
    
    res.json({
      success: true,
      data: { specialization }
    });
  } catch (error) {
    console.error('Erreur lors de la récupération de la spécialisation:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération de la spécialisation'
    });
  }
};

// @desc    S'inscrire à une spécialisation
// @route   POST /api/specializations/:id/enroll
// @access  Private/Student
exports.enrollInSpecialization = async (req, res) => {
  try {
    const { id } = req.params;
    const studentId = req.user.id.toString();
    
    const specialization = await Specialization.findById(id);
    if (!specialization) {
      return res.status(404).json({
        success: false,
        message: 'Spécialisation non trouvée'
      });
    }
    
    // Vérifier le paiement si premium
    if (specialization.isPremium && specialization.price > 0) {
      // TODO: Intégrer le système de paiement
      // Pour l'instant, on accepte l'inscription
    }
    
    if (specialization.enrolledStudents.includes(studentId)) {
      return res.status(400).json({
        success: false,
        message: 'Vous êtes déjà inscrit à cette spécialisation'
      });
    }
    
    // S'inscrire à tous les cours de la spécialisation
    const enrollmentResults = [];
    for (const courseItem of specialization.courses) {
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
    
    // Ajouter l'étudiant à la spécialisation
    specialization.enrolledStudents.push(studentId);
    specialization.stats.totalEnrollments++;
    await specialization.save();
    
    res.status(201).json({
      success: true,
      message: 'Inscription à la spécialisation réussie',
      data: {
        specialization,
        enrollments: enrollmentResults
      }
    });
  } catch (error) {
    console.error('Erreur lors de l\'inscription à la spécialisation:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l\'inscription à la spécialisation'
    });
  }
};

// @desc    Créer une spécialisation (Teacher/Admin)
// @route   POST /api/specializations
// @access  Private/Teacher/Admin
exports.createSpecialization = async (req, res) => {
  try {
    const { title, description, courses, capstoneProject, category, level, price, isPremium, estimatedDuration } = req.body;
    
    if (!title || !description || !courses || courses.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Tous les champs requis doivent être remplis'
      });
    }
    
    const specialization = await Specialization.create({
      title,
      description,
      courses: courses.map((course, index) => ({
        courseId: course.courseId,
        order: course.order || index + 1,
        isRequired: course.isRequired !== undefined ? course.isRequired : true
      })),
      capstoneProject,
      category,
      level,
      price: price || 0,
      isPremium: isPremium || false,
      estimatedDuration: estimatedDuration || 0,
      isPublished: false
    });
    
    res.status(201).json({
      success: true,
      message: 'Spécialisation créée avec succès',
      data: { specialization }
    });
  } catch (error) {
    console.error('Erreur lors de la création de la spécialisation:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la création de la spécialisation'
    });
  }
};

