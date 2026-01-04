const { auth, course, exam, grade, payment, message, forum, notification } = require('../utils/validators');

/**
 * Middleware to validate request data using Joi schemas
 */
const validate = (schema, source = 'body') => {
  return (req, res, next) => {
    const data = source === 'body' ? req.body : 
                 source === 'params' ? req.params : 
                 source === 'query' ? req.query : req.body;

    const { error, value } = schema.validate(data, {
      abortEarly: false,
      stripUnknown: true
    });

    if (error) {
      const errors = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message
      }));

      return res.status(400).json({
        success: false,
        message: 'Erreur de validation',
        errors
      });
    }

    // Replace request data with validated and sanitized data
    if (source === 'body') {
      req.body = value;
    } else if (source === 'params') {
      req.params = value;
    } else if (source === 'query') {
      req.query = value;
    }

    next();
  };
};

// Auth validators
exports.validateRegister = validate(auth.register);
exports.validateLogin = validate(auth.login);
exports.validateChangePassword = validate(auth.changePassword);
exports.validateForgotPassword = validate(auth.forgotPassword);
exports.validateResetPassword = validate(auth.resetPassword);

// Course validators
exports.validateCourseCreate = validate(course.create);
exports.validateCourseUpdate = validate(course.update);

// Exam validators
exports.validateExamCreate = validate(exam.create);
exports.validateExamSubmit = validate(exam.submit);

// Grade validators
exports.validateGradeCreate = validate(grade.create);
exports.validateGradeUpdate = validate(grade.update);

// Payment validators
exports.validatePaymentCreate = validate(payment.create);

// Message validators
exports.validateCreateConversation = validate(message.createConversation);
exports.validateSendMessage = validate(message.sendMessage);

// Forum validators
exports.validateCreatePost = validate(forum.createPost);
exports.validateReply = validate(forum.reply);

// Notification validators
exports.validateMarkAsRead = validate(notification.markAsRead);

// Generic validator
exports.validate = validate;

