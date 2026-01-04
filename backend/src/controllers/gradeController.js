const Grade = require('../models/postgres/Grade');
const Exam = require('../models/Exam');
const Submission = require('../models/Submission');

// @desc    Obtenir mes notes
// @route   GET /api/grades/me
// @access  Private/Student
exports.getMyGrades = async (req, res) => {
  try {
    const { courseId, limit, page } = req.query;
    const Course = require('../models/Course');
    
    const query = { idEtudiant: req.user.id };
    if (courseId) query.idCours = courseId;
    
    const limitNum = parseInt(limit) || 10;
    const pageNum = parseInt(page) || 1;
    
    const grades = await Grade.findByStudent(req.user.id, { courseId, limit: limitNum, offset: (pageNum - 1) * limitNum });
    const total = await Grade.countByStudent(req.user.id, courseId);
    
    // Enrichir avec les noms de cours et examens
    const enrichedGrades = await Promise.all(grades.map(async (grade) => {
      const enriched = { ...grade };
      
      // Récupérer le nom du cours depuis MongoDB
      if (grade.id_cours) {
        try {
          const mongoose = require('mongoose');
          if (mongoose.Types.ObjectId.isValid(grade.id_cours)) {
            const course = await Course.findById(grade.id_cours);
            if (course) {
              enriched.courseName = course.title;
              enriched.courseId = course._id.toString();
            } else {
              enriched.courseName = 'Cours supprimé';
            }
          } else {
            enriched.courseName = 'N/A';
          }
        } catch (err) {
          console.error(`Erreur récupération cours ${grade.id_cours}:`, err);
          enriched.courseName = 'N/A';
        }
      } else {
        enriched.courseName = 'N/A';
      }
      
      // Récupérer le nom de l'examen depuis MongoDB
      if (grade.id_examen) {
        try {
          const mongoose = require('mongoose');
          if (mongoose.Types.ObjectId.isValid(grade.id_examen)) {
            const exam = await Exam.findById(grade.id_examen);
            if (exam) {
              enriched.examName = exam.title;
              enriched.examId = exam._id.toString();
            } else {
              enriched.examName = 'Examen supprimé';
            }
          } else {
            enriched.examName = 'N/A';
          }
        } catch (err) {
          console.error(`Erreur récupération examen ${grade.id_examen}:`, err);
          enriched.examName = 'N/A';
        }
      } else {
        enriched.examName = 'N/A';
      }
      
      return enriched;
    }));
    
    res.json({
      success: true,
      count: enrichedGrades.length,
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum),
      data: {
        grades: enrichedGrades
      }
    });
  } catch (error) {
    console.error('Erreur lors de la récupération des notes:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des notes'
    });
  }
};

// @desc    Obtenir mes notes pour un cours
// @route   GET /api/grades/me/course/:courseId
// @access  Private/Student
exports.getMyGradesByCourse = async (req, res) => {
  try {
    const grades = await Grade.findByStudentAndCourse(req.user.id, req.params.courseId);
    
    res.json({
      success: true,
      count: grades.length,
      data: {
        grades
      }
    });
  } catch (error) {
    console.error('Erreur lors de la récupération des notes:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des notes'
    });
  }
};

// @desc    Obtenir mon relevé de notes
// @route   GET /api/grades/me/transcript
// @access  Private/Student
exports.getMyTranscript = async (req, res) => {
  try {
    const grades = await Grade.findByStudent(req.user.id);
    
    // Grouper par cours
    const coursesMap = {};
    grades.forEach(grade => {
      if (!coursesMap[grade.id_cours]) {
        coursesMap[grade.id_cours] = {
          courseId: grade.id_cours,
          grades: [],
          average: 0
        };
      }
      coursesMap[grade.id_cours].grades.push(grade);
    });
    
    // Calculer la moyenne par cours
    const courses = Object.values(coursesMap).map(course => {
      const total = course.grades.reduce((sum, g) => sum + parseFloat(g.score), 0);
      course.average = course.grades.length > 0 ? total / course.grades.length : 0;
      return course;
    });
    
    // Calculer la moyenne générale
    const overallAverage = courses.length > 0
      ? courses.reduce((sum, c) => sum + c.average, 0) / courses.length
      : 0;
    
    res.json({
      success: true,
      data: {
        courses,
        overallAverage: overallAverage.toFixed(2),
        totalCourses: courses.length,
        totalGrades: grades.length
      }
    });
  } catch (error) {
    console.error('Erreur lors de la récupération du relevé:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération du relevé de notes'
    });
  }
};

// @desc    Obtenir toutes les notes
// @route   GET /api/grades
// @access  Private/Teacher/Admin
exports.getAllGrades = async (req, res) => {
  try {
    const { courseId, studentId, examId, limit, page } = req.query;
    const Course = require('../models/Course');
    const User = require('../models/postgres/User');
    
    const limitNum = parseInt(limit) || 20;
    const pageNum = parseInt(page) || 1;
    
    let grades;
    if (examId) {
      grades = await Grade.findByExam(examId, { limit: limitNum, offset: (pageNum - 1) * limitNum });
    } else if (courseId && studentId) {
      grades = await Grade.findByStudentAndCourse(studentId, courseId);
    } else if (courseId) {
      grades = await Grade.findByCourse(courseId, { limit: limitNum, offset: (pageNum - 1) * limitNum });
    } else if (studentId) {
      grades = await Grade.findByStudent(studentId, { limit: limitNum, offset: (pageNum - 1) * limitNum });
    } else {
      grades = await Grade.findAll({ limit: limitNum, offset: (pageNum - 1) * limitNum });
    }
    
    // Enrichir avec les noms de cours, examens et étudiants
    const enrichedGrades = await Promise.all(grades.map(async (grade) => {
      const enriched = { ...grade };
      
      // Récupérer le nom du cours depuis MongoDB
      if (grade.id_cours) {
        try {
          // S'assurer que l'ID est valide pour MongoDB
          const mongoose = require('mongoose');
          if (mongoose.Types.ObjectId.isValid(grade.id_cours)) {
            const course = await Course.findById(grade.id_cours);
            if (course) {
              enriched.courseName = course.title;
              enriched.courseId = course._id.toString();
            } else {
              enriched.courseName = 'Cours supprimé';
            }
          }
        } catch (err) {
          console.error(`Erreur récupération cours ${grade.id_cours}:`, err);
          enriched.courseName = 'N/A';
        }
      } else {
        enriched.courseName = 'N/A';
      }
      
      // Récupérer le nom de l'examen depuis MongoDB
      if (grade.id_examen) {
        try {
          const mongoose = require('mongoose');
          if (mongoose.Types.ObjectId.isValid(grade.id_examen)) {
            const exam = await Exam.findById(grade.id_examen);
            if (exam) {
              enriched.examName = exam.title;
              enriched.examId = exam._id.toString();
            } else {
              enriched.examName = 'Examen supprimé';
            }
          }
        } catch (err) {
          console.error(`Erreur récupération examen ${grade.id_examen}:`, err);
          enriched.examName = 'N/A';
        }
      } else {
        enriched.examName = 'N/A';
      }
      
      // Récupérer le nom de l'étudiant depuis PostgreSQL
      if (grade.id_etudiant) {
        try {
          // S'assurer que l'ID est un entier pour PostgreSQL
          const studentId = typeof grade.id_etudiant === 'string' ? parseInt(grade.id_etudiant) : grade.id_etudiant;
          const student = await User.findById(studentId);
          if (student) {
            enriched.studentName = `${student.first_name || ''} ${student.last_name || ''}`.trim() || student.email;
          } else {
            enriched.studentName = 'Étudiant supprimé';
          }
        } catch (err) {
          console.error(`Erreur récupération étudiant ${grade.id_etudiant}:`, err);
          enriched.studentName = 'N/A';
        }
      } else {
        enriched.studentName = 'N/A';
      }
      
      return enriched;
    }));
    
    // Compter le total
    let total;
    if (examId) {
      // Compter les notes pour un examen
      const examGrades = await Grade.findByExam(examId);
      total = examGrades.length;
    } else if (courseId && studentId) {
      total = await Grade.countByStudent(studentId, courseId);
    } else if (courseId) {
      // Compter les notes pour un cours
      const courseGrades = await Grade.findByCourse(courseId);
      total = courseGrades.length;
    } else if (studentId) {
      total = await Grade.countByStudent(studentId);
    } else {
      total = await Grade.count();
    }
    
    res.json({
      success: true,
      count: enrichedGrades.length,
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum),
      data: {
        grades: enrichedGrades
      }
    });
  } catch (error) {
    console.error('Erreur lors de la récupération des notes:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des notes'
    });
  }
};

// @desc    Obtenir les notes d'un cours
// @route   GET /api/grades/course/:courseId
// @access  Private/Teacher/Admin
exports.getGradesByCourse = async (req, res) => {
  try {
    const grades = await Grade.findByCourse(req.params.courseId);
    
    res.json({
      success: true,
      count: grades.length,
      data: {
        grades
      }
    });
  } catch (error) {
    console.error('Erreur lors de la récupération des notes:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des notes'
    });
  }
};

// @desc    Obtenir les notes d'un étudiant
// @route   GET /api/grades/student/:studentId
// @access  Private/Teacher/Admin
exports.getGradesByStudent = async (req, res) => {
  try {
    const grades = await Grade.findByStudent(req.params.studentId);
    
    res.json({
      success: true,
      count: grades.length,
      data: {
        grades
      }
    });
  } catch (error) {
    console.error('Erreur lors de la récupération des notes:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des notes'
    });
  }
};

// @desc    Obtenir une note par ID
// @route   GET /api/grades/:id
// @access  Private/Teacher/Admin
exports.getGradeById = async (req, res) => {
  try {
    const grade = await Grade.findById(req.params.id);
    
    if (!grade) {
      return res.status(404).json({
        success: false,
        message: 'Note non trouvée'
      });
    }
    
    res.json({
      success: true,
      data: {
        grade
      }
    });
  } catch (error) {
    console.error('Erreur lors de la récupération de la note:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération de la note'
    });
  }
};

// @desc    Créer une note
// @route   POST /api/grades
// @access  Private/Teacher/Admin
exports.createGrade = async (req, res) => {
  try {
    const { idEtudiant, idExamen, idCours, score, maxScore, dateExamen, commentaire } = req.body;
    
    // Validation
    if (!idEtudiant || !idExamen || !idCours || score === undefined) {
      return res.status(400).json({
        success: false,
        message: 'Étudiant, examen, cours et score sont requis'
      });
    }
    
    const gradeData = {
      idEtudiant: parseInt(idEtudiant),
      idExamen,
      idCours,
      score: parseFloat(score),
      maxScore: maxScore ? parseFloat(maxScore) : 20,
      dateExamen: dateExamen ? new Date(dateExamen) : new Date(),
      commentaire
    };
    
    // Calculer le pourcentage
    if (gradeData.maxScore > 0) {
      gradeData.pourcentage = (gradeData.score / gradeData.maxScore) * 100;
    }
    
    const grade = await Grade.create(gradeData);
    
    // Lier automatiquement la note à toutes les bases de données (async, ne bloque pas)
    const dataLinkService = require('../services/dataLinkService');
    dataLinkService.linkGrade(grade.id).catch(err => {
      console.warn('Erreur liaison note (non-bloquant):', err.message);
    });
    
    // Emit event for async synchronization (Neo4j + MongoDB + Redis)
    const { eventBus } = require('../events');
    eventBus.emit('grade.created', {
      studentId: grade.id_etudiant,
      courseId: grade.id_cours,
      examId: grade.id_examen,
      score: grade.score,
      maxScore: grade.max_score,
      percentage: grade.pourcentage
    }).catch(err => console.error('Error emitting grade.created event:', err));
    
    res.status(201).json({
      success: true,
      message: 'Note créée avec succès',
      data: {
        grade
      }
    });
  } catch (error) {
    console.error('Erreur lors de la création de la note:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la création de la note',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Mettre à jour une note
// @route   PUT /api/grades/:id
// @access  Private/Teacher/Admin
exports.updateGrade = async (req, res) => {
  try {
    const { score, maxScore, commentaire } = req.body;
    
    const updateData = {};
    if (score !== undefined) updateData.score = parseFloat(score);
    if (maxScore !== undefined) updateData.maxScore = parseFloat(maxScore);
    if (commentaire !== undefined) updateData.commentaire = commentaire;
    
    // Recalculer le pourcentage si nécessaire
    if (updateData.score !== undefined || updateData.maxScore !== undefined) {
      const grade = await Grade.findById(req.params.id);
      const finalScore = updateData.score !== undefined ? updateData.score : grade.score;
      const finalMaxScore = updateData.maxScore !== undefined ? updateData.maxScore : grade.max_score;
      if (finalMaxScore > 0) {
        updateData.pourcentage = (finalScore / finalMaxScore) * 100;
      }
    }
    
    const updatedGrade = await Grade.update(req.params.id, updateData);
    
    // Emit event for async synchronization
    if (updatedGrade) {
      const { eventBus } = require('../events');
      eventBus.emit('grade.updated', {
        studentId: updatedGrade.id_etudiant,
        courseId: updatedGrade.id_cours,
        score: updatedGrade.score,
        maxScore: updatedGrade.max_score,
        percentage: updatedGrade.pourcentage
      }).catch(err => console.error('Error emitting grade.updated event:', err));
    }
    
    res.json({
      success: true,
      message: 'Note mise à jour avec succès',
      data: {
        grade: updatedGrade
      }
    });
  } catch (error) {
    console.error('Erreur lors de la mise à jour de la note:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour de la note'
    });
  }
};

// @desc    Supprimer une note
// @route   DELETE /api/grades/:id
// @access  Private/Admin
exports.deleteGrade = async (req, res) => {
  try {
    await Grade.delete(req.params.id);
    
    res.json({
      success: true,
      message: 'Note supprimée avec succès'
    });
  } catch (error) {
    console.error('Erreur lors de la suppression de la note:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression de la note'
    });
  }
};

