const mongoose = require('mongoose');

const lessonProgressSchema = new mongoose.Schema({
  studentId: {
    type: String, // Référence vers PostgreSQL (etudiants.id)
    required: true,
    index: true
  },
  courseId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Course',
    required: true,
    index: true
  },
  moduleId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Module',
    required: true,
    index: true
  },
  lessonId: {
    type: String, // ID de la leçon dans le module
    required: true,
    index: true
  },
  status: {
    type: String,
    enum: ['not_started', 'in_progress', 'completed'],
    default: 'not_started'
  },
  videoProgress: {
    currentTime: {
      type: Number, // en secondes
      default: 0
    },
    watchedDuration: {
      type: Number, // en secondes
      default: 0
    },
    isCompleted: {
      type: Boolean,
      default: false
    }
  },
  quizAttempts: [{
    quizId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Quiz'
    },
    score: Number,
    maxScore: Number,
    percentage: Number,
    passed: Boolean,
    attemptedAt: {
      type: Date,
      default: Date.now
    }
  }],
  completedAt: {
    type: Date
  },
  lastAccessedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Indexes
lessonProgressSchema.index({ studentId: 1, courseId: 1, moduleId: 1, lessonId: 1 }, { unique: true });
lessonProgressSchema.index({ studentId: 1, courseId: 1 });

module.exports = mongoose.model('LessonProgress', lessonProgressSchema);

