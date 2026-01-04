const Joi = require('joi');

// Validation schemas for authentication
const authValidators = {
  register: Joi.object({
    email: Joi.string().email().required().messages({
      'string.email': 'Email invalide',
      'any.required': 'Email requis'
    }),
    password: Joi.string().min(6).required().messages({
      'string.min': 'Le mot de passe doit contenir au moins 6 caractères',
      'any.required': 'Mot de passe requis'
    }),
    role: Joi.string().valid('student', 'teacher', 'admin').required(),
    firstName: Joi.string().trim().required(),
    lastName: Joi.string().trim().required(),
    matricule: Joi.when('role', {
      is: 'student',
      then: Joi.string().trim().allow('').optional(), // Optionnel - sera généré automatiquement si non fourni ou vide
      otherwise: Joi.optional()
    }),
    filiere: Joi.when('role', {
      is: 'student',
      then: Joi.string().trim().optional(),
      otherwise: Joi.optional()
    }),
    niveau: Joi.when('role', {
      is: 'student',
      then: Joi.string().trim().optional(),
      otherwise: Joi.optional()
    }),
    specialization: Joi.when('role', {
      is: 'teacher',
      then: Joi.string().trim().optional(),
      otherwise: Joi.optional()
    }),
    bio: Joi.when('role', {
      is: 'teacher',
      then: Joi.string().trim().optional(),
      otherwise: Joi.optional()
    })
  }),

  login: Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().required()
  }),

  changePassword: Joi.object({
    currentPassword: Joi.string().required(),
    newPassword: Joi.string().min(6).required()
  }),

  forgotPassword: Joi.object({
    email: Joi.string().email().required()
  }),

  resetPassword: Joi.object({
    newPassword: Joi.string().min(6).required()
  })
};

// Validation schemas for courses
const courseValidators = {
  create: Joi.object({
    title: Joi.string().trim().max(200).required(),
    description: Joi.string().trim().required(),
    category: Joi.string().trim().required(),
    level: Joi.string().valid('Beginner', 'Intermediate', 'Advanced').required(),
    tags: Joi.array().items(Joi.string().trim()).optional(),
    isPremium: Joi.boolean().optional(),
    price: Joi.number().min(0).optional(),
    maxStudents: Joi.number().min(0).optional(),
    materials: Joi.array().items(Joi.object({
      type: Joi.string().valid('pdf', 'video', 'document', 'link').required(),
      title: Joi.string().trim().required(),
      description: Joi.string().trim().optional(),
      url: Joi.string().uri().required(),
      fileSize: Joi.number().min(0).optional(),
      duration: Joi.number().min(0).optional(),
      order: Joi.number().optional()
    })).optional()
  }),

  update: Joi.object({
    title: Joi.string().trim().max(200).optional(),
    description: Joi.string().trim().optional(),
    category: Joi.string().trim().optional(),
    level: Joi.string().valid('Beginner', 'Intermediate', 'Advanced').optional(),
    tags: Joi.array().items(Joi.string().trim()).optional(),
    isPremium: Joi.boolean().optional(),
    price: Joi.number().min(0).optional(),
    maxStudents: Joi.number().min(0).optional(),
    isPublished: Joi.boolean().optional()
  })
};

// Validation schemas for exams
const examValidators = {
  create: Joi.object({
    courseId: Joi.string().required(),
    title: Joi.string().trim().max(200).required(),
    description: Joi.string().trim().optional(),
    duration: Joi.number().min(1).required(),
    passingScore: Joi.number().min(0).max(100).optional(),
    attemptsAllowed: Joi.number().min(-1).optional(),
    startDate: Joi.date().required(),
    endDate: Joi.date().greater(Joi.ref('startDate')).required(),
    isPublished: Joi.boolean().optional(),
    shuffleQuestions: Joi.boolean().optional(),
    shuffleOptions: Joi.boolean().optional(),
    showResults: Joi.boolean().optional(),
    questions: Joi.array().items(Joi.object({
      type: Joi.string().valid('mcq', 'multiple', 'open', 'true_false').required(),
      question: Joi.string().trim().required(),
      points: Joi.number().min(0).required(),
      order: Joi.number().optional(),
      options: Joi.when('type', {
        is: Joi.string().valid('mcq', 'multiple', 'true_false'),
        then: Joi.array().items(Joi.object({
          text: Joi.string().trim().required(),
          isCorrect: Joi.boolean().optional()
        })).min(2).required(),
        otherwise: Joi.optional()
      }),
      sampleAnswer: Joi.when('type', {
        is: 'open',
        then: Joi.string().trim().optional(),
        otherwise: Joi.optional()
      }),
      keywords: Joi.when('type', {
        is: 'open',
        then: Joi.array().items(Joi.string().trim()).optional(),
        otherwise: Joi.optional()
      }),
      difficulty: Joi.string().valid('easy', 'medium', 'hard').optional(),
      explanation: Joi.string().trim().optional()
    })).min(1).required()
  }),

  submit: Joi.object({
    answers: Joi.array().items(Joi.alternatives().try(
      Joi.string(),
      Joi.number(),
      Joi.boolean(),
      Joi.array()
    )).required()
  })
};

// Validation schemas for grades
const gradeValidators = {
  create: Joi.object({
    idEtudiant: Joi.number().integer().required(),
    idExamen: Joi.string().required(),
    idCours: Joi.string().required(),
    score: Joi.number().min(0).required(),
    maxScore: Joi.number().min(0).optional(),
    dateExamen: Joi.date().optional(),
    commentaire: Joi.string().trim().optional()
  }),

  update: Joi.object({
    score: Joi.number().min(0).optional(),
    maxScore: Joi.number().min(0).optional(),
    commentaire: Joi.string().trim().optional()
  })
};

// Validation schemas for payments
const paymentValidators = {
  create: Joi.object({
    amount: Joi.number().min(0).optional(),
    currency: Joi.string().length(3).optional(),
    paymentMethod: Joi.string().valid('mobile_money', 'card', 'bank_transfer').optional(),
    metadata: Joi.object().optional()
  })
};

// Validation schemas for messages
const messageValidators = {
  createConversation: Joi.object({
    participants: Joi.array().items(Joi.string()).min(1).required(),
    type: Joi.string().valid('direct', 'group').optional(),
    groupName: Joi.when('type', {
      is: 'group',
      then: Joi.string().trim().required(),
      otherwise: Joi.optional()
    }),
    groupAvatar: Joi.string().uri().optional()
  }),

  sendMessage: Joi.object({
    content: Joi.string().trim().optional(),
    type: Joi.string().valid('text', 'file', 'image').optional(),
    attachments: Joi.array().items(Joi.object({
      name: Joi.string().trim().required(),
      url: Joi.string().uri().required(),
      type: Joi.string().required(),
      size: Joi.number().min(0).optional()
    })).optional()
  }).or('content', 'attachments')
};

// Validation schemas for forum
const forumValidators = {
  createPost: Joi.object({
    title: Joi.string().trim().max(200).required(),
    content: Joi.string().trim().required(),
    tags: Joi.array().items(Joi.string().trim()).optional()
  }),

  reply: Joi.object({
    content: Joi.string().trim().required()
  })
};

// Validation schemas for notifications
const notificationValidators = {
  markAsRead: Joi.object({
    isRead: Joi.boolean().optional()
  })
};

module.exports = {
  auth: authValidators,
  course: courseValidators,
  exam: examValidators,
  grade: gradeValidators,
  payment: paymentValidators,
  message: messageValidators,
  forum: forumValidators,
  notification: notificationValidators
};

