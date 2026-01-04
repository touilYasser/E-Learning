const postgres = require('../../config/postgres');
const bcrypt = require('bcrypt');

class User {
  // Create a new user
  static async create(userData) {
    const { email, password, role, firstName, lastName, avatarUrl, phone, bio } = userData;
    
    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);
    
    const query = `
      INSERT INTO utilisateurs (email, password, role, first_name, last_name, avatar_url, phone, bio)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING id, email, role, first_name, last_name, avatar_url, phone, bio, is_active, created_at
    `;
    
    const values = [email, hashedPassword, role, firstName, lastName, avatarUrl, phone, bio];
    const result = await postgres.query(query, values);
    return result.rows[0];
  }

  // Find user by ID
  static async findById(id, includePassword = false) {
    const selectFields = includePassword 
      ? '*' 
      : 'id, email, role, first_name, last_name, avatar_url, phone, bio, is_active, last_login, created_at, updated_at';
    
    const query = `SELECT ${selectFields} FROM utilisateurs WHERE id = $1`;
    const result = await postgres.query(query, [id]);
    return result.rows[0] || null;
  }

  // Find user by email
  static async findByEmail(email, includePassword = false) {
    const selectFields = includePassword 
      ? '*' 
      : 'id, email, role, first_name, last_name, avatar_url, phone, bio, is_active, last_login, created_at, updated_at';
    
    const query = `SELECT ${selectFields} FROM utilisateurs WHERE email = $1`;
    const result = await postgres.query(query, [email]);
    return result.rows[0] || null;
  }

  // Update user
  static async update(id, updateData) {
    const allowedFields = ['first_name', 'last_name', 'avatar_url', 'phone', 'bio', 'is_active'];
    const fields = [];
    const values = [];
    let paramIndex = 1;

    Object.keys(updateData).forEach(key => {
      if (allowedFields.includes(key)) {
        fields.push(`${key} = $${paramIndex++}`);
        values.push(updateData[key]);
      }
    });

    if (fields.length === 0) {
      throw new Error('No valid fields to update');
    }

    values.push(id);
    const query = `UPDATE utilisateurs SET ${fields.join(', ')} WHERE id = $${paramIndex} RETURNING *`;
    const result = await postgres.query(query, values);
    return result.rows[0];
  }

  // Update password
  static async updatePassword(id, newPassword) {
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    const query = 'UPDATE utilisateurs SET password = $1 WHERE id = $2 RETURNING id';
    const result = await postgres.query(query, [hashedPassword, id]);
    return result.rows[0];
  }

  // Update last login
  static async updateLastLogin(id) {
    const query = 'UPDATE utilisateurs SET last_login = CURRENT_TIMESTAMP WHERE id = $1';
    await postgres.query(query, [id]);
  }

  // Compare password
  static async comparePassword(plainPassword, hashedPassword) {
    return await bcrypt.compare(plainPassword, hashedPassword);
  }

  // Get all users with filters
  static async findAll(filters = {}) {
    let query = 'SELECT id, email, role, first_name, last_name, avatar_url, phone, is_active, created_at FROM utilisateurs WHERE 1=1';
    const values = [];
    let paramIndex = 1;

    if (filters.role) {
      query += ` AND role = $${paramIndex++}`;
      values.push(filters.role);
    }

    if (filters.isActive !== undefined) {
      query += ` AND is_active = $${paramIndex++}`;
      values.push(filters.isActive);
    }

    query += ' ORDER BY created_at DESC';
    
    if (filters.limit) {
      query += ` LIMIT $${paramIndex++}`;
      values.push(filters.limit);
    }

    if (filters.offset) {
      query += ` OFFSET $${paramIndex++}`;
      values.push(filters.offset);
    }

    const result = await postgres.query(query, values);
    return result.rows;
  }

  // Delete user
  static async delete(id) {
    const query = 'DELETE FROM utilisateurs WHERE id = $1 RETURNING id';
    const result = await postgres.query(query, [id]);
    return result.rows[0];
  }

  // Set reset password token
  static async setResetPasswordToken(id, token, expireDate) {
    const query = `
      UPDATE utilisateurs 
      SET reset_password_token = $1, reset_password_expire = $2 
      WHERE id = $3 
      RETURNING id
    `;
    const result = await postgres.query(query, [token, expireDate, id]);
    return result.rows[0];
  }

  // Find user by reset token
  static async findByResetToken(token) {
    const query = `
      SELECT * FROM utilisateurs 
      WHERE reset_password_token = $1 
      AND reset_password_expire > CURRENT_TIMESTAMP
    `;
    const result = await postgres.query(query, [token]);
    return result.rows[0] || null;
  }

  // Clear reset password token
  static async clearResetPasswordToken(id) {
    const query = `
      UPDATE utilisateurs 
      SET reset_password_token = NULL, reset_password_expire = NULL 
      WHERE id = $1
    `;
    await postgres.query(query, [id]);
  }

  // Count all users
  static async count() {
    const query = 'SELECT COUNT(*) as count FROM utilisateurs';
    const result = await postgres.query(query);
    return parseInt(result.rows[0].count);
  }

  // Count users by role
  static async countByRole(role) {
    const query = 'SELECT COUNT(*) as count FROM utilisateurs WHERE role = $1';
    const result = await postgres.query(query, [role]);
    return parseInt(result.rows[0].count);
  }
}

module.exports = User;

