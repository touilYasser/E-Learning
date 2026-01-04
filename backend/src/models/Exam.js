const mongoose = require('mongoose');

const optionSchema = new mongoose.Schema({
  text: {
    type: String,
    required: true,
    trim: true
  },
  isCorrect: {
    type: Boolean,
    default: false
  }
}, { _id: true });

const questionSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['mcq', 'multiple', 'open', 'true_false'],
    required: true
  },
  question: {
    type: String,
    required: [true, 'Question text is required'],
    trim: true
  },
  points: {
    type: Number,
    required: true,
    min: 0
  },
  order: {
    type: Number,
    default: 0
  },
  options: [optionSchema], // For MCQ and multiple choice
  sampleAnswer: {
    type: String,
    trim: true
  },
  keywords: [{
    type: String,
    trim: true
  }],
  difficulty: {
    type: String,
    enum: ['easy', 'medium', 'hard'],
    default: 'medium'
  },
  explanation: {
    type: String,
    trim: true
  }
}, { _id: true });

const examSchema = new mongoose.Schema({
  courseId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Course',
    required: [true, 'Course is required']
  },
  title: {
    type: String,
    required: [true, 'Exam title is required'],
    trim: true,
    maxlength: [200, 'Title cannot exceed 200 characters']
  },
  description: {
    type: String,
    trim: true
  },
  duration: {
    type: Number, // in minutes
    required: [true, 'Duration is required'],
    min: 1
  },
  passingScore: {
    type: Number, // 0-100
    required: true,
    min: 0,
    max: 100,
    default: 60
  },
  attemptsAllowed: {
    type: Number,
    default: 1,
    min: -1 // -1 means unlimited
  },
  // Dates supprimées - les examens sont accessibles dès que l'étudiant atteint 60% de progression
  // startDate et endDate ne sont plus utilisés
  isPublished: {
    type: Boolean,
    default: false
  },
  questions: [questionSchema],
  shuffleQuestions: {
    type: Boolean,
    default: false
  },
  shuffleOptions: {
    type: Boolean,
    default: false
  },
  showResults: {
    type: Boolean,
    default: true
  },
  stats: {
    totalSubmissions: {
      type: Number,
      default: 0,
      min: 0
    },
    averageScore: {
      type: Number,
      default: 0,
      min: 0,
      max: 100
    },
    highestScore: {
      type: Number,
      default: 0,
      min: 0,
      max: 100
    },
    lowestScore: {
      type: Number,
      default: 100,
      min: 0,
      max: 100
    },
    passedSubmissions: {
      type: Number,
      default: 0,
      min: 0
    },
    passRate: {
      type: Number,
      default: 0,
      min: 0,
      max: 100
    },
    totalGrades: {
      type: Number,
      default: 0,
      min: 0
    }
  },
  createdBy: {
    type: String, // Référence vers PostgreSQL (enseignants.id)
    required: true
  },
  courseIdRef: {
    type: String // ID du cours pour référence croisée (optionnel)
  }
}, {
  timestamps: true
});

// Indexes
examSchema.index({ courseId: 1 });
examSchema.index({ isPublished: 1 });
examSchema.index({ createdBy: 1 });

// Calculate total points before saving
examSchema.pre('save', function(next) {
  if (this.questions && this.questions.length > 0) {
    // This can be used for validation
    const totalPoints = this.questions.reduce((sum, q) => sum + q.points, 0);
    // You might want to store this or validate it
  }
  next();
});

module.exports = mongoose.model('Exam', examSchema);

