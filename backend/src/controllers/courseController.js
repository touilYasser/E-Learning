const Course = require('../models/Course');
const courseService = require('../services/courseService');
const Enrollment = require('../models/postgres/Enrollment');
const { compareIds, isOwner } = require('../utils/idUtils');

// @desc    Obtenir tous les cours
// @route   GET /api/courses
// @access  Private
exports.getAllCourses = async (req, res) => {
  try {
    // Debug: Vérifier l'utilisateur
    console.log('🔍 [COURSES API] User:', req.user ? {
      id: req.user.id,
      role: req.user.role,
      email: req.user.email
    } : 'NON AUTHENTIFIÉ');
    
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Non authentifié'
      });
    }
    
    const { category, level, isPremium, search, limit, page, popular } = req.query;
    const CacheService = require('../services/cacheService');
    
    // Check for popular courses cache
    if (popular === 'true' && !category && !level && !search) {
      const cached = await CacheService.getCachedPopularCourses();
      if (cached) {
        return res.json({
          success: true,
          count: cached.length,
          data: { courses: cached },
          cached: true
        });
      }
    }
    
    const query = {};
    
    if (category) query.category = category;
    if (level) query.level = level;
    if (isPremium !== undefined) query.isPremium = isPremium === 'true';
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }
    
    // Filtrer selon le rôle
    if (req.user.role === 'student') {
      // Les étudiants ne voient que les cours publiés
      query.isPublished = true;
      console.log('🔍 [COURSES API] Requête étudiant:', JSON.stringify(query));
    } else if (req.user.role === 'teacher') {
      // Les enseignants voient leurs propres cours (publiés ou non) + tous les cours publiés
      // Utiliser $or pour inclure leurs cours OU les cours publiés
      const teacherIdStr = String(req.user.id);
      const teacherIdNum = parseInt(req.user.id);
      console.log('🔍 [COURSES API] Requête enseignant:', {
        teacherIdStr,
        teacherIdNum,
        userId: req.user.id,
        userIdType: typeof req.user.id
      });
      query.$or = [
        { teacherId: teacherIdStr }, // Leurs cours (publiés ou non) - String
        { teacherId: teacherIdNum.toString() }, // Leurs cours - String alternatif
        { isPublished: true } // Tous les cours publiés
      ];
      console.log('🔍 [COURSES API] Query $or:', JSON.stringify(query.$or, null, 2));
    } else if (req.user.role === 'admin') {
      // Les admins voient tous les cours (publiés et non publiés)
      // Ne pas filtrer par isPublished pour les admins
    } else {
      // Par défaut, seulement les cours publiés
      query.isPublished = true;
    }
    
    const limitNum = parseInt(limit) || 50; // Augmenter la limite par défaut
    const pageNum = parseInt(page) || 1;
    const skip = (pageNum - 1) * limitNum;
    
    // For popular courses, sort by enrollments
    const sort = popular === 'true' 
      ? { 'stats.totalEnrollments': -1, createdAt: -1 }
      : { createdAt: -1 };
    
    // Debug: Log la requête pour les étudiants
    if (req.user.role === 'student' && process.env.NODE_ENV === 'development') {
      console.log('🔍 [DEBUG] Requête cours pour étudiant:', JSON.stringify(query, null, 2));
    }
    
    const courses = await Course.find(query)
      .select('-materials') // Ne pas inclure les matériaux dans la liste
      .limit(limitNum)
      .skip(skip)
      .sort(sort);
    
    const total = await Course.countDocuments(query);
    
    // Debug: Log les résultats
    console.log(`🔍 [COURSES API] Résultats: ${courses.length} cours trouvés sur ${total} total pour rôle: ${req.user.role}`);
    if (courses.length === 0 && req.user.role === 'teacher') {
      console.log('⚠️  [COURSES API] Aucun cours trouvé pour enseignant!');
      console.log('   Query:', JSON.stringify(query, null, 2));
      // Vérifier tous les cours de cet enseignant sans filtre
      const allTeacherCourses = await Course.find({ teacherId: String(req.user.id) });
      console.log(`   📊 Total cours avec teacherId=${String(req.user.id)}: ${allTeacherCourses.length}`);
      if (allTeacherCourses.length > 0) {
        console.log(`   📋 IDs des cours: ${allTeacherCourses.map(c => c._id).join(', ')}`);
        console.log(`   📋 teacherId des cours: ${allTeacherCourses.map(c => c.teacherId).join(', ')}`);
      }
    }
    if (courses.length === 0 && req.user.role === 'student') {
      console.log('⚠️  [COURSES API] Aucun cours trouvé pour étudiant!');
      console.log('   Query:', JSON.stringify(query, null, 2));
    }
    
    // Cache popular courses
    if (popular === 'true' && !category && !level && !search && pageNum === 1) {
      await CacheService.cachePopularCourses(courses);
    }
    
    res.json({
      success: true,
      count: courses.length,
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum),
      data: {
        courses
      }
    });
  } catch (error) {
    console.error('Erreur lors de la récupération des cours:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des cours'
    });
  }
};

// @desc    Obtenir un cours par ID
// @route   GET /api/courses/:id
// @access  Private
exports.getCourseById = async (req, res) => {
  try {
    const CacheService = require('../services/cacheService');
    
    // Check cache first (mais ne pas utiliser le cache pour les étudiants car isEnrolled change)
    // Le cache peut contenir une ancienne valeur de isEnrolled
    const cached = await CacheService.getCachedCourse(req.params.id);
    if (cached && req.user.role !== 'student') {
      // Utiliser le cache seulement pour les enseignants et admins
      // Verify access
      if (!cached.isPublished && 
          !isOwner(cached, req.user.id, 'teacherId') && 
          req.user.role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Accès non autorisé à ce cours'
        });
      }
      return res.json({
        success: true,
        data: { course: cached },
        cached: true
      });
    }
    // Pour les étudiants, toujours recharger depuis la base de données pour avoir isEnrolled à jour
    
    const course = await Course.findById(req.params.id);
    
    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Cours non trouvé'
      });
    }
    
    // Vérifier si le cours est publié ou si l'utilisateur est l'enseignant/admin
    if (!course.isPublished && 
        !isOwner(course, req.user.id, 'teacherId') && 
        req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Accès non autorisé à ce cours'
      });
    }
    
    // Vérifier l'inscription pour les étudiants
    let isEnrolled = false;
    let hasFullAccess = false;
    let enrollment = null;
    
    if (req.user.role === 'student') {
      try {
        const Enrollment = require('../models/postgres/Enrollment');
        
        // Essayer plusieurs formats d'ID pour être sûr
        const studentId = req.user.id;
        const courseId = req.params.id;
        
        enrollment = await Enrollment.findByStudentAndCourse(studentId, courseId);
        
        // Si pas trouvé, essayer avec l'ID comme string
        if (!enrollment) {
          enrollment = await Enrollment.findByStudentAndCourse(String(studentId), courseId);
        }
        
        // Si toujours pas trouvé, essayer avec l'ID comme number
        if (!enrollment && typeof studentId === 'string') {
          enrollment = await Enrollment.findByStudentAndCourse(parseInt(studentId), courseId);
        }
        
        // Vérifier que l'inscription existe ET qu'elle est active
        if (enrollment) {
          const status = enrollment.statut?.toLowerCase();
          // Accepter : null, undefined, 'actif', 'active', ou pas de statut
          isEnrolled = !status || status === 'actif' || status === 'active' || status === '';
          console.log(`[CourseController] Inscription trouvée:`, {
            studentId,
            courseId,
            status: enrollment.statut,
            isEnrolled
          });
        } else {
          console.log(`[CourseController] Aucune inscription trouvée:`, {
            studentId,
            courseId,
            studentIdType: typeof studentId
          });
        }
        
        hasFullAccess = isEnrolled || !course.isPremium;
      } catch (enrollmentError) {
        // Ne pas faire échouer la requête si la vérification d'inscription échoue
        console.warn('⚠️ [CourseController] Erreur lors de la vérification de l\'inscription (non-bloquant):', enrollmentError.message);
        // Par défaut, considérer que l'étudiant n'est pas inscrit
        hasFullAccess = !course.isPremium;
      }
    } else if (req.user.role === 'teacher' || req.user.role === 'admin') {
      hasFullAccess = true;
      // Vérifier si c'est le propriétaire du cours
      isEnrolled = isOwner(course, req.user.id, 'teacherId');
    } else {
      hasFullAccess = !course.isPremium;
    }
    
    // Obtenir les modules pour l'aperçu (optionnel, ne pas faire échouer si erreur)
    try {
      const Module = require('../models/Module');
      const modules = await Module.find({ courseId: req.params.id, isPublished: true })
        .sort({ order: 1 })
        .limit(1) // Premier module pour l'aperçu
        .lean();
      
      // Si pas d'accès complet, limiter l'aperçu
      if (!hasFullAccess && modules.length > 0) {
        // Aperçu gratuit : première leçon du premier module
        const firstModule = modules[0];
        if (firstModule.lessons && firstModule.lessons.length > 0) {
          course.preview = {
            module: {
              title: firstModule.title,
              lesson: {
                title: firstModule.lessons[0].title,
                type: firstModule.lessons[0].type,
                // Pour les vidéos, limiter à 2 minutes
                content: firstModule.lessons[0].type === 'video' ? {
                  videoUrl: firstModule.lessons[0].content.videoUrl,
                  previewOnly: true,
                  maxDuration: 120 // 2 minutes
                } : firstModule.lessons[0].content
              }
            }
          };
        }
      }
    } catch (moduleError) {
      // Ne pas faire échouer la requête si les modules ne peuvent pas être chargés
      console.warn('⚠️ [CourseController] Erreur lors de la récupération des modules (non-bloquant):', moduleError.message);
    }
    
    // Convertir le cours en objet plain pour s'assurer que toutes les propriétés sont sérialisables
    const courseObj = course.toObject ? course.toObject() : course;
    courseObj.hasFullAccess = hasFullAccess;
    courseObj.isEnrolled = isEnrolled;
    
    // Debug log pour vérifier l'inscription
    if (req.user.role === 'student') {
      console.log(`[CourseController] Étudiant ${req.user.id} - Cours ${req.params.id}:`, {
        isEnrolled,
        enrollmentStatus: enrollment?.statut,
        hasFullAccess,
        courseIsEnrolled: courseObj.isEnrolled
      });
    }
    
    // Cache course (mais invalider le cache après inscription)
    await CacheService.cacheCourse(req.params.id, courseObj);
    
    res.json({
      success: true,
      data: {
        course: courseObj
      }
    });
  } catch (error) {
    console.error('❌ [CourseController] Erreur lors de la récupération du cours:', error);
    console.error('❌ [CourseController] Stack:', error.stack);
    console.error('❌ [CourseController] User:', req.user?.id, req.user?.role);
    console.error('❌ [CourseController] Course ID:', req.params.id);
    
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération du cours',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Créer un cours
// @route   POST /api/courses
// @access  Private/Teacher/Admin
exports.createCourse = async (req, res) => {
  try {
    const { title, description, category, level, tags, isPremium, price, maxStudents, duration } = req.body;
    
    // Validation
    if (!title || !description || !category || !level) {
      return res.status(400).json({
        success: false,
        message: 'Titre, description, catégorie et niveau sont requis'
      });
    }
    
    // Convertir le niveau en format attendu par la base de données
    const levelMap = {
      'beginner': 'Beginner',
      'intermediate': 'Intermediate',
      'advanced': 'Advanced',
      'expert': 'Advanced' // Expert est mappé à Advanced
    };
    const mappedLevel = levelMap[level.toLowerCase()] || 'Beginner';
    
    // Gérer l'upload d'image si présent
    let thumbnail = null;
    if (req.file) {
      // Construire l'URL de l'image
      thumbnail = `/uploads/courses/${req.file.filename}`;
    }
    
    const courseData = {
      title,
      description,
      teacherId: req.user.id.toString(),
      category,
      level: mappedLevel,
      tags: tags || [],
      isPremium: isPremium || false,
      price: price || 0,
      maxStudents: maxStudents || 0,
      duration: duration ? parseInt(duration) : 0, // Durée en heures
      thumbnail,
      materials: [],
      enrolledStudents: [],
      stats: {
        totalEnrollments: 0,
        nbValidations: 0,
        averageRating: 0,
        totalRatings: 0,
        tauxReussite: 0,
        dernieresNotes: []
      },
      isPublished: false
    };
    
    const course = await Course.create(courseData);
    
    // Lier automatiquement le cours à toutes les bases de données (async, ne bloque pas)
    const dataLinkService = require('../services/dataLinkService');
    dataLinkService.linkCourse(course._id.toString()).catch(err => {
      console.warn('Erreur liaison cours (non-bloquant):', err.message);
    });
    
    // Emit event for Neo4j synchronization (async)
    const { eventBus } = require('../events');
    eventBus.emit('course.created', {
      courseId: course._id.toString(),
      title: course.title,
      teacherId: course.teacherId,
      category: course.category,
      level: course.level
    }).catch(err => console.error('Error emitting course.created event:', err));
    
    res.status(201).json({
      success: true,
      message: 'Cours créé avec succès',
      data: {
        course
      }
    });
  } catch (error) {
    console.error('Erreur lors de la création du cours:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la création du cours',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Mettre à jour un cours
// @route   PUT /api/courses/:id
// @access  Private/Teacher/Admin
exports.updateCourse = async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);
    
    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Cours non trouvé'
      });
    }
    
    // Vérifier les permissions
    if (!isOwner(course, req.user.id, 'teacherId') && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Vous n\'avez pas la permission de modifier ce cours'
      });
    }
    
    console.log('📝 [updateCourse] Body reçu:', req.body);
    console.log('📝 [updateCourse] File reçu:', req.file ? req.file.filename : 'aucun');
    
    const { title, description, category, level, tags, isPremium, price, maxStudents, teacherId, duration, isPublished } = req.body;
    
    // Gérer l'upload d'image si présent
    if (req.file) {
      // Supprimer l'ancienne image si elle existe
      if (course.thumbnail) {
        const fs = require('fs');
        const path = require('path');
        const oldImagePath = path.join(__dirname, '../../', course.thumbnail);
        if (fs.existsSync(oldImagePath)) {
          fs.unlinkSync(oldImagePath);
        }
      }
      // Construire l'URL de la nouvelle image
      course.thumbnail = `/uploads/courses/${req.file.filename}`;
    }
    
    // Mapper le niveau si fourni (beginner -> Beginner, etc.)
    let mappedLevel = level;
    if (level !== undefined) {
      const levelMap = {
        'beginner': 'Beginner',
        'intermediate': 'Intermediate',
        'advanced': 'Advanced',
        'expert': 'Advanced'
      };
      mappedLevel = levelMap[level.toLowerCase()] || level;
    }
    
    // Parser les tags si c'est une chaîne JSON
    let parsedTags = tags;
    if (tags !== undefined) {
      if (typeof tags === 'string') {
        try {
          parsedTags = JSON.parse(tags);
        } catch (e) {
          // Si ce n'est pas du JSON, traiter comme un tableau simple
          parsedTags = Array.isArray(tags) ? tags : [tags];
        }
      }
    }
    
    const updateData = {};
    if (title !== undefined) updateData.title = title;
    if (description !== undefined) updateData.description = description;
    if (category !== undefined) updateData.category = category;
    if (mappedLevel !== undefined) updateData.level = mappedLevel;
    if (parsedTags !== undefined) updateData.tags = parsedTags;
    if (isPremium !== undefined) updateData.isPremium = isPremium === 'true' || isPremium === true;
    if (price !== undefined) updateData.price = parseFloat(price) || 0;
    if (maxStudents !== undefined) updateData.maxStudents = parseInt(maxStudents) || 0;
    if (duration !== undefined) updateData.duration = parseInt(duration) || 0;
    if (isPublished !== undefined) {
      updateData.isPublished = isPublished === 'true' || isPublished === true;
      if (updateData.isPublished && !course.publishedAt) {
        updateData.publishedAt = new Date();
      }
    }
    // Permettre à l'admin de changer l'enseignant
    if (teacherId !== undefined && req.user.role === 'admin') {
      // Vérifier que le nouvel enseignant existe et est bien un teacher
      const User = require('../models/postgres/User');
      const newTeacher = await User.findById(parseInt(teacherId));
      if (!newTeacher || newTeacher.role !== 'teacher') {
        return res.status(400).json({
          success: false,
          message: 'L\'utilisateur spécifié n\'est pas un enseignant'
        });
      }
      updateData.teacherId = teacherId.toString();
    }
    if (req.file) updateData.thumbnail = course.thumbnail;
    
    console.log('📝 [updateCourse] Données de mise à jour:', updateData);
    
    const updatedCourse = await Course.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    );
    
    if (!updatedCourse) {
      return res.status(404).json({
        success: false,
        message: 'Cours non trouvé après la mise à jour'
      });
    }
    
    console.log('✅ [updateCourse] Cours mis à jour:', updatedCourse._id);
    
    // Emit event for Neo4j synchronization
    const { eventBus } = require('../events');
    eventBus.emit('course.updated', {
      courseId: req.params.id,
      updates: updateData
    }).catch(err => console.error('Error emitting course.updated event:', err));
    
    // Si le statut de publication a changé, émettre aussi l'événement approprié
    if (isPublished !== undefined) {
      if (isPublished === true || isPublished === 'true') {
        eventBus.emit('course.published', {
          courseId: req.params.id
        }).catch(err => console.error('Error emitting course.published event:', err));
      } else {
        eventBus.emit('course.unpublished', {
          courseId: req.params.id
        }).catch(err => console.error('Error emitting course.unpublished event:', err));
      }
    }
    
    res.json({
      success: true,
      message: 'Cours mis à jour avec succès',
      data: {
        course: updatedCourse
      }
    });
  } catch (error) {
    console.error('Erreur lors de la mise à jour du cours:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour du cours'
    });
  }
};

// @desc    Supprimer un cours
// @route   DELETE /api/courses/:id
// @access  Private/Teacher/Admin
exports.deleteCourse = async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);
    
    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Cours non trouvé'
      });
    }
    
    // Vérifier les permissions
    if (!isOwner(course, req.user.id, 'teacherId') && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Vous n\'avez pas la permission de supprimer ce cours'
      });
    }
    
    await Course.findByIdAndDelete(req.params.id);
    
    // Emit event for Neo4j synchronization
    const { eventBus } = require('../events');
    eventBus.emit('course.deleted', {
      courseId: req.params.id
    }).catch(err => console.error('Error emitting course.deleted event:', err));
    
    res.json({
      success: true,
      message: 'Cours supprimé avec succès'
    });
  } catch (error) {
    console.error('Erreur lors de la suppression du cours:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression du cours'
    });
  }
};

// @desc    S'inscrire à un cours
// @route   POST /api/courses/:id/enroll
// @access  Private/Student
exports.enrollInCourse = async (req, res) => {
  try {
    const courseId = req.params.id;
    const studentId = req.user.id.toString();
    
    const enrollment = await courseService.enrollStudent(studentId, courseId);
    
    // Invalider le cache du cours pour forcer le rechargement avec le nouveau statut d'inscription
    const CacheService = require('../services/cacheService');
    await CacheService.invalidateCourse(courseId);
    await CacheService.invalidateEnrollments(courseId, studentId);
    
    res.status(201).json({
      success: true,
      message: 'Inscription au cours réussie',
      data: {
        enrollment
      }
    });
  } catch (error) {
    console.error('❌ [CourseController] Erreur lors de l\'inscription:', error);
    console.error('❌ [CourseController] Student ID:', req.user.id);
    console.error('❌ [CourseController] Course ID:', req.params.id);
    
    // Messages d'erreur personnalisés
    let statusCode = 400;
    let message = error.message || 'Erreur lors de l\'inscription au cours'
    
    if (error.message === 'Student not found') {
      message = 'Votre profil étudiant n\'est pas complet. Veuillez contacter l\'administrateur.'
      statusCode = 404
    } else if (error.message.includes('already enrolled')) {
      message = 'Vous êtes déjà inscrit à ce cours'
    } else if (error.message.includes('not published')) {
      message = 'Ce cours n\'est pas encore publié'
    } else if (error.message.includes('Payment required')) {
      message = 'Un paiement est requis pour accéder à ce cours premium'
      statusCode = 402
    }
    
    res.status(statusCode).json({
      success: false,
      message,
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Se désinscrire d'un cours
// @route   DELETE /api/courses/:id/enroll
// @access  Private/Student
exports.unenrollFromCourse = async (req, res) => {
  try {
    const courseId = req.params.id;
    const studentId = req.user.id;
    
    // Essayer plusieurs formats d'ID
    let deleted = await Enrollment.delete(studentId, courseId);
    if (!deleted) {
      deleted = await Enrollment.delete(String(studentId), courseId);
    }
    if (!deleted && typeof studentId === 'string') {
      deleted = await Enrollment.delete(parseInt(studentId), courseId);
    }
    
    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: 'Inscription non trouvée'
      });
    }
    
    // Supprimer la relation dans Neo4j
    try {
      const { runQuery } = require('../config/neo4j');
      await runQuery(`
        MATCH (:Etudiant {id: $studentId})-[r:INSCRIT_A]->(:Cours {id: $courseId})
        DELETE r
      `, { studentId, courseId });
    } catch (error) {
      console.error('Erreur suppression relation Neo4j:', error);
      // Continue même si Neo4j échoue
    }
    
    // Mettre à jour les stats MongoDB
    try {
      const Course = require('../models/Course');
      await Course.findByIdAndUpdate(courseId, {
        $inc: { 'stats.totalEnrollments': -1 },
        $pull: { enrolledStudents: studentId }
      });
    } catch (error) {
      console.error('Erreur mise à jour stats MongoDB:', error);
      // Continue même si MongoDB échoue
    }
    
    res.json({
      success: true,
      message: 'Désinscription réussie'
    });
  } catch (error) {
    console.error('Erreur lors de la désinscription:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la désinscription'
    });
  }
};

// @desc    Obtenir le dashboard étudiant
// @route   GET /api/courses/dashboard
// @access  Private/Student
exports.getStudentDashboard = async (req, res) => {
  try {
    console.log('✅ [COURSE CONTROLLER] getStudentDashboard appelé');
    console.log('   User:', req.user?.id, req.user?.role);
    const studentId = req.user.id;
    const dashboardData = await courseService.getStudentDashboard(studentId);
    
    res.json({
      success: true,
      data: {
        enrolledCourses: dashboardData.enrolledCourses || [],
        completedCourses: dashboardData.completedCourses || 0,
        upcomingExams: dashboardData.upcomingExams || [],
        unreadMessages: dashboardData.unreadMessages || 0,
        gpa: dashboardData.gpa || 0,
        averageProgress: dashboardData.averageProgress || 0,
        recentGrades: dashboardData.recentGrades || [],
        recommendations: dashboardData.recommendations || []
      }
    });
  } catch (error) {
    console.error('Erreur lors de la récupération du dashboard:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération du dashboard'
    });
  }
};

// @desc    Obtenir le dashboard enseignant
// @route   GET /api/courses/teacher/dashboard
// @access  Private/Teacher
exports.getTeacherDashboard = async (req, res) => {
  try {
    console.log('📊 [TEACHER DASHBOARD] Requête reçue');
    console.log('📊 [TEACHER DASHBOARD] User:', req.user?.id, req.user?.role);
    
    const teacherId = req.user.id;
    if (!teacherId) {
      return res.status(401).json({
        success: false,
        message: 'Utilisateur non authentifié'
      });
    }
    
    console.log('📊 [TEACHER DASHBOARD] Récupération des données pour teacherId:', teacherId);
    const dashboardData = await courseService.getTeacherDashboard(teacherId);
    console.log('📊 [TEACHER DASHBOARD] Données récupérées:', {
      totalCourses: dashboardData?.totalCourses,
      totalExams: dashboardData?.totalExams,
      totalStudents: dashboardData?.totalStudents
    });
    
    res.json({
      success: true,
      data: {
        myCourses: dashboardData.myCourses || [],
        totalCourses: dashboardData.totalCourses || 0,
        totalExams: dashboardData.totalExams || 0,
        totalStudents: dashboardData.totalStudents || 0,
        pendingExams: dashboardData.pendingExams || 0,
        totalSubmissions: dashboardData.totalSubmissions || 0,
        averageRating: dashboardData.averageRating || 0
      }
    });
  } catch (error) {
    console.error('❌ [TEACHER DASHBOARD] Erreur:', error);
    console.error('❌ [TEACHER DASHBOARD] Stack:', error.stack);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération du dashboard',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Obtenir les recommandations de cours
// @route   GET /api/courses/recommendations
// @access  Private
exports.getRecommendations = async (req, res) => {
  try {
    const studentId = req.user.id.toString();
    const limit = parseInt(req.query.limit) || 5;
    
    const recommendations = await courseService.getCourseRecommendations(studentId, limit);
    
    res.json({
      success: true,
      count: recommendations.length,
      data: {
        courses: recommendations
      }
    });
  } catch (error) {
    console.error('Erreur lors de la récupération des recommandations:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des recommandations'
    });
  }
};

// @desc    Obtenir les matériaux d'un cours
// @route   GET /api/courses/:id/materials
// @access  Private
exports.getCourseMaterials = async (req, res) => {
  try {
    const course = await Course.findById(req.params.id).select('materials');
    
    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Cours non trouvé'
      });
    }
    
    res.json({
      success: true,
      data: {
        materials: course.materials || []
      }
    });
  } catch (error) {
    console.error('Erreur lors de la récupération des matériaux:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des matériaux'
    });
  }
};

// @desc    Ajouter un matériau à un cours
// @route   POST /api/courses/:id/materials
// @access  Private/Teacher/Admin
exports.addMaterial = async (req, res) => {
  try {
    const { type, title, description, url, fileSize, duration, order } = req.body;
    
    if (!type || !title || !url) {
      return res.status(400).json({
        success: false,
        message: 'Type, titre et URL sont requis'
      });
    }
    
    const course = await Course.findById(req.params.id);
    
    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Cours non trouvé'
      });
    }
    
    // Vérifier les permissions
    if (!isOwner(course, req.user.id, 'teacherId') && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Vous n\'avez pas la permission de modifier ce cours'
      });
    }
    
    const newMaterial = {
      type,
      title,
      description,
      url,
      fileSize,
      duration,
      order: order || course.materials.length
    };
    
    course.materials.push(newMaterial);
    await course.save();
    
    res.status(201).json({
      success: true,
      message: 'Matériau ajouté avec succès',
      data: {
        material: newMaterial
      }
    });
  } catch (error) {
    console.error('Erreur lors de l\'ajout du matériau:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de l\'ajout du matériau'
    });
  }
};

// @desc    Supprimer un matériau d'un cours
// @route   DELETE /api/courses/:id/materials/:materialId
// @access  Private/Teacher/Admin
exports.removeMaterial = async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);
    
    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Cours non trouvé'
      });
    }
    
    // Vérifier les permissions
    if (!isOwner(course, req.user.id, 'teacherId') && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Vous n\'avez pas la permission de modifier ce cours'
      });
    }
    
    course.materials = course.materials.filter(
      material => material._id.toString() !== req.params.materialId
    );
    
    await course.save();
    
    res.json({
      success: true,
      message: 'Matériau supprimé avec succès'
    });
  } catch (error) {
    console.error('Erreur lors de la suppression du matériau:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression du matériau'
    });
  }
};

// @desc    Publier un cours
// @route   PUT /api/courses/:id/publish
// @access  Private/Teacher/Admin
exports.publishCourse = async (req, res) => {
  try {
    const course = await Course.findByIdAndUpdate(
      req.params.id,
      { isPublished: true, publishedAt: new Date() },
      { new: true }
    );
    
    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Cours non trouvé'
      });
    }
    
    // Emit event for Neo4j synchronization
    const { eventBus } = require('../events');
    eventBus.emit('course.published', {
      courseId: req.params.id
    }).catch(err => console.error('Error emitting course.published event:', err));
    
    res.json({
      success: true,
      message: 'Cours publié avec succès',
      data: {
        course
      }
    });
  } catch (error) {
    console.error('Erreur lors de la publication:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la publication du cours'
    });
  }
};

// @desc    Dépublier un cours
// @route   PUT /api/courses/:id/unpublish
// @access  Private/Teacher/Admin
exports.unpublishCourse = async (req, res) => {
  try {
    const course = await Course.findByIdAndUpdate(
      req.params.id,
      { isPublished: false },
      { new: true }
    );
    
    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Cours non trouvé'
      });
    }
    
    res.json({
      success: true,
      message: 'Cours dépublié avec succès',
      data: {
        course
      }
    });
  } catch (error) {
    console.error('Erreur lors de la dépublication:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la dépublication du cours'
    });
  }
};

// @desc    Obtenir tous les cours (Admin - inclut non publiés)
// @route   GET /api/courses/admin/all
// @access  Private/Admin
exports.getAllCoursesAdmin = async (req, res) => {
  try {
    const courses = await Course.find().sort({ createdAt: -1 });
    
    res.json({
      success: true,
      count: courses.length,
      data: {
        courses
      }
    });
  } catch (error) {
    console.error('Erreur lors de la récupération des cours:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des cours'
    });
  }
};

// @desc    Obtenir les étudiants d'un cours
// @route   GET /api/courses/:id/students
// @access  Private/Teacher/Admin
exports.getCourseStudents = async (req, res) => {
  try {
    const enrollments = await Enrollment.findByCourse(req.params.id);
    
    res.json({
      success: true,
      count: enrollments.length,
      data: {
        students: enrollments
      }
    });
  } catch (error) {
    console.error('Erreur lors de la récupération des étudiants:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des étudiants'
    });
  }
};

// @desc    Obtenir les statistiques d'un cours
// @route   GET /api/courses/:id/stats
// @access  Private/Teacher/Admin
exports.getCourseStats = async (req, res) => {
  try {
    const course = await Course.findById(req.params.id).select('stats');
    
    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Cours non trouvé'
      });
    }
    
    res.json({
      success: true,
      data: {
        stats: course.stats
      }
    });
  } catch (error) {
    console.error('Erreur lors de la récupération des statistiques:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des statistiques'
    });
  }
};

// @desc    Obtenir la progression dans un cours
// @route   GET /api/courses/:id/progress
// @access  Private/Student
exports.getCourseProgress = async (req, res) => {
  try {
    const studentId = req.user.id.toString();
    const courseId = req.params.id;
    
    // Vérifier que l'étudiant est inscrit
    const Enrollment = require('../models/postgres/Enrollment');
    const enrollment = await Enrollment.findByStudentAndCourse(req.user.id, courseId);
    
    if (!enrollment) {
      return res.status(404).json({
        success: false,
        message: 'Vous n\'êtes pas inscrit à ce cours'
      });
    }
    
    const MaterialProgress = require('../models/MaterialProgress');
    const Exam = require('../models/Exam');
    const Submission = require('../models/Submission');
    
    // 1. Obtenir tous les matériaux du cours
    const course = await Course.findById(courseId).select('materials');
    const totalMaterials = course?.materials?.length || 0;
    
    // 2. Obtenir la progression des matériaux
    const materialProgresses = await MaterialProgress.find({
      studentId,
      courseId
    });
    
    const completedMaterials = materialProgresses.filter(mp => mp.status === 'completed').length;
    const materialProgressPercent = totalMaterials > 0 
      ? (completedMaterials / totalMaterials) * 100 
      : 0;
    
    // 3. Obtenir les examens du cours
    const exams = await Exam.find({
      courseId,
      isPublished: true
    });
    
    const examIds = exams.map(e => e._id.toString());
    const submissions = await Submission.find({
      studentId,
      examId: { $in: examIds }
    });
    
    // Seulement les soumissions notées (status = 'graded') et validées (passed = true)
    const passedExams = submissions.filter(s => s.status === 'graded' && s.passed === true).length;
    const examProgressPercent = exams.length > 0
      ? (passedExams / exams.length) * 100
      : 0;
    
    // 4. Calculer la progression totale : 60% matériaux + 40% examen
    const totalProgress = (materialProgressPercent * 0.6) + (examProgressPercent * 0.4);
    
    // 5. Vérifier si le contenu est suffisant pour passer l'examen (60% des matériaux)
    const contentCompleted = materialProgressPercent >= 60;
    
    res.json({
      success: true,
      data: {
        totalProgress: Math.round(totalProgress),
        materialProgress: Math.round(materialProgressPercent),
        examProgress: Math.round(examProgressPercent),
        completedMaterials,
        totalMaterials,
        passedExams,
        totalExams: exams.length,
        contentCompleted, // Indique si l'étudiant peut passer l'examen
        materials: course?.materials?.map(material => {
          const progress = materialProgresses.find(mp => mp.materialId.toString() === material._id.toString());
          return {
            id: material._id,
            title: material.title,
            type: material.type,
            status: progress?.status || 'not_started',
            completed: progress?.status === 'completed'
          };
        }) || []
      }
    });
  } catch (error) {
    console.error('Erreur lors de la récupération de la progression:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération de la progression'
    });
  }
};

// @desc    Mettre à jour la progression d'un matériau
// @route   PUT /api/courses/:id/materials/:materialId/progress
// @access  Private/Student
exports.updateMaterialProgress = async (req, res) => {
  try {
    const studentId = req.user.id.toString();
    const { id: courseId, materialId } = req.params;
    const { status, watchedDuration } = req.body;
    
    // Vérifier que l'étudiant est inscrit
    const Enrollment = require('../models/postgres/Enrollment');
    const enrollment = await Enrollment.findByStudentAndCourse(req.user.id, courseId);
    
    if (!enrollment) {
      return res.status(404).json({
        success: false,
        message: 'Vous n\'êtes pas inscrit à ce cours'
      });
    }
    
    // Vérifier que le matériau existe
    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Cours non trouvé'
      });
    }
    
    const material = course.materials.id(materialId);
    if (!material) {
      return res.status(404).json({
        success: false,
        message: 'Matériau non trouvé'
      });
    }
    
    const MaterialProgress = require('../models/MaterialProgress');
    
    // Créer ou mettre à jour la progression
    let materialProgress = await MaterialProgress.findOne({
      studentId,
      courseId,
      materialId
    });
    
    if (!materialProgress) {
      materialProgress = new MaterialProgress({
        studentId,
        courseId,
        materialId,
        status: status || 'in_progress',
        watchedDuration: watchedDuration || 0,
        lastAccessedAt: new Date()
      });
    } else {
      if (status) materialProgress.status = status;
      if (watchedDuration !== undefined) materialProgress.watchedDuration = watchedDuration;
      materialProgress.lastAccessedAt = new Date();
      
      // Si le statut est 'completed', définir completedAt
      if (status === 'completed' && !materialProgress.completedAt) {
        materialProgress.completedAt = new Date();
      }
    }
    
    await materialProgress.save();
    
    // Invalider le cache de progression
    const CacheService = require('../services/cacheService');
    await CacheService.del(`progress:${studentId}:${courseId}`);
    
    res.json({
      success: true,
      message: 'Progression mise à jour',
      data: {
        materialProgress: {
          status: materialProgress.status,
          watchedDuration: materialProgress.watchedDuration,
          completed: materialProgress.status === 'completed',
          completedAt: materialProgress.completedAt
        }
      }
    });
  } catch (error) {
    console.error('Erreur lors de la mise à jour de la progression:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour de la progression'
    });
  }
};

