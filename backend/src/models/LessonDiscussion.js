const mongoose = require('mongoose');

const replySchema = new mongoose.Schema({
  authorId: {
    type: String, // Référence vers PostgreSQL (utilisateurs.id)
    required: true
  },
  content: {
    type: String,
    required: true,
    trim: true
  },
  isBestAnswer: {
    type: Boolean,
    default: false
  },
  upvotes: [{
    userId: String,
    votedAt: {
      type: Date,
      default: Date.now
    }
  }],
  downvotes: [{
    userId: String,
    votedAt: {
      type: Date,
      default: Date.now
    }
  }]
}, {
  timestamps: true
});

const discussionSchema = new mongoose.Schema({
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
  authorId: {
    type: String, // Référence vers PostgreSQL (utilisateurs.id)
    required: true,
    index: true
  },
  title: {
    type: String,
    required: true,
    trim: true
  },
  content: {
    type: String,
    required: true,
    trim: true
  },
  type: {
    type: String,
    enum: ['question', 'discussion', 'announcement'],
    default: 'question'
  },
  isPinned: {
    type: Boolean,
    default: false
  },
  isResolved: {
    type: Boolean,
    default: false
  },
  replies: [replySchema],
  upvotes: [{
    userId: String,
    votedAt: {
      type: Date,
      default: Date.now
    }
  }],
  views: {
    type: Number,
    default: 0
  },
  tags: [{
    type: String,
    trim: true
  }]
}, {
  timestamps: true
});

// Indexes
discussionSchema.index({ courseId: 1, lessonId: 1 });
discussionSchema.index({ courseId: 1, moduleId: 1 });
discussionSchema.index({ authorId: 1 });
discussionSchema.index({ isPinned: 1, createdAt: -1 });

module.exports = mongoose.model('LessonDiscussion', discussionSchema);

