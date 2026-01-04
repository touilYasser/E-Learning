const mongoose = require('mongoose');

const attachmentSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  url: {
    type: String,
    required: true
  },
  type: {
    type: String,
    required: true
  },
  size: {
    type: Number, // in bytes
    min: 0
  }
}, { _id: false });

const readBySchema = new mongoose.Schema({
  userId: {
    type: String, // Référence vers PostgreSQL (utilisateurs.id)
    required: true
  },
  readAt: {
    type: Date,
    default: Date.now
  }
}, { _id: false });

const reactionSchema = new mongoose.Schema({
  userId: {
    type: String, // Référence vers PostgreSQL (utilisateurs.id)
    required: true
  },
  emoji: {
    type: String,
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
}, { _id: false });

const messageSchema = new mongoose.Schema({
  conversationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Conversation',
    required: [true, 'Conversation is required']
  },
  senderId: {
    type: String, // Référence vers PostgreSQL (utilisateurs.id)
    required: [true, 'Sender is required']
  },
  content: {
    type: String,
    trim: true
  },
  type: {
    type: String,
    enum: ['text', 'file', 'image'],
    default: 'text'
  },
  attachments: [attachmentSchema],
  readBy: [readBySchema],
  reactions: [reactionSchema],
  isEdited: {
    type: Boolean,
    default: false
  },
  editedAt: {
    type: Date
  },
  deletedAt: {
    type: Date
  }
}, {
  timestamps: true
});

// Indexes
messageSchema.index({ conversationId: 1, createdAt: -1 });
messageSchema.index({ senderId: 1 });
messageSchema.index({ createdAt: -1 });

// Update editedAt when message is edited
messageSchema.pre('save', function(next) {
  if (this.isModified('content') && !this.isNew && !this.isEdited) {
    this.isEdited = true;
    this.editedAt = new Date();
  }
  next();
});

// Soft delete - set deletedAt instead of removing
messageSchema.methods.softDelete = function() {
  this.deletedAt = new Date();
  return this.save();
};

module.exports = mongoose.model('Message', messageSchema);

