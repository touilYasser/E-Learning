// Export all MongoDB models
const Course = require('./Course');
const Exam = require('./Exam');
const Submission = require('./Submission');
const Conversation = require('./Conversation');
const Message = require('./Message');
const ForumPost = require('./ForumPost');
const Notification = require('./Notification');
const Module = require('./Module');
const Quiz = require('./Quiz');
const Certificate = require('./Certificate');
const Note = require('./Note');
const LearningPath = require('./LearningPath');
const Specialization = require('./Specialization');
const LessonProgress = require('./LessonProgress');
const LessonDiscussion = require('./LessonDiscussion');

// Export PostgreSQL models
const User = require('./postgres/User');
const Student = require('./postgres/Student');
const Teacher = require('./postgres/Teacher');
const Enrollment = require('./postgres/Enrollment');
const Grade = require('./postgres/Grade');
const Payment = require('./postgres/Payment');

module.exports = {
  // MongoDB Models
  Course,
  Exam,
  Submission,
  Conversation,
  Message,
  ForumPost,
  Notification,
  Module,
  Quiz,
  Certificate,
  Note,
  LearningPath,
  Specialization,
  LessonProgress,
  LessonDiscussion,
  // PostgreSQL Models
  User,
  Student,
  Teacher,
  Enrollment,
  Grade,
  Payment
};

