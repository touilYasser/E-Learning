const Quiz = require('../models/Quiz');
const LessonProgress = require('../models/LessonProgress');
const Submission = require('../models/Submission');

// @desc    Obtenir un quiz
// @route   GET /api/quizzes/:id
// @access  Private
exports.getQuiz = async (req, res) => {
  try {
    const { id } = req.params;
    const studentId = req.user.id.toString();
    const isTeacher = req.user.role === 'teacher' || req.user.role === 'admin';
    
    const quiz = await Quiz.findById(id)
      .populate('courseId', 'title slug')
      .populate('moduleId', 'title');
    
    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: 'Quiz non trouvé'
      });
    }
    
    let quizData = quiz.toObject();
    
    // Si ce n'est pas un enseignant, masquer les réponses correctes
    if (!isTeacher) {
      quizData.questions = quizData.questions.map(q => {
        const question = { ...q };
        if (question.options) {
          question.options = question.options.map(opt => ({
            _id: opt._id,
            text: opt.text
            // Ne pas inclure isCorrect
          }));
        }
        // Ne pas inclure explanation
        delete question.explanation;
        return question;
      });
    }
    
    // Obtenir les tentatives précédentes
    if (req.user.role === 'student') {
      const attempts = await Submission.find({
        studentId,
        examId: id // Utiliser examId pour les quiz aussi
      }).sort({ submittedAt: -1 });
      
      quizData.attempts = attempts.map(a => ({
        score: a.totalScore,
        maxScore: a.maxScore,
        percentage: a.percentage,
        passed: a.passed,
        submittedAt: a.submittedAt,
        attemptNumber: a.attemptNumber
      }));
      
      quizData.remainingAttempts = Math.max(0, quiz.attemptsAllowed - attempts.length);
    }
    
    res.json({
      success: true,
      data: { quiz: quizData }
    });
  } catch (error) {
    console.error('Erreur lors de la récupération du quiz:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération du quiz'
    });
  }
};

// @desc    Soumettre un quiz
// @route   POST /api/quizzes/:id/submit
// @access  Private/Student
exports.submitQuiz = async (req, res) => {
  try {
    const { id } = req.params;
    const { answers, timeSpent } = req.body;
    const studentId = req.user.id.toString();
    
    if (!answers || !Array.isArray(answers)) {
      return res.status(400).json({
        success: false,
        message: 'Les réponses sont requises'
      });
    }
    
    const quiz = await Quiz.findById(id);
    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: 'Quiz non trouvé'
      });
    }
    
    // Vérifier le nombre de tentatives
    const existingSubmissions = await Submission.find({
      studentId,
      examId: id
    });
    
    if (quiz.attemptsAllowed > 0 && existingSubmissions.length >= quiz.attemptsAllowed) {
      return res.status(403).json({
        success: false,
        message: 'Vous avez atteint le nombre maximum de tentatives'
      });
    }
    
    // Calculer le score
    let totalScore = 0;
    let maxScore = 0;
    const gradedAnswers = [];
    
    for (const answer of answers) {
      const question = quiz.questions.id(answer.questionId);
      if (!question) continue;
      
      maxScore += question.points;
      let pointsEarned = 0;
      let isCorrect = false;
      
      if (question.type === 'mcq' || question.type === 'true_false') {
        const correctOption = question.options.find(opt => opt.isCorrect);
        if (correctOption && answer.answer === correctOption._id.toString()) {
          pointsEarned = question.points;
          isCorrect = true;
        }
      } else if (question.type === 'multiple') {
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
    const passed = percentage >= quiz.passingScore;
    
    // Créer la soumission
    const submission = await Submission.create({
      examId: id,
      studentId,
      answers: gradedAnswers,
      totalScore,
      maxScore,
      percentage,
      passed,
      startedAt: new Date(Date.now() - (timeSpent || 0) * 1000),
      submittedAt: new Date(),
      timeSpent: timeSpent || 0,
      status: quiz.questions.some(q => q.type === 'open') ? 'pending' : 'graded',
      attemptNumber: existingSubmissions.length + 1
    });
    
    // Mettre à jour la progression de la leçon
    if (quiz.lessonId) {
      const progress = await LessonProgress.findOne({
        studentId,
        courseId: quiz.courseId,
        moduleId: quiz.moduleId,
        lessonId: quiz.lessonId.toString()
      });
      
      if (progress) {
        progress.quizAttempts.push({
          quizId: id,
          score: totalScore,
          maxScore: maxScore,
          percentage: percentage,
          passed: passed,
          attemptedAt: new Date()
        });
        
        // Si le quiz est réussi, marquer la leçon comme complétée
        if (passed) {
          progress.status = 'completed';
          progress.completedAt = new Date();
        }
        
        await progress.save();
      }
    }
    
    res.status(201).json({
      success: true,
      message: 'Quiz soumis avec succès',
      data: {
        submission: {
          score: totalScore,
          maxScore: maxScore,
          percentage: Math.round(percentage * 100) / 100,
          passed: passed,
          attemptNumber: submission.attemptNumber,
          showResults: quiz.showResults,
          showCorrectAnswers: quiz.showCorrectAnswers,
          gradedAnswers: quiz.showResults ? gradedAnswers : undefined
        }
      }
    });
  } catch (error) {
    console.error('Erreur lors de la soumission du quiz:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la soumission du quiz'
    });
  }
};

// @desc    Créer un quiz (Teacher/Admin)
// @route   POST /api/quizzes
// @access  Private/Teacher/Admin
exports.createQuiz = async (req, res) => {
  try {
    const { lessonId, moduleId, courseId, title, description, questions, passingScore, timeLimit, attemptsAllowed, shuffleQuestions, shuffleOptions, showResults, showCorrectAnswers } = req.body;
    
    if (!lessonId || !moduleId || !courseId || !title || !questions || questions.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Tous les champs requis doivent être remplis'
      });
    }
    
    const quiz = await Quiz.create({
      lessonId,
      moduleId,
      courseId,
      title,
      description,
      questions,
      passingScore: passingScore || 60,
      timeLimit: timeLimit || 0,
      attemptsAllowed: attemptsAllowed || 3,
      shuffleQuestions: shuffleQuestions || false,
      shuffleOptions: shuffleOptions || false,
      showResults: showResults !== undefined ? showResults : true,
      showCorrectAnswers: showCorrectAnswers !== undefined ? showCorrectAnswers : true
    });
    
    res.status(201).json({
      success: true,
      message: 'Quiz créé avec succès',
      data: { quiz }
    });
  } catch (error) {
    console.error('Erreur lors de la création du quiz:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la création du quiz'
    });
  }
};

