const mongoose = require('mongoose');

const noteSchema = new mongoose.Schema({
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
    index: true
  },
  lessonId: {
    type: String, // ID de la leçon dans le module
    index: true
  },
  content: {
    type: String,
    required: true,
    trim: true
  },
  timestamp: {
    type: Number, // Pour les vidéos : timestamp en secondes
    default: 0
  },
  isBookmark: {
    type: Boolean,
    default: false
  },
  tags: [{
    type: String,
    trim: true
  }]
}, {
  timestamps: true
});

// Indexes
noteSchema.index({ studentId: 1, courseId: 1 });
noteSchema.index({ studentId: 1, lessonId: 1 });

module.exports = mongoose.model('Note', noteSchema);

