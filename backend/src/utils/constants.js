/**
 * Application constants
 */

// User roles
exports.USER_ROLES = {
  STUDENT: 'student',
  TEACHER: 'teacher',
  ADMIN: 'admin'
};

// Course levels
exports.COURSE_LEVELS = {
  BEGINNER: 'Beginner',
  INTERMEDIATE: 'Intermediate',
  ADVANCED: 'Advanced'
};

// Exam question types
exports.QUESTION_TYPES = {
  MCQ: 'mcq', // Multiple Choice Question (single answer)
  MULTIPLE: 'multiple', // Multiple Choice (multiple answers)
  OPEN: 'open', // Open-ended question
  TRUE_FALSE: 'true_false' // True/False question
};

// Material types
exports.MATERIAL_TYPES = {
  PDF: 'pdf',
  VIDEO: 'video',
  DOCUMENT: 'document',
  LINK: 'link'
};

// Message types
exports.MESSAGE_TYPES = {
  TEXT: 'text',
  FILE: 'file',
  IMAGE: 'image'
};

// Conversation types
exports.CONVERSATION_TYPES = {
  DIRECT: 'direct',
  GROUP: 'group'
};

// Notification types
exports.NOTIFICATION_TYPES = {
  EXAM: 'exam',
  GRADE: 'grade',
  MESSAGE: 'message',
  COURSE: 'course',
  PAYMENT: 'payment',
  FORUM: 'forum',
  SYSTEM: 'system'
};

// Payment status
exports.PAYMENT_STATUS = {
  PENDING: 'pending',
  COMPLETED: 'completed',
  FAILED: 'failed',
  REFUNDED: 'refunded'
};

// Enrollment status
exports.ENROLLMENT_STATUS = {
  ACTIVE: 'active',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
  SUSPENDED: 'suspended'
};

// Exam difficulty levels
exports.DIFFICULTY_LEVELS = {
  EASY: 'easy',
  MEDIUM: 'medium',
  HARD: 'hard'
};

// HTTP Status Codes
exports.HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  NO_CONTENT: 204,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNPROCESSABLE_ENTITY: 422,
  INTERNAL_SERVER_ERROR: 500
};

// Cache TTL (Time To Live) in seconds
exports.CACHE_TTL = {
  SHORT: 300, // 5 minutes
  MEDIUM: 1800, // 30 minutes
  LONG: 3600, // 1 hour
  VERY_LONG: 86400 // 24 hours
};

// File upload limits
exports.FILE_LIMITS = {
  MAX_SIZE: 50 * 1024 * 1024, // 50MB
  MAX_FILES: 5,
  ALLOWED_IMAGE_TYPES: ['image/jpeg', 'image/png', 'image/gif'],
  ALLOWED_DOCUMENT_TYPES: ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  ALLOWED_VIDEO_TYPES: ['video/mp4', 'video/quicktime', 'video/x-msvideo']
};

// Pagination defaults
exports.PAGINATION = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  MAX_LIMIT: 100
};

// JWT token expiration
exports.JWT_EXPIRATION = {
  ACCESS_TOKEN: '24h',
  REFRESH_TOKEN: '7d',
  RESET_TOKEN: '1h'
};

// Rate limiting
exports.RATE_LIMIT = {
  WINDOW_MS: 15 * 60 * 1000, // 15 minutes
  MAX_REQUESTS: 100
};

// Grade letter mapping
exports.GRADE_LETTERS = {
  A: { min: 90, max: 100, gpa: 4.0 },
  B: { min: 80, max: 89, gpa: 3.0 },
  C: { min: 70, max: 79, gpa: 2.0 },
  D: { min: 60, max: 69, gpa: 1.0 },
  F: { min: 0, max: 59, gpa: 0.0 }
};

