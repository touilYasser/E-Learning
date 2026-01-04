const User = require('../models/postgres/User');
const Student = require('../models/postgres/Student');
const Teacher = require('../models/postgres/Teacher');
const { runQuery } = require('../config/neo4j');
const { postgres } = require('../config/database');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');

class AuthService {
  /**
   * Register a new user with role-specific profile creation
   */
  async register(userData) {
    const { email, password, role, firstName, lastName, matricule, filiere, niveau, specialization, bio } = userData;

    // Start PostgreSQL transaction
    const client = await postgres.connect();
    try {
      await client.query('BEGIN');

      // 1. Create user in PostgreSQL
      const newUser = await User.create({ email, password, role, firstName, lastName });

      // 2. Create specific profile (Student/Teacher) if applicable
      if (role === 'student') {
        // Le matricule sera généré automatiquement s'il n'est pas fourni
        const student = await Student.create({ id: newUser.id, matricule, filiere, niveau });
        const finalMatricule = student.matricule;
        
        // 3. Create Neo4j node for student (async, eventual consistency)
        runQuery(`
          CREATE (:Etudiant {id: $id, nom: $lastName, prenom: $firstName, matricule: $matricule})
        `, { id: newUser.id.toString(), lastName, firstName, matricule: finalMatricule }).catch(console.error);
      } else if (role === 'teacher') {
        await Teacher.create({ id: newUser.id, teacherId: `TCH-${newUser.id}`, specialization, bio });
        // 3. Create Neo4j node for teacher (async, eventual consistency)
        runQuery(`
          CREATE (:Enseignant {id: $id, nom: $lastName, prenom: $firstName, specialization: $specialization})
        `, { id: newUser.id.toString(), lastName, firstName, specialization }).catch(console.error);
      }

      await client.query('COMMIT');

      return {
        id: newUser.id,
        email: newUser.email,
        role: newUser.role,
        firstName: newUser.first_name,
        lastName: newUser.last_name,
      };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  /**
   * Authenticate user and generate tokens
   */
  async login(email, password) {
    const user = await User.findByEmail(email, true); // Include password hash

    if (!user || !(await User.comparePassword(password, user.password))) {
      throw new Error('Invalid credentials');
    }

    if (!user.is_active) {
      throw new Error('Account is deactivated');
    }

    // Update last login
    await User.updateLastLogin(user.id);

    // Generate tokens
    const token = this.generateToken(user.id);
    const refreshToken = this.generateRefreshToken(user.id);

    return {
      token,
      refreshToken,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        firstName: user.first_name,
        lastName: user.last_name,
      },
    };
  }

  /**
   * Generate JWT access token
   */
  generateToken(userId) {
    return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRE || '24h',
    });
  }

  /**
   * Generate JWT refresh token
   */
  generateRefreshToken(userId) {
    return jwt.sign({ id: userId }, process.env.JWT_REFRESH_SECRET, {
      expiresIn: process.env.JWT_REFRESH_EXPIRE || '7d',
    });
  }

  /**
   * Verify and refresh access token
   */
  async refreshToken(refreshToken) {
    try {
      const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
      const user = await User.findById(decoded.id);

      if (!user || !user.is_active) {
        throw new Error('Invalid refresh token or user deactivated');
      }

      return this.generateToken(user.id);
    } catch (error) {
      throw new Error('Invalid or expired refresh token');
    }
  }

  /**
   * Change user password
   */
  async changePassword(userId, currentPassword, newPassword) {
    const user = await User.findById(userId, true); // Get user with password hash

    if (!user || !(await User.comparePassword(currentPassword, user.password))) {
      throw new Error('Incorrect current password');
    }

    await User.updatePassword(userId, newPassword);
  }

  /**
   * Generate password reset token
   */
  generateResetToken(userId) {
    return jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn: '1h' });
  }

  /**
   * Reset password using token
   */
  async resetPassword(token, newPassword) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      await User.updatePassword(decoded.id, newPassword);
    } catch (error) {
      throw new Error('Invalid or expired token');
    }
  }
}

module.exports = new AuthService();

