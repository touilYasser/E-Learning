const Exam = require('../models/Exam');
const Submission = require('../models/Submission');
const Grade = require('../models/postgres/Grade');
const Course = require('../models/Course');
const { compareIds, isOwner } = require('../utils/idUtils');

// @desc    Obtenir tous les examens
// @route   GET /api/exams
// @access  Private
exports.getAllExams = async (req, res) => {
  try {
    console.log('🔍 [ExamController] getAllExams appelé');
    console.log('🔍 [ExamController] User ID:', req.user?.id, 'Type:', typeof req.user?.id);
    console.log('🔍 [ExamController] User Role:', req.user?.role);
    console.log('🔍 [ExamController] Query params:', req.query);
    
    const { courseId, isPublished, createdBy, limit, page } = req.query;
    
    const query = {};
    if (courseId) query.courseId = courseId;
    
    // Filtrer selon le rôle
    if (req.user.role === 'student') {
      // Les étudiants voient les examens publiés des cours auxquels ils sont inscrits
      // ET les examens pour lesquels ils ont des notes (même si l'inscription n'est plus active)
      query.isPublished = true;
      
      // Récupérer les cours auxquels l'étudiant est inscrit (tous les statuts)
      const Enrollment = require('../models/postgres/Enrollment');
      const enrollments = await Enrollment.findByStudent(req.user.id);
      const enrolledCourseIds = enrollments.map(e => e.id_cours);
      
      // Récupérer les examens pour lesquels l'étudiant a des notes
      const Grade = require('../models/postgres/Grade');
      const grades = await Grade.findByStudent(req.user.id);
      const examIdsWithGrades = [...new Set(grades.map(g => g.id_examen).filter(Boolean))];
      
      // Récupérer aussi les examens pour lesquels l'étudiant a des soumissions (même en attente)
      const Submission = require('../models/Submission');
      const submissions = await Submission.find({
        studentId: req.user.id.toString()
      });
      const examIdsWithSubmissions = [...new Set(submissions.map(s => s.examId.toString()).filter(Boolean))];
      
      // Combiner les IDs d'examens (notes + soumissions)
      const allExamIds = [...new Set([...examIdsWithGrades, ...examIdsWithSubmissions])];
      
      let courseIdsFromExams = [];
      if (allExamIds.length > 0) {
        // Convertir les IDs en ObjectId pour MongoDB
        const mongoose = require('mongoose');
        const examObjectIds = allExamIds
          .filter(id => mongoose.Types.ObjectId.isValid(id))
          .map(id => new mongoose.Types.ObjectId(id));
        
        if (examObjectIds.length > 0) {
          const examsWithSubmissionsOrGrades = await Exam.find({ 
            _id: { $in: examObjectIds },
            isPublished: true 
          }).select('courseId');
          courseIdsFromExams = [...new Set(examsWithSubmissionsOrGrades.map(e => e.courseId?.toString()).filter(Boolean))];
        }
      }
      
      // Combiner les IDs de cours (inscriptions + examens avec notes/soumissions)
      const allCourseIds = [...new Set([...enrolledCourseIds, ...courseIdsFromExams])];
      
      console.log('🔍 [ExamController] getAllExams pour étudiant:', {
        studentId: req.user.id,
        enrolledCourseIds,
        examIdsWithGrades,
        examIdsWithSubmissions,
        courseIdsFromExams,
        allCourseIds
      });
      
      if (allCourseIds.length === 0) {
        // Si l'étudiant n'est inscrit à aucun cours et n'a aucune note, ne retourner aucun examen
        console.log('⚠️ [ExamController] Aucun cours trouvé pour l\'étudiant');
        return res.json({
          success: true,
          count: 0,
          total: 0,
          page: 1,
          pages: 0,
          data: {
            exams: [],
            message: 'Vous devez être inscrit à un cours pour voir ses examens'
          }
        });
      }
      
      // Convertir les IDs de cours en ObjectId pour MongoDB
      const mongoose = require('mongoose');
      const validCourseIds = allCourseIds
        .filter(id => mongoose.Types.ObjectId.isValid(id))
        .map(id => new mongoose.Types.ObjectId(id));
      
      console.log('🔍 [ExamController] IDs de cours valides:', validCourseIds);
      
      if (validCourseIds.length === 0) {
        console.log('⚠️ [ExamController] Aucun ID de cours valide après conversion');
        return res.json({
          success: true,
          count: 0,
          total: 0,
          page: 1,
          pages: 0,
          data: {
            exams: [],
            message: 'Aucun cours valide trouvé'
          }
        });
      }
      
      // Filtrer les examens pour ne montrer que ceux des cours pertinents
      query.courseId = { $in: validCourseIds };
      // isPublished est déjà défini à true pour les étudiants (ligne 21)
    } else if (req.user.role === 'teacher') {
      // Les enseignants voient leurs propres examens (publiés ou non)
      // Ignorer le paramètre createdBy de la requête pour des raisons de sécurité
      // Toujours utiliser req.user.id pour filtrer les examens de l'enseignant connecté
      const teacherIdStr = String(req.user.id);
      const teacherIdNum = parseInt(req.user.id);
      
      // Toujours filtrer par l'ID de l'enseignant connecté (sécurité)
      // Essayer aussi avec l'ID tel quel (peut être string ou number)
      query.$or = [
        { createdBy: teacherIdStr },
        { createdBy: teacherIdNum },
        { createdBy: req.user.id } // Essayer aussi l'ID original
      ];
      
      // Aussi vérifier les examens sans createdBy mais avec courseId.teacherId
      // (pour les examens créés avant l'ajout du champ createdBy)
      
      // Les enseignants peuvent voir leurs examens publiés ou non
      // Ne pas filtrer par isPublished pour les enseignants
      console.log('🔍 [ExamController] Requête enseignant:', {
        teacherIdStr,
        teacherIdNum,
        userId: req.user.id,
        userIdType: typeof req.user.id
      });
      console.log('🔍 [ExamController] Filtre enseignant:', JSON.stringify(query));
      console.log('🔍 [ExamController] Teacher ID utilisé:', { teacherIdStr, teacherIdNum, originalId: req.user.id });
    } else if (req.user.role === 'admin') {
      // Les admins voient tous les examens
      if (isPublished !== undefined) query.isPublished = isPublished === 'true';
      if (createdBy) {
        // Gérer string et number pour les admins aussi
        query.$or = [
          { createdBy: String(createdBy) },
          { createdBy: parseInt(createdBy) }
        ];
      }
    }
    
    const limitNum = parseInt(limit) || 50; // Augmenter la limite pour voir tous les examens
    const pageNum = parseInt(page) || 1;
    const skip = (pageNum - 1) * limitNum;
    
    console.log('🔍 [ExamController] Requête MongoDB finale:', JSON.stringify(query, null, 2));
    
    // Pour les enseignants, vérifier d'abord tous les examens pour déboguer
    if (req.user.role === 'teacher') {
      const allExams = await Exam.find({}).select('_id title createdBy isPublished').limit(10);
      console.log('🔍 [ExamController] Tous les examens (debug):', allExams.map(e => ({
        id: e._id,
        title: e.title,
        createdBy: e.createdBy,
        createdByType: typeof e.createdBy,
        isPublished: e.isPublished
      })));
      // Vérifier tous les examens de cet enseignant sans filtre
      const allTeacherExams = await Exam.find({ createdBy: String(req.user.id) });
      console.log(`   📊 Total examens avec createdBy=${String(req.user.id)}: ${allTeacherExams.length}`);
      if (allTeacherExams.length > 0) {
        console.log(`   📋 IDs des examens: ${allTeacherExams.map(e => e._id).join(', ')}`);
        console.log(`   📋 createdBy des examens: ${allTeacherExams.map(e => e.createdBy).join(', ')}`);
      }
    }
    
    let exams = await Exam.find(query)
      .select('-questions') // Ne pas inclure les questions dans la liste
      .limit(limitNum)
      .skip(skip)
      .sort({ createdAt: -1 })
      .populate('courseId', 'title slug');
    
    console.log('🔍 [ExamController] Examens trouvés avec la requête:', exams.length);
    
    // Pour les enseignants, si aucun examen n'est trouvé avec createdBy,
    // vérifier aussi les examens sans createdBy et filtrer par courseId.teacherId
    if (req.user.role === 'teacher' && exams.length === 0) {
      console.log('⚠️ [ExamController] Aucun examen trouvé avec createdBy, vérification par courseId.teacherId...');
      const Course = require('../models/Course');
      const courses = await Course.find({ teacherId: req.user.id.toString() }).select('_id');
      const courseIds = courses.map(c => c._id);
      
      if (courseIds.length > 0) {
        const examsByCourse = await Exam.find({
          courseId: { $in: courseIds }
        })
          .select('-questions')
          .limit(limitNum)
          .skip(skip)
          .sort({ createdAt: -1 })
          .populate('courseId', 'title slug');
        
        console.log('🔍 [ExamController] Examens trouvés par courseId.teacherId:', examsByCourse.length);
        exams = examsByCourse;
      }
    }
    
    if (exams.length > 0 && req.user.role === 'teacher') {
      console.log('🔍 [ExamController] Premier examen trouvé:', {
        id: exams[0]._id,
        title: exams[0].title,
        createdBy: exams[0].createdBy,
        createdByType: typeof exams[0].createdBy,
        isPublished: exams[0].isPublished,
        courseId: exams[0].courseId?._id || exams[0].courseId
      });
    } else if (req.user.role === 'teacher' && exams.length === 0) {
      console.log('⚠️ [ExamController] Aucun examen trouvé pour l\'enseignant');
      console.log('⚠️ [ExamController] Requête utilisée:', JSON.stringify(query, null, 2));
    }
    
    const total = await Exam.countDocuments(query);
    
    console.log('🔍 [ExamController] Total examens:', total);
    
    // Pour les étudiants, ajouter le statut de soumission pour chaque examen
    let examsWithStatus = exams;
    if (req.user.role === 'student') {
      const Submission = require('../models/Submission');
      const Grade = require('../models/postgres/Grade');
      
      const examIds = exams.map(e => e._id.toString());
      const submissions = await Submission.find({
        studentId: req.user.id.toString(),
        examId: { $in: examIds }
      });
      
      const grades = await Grade.findByStudent(req.user.id);
      
      examsWithStatus = exams.map(exam => {
        const examId = exam._id.toString();
        const submission = submissions.find(s => s.examId.toString() === examId);
        const grade = grades.find(g => g.id_examen === examId);
        
        const examObj = exam.toObject();
        examObj.hasSubmission = !!submission;
        examObj.submissionStatus = submission?.status || null; // 'pending', 'graded', etc.
        examObj.isPassed = submission?.passed || false;
        examObj.score = grade?.pourcentage || submission?.percentage || null;
        examObj.submittedAt = submission?.submittedAt || null;
        examObj.totalScore = submission?.totalScore || null;
        examObj.maxScore = submission?.maxScore || null;
        
        return examObj;
      });
    }
    
    res.json({
      success: true,
      count: exams.length,
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum),
      data: {
        exams: examsWithStatus
      }
    });
  } catch (error) {
    console.error('Erreur lors de la récupération des examens:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des examens'
    });
  }
};

// @desc    Obtenir les examens d'un cours
// @route   GET /api/exams/course/:courseId
// @access  Private
exports.getExamsByCourse = async (req, res) => {
  try {
    console.log('🔍 [ExamController] getExamsByCourse appelé');
    console.log('🔍 [ExamController] Course ID:', req.params.courseId);
    console.log('🔍 [ExamController] User:', req.user?.id, req.user?.role);
    
    const courseId = req.params.courseId;
    
    // Vérifier que courseId est un ObjectId valide
    const mongoose = require('mongoose');
    if (!mongoose.Types.ObjectId.isValid(courseId)) {
      return res.status(400).json({
        success: false,
        message: 'ID de cours invalide'
      });
    }
    
    // Convertir en ObjectId
    const courseObjectId = new mongoose.Types.ObjectId(courseId);
    
    // Pour les étudiants, vérifier qu'ils sont inscrits au cours
    if (req.user.role === 'student') {
      const Enrollment = require('../models/postgres/Enrollment');
      const enrollment = await Enrollment.findByStudentAndCourse(req.user.id, courseId);
      
      if (!enrollment || enrollment.statut !== 'actif') {
        return res.status(403).json({
          success: false,
          message: 'Vous devez être inscrit à ce cours pour voir ses examens'
        });
      }
    }
    
    const query = { 
      courseId: courseObjectId
    };
    
    // Pour les étudiants, ne montrer que les examens publiés
    if (req.user.role === 'student') {
      query.isPublished = true;
    }
    
    // Pour les enseignants, ils peuvent voir leurs examens même non publiés
    if (req.user.role === 'teacher') {
      // Vérifier que l'enseignant est le propriétaire du cours
      const Course = require('../models/Course');
      const course = await Course.findById(courseObjectId).select('teacherId');
      
      if (!course) {
        return res.status(404).json({
          success: false,
          message: 'Cours non trouvé'
        });
      }
      
      // Si l'enseignant n'est pas le propriétaire du cours, ne montrer que les examens publiés
      if (String(course.teacherId) !== String(req.user.id) && req.user.role !== 'admin') {
        query.isPublished = true;
      } else {
        // L'enseignant peut voir tous ses examens (publiés ou non)
        query.$or = [
          { isPublished: true },
          { createdBy: String(req.user.id) },
          { createdBy: parseInt(req.user.id) }
        ];
      }
    }
    
    console.log('🔍 [ExamController] Requête pour getExamsByCourse:', JSON.stringify(query, null, 2));
    
    const exams = await Exam.find(query)
      .select('-questions')
      .sort({ createdAt: -1 })
      .populate('courseId', 'title slug');
    
    console.log('🔍 [ExamController] Examens trouvés pour le cours:', exams.length);
    
    res.json({
      success: true,
      count: exams.length,
      data: {
        exams
      }
    });
  } catch (error) {
    console.error('❌ [ExamController] Erreur lors de la récupération des examens par cours:', error);
    console.error('❌ [ExamController] Stack:', error.stack);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des examens',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Obtenir un examen par ID
// @route   GET /api/exams/:id
// @access  Private
exports.getExamById = async (req, res) => {
  try {
    const exam = await Exam.findById(req.params.id)
      .populate('courseId', 'title slug teacherId');
    
    if (!exam) {
      return res.status(404).json({
        success: false,
        message: 'Examen non trouvé'
      });
    }
    
    // Si l'utilisateur n'est pas l'enseignant/admin, ne pas inclure les réponses correctes
    const isTeacher = isOwner(exam, req.user.id, 'createdBy') || req.user.role === 'admin';
    
    let examData = exam.toObject();
    
    if (!isTeacher) {
      // Masquer les réponses correctes pour les étudiants
      if (examData.questions) {
        examData.questions = examData.questions.map(q => {
          const question = { ...q };
          if (question.options) {
            question.options = question.options.map(opt => ({
              _id: opt._id,
              text: opt.text
              // Ne pas inclure isCorrect
            }));
          }
          // Ne pas inclure sampleAnswer, keywords, explanation
          delete question.sampleAnswer;
          delete question.keywords;
          delete question.explanation;
          return question;
        });
      }
    }
    
    res.json({
      success: true,
      data: {
        exam: examData
      }
    });
  } catch (error) {
    console.error('Erreur lors de la récupération de l\'examen:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération de l\'examen'
    });
  }
};

// @desc    Créer un examen
// @route   POST /api/exams
// @access  Private/Teacher/Admin
exports.createExam = async (req, res) => {
  try {
    const { courseId, title, description, duration, passingScore, attemptsAllowed, questions, shuffleQuestions, shuffleOptions, showResults } = req.body;
    
    // Validation
    if (!courseId || !title || !duration) {
      return res.status(400).json({
        success: false,
        message: 'Tous les champs requis doivent être remplis'
      });
    }
    
    // Les questions sont optionnelles lors de la création (peuvent être ajoutées après)
    if (questions && questions.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Si des questions sont fournies, il doit y en avoir au moins une'
      });
    }
    
    // Vérifier que le cours existe
    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Cours non trouvé'
      });
    }
    
    // Vérifier que l'utilisateur est l'enseignant du cours
    if (!isOwner(course, req.user.id, 'teacherId') && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Vous n\'avez pas la permission de créer un examen pour ce cours'
      });
    }
    
    const examData = {
      courseId,
      courseIdRef: courseId,
      title,
      description,
      duration,
      passingScore: passingScore || 60,
      attemptsAllowed: attemptsAllowed || 1,
      questions: questions || [],
      shuffleQuestions: shuffleQuestions || false,
      shuffleOptions: shuffleOptions || false,
      showResults: showResults !== undefined ? showResults : true,
      createdBy: req.user.id.toString(),
      isPublished: false,
      stats: {
        totalSubmissions: 0,
        averageScore: 0,
        highestScore: 0,
        lowestScore: 100
      }
    };
    
    const exam = await Exam.create(examData);
    
    // Synchroniser avec Neo4j
    try {
      const dataLinkService = require('../services/dataLinkService');
      await dataLinkService.linkExam(exam._id.toString());
    } catch (syncError) {
      console.error('Error syncing exam to Neo4j:', syncError);
      // Ne pas échouer la requête si la synchronisation échoue
    }
    
    // Si l'examen est publié, notifier les étudiants
    if (exam.isPublished) {
      try {
        const examNotificationService = require('../services/examNotificationService');
        await examNotificationService.notifyNewExam(exam._id.toString());
      } catch (notifError) {
        console.warn('Erreur notification nouvel examen (non-bloquant):', notifError.message);
      }
    }
    
    res.status(201).json({
      success: true,
      message: 'Examen créé avec succès',
      data: {
        exam
      }
    });
  } catch (error) {
    console.error('Erreur lors de la création de l\'examen:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la création de l\'examen',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Mettre à jour un examen
// @route   PUT /api/exams/:id
// @access  Private/Teacher/Admin
exports.updateExam = async (req, res) => {
  try {
    const exam = await Exam.findById(req.params.id);
    
    if (!exam) {
      return res.status(404).json({
        success: false,
        message: 'Examen non trouvé'
      });
    }
    
    // Vérifier les permissions
    if (!isOwner(exam, req.user.id, 'createdBy') && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Vous n\'avez pas la permission de modifier cet examen'
      });
    }
    
    const updateData = {};
    const allowedFields = ['title', 'description', 'duration', 'passingScore', 'attemptsAllowed', 'questions', 'shuffleQuestions', 'shuffleOptions', 'showResults', 'isPublished'];
    
    console.log('📝 [updateExam] Données reçues:', JSON.stringify(req.body, null, 2));
    
    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) {
        updateData[field] = req.body[field];
      }
    });
    
    console.log('📝 [updateExam] Données à mettre à jour:', JSON.stringify(updateData, null, 2));
    
    // Convertir isPublished en boolean si nécessaire
    if (updateData.isPublished !== undefined) {
      updateData.isPublished = updateData.isPublished === true || updateData.isPublished === 'true';
    }
    
    // Valider les questions si présentes
    if (updateData.questions !== undefined) {
      if (!Array.isArray(updateData.questions)) {
        return res.status(400).json({
          success: false,
          message: 'Les questions doivent être un tableau'
        });
      }
      
      // Valider chaque question
      for (let i = 0; i < updateData.questions.length; i++) {
        const q = updateData.questions[i];
        if (!q.type || !['mcq', 'multiple', 'open', 'true_false'].includes(q.type)) {
          return res.status(400).json({
            success: false,
            message: `Question ${i + 1}: Type invalide`
          });
        }
        if (!q.question || !q.question.trim()) {
          return res.status(400).json({
            success: false,
            message: `Question ${i + 1}: Le texte de la question est requis`
          });
        }
        if (q.points === undefined || q.points < 0) {
          return res.status(400).json({
            success: false,
            message: `Question ${i + 1}: Les points doivent être un nombre positif`
          });
        }
        if (['mcq', 'multiple', 'true_false'].includes(q.type)) {
          if (!q.options || !Array.isArray(q.options) || q.options.length < 2) {
            return res.status(400).json({
              success: false,
              message: `Question ${i + 1}: Au moins 2 options sont requises pour ce type de question`
            });
          }
          const hasCorrect = q.options.some(opt => opt.isCorrect === true);
          if (!hasCorrect) {
            return res.status(400).json({
              success: false,
              message: `Question ${i + 1}: Au moins une option doit être marquée comme correcte`
            });
          }
        }
      }
    }
    
    const wasPublished = exam.isPublished;
    
    try {
      // Mettre à jour le document directement pour éviter les problèmes de validation Mongoose
      // avec la validation personnalisée endDate > startDate
      Object.keys(updateData).forEach(key => {
        exam[key] = updateData[key];
      });
      
      // Valider manuellement avant de sauvegarder
      try {
        await exam.validate();
      } catch (validationError) {
        if (validationError.name === 'ValidationError') {
          const errors = Object.values(validationError.errors).map(err => ({
            field: err.path,
            message: err.message
          }));
          return res.status(400).json({
            success: false,
            message: 'Erreur de validation',
            errors
          });
        }
        throw validationError;
      }
      
      const updatedExam = await exam.save();
      
      if (!updatedExam) {
        return res.status(404).json({
          success: false,
          message: 'Examen non trouvé après la mise à jour'
        });
      }
      
      // Si l'examen vient d'être publié, notifier les étudiants
      if (!wasPublished && updatedExam.isPublished) {
        try {
          const examNotificationService = require('../services/examNotificationService');
          await examNotificationService.notifyNewExam(updatedExam._id.toString());
        } catch (notifError) {
          console.warn('Erreur notification nouvel examen (non-bloquant):', notifError.message);
        }
      }
      
      res.json({
        success: true,
        message: 'Examen mis à jour avec succès',
        data: {
          exam: updatedExam
        }
      });
    } catch (validationError) {
      // Erreur de validation Mongoose
      console.error('Erreur de validation Mongoose:', validationError);
      if (validationError.name === 'ValidationError') {
        const errors = Object.values(validationError.errors).map(err => ({
          field: err.path,
          message: err.message
        }));
        return res.status(400).json({
          success: false,
          message: 'Erreur de validation',
          errors
        });
      }
      // Erreur de validation personnalisée (comme endDate > startDate)
      if (validationError.message && validationError.message.includes('End date must be after start date')) {
        return res.status(400).json({
          success: false,
          message: 'La date de fin doit être postérieure à la date de début'
        });
      }
      throw validationError; // Re-throw pour être capturé par le catch externe
    }
  } catch (error) {
    console.error('Erreur lors de la mise à jour de l\'examen:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour de l\'examen',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Supprimer un examen
// @route   DELETE /api/exams/:id
// @access  Private/Teacher/Admin
exports.deleteExam = async (req, res) => {
  try {
    const exam = await Exam.findById(req.params.id);
    
    if (!exam) {
      return res.status(404).json({
        success: false,
        message: 'Examen non trouvé'
      });
    }
    
    // Vérifier les permissions
    if (!isOwner(exam, req.user.id, 'createdBy') && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Vous n\'avez pas la permission de supprimer cet examen'
      });
    }
    
    await Exam.findByIdAndDelete(req.params.id);
    
    // Supprimer les soumissions associées (MongoDB)
    const Submission = require('../models/Submission');
    await Submission.deleteMany({ examId: req.params.id });
    
    // Supprimer les notes dans PostgreSQL
    const Grade = require('../models/postgres/Grade');
    const { postgres } = require('../config/database');
    await postgres.query('DELETE FROM notes WHERE id_examen = $1', [req.params.id]);
    
    res.json({
      success: true,
      message: 'Examen supprimé avec succès'
    });
  } catch (error) {
    console.error('Erreur lors de la suppression de l\'examen:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression de l\'examen'
    });
  }
};

// @desc    Obtenir un examen pour le passer
// @route   GET /api/exams/:id/take
// @access  Private/Student
exports.getExamForTaking = async (req, res) => {
  try {
    console.log('🔍 [getExamForTaking] Début - User ID:', req.user?.id, 'Role:', req.user?.role);
    
    // Vérifier que l'utilisateur est un étudiant
    if (req.user.role !== 'student') {
      console.log('❌ [getExamForTaking] Accès refusé - Rôle:', req.user.role);
      return res.status(403).json({
        success: false,
        message: 'Seuls les étudiants peuvent passer un examen'
      });
    }
    
    const exam = await Exam.findById(req.params.id)
      .populate('courseId', 'title slug teacherId');
    
    if (!exam) {
      console.log('❌ [getExamForTaking] Examen non trouvé:', req.params.id);
      return res.status(404).json({
        success: false,
        message: 'Examen non trouvé'
      });
    }

    console.log('🔍 [getExamForTaking] Examen trouvé:', exam.title, 'CourseId:', exam.courseId?._id);

    // Pour les étudiants, vérifier l'inscription au cours
    if (exam.courseId) {
      const Enrollment = require('../models/postgres/Enrollment');
      
      // Essayer plusieurs formats d'ID
      let enrollment = await Enrollment.findByStudentAndCourse(
        req.user.id,
        exam.courseId._id.toString()
      );
      if (!enrollment) {
        enrollment = await Enrollment.findByStudentAndCourse(
          String(req.user.id),
          exam.courseId._id.toString()
        );
      }
      if (!enrollment && typeof req.user.id === 'string') {
        enrollment = await Enrollment.findByStudentAndCourse(
          parseInt(req.user.id),
          exam.courseId._id.toString()
        );
      }
      
      if (!enrollment) {
        console.log('❌ [getExamForTaking] Étudiant non inscrit au cours');
        return res.status(403).json({
          success: false,
          message: 'Vous devez être inscrit à ce cours pour passer l\'examen'
        });
      }
      
      console.log('✅ [getExamForTaking] Inscription trouvée, statut:', enrollment.statut);
      
      // Vérifier que l'inscription est active (accepter actif, active, null, '')
      const status = enrollment.statut?.toLowerCase();
      if (status && status !== 'actif' && status !== 'active' && status !== '') {
        console.log('❌ [getExamForTaking] Inscription non active, statut:', status);
        return res.status(403).json({
          success: false,
          message: 'Votre inscription à ce cours n\'est pas active'
        });
      }
    }
    
    // Vérifier que l'examen est publié
    if (!exam.isPublished) {
      console.log('❌ [getExamForTaking] Examen non publié');
      return res.status(403).json({
        success: false,
        message: 'Cet examen n\'est pas encore publié'
      });
    }
    
    console.log('✅ [getExamForTaking] Examen publié');
    
    // Vérifier que l'étudiant a terminé au moins 60% du contenu du cours
    const MaterialProgress = require('../models/MaterialProgress');
    const Course = require('../models/Course');
    
    const course = await Course.findById(exam.courseId).select('materials');
    const totalMaterials = course?.materials?.length || 0;
    
    if (totalMaterials > 0) {
      const materialProgresses = await MaterialProgress.find({
        studentId: req.user.id.toString(),
        courseId: exam.courseId
      });
      
      const completedMaterials = materialProgresses.filter(mp => mp.status === 'completed').length;
      const materialProgressPercent = (completedMaterials / totalMaterials) * 100;
      
      console.log('🔍 [getExamForTaking] Progression contenu:', {
        completed: completedMaterials,
        total: totalMaterials,
        percent: Math.round(materialProgressPercent)
      });
      
      if (materialProgressPercent < 60) {
        console.log('❌ [getExamForTaking] Progression insuffisante:', materialProgressPercent, '< 60');
        return res.status(403).json({
          success: false,
          message: 'Vous devez terminer au moins 60% du contenu du cours avant de pouvoir passer l\'examen',
          contentProgress: Math.round(materialProgressPercent),
          requiredProgress: 60
        });
      }
      
      console.log('✅ [getExamForTaking] Progression suffisante:', materialProgressPercent, '>= 60');
    } else {
      console.log('⚠️ [getExamForTaking] Aucun matériau dans le cours, accès autorisé');
    }
    
    // Vérifier le nombre de tentatives
    const existingSubmissions = await Submission.find({
      examId: exam._id,
      studentId: req.user.id.toString()
    });
    
    console.log('🔍 [getExamForTaking] Vérification tentatives:', {
      attemptsAllowed: exam.attemptsAllowed,
      existingSubmissions: existingSubmissions.length
    });
    
    // Vérifier si l'étudiant a déjà une soumission en attente de correction
    const pendingSubmission = existingSubmissions.find(s => s.status === 'pending');
    if (pendingSubmission) {
      console.log('⚠️ [getExamForTaking] Soumission en attente de correction - retour des infos de soumission');
      // Retourner les informations de la soumission en attente au lieu de bloquer
      return res.json({
        success: true,
        data: {
          exam: {
            _id: exam._id,
            title: exam.title,
            description: exam.description,
            duration: exam.duration
          },
          submission: {
            _id: pendingSubmission._id,
            status: pendingSubmission.status,
            submittedAt: pendingSubmission.submittedAt,
            message: 'Votre examen a été soumis et est en attente de correction par l\'enseignant.'
          },
          isPending: true
        }
      });
    }
    
    // Vérifier si l'étudiant a déjà réussi l'examen
    const passedSubmissions = existingSubmissions.filter(s => s.passed === true);
    if (passedSubmissions.length > 0) {
      console.log('✅ [getExamForTaking] Étudiant a déjà réussi l\'examen');
      return res.status(403).json({
        success: false,
        message: 'Vous avez déjà réussi cet examen'
      });
    }
    
    // Vérifier le nombre de tentatives (seulement si l'étudiant a déjà réussi)
    if (exam.attemptsAllowed > 0 && passedSubmissions.length >= exam.attemptsAllowed) {
      console.log('❌ [getExamForTaking] Nombre maximum de tentatives réussies atteint');
      return res.status(403).json({
        success: false,
        message: 'Vous avez atteint le nombre maximum de tentatives réussies'
      });
    }
    
    // Si l'étudiant a échoué (passed = false), il peut repasser
    const failedSubmissions = existingSubmissions.filter(s => s.passed === false && s.status === 'graded');
    if (failedSubmissions.length > 0) {
      console.log('🔄 [getExamForTaking] Étudiant peut repasser - échec précédent');
    }
    
    console.log('✅ [getExamForTaking] Toutes les vérifications passées, préparation de l\'examen...');
    
    // Préparer l'examen pour l'étudiant (sans les réponses)
    const examData = exam.toObject();
    
    // Mélanger les questions si nécessaire
    if (exam.shuffleQuestions) {
      examData.questions = examData.questions.sort(() => Math.random() - 0.5);
    }
    
    // Mélanger les options si nécessaire et masquer les réponses
    examData.questions = examData.questions.map(q => {
      const question = { ...q };
      
      if (question.options && exam.shuffleOptions) {
        question.options = question.options.sort(() => Math.random() - 0.5);
      }
      
      // Masquer les réponses correctes
      if (question.options) {
        question.options = question.options.map(opt => ({
          _id: opt._id,
          text: opt.text
        }));
      }
      
      // Ne pas inclure les réponses
      delete question.sampleAnswer;
      delete question.keywords;
      delete question.explanation;
      
      return question;
    });
    
    res.json({
      success: true,
      data: {
        exam: {
          _id: examData._id,
          title: examData.title,
          description: examData.description,
          duration: examData.duration,
          questions: examData.questions
        }
      }
    });
  } catch (error) {
    console.error('Erreur lors de la récupération de l\'examen:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération de l\'examen'
    });
  }
};

// @desc    Soumettre un examen
// @route   POST /api/exams/:id/submit
// @access  Private/Student
exports.submitExam = async (req, res) => {
  try {
    const { answers, timeSpent } = req.body;
    
    if (!answers || !Array.isArray(answers)) {
      return res.status(400).json({
        success: false,
        message: 'Les réponses sont requises'
      });
    }
    
    const exam = await Exam.findById(req.params.id);
    
    if (!exam) {
      return res.status(404).json({
        success: false,
        message: 'Examen non trouvé'
      });
    }
    
    // Plus de vérification de date - les examens sont accessibles dès que l'étudiant atteint 60% de progression
    
    // Calculer le score
    let totalScore = 0;
    let maxScore = 0;
    const gradedAnswers = [];
    
    for (const answer of answers) {
      const question = exam.questions.id(answer.questionId);
      if (!question) continue;
      
      maxScore += question.points;
      let pointsEarned = 0;
      let isCorrect = false;
      
      if (question.type === 'mcq' || question.type === 'true_false') {
        // Question à choix unique
        const correctOption = question.options.find(opt => opt.isCorrect);
        if (correctOption && answer.answer === correctOption._id.toString()) {
          pointsEarned = question.points;
          isCorrect = true;
        }
      } else if (question.type === 'multiple') {
        // Question à choix multiples
        const correctOptions = question.options.filter(opt => opt.isCorrect).map(opt => opt._id.toString());
        const studentAnswers = Array.isArray(answer.answer) ? answer.answer : [answer.answer];
        
        if (correctOptions.length === studentAnswers.length &&
            correctOptions.every(id => studentAnswers.includes(id))) {
          pointsEarned = question.points;
          isCorrect = true;
        }
      } else {
        // Question ouverte - nécessite une correction manuelle
        pointsEarned = 0;
        isCorrect = false;
      }
      
      totalScore += pointsEarned;
      
      gradedAnswers.push({
        questionId: answer.questionId,
        answer: answer.answer,
        isCorrect,
        pointsEarned
      });
    }
    
    const percentage = maxScore > 0 ? (totalScore / maxScore) * 100 : 0;
    const passed = percentage >= exam.passingScore;
    
    // Créer la soumission
    const submissionData = {
      examId: exam._id,
      studentId: req.user.id.toString(),
      answers: gradedAnswers,
      totalScore,
      maxScore,
      percentage,
      passed,
      startedAt: new Date(Date.now() - (timeSpent || 0) * 1000),
      submittedAt: new Date(),
      timeSpent: timeSpent || 0,
      // Tous les examens nécessitent une validation par l'enseignant
      status: 'pending',
      attemptNumber: (await Submission.countDocuments({
        examId: exam._id,
        studentId: req.user.id.toString()
      })) + 1
    };
    
    const submission = await Submission.create(submissionData);
    
    // Ne plus créer automatiquement la note - l'enseignant doit valider d'abord
    // La note sera créée quand l'enseignant validera la soumission via gradeSubmission
    
    // Mettre à jour les stats de l'examen de manière cohérente
    const allSubmissions = await Submission.find({ examId: exam._id });
    const totalSubmissions = allSubmissions.length;
    const averageScore = totalSubmissions > 0
      ? allSubmissions.reduce((sum, s) => sum + (s.percentage || 0), 0) / totalSubmissions
      : 0;
    const highestScore = totalSubmissions > 0
      ? Math.max(...allSubmissions.map(s => s.percentage || 0))
      : 0;
    const lowestScore = totalSubmissions > 0
      ? Math.min(...allSubmissions.map(s => s.percentage || 0))
      : 100;
    const passedSubmissions = allSubmissions.filter(s => s.passed).length;
    const passRate = totalSubmissions > 0 ? (passedSubmissions / totalSubmissions) * 100 : 0;

    await Exam.findByIdAndUpdate(exam._id, {
      $set: {
        'stats.totalSubmissions': totalSubmissions,
        'stats.averageScore': Math.round(averageScore * 100) / 100,
        'stats.highestScore': Math.round(highestScore * 100) / 100,
        'stats.lowestScore': Math.round(lowestScore * 100) / 100,
        'stats.passedSubmissions': passedSubmissions,
        'stats.passRate': Math.round(passRate * 100) / 100
      }
    });
    
    res.status(201).json({
      success: true,
      message: 'Examen soumis avec succès',
      data: {
        submission: {
          _id: submission._id,
          totalScore: submission.totalScore,
          maxScore: submission.maxScore,
          percentage: submission.percentage,
          passed: submission.passed,
          status: submission.status
        }
      }
    });
  } catch (error) {
    console.error('Erreur lors de la soumission:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la soumission de l\'examen',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Obtenir ma soumission pour un examen
// @route   GET /api/exams/:id/submission
// @access  Private/Student
exports.getMySubmission = async (req, res) => {
  try {
    const submission = await Submission.findOne({
      examId: req.params.id,
      studentId: req.user.id.toString()
    }).sort({ submittedAt: -1 });
    
    if (!submission) {
      return res.status(404).json({
        success: false,
        message: 'Soumission non trouvée'
      });
    }
    
    res.json({
      success: true,
      data: {
        submission
      }
    });
  } catch (error) {
    console.error('Erreur lors de la récupération de la soumission:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération de la soumission'
    });
  }
};

// @desc    Obtenir toutes mes soumissions pour un examen
// @route   GET /api/exams/:id/submissions
// @access  Private/Student
exports.getMySubmissions = async (req, res) => {
  try {
    const submissions = await Submission.find({
      examId: req.params.id,
      studentId: req.user.id.toString()
    }).sort({ submittedAt: -1 });
    
    res.json({
      success: true,
      count: submissions.length,
      data: {
        submissions
      }
    });
  } catch (error) {
    console.error('Erreur lors de la récupération des soumissions:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des soumissions'
    });
  }
};

// @desc    Publier un examen
// @route   PUT /api/exams/:id/publish
// @access  Private/Teacher/Admin
exports.publishExam = async (req, res) => {
  try {
    const exam = await Exam.findByIdAndUpdate(
      req.params.id,
      { isPublished: true },
      { new: true }
    );
    
    if (!exam) {
      return res.status(404).json({
        success: false,
        message: 'Examen non trouvé'
      });
    }
    
    res.json({
      success: true,
      message: 'Examen publié avec succès',
      data: {
        exam
      }
    });
  } catch (error) {
    console.error('Erreur lors de la publication:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la publication de l\'examen'
    });
  }
};

// @desc    Dépublier un examen
// @route   PUT /api/exams/:id/unpublish
// @access  Private/Teacher/Admin
exports.unpublishExam = async (req, res) => {
  try {
    const exam = await Exam.findByIdAndUpdate(
      req.params.id,
      { isPublished: false },
      { new: true }
    );
    
    if (!exam) {
      return res.status(404).json({
        success: false,
        message: 'Examen non trouvé'
      });
    }
    
    res.json({
      success: true,
      message: 'Examen dépublié avec succès',
      data: {
        exam
      }
    });
  } catch (error) {
    console.error('Erreur lors de la dépublication:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la dépublication de l\'examen'
    });
  }
};

// @desc    Obtenir toutes les soumissions d'un examen
// @route   GET /api/exams/:id/submissions
// @access  Private/Teacher/Admin
exports.getAllSubmissions = async (req, res) => {
  try {
    const submissions = await Submission.find({
      examId: req.params.id
    }).sort({ submittedAt: -1 });
    
    // Enrichir les soumissions avec les informations des étudiants
    const User = require('../models/postgres/User');
    const enrichedSubmissions = await Promise.all(
      submissions.map(async (submission) => {
        try {
          const user = await User.findById(parseInt(submission.studentId));
          const submissionObj = submission.toObject();
          submissionObj.studentName = user 
            ? `${user.first_name} ${user.last_name}`
            : `Étudiant #${submission.studentId}`;
          submissionObj.studentEmail = user?.email || null;
          return submissionObj;
        } catch (error) {
          console.warn(`Erreur récupération étudiant ${submission.studentId}:`, error.message);
          const submissionObj = submission.toObject();
          submissionObj.studentName = `Étudiant #${submission.studentId}`;
          submissionObj.studentEmail = null;
          return submissionObj;
        }
      })
    );
    
    res.json({
      success: true,
      count: enrichedSubmissions.length,
      data: {
        submissions: enrichedSubmissions
      }
    });
  } catch (error) {
    console.error('Erreur lors de la récupération des soumissions:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des soumissions'
    });
  }
};

// @desc    Obtenir une soumission par ID
// @route   GET /api/exams/:id/submissions/:submissionId
// @access  Private/Teacher/Admin
exports.getSubmissionById = async (req, res) => {
  try {
    const submission = await Submission.findById(req.params.submissionId);
    
    if (!submission) {
      return res.status(404).json({
        success: false,
        message: 'Soumission non trouvée'
      });
    }
    
    res.json({
      success: true,
      data: {
        submission
      }
    });
  } catch (error) {
    console.error('Erreur lors de la récupération de la soumission:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération de la soumission'
    });
  }
};

// @desc    Noter et valider/invalider une soumission
// @route   PUT /api/exams/:id/submissions/:submissionId/grade
// @access  Private/Teacher/Admin
exports.gradeSubmission = async (req, res) => {
  try {
    const { passed, totalScore, feedback } = req.body;
    
    const submission = await Submission.findById(req.params.submissionId);
    
    if (!submission) {
      return res.status(404).json({
        success: false,
        message: 'Soumission non trouvée'
      });
    }
    
    const exam = await Exam.findById(req.params.id);
    if (!exam) {
      return res.status(404).json({
        success: false,
        message: 'Examen non trouvé'
      });
    }
    
    // Vérifier que l'enseignant est le propriétaire de l'examen
    if (!isOwner(exam, req.user.id, 'createdBy') && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Vous n\'avez pas la permission de noter cette soumission'
      });
    }
    
    // Mettre à jour le score total si fourni
    if (totalScore !== undefined) {
      submission.totalScore = Math.max(0, Math.min(totalScore, submission.maxScore));
      submission.percentage = (submission.totalScore / submission.maxScore) * 100;
    }
    
    // Valider ou invalider l'examen
    if (passed !== undefined) {
      submission.passed = passed === true || passed === 'true';
    } else {
      // Si passed n'est pas fourni, déterminer automatiquement basé sur le score
      submission.passed = submission.percentage >= exam.passingScore;
    }
    
    // Ajouter le feedback global si fourni
    if (feedback) {
      submission.feedback = feedback;
    }
    
    // Marquer comme noté
    submission.status = 'graded';
    submission.gradedBy = req.user.id.toString();
    submission.gradedAt = new Date();
    
    await submission.save();
    
    // Créer ou mettre à jour la note dans PostgreSQL
    try {
      const Grade = require('../models/postgres/Grade');
      
      // Vérifier si une note existe déjà
      const { postgres } = require('../config/database');
      const existingGradeResult = await postgres.query(
        `SELECT * FROM notes 
         WHERE id_etudiant = $1 AND id_examen = $2`,
        [parseInt(submission.studentId), exam._id.toString()]
      );
      
      let grade;
      if (existingGradeResult.rows && existingGradeResult.rows.length > 0) {
        // Mettre à jour la note existante
        const updateResult = await postgres.query(
          `UPDATE notes 
           SET score = $1, max_score = $2, pourcentage = $3, date_examen = $4
           WHERE id = $5
           RETURNING *`,
          [
            submission.totalScore,
            submission.maxScore,
            submission.percentage,
            submission.submittedAt,
            existingGradeResult.rows[0].id
          ]
        );
        grade = updateResult.rows[0];
      } else {
        // Créer une nouvelle note
        grade = await Grade.create({
          idEtudiant: parseInt(submission.studentId),
          idExamen: exam._id.toString(),
          idCours: exam.courseId.toString(),
          score: submission.totalScore,
          maxScore: submission.maxScore,
          pourcentage: submission.percentage,
          dateExamen: submission.submittedAt
        });
      }
      
      // Lier automatiquement la note à toutes les bases de données
      const dataLinkService = require('../services/dataLinkService');
      dataLinkService.linkGrade(grade.id).catch(err => {
        console.warn('Erreur liaison note (non-bloquant):', err.message);
      });
      
      // Emit event
      const { eventBus } = require('../events');
      eventBus.emit('grade.created', {
        gradeId: grade.id,
        studentId: submission.studentId,
        courseId: exam.courseId.toString(),
        examId: exam._id.toString(),
        score: submission.totalScore,
        maxScore: submission.maxScore,
        percentage: submission.percentage
      }).catch(err => console.error('Error emitting grade.created event:', err));
      
      // Invalider les caches de progression et dashboard après notation
      try {
        const CacheService = require('../services/cacheService');
        await CacheService.invalidateStudentDashboard(submission.studentId);
        await CacheService.invalidateCourseProgress(submission.studentId, exam.courseId.toString());
        // Invalider aussi le cache du dashboard enseignant pour mettre à jour les compteurs
        await CacheService.del(`teacher:${req.user.id}:dashboard`);
      } catch (cacheError) {
        console.warn('Erreur invalidation cache (non-bloquant):', cacheError.message);
      }
      
      // Si l'examen est validé (passed = true), vérifier si le cours est complété pour générer le certificat
      if (submission.passed) {
        try {
          console.log('🔍 [gradeSubmission] Vérification génération certificat...');
          console.log('   Student ID:', submission.studentId);
          console.log('   Course ID:', exam.courseId.toString());
          
          const certificateAutoService = require('../services/certificateAutoService');
          const result = await certificateAutoService.checkAfterExamSubmission(
            submission.studentId,
            exam.courseId.toString()
          );
          
          if (result.generated) {
            console.log('✅ [gradeSubmission] Certificat généré avec succès:', result.certificate._id);
          } else if (result.alreadyExists) {
            console.log('ℹ️ [gradeSubmission] Certificat existe déjà');
          } else if (result.notCompleted) {
            console.log('⚠️ [gradeSubmission] Cours non complété:', result.progress);
          } else if (result.error) {
            console.warn('⚠️ [gradeSubmission] Erreur génération certificat:', result.error);
          }
        } catch (error) {
          console.error('❌ [gradeSubmission] Erreur vérification certificat:', error);
          console.error('   Stack:', error.stack);
        }
      } else {
        console.log('ℹ️ [gradeSubmission] Examen non validé (passed = false), pas de vérification certificat');
      }
    } catch (error) {
      console.error('Error creating/updating grade:', error);
      // Continue même si la création de la note échoue
    }
    
    res.json({
      success: true,
      message: submission.passed 
        ? 'Soumission validée avec succès' 
        : 'Soumission invalidée - l\'étudiant peut repasser l\'examen',
      data: {
        submission
      }
    });
  } catch (error) {
    console.error('Erreur lors de la notation:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la notation de la soumission'
    });
  }
};

// @desc    Obtenir les statistiques d'un examen
// @route   GET /api/exams/:id/stats
// @access  Private/Teacher/Admin
exports.getExamStats = async (req, res) => {
  try {
    const exam = await Exam.findById(req.params.id).select('stats');
    
    if (!exam) {
      return res.status(404).json({
        success: false,
        message: 'Examen non trouvé'
      });
    }
    
    // Calculer des stats supplémentaires
    const submissions = await Submission.find({ examId: req.params.id });
    const stats = {
      ...exam.stats.toObject(),
      totalSubmissions: submissions.length,
      averageScore: submissions.length > 0 
        ? submissions.reduce((sum, s) => sum + s.percentage, 0) / submissions.length 
        : 0,
      highestScore: submissions.length > 0
        ? Math.max(...submissions.map(s => s.percentage))
        : 0,
      lowestScore: submissions.length > 0
        ? Math.min(...submissions.map(s => s.percentage))
        : 100,
      passRate: submissions.length > 0
        ? (submissions.filter(s => s.passed).length / submissions.length) * 100
        : 0
    };
    
    res.json({
      success: true,
      data: {
        stats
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

