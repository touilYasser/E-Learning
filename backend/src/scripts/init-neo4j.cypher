// Neo4j Initialization Script
// Run this script in Neo4j Browser or via cypher-shell

// Create constraints for uniqueness
CREATE CONSTRAINT etudiant_id IF NOT EXISTS FOR (e:Etudiant) REQUIRE e.id IS UNIQUE;
CREATE CONSTRAINT enseignant_id IF NOT EXISTS FOR (e:Enseignant) REQUIRE e.id IS UNIQUE;
CREATE CONSTRAINT cours_id IF NOT EXISTS FOR (c:Cours) REQUIRE c.id IS UNIQUE;
CREATE CONSTRAINT competence_id IF NOT EXISTS FOR (c:Competence) REQUIRE c.id IS UNIQUE;

// Create indexes for performance
CREATE INDEX etudiant_matricule IF NOT EXISTS FOR (e:Etudiant) ON (e.matricule);
CREATE INDEX cours_titre IF NOT EXISTS FOR (c:Cours) ON (c.titre);

// Note: Nodes and relationships will be created by the application
// This script only sets up the schema constraints and indexes

