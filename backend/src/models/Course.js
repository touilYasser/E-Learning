const mongoose = require('mongoose');

const materialSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['pdf', 'video', 'document', 'link'],
    required: true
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
  url: {
    type: String,
    required: true
  },
  fileSize: {
    type: Number, // in bytes
    min: 0
  },
  duration: {
    type: Number, // in seconds (for videos)
    min: 0
  },
  order: {
    type: Number,
    default: 0
  },
  uploadedAt: {
    type: Date,
    default: Date.now
  }
});

const courseSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Course title is required'],
    trim: true,
    maxlength: [200, 'Title cannot exceed 200 characters']
  },
  slug: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    index: true
  },
  description: {
    type: String,
    required: [true, 'Course description is required'],
    trim: true
  },
  thumbnail: {
    type: String, // URL de l'image de couverture
    default: null
  },
  imageUrl: {
    type: String, // URL alternative pour l'image
    default: null
  },
  teacherId: {
    type: String, // Référence vers PostgreSQL (enseignants.id)
    required: [true, 'Teacher is required']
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
  tags: [{
    type: String,
    trim: true
  }],
  isPremium: {
    type: Boolean,
    default: false
  },
  price: {
    type: Number,
    default: 0,
    min: 0
  },
  materials: [materialSchema],
  enrolledStudents: [{
    type: String // Références vers PostgreSQL (etudiants.id)
  }],
  maxStudents: {
    type: Number,
    default: 0, // 0 means unlimited
    min: 0
  },
  duration: {
    type: Number, // Durée du cours en heures
    min: 0,
    default: 0
  },
  stats: {
    totalEnrollments: {
      type: Number,
      default: 0,
      min: 0
    },
    nbValidations: {
      type: Number,
      default: 0,
      min: 0
    },
    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5
    },
    totalRatings: {
      type: Number,
      default: 0,
      min: 0
    },
    tauxReussite: {
      type: Number,
      default: 0,
      min: 0,
      max: 100
    },
    dernieresNotes: [{
      type: Number,
      min: 0,
      max: 20
    }]
  },
  isPublished: {
    type: Boolean,
    default: false
  },
  publishedAt: {
    type: Date
  }
}, {
  timestamps: true
});

// Indexes (slug index is already defined in schema with unique: true)
courseSchema.index({ teacherId: 1 });
courseSchema.index({ category: 1, level: 1 });
courseSchema.index({ isPremium: 1 });
courseSchema.index({ isPublished: 1 });

// Generate slug from title before validation
courseSchema.pre('validate', function(next) {
  if ((this.isModified('title') || this.isNew) && !this.slug) {
    this.slug = this.title
      .toLowerCase()
      .replace(/[àáâãäå]/g, 'a')
      .replace(/[èéêë]/g, 'e')
      .replace(/[ìíîï]/g, 'i')
      .replace(/[òóôõö]/g, 'o')
      .replace(/[ùúûü]/g, 'u')
      .replace(/[ç]/g, 'c')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  }
  next();
});

// Set publishedAt when course is published
courseSchema.pre('save', function(next) {
  if (this.isModified('isPublished') && this.isPublished && !this.publishedAt) {
    this.publishedAt = new Date();
  }
  next();
});

module.exports = mongoose.model('Course', courseSchema);

