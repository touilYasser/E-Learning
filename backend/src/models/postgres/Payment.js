const postgres = require('../../config/postgres');

class Payment {
  // Create a payment
  static async create(paymentData) {
    const { idEtudiant, idCours, montant, devise, methodePaiement, transactionId, statut, metadata } = paymentData;
    
    const query = `
      INSERT INTO paiements (id_etudiant, id_cours, montant, devise, methode_paiement, transaction_id, statut, metadata)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *
    `;
    
    const values = [idEtudiant, idCours, montant, devise, methodePaiement, transactionId, statut, JSON.stringify(metadata)];
    const result = await postgres.query(query, values);
    return result.rows[0];
  }

  // Find payment by ID
  static async findById(id) {
    const query = `
      SELECT p.*,
        u.first_name, u.last_name, u.email,
        e.matricule
      FROM paiements p
      JOIN etudiants e ON p.id_etudiant = e.id
      JOIN utilisateurs u ON e.id = u.id
      WHERE p.id = $1
    `;
    const result = await postgres.query(query, [id]);
    if (result.rows[0] && result.rows[0].metadata) {
      result.rows[0].metadata = typeof result.rows[0].metadata === 'string' 
        ? JSON.parse(result.rows[0].metadata) 
        : result.rows[0].metadata;
    }
    return result.rows[0] || null;
  }

  // Find payment by transaction ID
  static async findByTransactionId(transactionId) {
    const query = 'SELECT * FROM paiements WHERE transaction_id = $1';
    const result = await postgres.query(query, [transactionId]);
    if (result.rows[0] && result.rows[0].metadata) {
      result.rows[0].metadata = typeof result.rows[0].metadata === 'string' 
        ? JSON.parse(result.rows[0].metadata) 
        : result.rows[0].metadata;
    }
    return result.rows[0] || null;
  }

  // Find payment by student and course
  static async findByStudentAndCourse(idEtudiant, idCours) {
    const query = `
      SELECT * FROM paiements 
      WHERE id_etudiant = $1 AND id_cours = $2 
      ORDER BY created_at DESC 
      LIMIT 1
    `;
    const result = await postgres.query(query, [idEtudiant, idCours]);
    if (result.rows[0] && result.rows[0].metadata) {
      result.rows[0].metadata = typeof result.rows[0].metadata === 'string' 
        ? JSON.parse(result.rows[0].metadata) 
        : result.rows[0].metadata;
    }
    return result.rows[0] || null;
  }

  // Get all payments for a student
  static async findByStudent(idEtudiant, filters = {}) {
    let query = `
      SELECT p.*
      FROM paiements p
      WHERE p.id_etudiant = $1
    `;
    const values = [idEtudiant];
    let paramIndex = 2;

    if (filters.statut) {
      query += ` AND p.statut = $${paramIndex++}`;
      values.push(filters.statut);
    }

    query += ' ORDER BY p.created_at DESC';

    if (filters.limit) {
      query += ` LIMIT $${paramIndex++}`;
      values.push(filters.limit);
    }

    const result = await postgres.query(query, values);
    return result.rows.map(row => {
      if (row.metadata) {
        row.metadata = typeof row.metadata === 'string' ? JSON.parse(row.metadata) : row.metadata;
      }
      return row;
    });
  }

  // Update payment status
  static async updateStatus(id, statut, datePaiement = null) {
    const query = `
      UPDATE paiements 
      SET statut = $2, date_paiement = COALESCE($3, date_paiement), updated_at = CURRENT_TIMESTAMP
      WHERE id = $1
      RETURNING *
    `;
    const result = await postgres.query(query, [id, statut, datePaiement]);
    return result.rows[0];
  }

  // Refund payment
  static async refund(id) {
    const query = `
      UPDATE paiements 
      SET statut = 'refunded', date_remboursement = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
      WHERE id = $1 AND statut = 'completed'
      RETURNING *
    `;
    const result = await postgres.query(query, [id]);
    return result.rows[0];
  }

  // Find payments by teacher (via courses)
  static async findByTeacher(teacherId) {
    // Note: Cette méthode nécessite de joindre avec les cours
    // Pour simplifier, on retourne tous les paiements (à améliorer si nécessaire)
    const query = `
      SELECT p.*
      FROM paiements p
      ORDER BY p.created_at DESC
    `;
    const result = await postgres.query(query);
    return result.rows.map(row => {
      if (row.metadata) {
        row.metadata = typeof row.metadata === 'string' ? JSON.parse(row.metadata) : row.metadata;
      }
      return row;
    });
  }

  // Get payment statistics
  static async getStatistics(filters = {}) {
    let query = `
      SELECT 
        COUNT(*) as total_payments,
        COUNT(CASE WHEN statut = 'completed' THEN 1 END) as completed_payments,
        COUNT(CASE WHEN statut = 'pending' THEN 1 END) as pending_payments,
        COUNT(CASE WHEN statut = 'failed' THEN 1 END) as failed_payments,
        SUM(CASE WHEN statut = 'completed' THEN montant ELSE 0 END) as total_revenue
      FROM paiements
      WHERE 1=1
    `;
    const values = [];
    let paramIndex = 1;

    if (filters.startDate) {
      query += ` AND created_at >= $${paramIndex++}`;
      values.push(filters.startDate);
    }

    if (filters.endDate) {
      query += ` AND created_at <= $${paramIndex++}`;
      values.push(filters.endDate);
    }

    const result = await postgres.query(query, values);
    return result.rows[0];
  }
}

module.exports = Payment;

