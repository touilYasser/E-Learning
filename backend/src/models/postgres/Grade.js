const postgres = require('../../config/postgres');

class Grade {
  // Create a grade
  static async create(gradeData) {
    const { idEtudiant, idExamen, idCours, score, maxScore, pourcentage, dateExamen, commentaire } = gradeData;
    
    const query = `
      INSERT INTO notes (id_etudiant, id_examen, id_cours, score, max_score, pourcentage, date_examen, commentaire)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *
    `;
    
    const values = [idEtudiant, idExamen, idCours, score, maxScore, pourcentage, dateExamen, commentaire];
    const result = await postgres.query(query, values);
    return result.rows[0];
  }

  // Find grade by ID
  static async findById(id) {
    const query = `
      SELECT n.*,
        u.first_name, u.last_name, u.email,
        e.matricule
      FROM notes n
      JOIN etudiants e ON n.id_etudiant = e.id
      JOIN utilisateurs u ON e.id = u.id
      WHERE n.id = $1
    `;
    const result = await postgres.query(query, [id]);
    return result.rows[0] || null;
  }

  // Get all grades for a student
  static async findByStudent(idEtudiant, filters = {}) {
    let query = `
      SELECT n.*
      FROM notes n
      WHERE n.id_etudiant = $1
    `;
    const values = [idEtudiant];
    let paramIndex = 2;

    if (filters.idCours) {
      query += ` AND n.id_cours = $${paramIndex++}`;
      values.push(filters.idCours);
    }

    query += ' ORDER BY n.date_examen DESC';

    if (filters.limit) {
      query += ` LIMIT $${paramIndex++}`;
      values.push(filters.limit);
    }

    const result = await postgres.query(query, values);
    return result.rows;
  }

  // Get grades for a student and course
  static async findByStudentAndCourse(idEtudiant, idCours) {
    const query = `
      SELECT n.*
      FROM notes n
      WHERE n.id_etudiant = $1 AND n.id_cours = $2
      ORDER BY n.date_examen DESC
    `;
    const result = await postgres.query(query, [idEtudiant, idCours]);
    return result.rows;
  }

  // Count grades by courses
  static async countByCourses(courseIds) {
    if (!courseIds || courseIds.length === 0) return 0;
    const query = `
      SELECT COUNT(*) as count
      FROM notes
      WHERE id_cours = ANY($1)
    `;
    const result = await postgres.query(query, [courseIds]);
    return parseInt(result.rows[0].count);
  }

  // Get all grades for an exam
  static async findByExam(idExamen, filters = {}) {
    let query = `
      SELECT n.*,
        u.first_name, u.last_name, u.email,
        e.matricule
      FROM notes n
      JOIN etudiants e ON n.id_etudiant = e.id
      JOIN utilisateurs u ON e.id = u.id
      WHERE n.id_examen = $1
    `;
    const values = [idExamen];
    let paramIndex = 2;

    query += ' ORDER BY n.date_examen DESC, n.score DESC';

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

  // Get all grades for a course
  static async findByCourse(idCours, filters = {}) {
    let query = `
      SELECT n.*,
        u.first_name, u.last_name, u.email,
        e.matricule
      FROM notes n
      JOIN etudiants e ON n.id_etudiant = e.id
      JOIN utilisateurs u ON e.id = u.id
      WHERE n.id_cours = $1
    `;
    const values = [idCours];
    let paramIndex = 2;

    query += ' ORDER BY n.date_examen DESC, n.score DESC';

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

  // Count all grades
  static async count() {
    const query = 'SELECT COUNT(*) as count FROM notes';
    const result = await postgres.query(query);
    return parseInt(result.rows[0].count);
  }

  // Get grades statistics for a course
  static async getCourseStatistics(idCours) {
    const query = `
      SELECT 
        COUNT(*) as total_grades,
        AVG(score) as average_score,
        MAX(score) as highest_score,
        MIN(score) as lowest_score,
        AVG(pourcentage) as average_percentage
      FROM notes
      WHERE id_cours = $1
    `;
    const result = await postgres.query(query, [idCours]);
    return result.rows[0];
  }

  // Update grade
  static async update(id, updateData) {
    const allowedFields = ['score', 'max_score', 'pourcentage', 'commentaire'];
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
    const query = `UPDATE notes SET ${fields.join(', ')} WHERE id = $${paramIndex} RETURNING *`;
    const result = await postgres.query(query, values);
    return result.rows[0];
  }

  // Find grades by student and course
  static async findByStudentAndCourse(idEtudiant, idCours) {
    const query = `
      SELECT n.*
      FROM notes n
      WHERE n.id_etudiant = $1 AND n.id_cours = $2
      ORDER BY n.date_examen DESC
    `;
    const result = await postgres.query(query, [idEtudiant, idCours]);
    return result.rows;
  }

  // Count grades for a student
  static async countByStudent(idEtudiant, idCours = null) {
    let query = 'SELECT COUNT(*) as count FROM notes WHERE id_etudiant = $1';
    const values = [idEtudiant];
    
    if (idCours) {
      query += ' AND id_cours = $2';
      values.push(idCours);
    }
    
    const result = await postgres.query(query, values);
    return parseInt(result.rows[0].count);
  }

  // Get all grades with filters
  static async findAll(filters = {}) {
    let query = `
      SELECT n.*,
        u.first_name, u.last_name, u.email,
        e.matricule
      FROM notes n
      JOIN etudiants e ON n.id_etudiant = e.id
      JOIN utilisateurs u ON e.id = u.id
      WHERE 1=1
    `;
    const values = [];
    let paramIndex = 1;

    if (filters.idCours) {
      query += ` AND n.id_cours = $${paramIndex++}`;
      values.push(filters.idCours);
    }

    if (filters.idEtudiant) {
      query += ` AND n.id_etudiant = $${paramIndex++}`;
      values.push(filters.idEtudiant);
    }

    query += ' ORDER BY n.date_examen DESC';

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

  // Delete grade
  static async delete(id) {
    const query = 'DELETE FROM notes WHERE id = $1 RETURNING *';
    const result = await postgres.query(query, [id]);
    return result.rows[0];
  }
}

module.exports = Grade;

