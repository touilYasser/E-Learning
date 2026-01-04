const mongoose = require('mongoose');

const learningPathSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    required: true,
    trim: true
  },
  courses: [{
    courseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: true
    },
    order: {
      type: Number,
      required: true
    },
    isRequired: {
      type: Boolean,
      default: true
    }
  }],
  category: {
    type: String,
    required: true,
    trim: true
  },
  level: {
    type: String,
    enum: ['Beginner', 'Intermediate', 'Advanced'],
    required: true
  },
  estimatedDuration: {
    type: Number, // en heures
    default: 0
  },
  isPublished: {
    type: Boolean,
    default: false
  },
  enrolledStudents: [{
    type: String // Références vers PostgreSQL (etudiants.id)
  }],
  stats: {
    totalEnrollments: {
      type: Number,
      default: 0
    },
    completionRate: {
      type: Number,
      default: 0,
      min: 0,
      max: 100
    }
  }
}, {
  timestamps: true
});

// Indexes
learningPathSchema.index({ category: 1, level: 1 });
learningPathSchema.index({ isPublished: 1 });

module.exports = mongoose.model('LearningPath', learningPathSchema);

