const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const User = require('../models/postgres/User');

/**
 * Socket.io Handler for real-time communication
 */
class SocketHandler {
  constructor(server) {
    this.io = new Server(server, {
      cors: {
        origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
        credentials: true
      }
    });
    
    this.connectedUsers = new Map(); // userId -> socketId
    this.userSockets = new Map();     // socketId -> userId
    
    this.setupMiddleware();
    this.setupEventHandlers();
  }

  /**
   * Setup authentication middleware
   */
  setupMiddleware() {
    this.io.use(async (socket, next) => {
      try {
        const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.split(' ')[1];
        
        if (!token) {
          return next(new Error('Authentication error: No token provided'));
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded.id);
        
        if (!user || !user.is_active) {
          return next(new Error('Authentication error: Invalid user'));
        }

        socket.userId = user.id.toString();
        socket.userRole = user.role;
        next();
      } catch (error) {
        next(new Error('Authentication error: Invalid token'));
      }
    });
  }

  /**
   * Setup event handlers
   */
  setupEventHandlers() {
    this.io.on('connection', (socket) => {
      const userId = socket.userId;
      const socketId = socket.id;

      console.log(`✅ User ${userId} connected (socket: ${socketId})`);

      // Store connection
      this.connectedUsers.set(userId, socketId);
      this.userSockets.set(socketId, userId);

      // Join user's personal room
      socket.join(`user:${userId}`);

      // Join role-based rooms
      socket.join(`role:${socket.userRole}`);

      // Handle join course room
      socket.on('join:course', (courseId) => {
        socket.join(`course:${courseId}`);
        console.log(`User ${userId} joined course ${courseId}`);
      });

      // Handle leave course room
      socket.on('leave:course', (courseId) => {
        socket.leave(`course:${courseId}`);
        console.log(`User ${userId} left course ${courseId}`);
      });

      // Handle join conversation
      socket.on('join:conversation', (conversationId) => {
        socket.join(`conversation:${conversationId}`);
        console.log(`User ${userId} joined conversation ${conversationId}`);
      });

      // Handle leave conversation
      socket.on('leave:conversation', (conversationId) => {
        socket.leave(`conversation:${conversationId}`);
        console.log(`User ${userId} left conversation ${conversationId}`);
      });

      // Handle typing indicator
      socket.on('typing:start', (data) => {
        const { conversationId } = data;
        socket.to(`conversation:${conversationId}`).emit('typing:start', {
          userId,
          conversationId
        });
      });

      socket.on('typing:stop', (data) => {
        const { conversationId } = data;
        socket.to(`conversation:${conversationId}`).emit('typing:stop', {
          userId,
          conversationId
        });
      });

      // Handle disconnect
      socket.on('disconnect', () => {
        console.log(`👋 User ${userId} disconnected (socket: ${socketId})`);
        this.connectedUsers.delete(userId);
        this.userSockets.delete(socketId);
      });
    });
  }

  /**
   * Emit notification to user
   */
  emitToUser(userId, event, data) {
    const socketId = this.connectedUsers.get(userId.toString());
    if (socketId) {
      this.io.to(socketId).emit(event, data);
      return true;
    }
    return false;
  }

  /**
   * Emit to all users in a course
   */
  emitToCourse(courseId, event, data) {
    this.io.to(`course:${courseId}`).emit(event, data);
  }

  /**
   * Emit to all users in a conversation
   */
  emitToConversation(conversationId, event, data) {
    this.io.to(`conversation:${conversationId}`).emit(event, data);
  }

  /**
   * Emit to all users with a role
   */
  emitToRole(role, event, data) {
    this.io.to(`role:${role}`).emit(event, data);
  }

  /**
   * Broadcast to all connected users
   */
  broadcast(event, data) {
    this.io.emit(event, data);
  }

  /**
   * Get IO instance
   */
  getIO() {
    return this.io;
  }
}

module.exports = SocketHandler;

