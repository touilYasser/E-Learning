const postgres = require('../../config/postgres');

class Student {
  // Generate a unique matricule automatically
  static async generateMatricule() {
    const year = new Date().getFullYear();
    const yearSuffix = year.toString().slice(-2); // Derniers 2 chiffres de l'année
    
    // Trouver le dernier matricule de l'année
    const lastMatriculeQuery = `
      SELECT matricule 
      FROM etudiants 
      WHERE matricule LIKE $1
      ORDER BY matricule DESC 
      LIMIT 1
    `;
    const pattern = `ETU-${yearSuffix}-%`;
    const lastResult = await postgres.query(lastMatriculeQuery, [pattern]);
    
    let sequence = 1;
    if (lastResult.rows.length > 0) {
      const lastMatricule = lastResult.rows[0].matricule;
      // Extraire le numéro séquentiel (ex: ETU-24-0123 -> 123)
      const match = lastMatricule.match(/ETU-\d{2}-(\d+)/);
      if (match) {
        sequence = parseInt(match[1], 10) + 1;
      }
    }
    
    // Formater le matricule: ETU-YY-NNNN (ex: ETU-24-0001)
    const matricule = `ETU-${yearSuffix}-${sequence.toString().padStart(4, '0')}`;
    
    // Vérifier l'unicité (au cas où)
    const existing = await this.findByMatricule(matricule);
    if (existing) {
      // Si le matricule existe déjà, incrémenter
      sequence++;
      return `ETU-${yearSuffix}-${sequence.toString().padStart(4, '0')}`;
    }
    
    return matricule;
  }

  // Create a student
  static async create(studentData) {
    const { id, matricule, filiere, niveau } = studentData;
    
    // Générer le matricule automatiquement s'il n'est pas fourni
    let finalMatricule = matricule;
    if (!finalMatricule) {
      finalMatricule = await this.generateMatricule();
    }
    
    const query = `
      INSERT INTO etudiants (id, matricule, filiere, niveau)
      VALUES ($1, $2, $3, $4)
      RETURNING *
    `;
    
    const values = [id, finalMatricule, filiere, niveau];
    const result = await postgres.query(query, values);
    return result.rows[0];
  }

  // Find student by ID
  static async findById(id) {
    const query = `
      SELECT 
        u.id, u.email, u.first_name, u.last_name, u.avatar_url, u.phone, u.bio,
        e.matricule, e.filiere, e.niveau, e.date_inscription
      FROM utilisateurs u
      JOIN etudiants e ON u.id = e.id
      WHERE u.id = $1
    `;
    const result = await postgres.query(query, [id]);
    return result.rows[0] || null;
  }

  // Find student by matricule
  static async findByMatricule(matricule) {
    const query = `
      SELECT 
        u.id, u.email, u.first_name, u.last_name, u.avatar_url, u.phone, u.bio,
        e.matricule, e.filiere, e.niveau, e.date_inscription
      FROM utilisateurs u
      JOIN etudiants e ON u.id = e.id
      WHERE e.matricule = $1
    `;
    const result = await postgres.query(query, [matricule]);
    return result.rows[0] || null;
  }

  // Update student
  static async update(id, updateData) {
    const allowedFields = ['filiere', 'niveau'];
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
    const query = `UPDATE etudiants SET ${fields.join(', ')} WHERE id = $${paramIndex} RETURNING *`;
    const result = await postgres.query(query, values);
    return result.rows[0];
  }

  // Get all students
  static async findAll(filters = {}) {
    let query = `
      SELECT 
        u.id, u.email, u.first_name, u.last_name, u.avatar_url,
        e.matricule, e.filiere, e.niveau, e.date_inscription
      FROM utilisateurs u
      JOIN etudiants e ON u.id = e.id
      WHERE u.role = 'student' AND u.is_active = true
    `;
    const values = [];
    let paramIndex = 1;

    if (filters.filiere) {
      query += ` AND e.filiere = $${paramIndex++}`;
      values.push(filters.filiere);
    }

    query += ' ORDER BY e.date_inscription DESC';

    if (filters.limit) {
      query += ` LIMIT $${paramIndex++}`;
      values.push(filters.limit);
    }

    const result = await postgres.query(query, values);
    return result.rows;
  }
}

module.exports = Student;

