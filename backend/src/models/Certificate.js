const mongoose = require('mongoose');

const certificateSchema = new mongoose.Schema({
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
  certificateNumber: {
    type: String,
    required: false, // Sera généré automatiquement par le pre('save') hook
    unique: true,
    index: true
  },
  issuedAt: {
    type: Date,
    default: Date.now
  },
  completionDate: {
    type: Date,
    required: true
  },
  finalScore: {
    type: Number,
    min: 0,
    max: 100
  },
  verificationUrl: {
    type: String,
    required: false // Sera généré automatiquement par le pre('save') hook
  },
  pdfUrl: {
    type: String
  }
}, {
  timestamps: true
});

// Indexes
certificateSchema.index({ studentId: 1, courseId: 1 }, { unique: true });

// Générer un numéro de certificat unique
certificateSchema.pre('save', async function(next) {
  // Générer certificateNumber et verificationUrl si ils n'existent pas
  if (!this.certificateNumber || !this.isNew) {
    try {
      const count = await mongoose.model('Certificate').countDocuments();
      this.certificateNumber = `CP-${Date.now()}-${count + 1}`;
      this.verificationUrl = `/certificates/verify/${this.certificateNumber}`;
      console.log('✅ [Certificate Model] certificateNumber et verificationUrl générés:', {
        certificateNumber: this.certificateNumber,
        verificationUrl: this.verificationUrl
      });
    } catch (error) {
      console.error('❌ [Certificate Model] Erreur génération certificateNumber:', error);
      // Générer un numéro de secours si la requête échoue
      this.certificateNumber = `CP-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      this.verificationUrl = `/certificates/verify/${this.certificateNumber}`;
    }
  }
  next();
});

module.exports = mongoose.model('Certificate', certificateSchema);

