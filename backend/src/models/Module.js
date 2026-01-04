const mongoose = require('mongoose');

const lessonSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    trim: true
  },
  type: {
    type: String,
    enum: ['video', 'reading', 'quiz', 'assignment', 'discussion'],
    required: true,
    default: 'video'
  },
  content: {
    // Pour les vidéos
    videoUrl: String,
    videoDuration: Number, // en secondes
    subtitles: [{
      language: String,
      url: String
    }],
    // Pour les lectures
    readingContent: String,
    readingUrl: String,
    // Pour les quiz
    quizId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Quiz'
    },
    // Pour les assignments
    assignmentInstructions: String,
    assignmentFiles: [{
      name: String,
      url: String
    }]
  },
  order: {
    type: Number,
    required: true,
    default: 0
  },
  isLocked: {
    type: Boolean,
    default: false
  },
  unlockCondition: {
    type: String,
    enum: ['previous_completed', 'quiz_passed', 'manual'],
    default: 'previous_completed'
  },
  estimatedTime: {
    type: Number, // en minutes
    default: 0
  },
  resources: [{
    type: {
      type: String,
      enum: ['pdf', 'link', 'file']
    },
    title: String,
    url: String
  }]
}, {
  timestamps: true
});

const moduleSchema = new mongoose.Schema({
  courseId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Course',
    required: true,
    index: true
  },
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    trim: true
  },
  order: {
    type: Number,
    required: true,
    default: 0
  },
  lessons: [lessonSchema],
  isPublished: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Indexes
moduleSchema.index({ courseId: 1, order: 1 });

module.exports = mongoose.model('Module', moduleSchema);

