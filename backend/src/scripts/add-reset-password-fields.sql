-- Migration: Ajouter les champs pour réinitialisation de mot de passe
-- À exécuter si la table utilisateurs existe déjà

-- Ajouter les colonnes si elles n'existent pas déjà
DO $$ 
BEGIN
  -- Ajouter reset_password_token si n'existe pas
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'utilisateurs' AND column_name = 'reset_password_token'
  ) THEN
    ALTER TABLE utilisateurs ADD COLUMN reset_password_token VARCHAR(255);
  END IF;

  -- Ajouter reset_password_expire si n'existe pas
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'utilisateurs' AND column_name = 'reset_password_expire'
  ) THEN
    ALTER TABLE utilisateurs ADD COLUMN reset_password_expire TIMESTAMP;
  END IF;

  -- Créer index pour le token
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes 
    WHERE tablename = 'utilisateurs' AND indexname = 'idx_users_reset_token'
  ) THEN
    CREATE INDEX idx_users_reset_token ON utilisateurs(reset_password_token);
  END IF;
END $$;

