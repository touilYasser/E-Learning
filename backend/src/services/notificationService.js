const Notification = require('../models/Notification');
const { redis } = require('../config/database');

class NotificationService {
  /**
   * Create a notification
   */
  async createNotification(userId, type, title, message, relatedId = null, relatedModel = null, actionUrl = null) {
    const notification = await Notification.create({
      userId: userId.toString(),
      type,
      title,
      message,
      relatedId: relatedId ? relatedId.toString() : null,
      relatedModel,
      actionUrl
    });

    // Invalidate unread count cache
    await redis.del(`notifications:${userId}:unread`);

    // Emit Socket.io event for real-time notification
    try {
      // Get socket handler from app (set in server.js)
      const app = require('../../server');
      const socketHandler = app.get('socketHandler');
      if (socketHandler && socketHandler.io) {
        socketHandler.io.to(`user:${userId}`).emit('notification', {
          id: notification._id,
          type: notification.type,
          title: notification.title,
          message: notification.message,
          createdAt: notification.createdAt,
          actionUrl: notification.actionUrl
        });
      }
    } catch (error) {
      console.warn('Socket.io not available for notification:', error.message);
      // Continue even if Socket.io fails
    }

    return notification;
  }

  /**
   * Create multiple notifications (bulk)
   */
  async createBulkNotifications(notificationsData) {
    const notifications = await Notification.insertMany(notificationsData);

    // Invalidate cache for all affected users
    const userIds = [...new Set(notificationsData.map(n => n.userId))];
    await Promise.all(
      userIds.map(userId => redis.del(`notifications:${userId}:unread`))
    );

    return notifications;
  }

  /**
   * Notify students about new exam
   */
  async notifyNewExam(courseId, examId, examTitle) {
    // Get enrolled students from PostgreSQL
    const Enrollment = require('../models/postgres/Enrollment');
    const enrollments = await Enrollment.findByCourse(courseId);

    const notifications = enrollments.map(enrollment => ({
      userId: enrollment.id_etudiant.toString(),
      type: 'exam',
      title: 'Nouvel examen disponible',
      message: `Un nouvel examen "${examTitle}" est maintenant disponible pour votre cours.`,
      relatedId: examId.toString(),
      relatedModel: 'Exam',
      actionUrl: `/exams/${examId}`
    }));

    if (notifications.length > 0) {
      await this.createBulkNotifications(notifications);
    }
  }

  /**
   * Notify student about grade
   */
  async notifyGrade(studentId, courseId, examId, score, maxScore) {
    await this.createNotification(
      studentId,
      'grade',
      'Nouvelle note disponible',
      `Vous avez obtenu ${score}/${maxScore} pour votre examen.`,
      examId,
      'Exam',
      `/grades/${examId}`
    );
  }

  /**
   * Notify about new message
   */
  async notifyNewMessage(userId, conversationId, senderName) {
    await this.createNotification(
      userId,
      'message',
      'Nouveau message',
      `${senderName} vous a envoyé un message.`,
      conversationId,
      'Message',
      `/messages/${conversationId}`
    );
  }

  /**
   * Notify about forum reply
   */
  async notifyForumReply(userId, postId, replyAuthorName) {
    await this.createNotification(
      userId,
      'forum',
      'Nouvelle réponse au forum',
      `${replyAuthorName} a répondu à votre post.`,
      postId,
      'ForumPost',
      `/forum/posts/${postId}`
    );
  }

  /**
   * Get unread count (cached)
   */
  async getUnreadCount(userId) {
    // Check cache
    try {
      const cached = await redis.get(`notifications:${userId}:unread`);
      if (cached !== null) {
        return parseInt(cached);
      }
    } catch (error) {
      console.error('Redis cache error:', error);
    }

    const count = await Notification.countDocuments({
      userId: userId.toString(),
      isRead: false
    });

    // Cache for 5 minutes
    try {
      await redis.setEx(`notifications:${userId}:unread`, 300, count.toString());
    } catch (error) {
      console.error('Redis cache error:', error);
    }

    return count;
  }

  /**
   * Mark all notifications as read
   */
  async markAllAsRead(userId) {
    const result = await Notification.updateMany(
      {
        userId: userId.toString(),
        isRead: false
      },
      {
        isRead: true,
        readAt: new Date()
      }
    );

    // Invalidate cache
    await redis.del(`notifications:${userId}:unread`);

    return result.modifiedCount;
  }
}

module.exports = new NotificationService();

