const postgres = require('../../config/postgres');

class Enrollment {
  // Create an enrollment
  static async create(enrollmentData) {
    const { idEtudiant, idCours } = enrollmentData;
    
    const query = `
      INSERT INTO inscriptions (id_etudiant, id_cours, date_inscription, statut)
      VALUES ($1, $2, CURRENT_TIMESTAMP, 'actif')
      ON CONFLICT (id_etudiant, id_cours) DO NOTHING
      RETURNING *
    `;
    
    const values = [idEtudiant, idCours];
    const result = await postgres.query(query, values);
    return result.rows[0];
  }

  // Find enrollment by student and course
  static async findByStudentAndCourse(idEtudiant, idCours) {
    try {
      // Normaliser les IDs
      const studentId = typeof idEtudiant === 'number' ? idEtudiant : parseInt(idEtudiant) || idEtudiant;
      const courseId = String(idCours).trim();
      
      // Essayer d'abord avec JOIN pour avoir les infos complètes
      let query = `
        SELECT i.*, 
          u.first_name, u.last_name, u.email,
          e.matricule, e.filiere
        FROM inscriptions i
        JOIN etudiants e ON i.id_etudiant = e.id
        JOIN utilisateurs u ON e.id = u.id
        WHERE i.id_etudiant = $1 AND i.id_cours = $2
      `;
      let result = await postgres.query(query, [studentId, courseId]);
      
      // Si pas de résultat, essayer sans JOIN (plus simple, plus robuste)
      if (!result.rows[0]) {
        query = `SELECT * FROM inscriptions WHERE id_etudiant = $1 AND id_cours = $2`;
        result = await postgres.query(query, [studentId, courseId]);
      }
      
      // Si toujours pas de résultat, essayer avec CAST pour être sûr du type
      if (!result.rows[0]) {
        query = `
          SELECT * FROM inscriptions 
          WHERE CAST(id_etudiant AS TEXT) = $1 AND CAST(id_cours AS TEXT) = $2
        `;
        result = await postgres.query(query, [String(studentId), courseId]);
      }
      
      return result.rows[0] || null;
    } catch (error) {
      console.error('Erreur findByStudentAndCourse:', error);
      return null;
    }
  }

  // Get all enrollments for a student
  static async findByStudent(idEtudiant) {
    const query = `
      SELECT i.*
      FROM inscriptions i
      WHERE i.id_etudiant = $1 AND i.statut = 'actif'
      ORDER BY i.date_inscription DESC
    `;
    const result = await postgres.query(query, [idEtudiant]);
    return result.rows;
  }

  // Get all enrollments for a course
  static async findByCourse(idCours) {
    const query = `
      SELECT i.*,
        u.first_name, u.last_name, u.email,
        e.matricule, e.filiere
      FROM inscriptions i
      JOIN etudiants e ON i.id_etudiant = e.id
      JOIN utilisateurs u ON e.id = u.id
      WHERE i.id_cours = $1 AND i.statut = 'actif'
      ORDER BY i.date_inscription DESC
    `;
    const result = await postgres.query(query, [idCours]);
    return result.rows;
  }

  // Update enrollment status
  static async updateStatus(idEtudiant, idCours, statut) {
    const query = `
      UPDATE inscriptions 
      SET statut = $3
      WHERE id_etudiant = $1 AND id_cours = $2
      RETURNING *
    `;
    const result = await postgres.query(query, [idEtudiant, idCours, statut]);
    return result.rows[0];
  }

  // Delete enrollment
  static async delete(idEtudiant, idCours) {
    const query = `
      DELETE FROM inscriptions 
      WHERE id_etudiant = $1 AND id_cours = $2
      RETURNING *
    `;
    const result = await postgres.query(query, [idEtudiant, idCours]);
    return result.rows[0];
  }

  // Count enrollments for a course
  static async countByCourse(idCours) {
    const query = `
      SELECT COUNT(*) as count
      FROM inscriptions
      WHERE id_cours = $1 AND statut = 'actif'
    `;
    const result = await postgres.query(query, [idCours]);
    return parseInt(result.rows[0].count);
  }

  // Count all enrollments
  static async count() {
    const query = 'SELECT COUNT(*) as count FROM inscriptions';
    const result = await postgres.query(query);
    return parseInt(result.rows[0].count);
  }

  // Get all enrollments
  static async findAll() {
    const query = 'SELECT * FROM inscriptions ORDER BY date_inscription DESC';
    const result = await postgres.query(query);
    return result.rows;
  }

  // Count enrollments by courses
  static async countByCourses(courseIds) {
    if (!courseIds || courseIds.length === 0) return 0;
    const query = `
      SELECT COUNT(*) as count
      FROM inscriptions
      WHERE id_cours = ANY($1) AND statut = 'actif'
    `;
    const result = await postgres.query(query, [courseIds]);
    return parseInt(result.rows[0].count);
  }
}

module.exports = Enrollment;

