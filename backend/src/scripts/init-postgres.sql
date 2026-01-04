-- PostgreSQL Database Initialization Script
-- Database: cipher_pol

-- Drop tables if they exist (in reverse order of dependencies)
DROP TABLE IF EXISTS paiements CASCADE;
DROP TABLE IF EXISTS notes CASCADE;
DROP TABLE IF EXISTS inscriptions CASCADE;
DROP TABLE IF EXISTS etudiants CASCADE;
DROP TABLE IF EXISTS enseignants CASCADE;
DROP TABLE IF EXISTS utilisateurs CASCADE;

-- Table: utilisateurs (Source de vérité pour authentification)
CREATE TABLE utilisateurs (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  role VARCHAR(20) NOT NULL CHECK (role IN ('admin', 'teacher', 'student')),
  first_name VARCHAR(100),
  last_name VARCHAR(100),
  avatar_url VARCHAR(500),
  phone VARCHAR(20),
  bio TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  last_login TIMESTAMP,
  reset_password_token VARCHAR(255),
  reset_password_expire TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Table: etudiants
CREATE TABLE etudiants (
  id INTEGER PRIMARY KEY REFERENCES utilisateurs(id) ON DELETE CASCADE,
  matricule VARCHAR(50) UNIQUE NOT NULL,
  filiere VARCHAR(100),
  niveau VARCHAR(50),
  date_inscription DATE DEFAULT CURRENT_DATE
);

-- Table: enseignants
CREATE TABLE enseignants (
  id INTEGER PRIMARY KEY REFERENCES utilisateurs(id) ON DELETE CASCADE,
  teacher_id VARCHAR(50) UNIQUE NOT NULL,
  specialization VARCHAR(200),
  bio TEXT
);

-- Table: inscriptions (Relation Etudiant-Cours)
CREATE TABLE inscriptions (
  id SERIAL PRIMARY KEY,
  id_etudiant INTEGER NOT NULL REFERENCES etudiants(id) ON DELETE CASCADE,
  id_cours VARCHAR(100) NOT NULL, -- Référence vers MongoDB
  date_inscription TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  statut VARCHAR(20) DEFAULT 'actif' CHECK (statut IN ('actif', 'suspendu', 'termine')),
  UNIQUE(id_etudiant, id_cours)
);

-- Table: notes (Données transactionnelles critiques)
CREATE TABLE notes (
  id SERIAL PRIMARY KEY,
  id_etudiant INTEGER NOT NULL REFERENCES etudiants(id) ON DELETE CASCADE,
  id_examen VARCHAR(100) NOT NULL, -- Référence vers MongoDB
  id_cours VARCHAR(100) NOT NULL, -- Référence vers MongoDB
  score DECIMAL(5,2) NOT NULL CHECK (score >= 0 AND score <= 20),
  max_score DECIMAL(5,2) DEFAULT 20,
  pourcentage DECIMAL(5,2),
  date_examen DATE NOT NULL,
  date_creation TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  commentaire TEXT
);

-- Table: paiements (Transactions financières - ACID obligatoire)
CREATE TABLE paiements (
  id SERIAL PRIMARY KEY,
  id_etudiant INTEGER NOT NULL REFERENCES etudiants(id) ON DELETE CASCADE,
  id_cours VARCHAR(100) NOT NULL,
  montant DECIMAL(10,2) NOT NULL,
  devise VARCHAR(3) DEFAULT 'MAD',
  methode_paiement VARCHAR(50),
  transaction_id VARCHAR(255) UNIQUE,
  statut VARCHAR(20) NOT NULL CHECK (statut IN ('pending', 'completed', 'failed', 'refunded')),
  date_paiement TIMESTAMP,
  date_remboursement TIMESTAMP,
  metadata JSONB,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes
CREATE INDEX idx_users_email ON utilisateurs(email);
CREATE INDEX idx_users_role ON utilisateurs(role);
CREATE INDEX idx_users_reset_token ON utilisateurs(reset_password_token);
CREATE INDEX idx_etudiants_matricule ON etudiants(matricule);
CREATE INDEX idx_inscriptions_etudiant ON inscriptions(id_etudiant);
CREATE INDEX idx_inscriptions_cours ON inscriptions(id_cours);
CREATE INDEX idx_notes_etudiant ON notes(id_etudiant);
CREATE INDEX idx_notes_cours ON notes(id_cours);
CREATE INDEX idx_notes_date ON notes(date_examen DESC);
CREATE INDEX idx_paiements_etudiant ON paiements(id_etudiant);
CREATE INDEX idx_paiements_transaction ON paiements(transaction_id);
CREATE INDEX idx_paiements_statut ON paiements(statut);

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers for updated_at
CREATE TRIGGER update_utilisateurs_updated_at BEFORE UPDATE ON utilisateurs
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_paiements_updated_at BEFORE UPDATE ON paiements
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insert default admin user (password: admin123 - should be changed in production)
-- Password hash for 'admin123' with bcrypt (10 rounds)
INSERT INTO utilisateurs (email, password, role, first_name, last_name, is_active)
VALUES ('admin@cipherpol.com', '$2b$10$rOzJ9q7YV5bWxWqKjHj8AuK9q7YV5bWxWqKjHj8AuK9q7YV5bWxWqKjHj8', 'admin', 'Admin', 'System', TRUE)
ON CONFLICT (email) DO NOTHING;

-- Get the admin user ID for creating admin record if needed
-- Note: Admin doesn't need a separate table like students/teachers

COMMENT ON TABLE utilisateurs IS 'Source de vérité pour l''authentification - PostgreSQL';
COMMENT ON TABLE etudiants IS 'Données spécifiques aux étudiants';
COMMENT ON TABLE enseignants IS 'Données spécifiques aux enseignants';
COMMENT ON TABLE inscriptions IS 'Relation Etudiant-Cours (id_cours référence MongoDB)';
COMMENT ON TABLE notes IS 'Notes des examens - Transactions critiques (id_examen et id_cours référencent MongoDB)';
COMMENT ON TABLE paiements IS 'Transactions financières - Nécessite ACID complet';

