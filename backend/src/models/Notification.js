const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  userId: {
    type: String, // Référence vers PostgreSQL (utilisateurs.id)
    required: [true, 'User is required']
  },
  type: {
    type: String,
    enum: ['exam', 'grade', 'message', 'course', 'payment', 'forum', 'system'],
    required: [true, 'Notification type is required']
  },
  title: {
    type: String,
    required: [true, 'Title is required'],
    trim: true,
    maxlength: [200, 'Title cannot exceed 200 characters']
  },
  message: {
    type: String,
    required: [true, 'Message is required'],
    trim: true
  },
  relatedId: {
    type: String // ID de l'entité concernée (peut être MongoDB ObjectId ou PostgreSQL id)
  },
  relatedModel: {
    type: String,
    enum: ['Exam', 'Course', 'Message', 'Payment', 'ForumPost', 'Grade', 'User', null]
  },
  isRead: {
    type: Boolean,
    default: false
  },
  readAt: {
    type: Date
  },
  actionUrl: {
    type: String,
    trim: true
  }
}, {
  timestamps: true
});

// Indexes
notificationSchema.index({ userId: 1, isRead: 1, createdAt: -1 });
notificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 2592000 }); // TTL: 30 days
notificationSchema.index({ type: 1 });

// Set readAt when notification is marked as read
notificationSchema.pre('save', function(next) {
  if (this.isModified('isRead') && this.isRead && !this.readAt) {
    this.readAt = new Date();
  }
  next();
});

// Method to mark as read
notificationSchema.methods.markAsRead = function() {
  this.isRead = true;
  this.readAt = new Date();
  return this.save();
};

module.exports = mongoose.model('Notification', notificationSchema);

