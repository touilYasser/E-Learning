const mongoose = require('mongoose');

const answerSchema = new mongoose.Schema({
  questionId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true
  },
  answer: {
    type: mongoose.Schema.Types.Mixed, // Can be String or [String] for multiple choice
    required: true
  },
  isCorrect: {
    type: Boolean,
    default: false
  },
  pointsEarned: {
    type: Number,
    default: 0,
    min: 0
  },
  feedback: {
    type: String,
    trim: true
  }
}, { _id: false });

const submissionSchema = new mongoose.Schema({
  examId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Exam',
    required: [true, 'Exam is required']
  },
  studentId: {
    type: String, // Référence vers PostgreSQL (etudiants.id)
    required: [true, 'Student is required']
  },
  answers: [answerSchema],
  totalScore: {
    type: Number,
    default: 0,
    min: 0
  },
  maxScore: {
    type: Number,
    required: true,
    min: 0
  },
  percentage: {
    type: Number,
    default: 0,
    min: 0,
    max: 100
  },
  passed: {
    type: Boolean,
    default: false
  },
  startedAt: {
    type: Date,
    required: true,
    default: Date.now
  },
  submittedAt: {
    type: Date
  },
  timeSpent: {
    type: Number, // in seconds
    min: 0
  },
  status: {
    type: String,
    enum: ['pending', 'graded', 'in_review'],
    default: 'pending'
  },
  gradedBy: {
    type: String // Référence vers PostgreSQL (enseignants.id)
  },
  gradedAt: {
    type: Date
  },
  attemptNumber: {
    type: Number,
    required: true,
    min: 1
  },
  ipAddress: {
    type: String
  },
  userAgent: {
    type: String
  },
  feedback: {
    type: String,
    trim: true
  }
}, {
  timestamps: true
});

// Indexes
submissionSchema.index({ examId: 1, studentId: 1 });
submissionSchema.index({ studentId: 1, submittedAt: -1 });
submissionSchema.index({ status: 1 });
submissionSchema.index({ examId: 1, submittedAt: -1 });

// Compound index to prevent duplicate submissions for same attempt
submissionSchema.index({ examId: 1, studentId: 1, attemptNumber: 1 }, { unique: true });

// Calculate percentage before saving
submissionSchema.pre('save', function(next) {
  if (this.maxScore > 0) {
    this.percentage = Math.round((this.totalScore / this.maxScore) * 100);
  }
  next();
});

// Auto-calculate time spent when submitted
submissionSchema.pre('save', function(next) {
  if (this.isModified('submittedAt') && this.submittedAt && this.startedAt) {
    this.timeSpent = Math.floor((this.submittedAt - this.startedAt) / 1000); // Convert to seconds
  }
  next();
});

module.exports = mongoose.model('Submission', submissionSchema);

