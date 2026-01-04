/**
 * Tests unitaires pour authService
 */

const authService = require('../../services/authService');
const User = require('../../models/postgres/User');
const Student = require('../../models/postgres/Student');
const Teacher = require('../../models/postgres/Teacher');

// Mock des modèles
jest.mock('../../models/postgres/User');
jest.mock('../../models/postgres/Student');
jest.mock('../../models/postgres/Teacher');

describe('AuthService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('register', () => {
    it('devrait créer un utilisateur étudiant avec succès', async () => {
      const userData = {
        email: 'test@example.com',
        password: 'password123',
        role: 'student',
        firstName: 'Test',
        lastName: 'Student',
        matricule: 'TEST001'
      };

      const mockUser = {
        id: 1,
        email: userData.email,
        role: 'student',
        first_name: userData.firstName,
        last_name: userData.lastName
      };

      User.findByEmail.mockResolvedValue(null);
      User.create.mockResolvedValue(mockUser);
      Student.create.mockResolvedValue({ id: 1, matricule: 'TEST001' });

      const result = await authService.register(userData);

      expect(result).toHaveProperty('user');
      expect(result.user.email).toBe(userData.email);
      expect(result.user.role).toBe('student');
      expect(User.create).toHaveBeenCalled();
      expect(Student.create).toHaveBeenCalled();
    });

    it('devrait refuser un email déjà utilisé', async () => {
      const userData = {
        email: 'existing@example.com',
        password: 'password123',
        role: 'student'
      };

      User.findByEmail.mockResolvedValue({ id: 1, email: userData.email });

      await expect(authService.register(userData)).rejects.toThrow('Email déjà utilisé');
    });

    it('devrait créer un utilisateur enseignant avec succès', async () => {
      const userData = {
        email: 'teacher@example.com',
        password: 'password123',
        role: 'teacher',
        firstName: 'Test',
        lastName: 'Teacher',
        teacherId: 'TCH001'
      };

      const mockUser = {
        id: 2,
        email: userData.email,
        role: 'teacher'
      };

      User.findByEmail.mockResolvedValue(null);
      User.create.mockResolvedValue(mockUser);
      Teacher.create.mockResolvedValue({ id: 2, teacher_id: 'TCH001' });

      const result = await authService.register(userData);

      expect(result.user.role).toBe('teacher');
      expect(Teacher.create).toHaveBeenCalled();
    });
  });

  describe('login', () => {
    it('devrait connecter un utilisateur avec des identifiants valides', async () => {
      const email = 'test@example.com';
      const password = 'password123';

      const mockUser = {
        id: 1,
        email,
        password: 'hashedPassword',
        role: 'student',
        is_active: true
      };

      User.findByEmail.mockResolvedValue(mockUser);
      User.comparePassword.mockResolvedValue(true);
      User.updateLastLogin.mockResolvedValue();

      const result = await authService.login(email, password);

      expect(result).toHaveProperty('user');
      expect(result).toHaveProperty('token');
      expect(result.user.email).toBe(email);
      expect(User.updateLastLogin).toHaveBeenCalled();
    });

    it('devrait refuser des identifiants invalides', async () => {
      const email = 'test@example.com';
      const password = 'wrongpassword';

      User.findByEmail.mockResolvedValue({
        id: 1,
        email,
        password: 'hashedPassword'
      });
      User.comparePassword.mockResolvedValue(false);

      await expect(authService.login(email, password)).rejects.toThrow('Identifiants invalides');
    });

    it('devrait refuser un utilisateur inactif', async () => {
      const email = 'inactive@example.com';
      const password = 'password123';

      User.findByEmail.mockResolvedValue({
        id: 1,
        email,
        is_active: false
      });

      await expect(authService.login(email, password)).rejects.toThrow('Compte désactivé');
    });
  });
});

