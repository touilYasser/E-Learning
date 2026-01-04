/**
 * Configuration globale pour les tests Jest
 */

// Augmenter le timeout pour les tests de base de données
jest.setTimeout(30000);

// Variables d'environnement pour les tests
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_key_for_testing_only';
process.env.JWT_EXPIRE = '1h';

// Mock des bases de données si nécessaire
// (à implémenter selon les besoins)

