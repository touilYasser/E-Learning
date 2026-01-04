/**
 * Tests unitaires pour l'authentification
 * 
 * Pour exécuter: npm test -- auth.test.js
 */

const request = require('supertest');
const app = require('../../server');

describe('Authentication API', () => {
  let authToken;
  let testUserId;

  describe('POST /api/auth/register', () => {
    it('devrait créer un nouvel utilisateur étudiant', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'test.student@example.com',
          password: 'password123',
          role: 'student',
          firstName: 'Test',
          lastName: 'Student',
          matricule: 'TEST001'
        });

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.user).toHaveProperty('id');
      expect(response.body.data.user.role).toBe('student');
      expect(response.body.data).toHaveProperty('token');
      
      testUserId = response.body.data.user.id;
      authToken = response.body.data.token;
    });

    it('devrait refuser un email déjà utilisé', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'test.student@example.com',
          password: 'password123',
          role: 'student',
          firstName: 'Test',
          lastName: 'Student',
          matricule: 'TEST002'
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });
  });

  describe('POST /api/auth/login', () => {
    it('devrait connecter un utilisateur avec des identifiants valides', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test.student@example.com',
          password: 'password123'
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('token');
      expect(response.body.data.user.email).toBe('test.student@example.com');
    });

    it('devrait refuser des identifiants invalides', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test.student@example.com',
          password: 'wrongpassword'
        });

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });
  });

  describe('GET /api/auth/me', () => {
    it('devrait retourner le profil de l\'utilisateur connecté', async () => {
      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.user).toHaveProperty('id');
      expect(response.body.data.user.email).toBe('test.student@example.com');
    });

    it('devrait refuser l\'accès sans token', async () => {
      const response = await request(app)
        .get('/api/auth/me');

      expect(response.status).toBe(401);
    });
  });

  describe('POST /api/auth/logout', () => {
    it('devrait déconnecter l\'utilisateur', async () => {
      const response = await request(app)
        .post('/api/auth/logout')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });
  });
});

