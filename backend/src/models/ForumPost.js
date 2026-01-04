const mongoose = require('mongoose');

const replySchema = new mongoose.Schema({
  authorId: {
    type: String, // Référence vers PostgreSQL (utilisateurs.id)
    required: true
  },
  content: {
    type: String,
    required: [true, 'Reply content is required'],
    trim: true
  },
  likes: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  isAccepted: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true,
  _id: true
});

const forumPostSchema = new mongoose.Schema({
  courseId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Course',
    required: [true, 'Course is required']
  },
  authorId: {
    type: String, // Référence vers PostgreSQL (utilisateurs.id)
    required: [true, 'Author is required']
  },
  title: {
    type: String,
    required: [true, 'Post title is required'],
    trim: true,
    maxlength: [200, 'Title cannot exceed 200 characters']
  },
  content: {
    type: String,
    required: [true, 'Post content is required'],
    trim: true
  },
  tags: [{
    type: String,
    trim: true
  }],
  views: {
    type: Number,
    default: 0,
    min: 0
  },
  likes: [{
    type: String // Références vers PostgreSQL (utilisateurs.id)
  }],
  isPinned: {
    type: Boolean,
    default: false
  },
  isClosed: {
    type: Boolean,
    default: false
  },
  replies: [replySchema]
}, {
  timestamps: true
});

// Indexes
forumPostSchema.index({ courseId: 1, createdAt: -1 });
forumPostSchema.index({ authorId: 1 });
forumPostSchema.index({ tags: 1 });
forumPostSchema.index({ isPinned: -1, createdAt: -1 });

// Virtual for reply count
forumPostSchema.virtual('replyCount').get(function() {
  return this.replies ? this.replies.length : 0;
});

// Virtual for like count
forumPostSchema.virtual('likeCount').get(function() {
  return this.likes ? this.likes.length : 0;
});

// Ensure virtuals are included in JSON output
forumPostSchema.set('toJSON', {
  virtuals: true
});

// Increment views
forumPostSchema.methods.incrementViews = function() {
  this.views += 1;
  return this.save();
};

// Toggle like
forumPostSchema.methods.toggleLike = function(userId) {
  const index = this.likes.indexOf(userId);
  if (index > -1) {
    this.likes.splice(index, 1);
  } else {
    this.likes.push(userId);
  }
  return this.save();
};

module.exports = mongoose.model('ForumPost', forumPostSchema);

