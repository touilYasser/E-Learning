const mongoose = require('mongoose');

const lastMessageSchema = new mongoose.Schema({
  content: {
    type: String,
    trim: true
  },
  senderId: {
    type: String // Référence vers PostgreSQL (utilisateurs.id)
  },
  sentAt: {
    type: Date
  }
}, { _id: false });

const conversationSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['direct', 'group'],
    required: true,
    default: 'direct'
  },
  participants: [{
    type: String, // Références vers PostgreSQL (utilisateurs.id)
    required: true
  }],
  groupName: {
    type: String,
    trim: true
  },
  groupAvatar: {
    type: String
  },
  adminId: {
    type: String // Référence vers PostgreSQL (utilisateurs.id)
  },
  lastMessage: {
    type: lastMessageSchema
  }
}, {
  timestamps: true
});

// Indexes
conversationSchema.index({ participants: 1 });
conversationSchema.index({ updatedAt: -1 });
conversationSchema.index({ type: 1 });

// Validation: Direct conversations must have exactly 2 participants
conversationSchema.pre('save', function(next) {
  if (this.type === 'direct' && this.participants.length !== 2) {
    return next(new Error('Direct conversations must have exactly 2 participants'));
  }
  if (this.type === 'group' && this.participants.length < 2) {
    return next(new Error('Group conversations must have at least 2 participants'));
  }
  next();
});

// Update updatedAt when lastMessage changes
conversationSchema.pre('save', function(next) {
  if (this.isModified('lastMessage')) {
    this.updatedAt = new Date();
  }
  next();
});

module.exports = mongoose.model('Conversation', conversationSchema);

