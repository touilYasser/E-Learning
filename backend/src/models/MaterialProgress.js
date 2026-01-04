const mongoose = require('mongoose');

const materialProgressSchema = new mongoose.Schema({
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
  materialId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    index: true
  },
  status: {
    type: String,
    enum: ['not_started', 'in_progress', 'completed'],
    default: 'not_started'
  },
  watchedDuration: {
    type: Number, // en secondes
    default: 0
  },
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

// Index unique pour éviter les doublons
materialProgressSchema.index({ studentId: 1, courseId: 1, materialId: 1 }, { unique: true });
materialProgressSchema.index({ studentId: 1, courseId: 1 });

module.exports = mongoose.model('MaterialProgress', materialProgressSchema);

