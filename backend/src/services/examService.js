const Exam = require('../models/Exam');
const Submission = require('../models/Submission');
const Grade = require('../models/postgres/Grade');
const { redis } = require('../config/database');

class ExamService {
  /**
   * Create a new exam
   */
  async createExam(examData) {
    const exam = await Exam.create(examData);
    
    // Invalidate cache
    await redis.del(`course:${exam.courseId}:exams`);
    
    return exam;
  }

  /**
   * Get exam with questions (for taking exam)
   */
  async getExamForStudent(examId, studentId) {
    // Check if student has already submitted
    const existingSubmission = await Submission.findOne({
      examId,
      studentId: studentId.toString()
    });

    if (existingSubmission && existingSubmission.submittedAt) {
      throw new Error('Exam already submitted');
    }

    // Get exam
    const exam = await Exam.findById(examId);
    if (!exam) {
      throw new Error('Exam not found');
    }

    // Check if exam is available
    const now = new Date();
    if (now < exam.startDate) {
      throw new Error('Exam has not started yet');
    }
    if (now > exam.endDate) {
      throw new Error('Exam has ended');
    }

    // Return exam with questions (without correct answers if not submitted)
    const examData = exam.toObject();
    
    if (!existingSubmission || !existingSubmission.submittedAt) {
      // Hide correct answers
      examData.questions = examData.questions.map(q => {
        const question = { ...q };
        delete question.correctAnswer;
        return question;
      });
    }

    return examData;
  }

  /**
   * Submit exam answers
   */
  async submitExam(examId, studentId, answers) {
    // Get exam
    const exam = await Exam.findById(examId);
    if (!exam) {
      throw new Error('Exam not found');
    }

    // Check if exam is still available
    const now = new Date();
    if (now > exam.endDate) {
      throw new Error('Exam has ended');
    }

    // Check if already submitted
    let submission = await Submission.findOne({
      examId,
      studentId: studentId.toString()
    });

    if (submission && submission.submittedAt) {
      throw new Error('Exam already submitted');
    }

    // Calculate score
    const { score, maxScore, details } = this.calculateScore(exam, answers);

    // Create or update submission
    if (submission) {
      submission.answers = answers;
      submission.score = score;
      submission.maxScore = maxScore;
      submission.details = details;
      submission.submittedAt = new Date();
      await submission.save();
    } else {
      submission = await Submission.create({
        examId,
        studentId: studentId.toString(),
        answers,
        score,
        maxScore,
        details,
        submittedAt: new Date()
      });
    }

    // Create grade in PostgreSQL
    try {
      await Grade.create({
        idEtudiant: studentId,
        idExamen: examId,
        idCours: exam.courseId,
        score,
        maxScore,
        pourcentage: (score / maxScore) * 100,
        dateExamen: new Date(),
        commentaire: `Score automatique: ${score}/${maxScore}`
      });
    } catch (error) {
      console.error('Error creating grade:', error);
      // Continue even if grade creation fails
    }

    // Update exam stats
    await Exam.findByIdAndUpdate(examId, {
      $inc: { 'stats.totalSubmissions': 1 }
    });

    return submission;
  }

  /**
   * Calculate exam score
   */
  calculateScore(exam, answers) {
    let score = 0;
    let maxScore = 0;
    const details = [];

    exam.questions.forEach((question, index) => {
      maxScore += question.points || 1;
      const userAnswer = answers[index];
      
      if (!userAnswer) {
        details.push({
          questionIndex: index,
          correct: false,
          points: 0,
          userAnswer: null,
          correctAnswer: question.correctAnswer
        });
        return;
      }

      let isCorrect = false;
      if (question.type === 'multiple_choice') {
        isCorrect = userAnswer === question.correctAnswer;
      } else if (question.type === 'true_false') {
        isCorrect = userAnswer === question.correctAnswer;
      } else if (question.type === 'short_answer') {
        // Simple case-insensitive comparison (can be improved)
        isCorrect = userAnswer.toLowerCase().trim() === question.correctAnswer.toLowerCase().trim();
      }

      const points = isCorrect ? (question.points || 1) : 0;
      score += points;

      details.push({
        questionIndex: index,
        correct: isCorrect,
        points,
        userAnswer,
        correctAnswer: question.correctAnswer
      });
    });

    return { score, maxScore, details };
  }

  /**
   * Get exam results for a student
   */
  async getExamResults(examId, studentId) {
    const submission = await Submission.findOne({
      examId,
      studentId: studentId.toString()
    });

    if (!submission) {
      throw new Error('No submission found');
    }

    const exam = await Exam.findById(examId);
    if (!exam) {
      throw new Error('Exam not found');
    }

    return {
      submission,
      exam: {
        title: exam.title,
        description: exam.description,
        questions: exam.questions
      }
    };
  }

  /**
   * Get exam statistics
   */
  async getExamStatistics(examId) {
    const exam = await Exam.findById(examId);
    if (!exam) {
      throw new Error('Exam not found');
    }

    const submissions = await Submission.find({ examId });
    
    const stats = {
      totalSubmissions: submissions.length,
      averageScore: 0,
      highestScore: 0,
      lowestScore: exam.questions.reduce((sum, q) => sum + (q.points || 1), 0),
      scoreDistribution: {}
    };

    if (submissions.length > 0) {
      const scores = submissions.map(s => s.score);
      stats.averageScore = scores.reduce((a, b) => a + b, 0) / scores.length;
      stats.highestScore = Math.max(...scores);
      stats.lowestScore = Math.min(...scores);

      // Score distribution
      submissions.forEach(sub => {
        const percentage = Math.floor((sub.score / sub.maxScore) * 100);
        const range = `${Math.floor(percentage / 10) * 10}-${Math.floor(percentage / 10) * 10 + 9}%`;
        stats.scoreDistribution[range] = (stats.scoreDistribution[range] || 0) + 1;
      });
    }

    return stats;
  }
}

module.exports = new ExamService();

