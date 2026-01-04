const postgres = require('../../config/postgres');

class Teacher {
  // Create a teacher
  static async create(teacherData) {
    const { id, teacherId, specialization, bio } = teacherData;
    
    const query = `
      INSERT INTO enseignants (id, teacher_id, specialization, bio)
      VALUES ($1, $2, $3, $4)
      RETURNING *
    `;
    
    const values = [id, teacherId, specialization, bio];
    const result = await postgres.query(query, values);
    return result.rows[0];
  }

  // Find teacher by ID
  static async findById(id) {
    const query = `
      SELECT 
        u.id, u.email, u.first_name, u.last_name, u.avatar_url, u.phone, u.bio,
        e.teacher_id, e.specialization
      FROM utilisateurs u
      JOIN enseignants e ON u.id = e.id
      WHERE u.id = $1
    `;
    const result = await postgres.query(query, [id]);
    return result.rows[0] || null;
  }

  // Find teacher by teacher_id
  static async findByTeacherId(teacherId) {
    const query = `
      SELECT 
        u.id, u.email, u.first_name, u.last_name, u.avatar_url, u.phone, u.bio,
        e.teacher_id, e.specialization
      FROM utilisateurs u
      JOIN enseignants e ON u.id = e.id
      WHERE e.teacher_id = $1
    `;
    const result = await postgres.query(query, [teacherId]);
    return result.rows[0] || null;
  }

  // Update teacher
  static async update(id, updateData) {
    const allowedFields = ['specialization', 'bio'];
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
    const query = `UPDATE enseignants SET ${fields.join(', ')} WHERE id = $${paramIndex} RETURNING *`;
    const result = await postgres.query(query, values);
    return result.rows[0];
  }

  // Get all teachers
  static async findAll() {
    const query = `
      SELECT 
        u.id, u.email, u.first_name, u.last_name, u.avatar_url,
        e.teacher_id, e.specialization
      FROM utilisateurs u
      JOIN enseignants e ON u.id = e.id
      WHERE u.role = 'teacher' AND u.is_active = true
      ORDER BY u.created_at DESC
    `;
    const result = await postgres.query(query);
    return result.rows;
  }
}

module.exports = Teacher;

