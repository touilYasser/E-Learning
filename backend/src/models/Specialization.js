const mongoose = require('mongoose');

const specializationSchema = new mongoose.Schema({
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
  capstoneProject: {
    title: String,
    description: String,
    requirements: String
  },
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
  price: {
    type: Number,
    default: 0,
    min: 0
  },
  isPremium: {
    type: Boolean,
    default: false
  },
  estimatedDuration: {
    type: Number, // en mois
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
    },
    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5
    }
  }
}, {
  timestamps: true
});

// Indexes
specializationSchema.index({ category: 1, level: 1 });
specializationSchema.index({ isPublished: 1 });

module.exports = mongoose.model('Specialization', specializationSchema);

