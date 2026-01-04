/**
 * Tests unitaires pour courseService
 */

const courseService = require('../../services/courseService');
const Course = require('../../models/Course');
const Enrollment = require('../../models/postgres/Enrollment');
const CacheService = require('../../services/cacheService');

jest.mock('../../models/Course');
jest.mock('../../models/postgres/Enrollment');
jest.mock('../../services/cacheService');

describe('CourseService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('enrollStudent', () => {
    it('devrait inscrire un étudiant à un cours avec succès', async () => {
      const studentId = 1;
      const courseId = 'course123';

      const mockCourse = {
        _id: courseId,
        title: 'Test Course',
        isPublished: true,
        stats: { totalEnrollments: 0 }
      };

      Course.findById.mockResolvedValue(mockCourse);
      Enrollment.findByStudentAndCourse.mockResolvedValue(null);
      Enrollment.create.mockResolvedValue({ id: 1, id_etudiant: studentId, id_cours: courseId });
      Course.findByIdAndUpdate.mockResolvedValue({ ...mockCourse, stats: { totalEnrollments: 1 } });

      const result = await courseService.enrollStudent(studentId, courseId);

      expect(result).toHaveProperty('enrollment');
      expect(Enrollment.create).toHaveBeenCalled();
      expect(Course.findByIdAndUpdate).toHaveBeenCalled();
    });

    it('devrait refuser l\'inscription si le cours n\'existe pas', async () => {
      const studentId = 1;
      const courseId = 'nonexistent';

      Course.findById.mockResolvedValue(null);

      await expect(courseService.enrollStudent(studentId, courseId))
        .rejects.toThrow('Cours non trouvé');
    });

    it('devrait refuser l\'inscription si déjà inscrit', async () => {
      const studentId = 1;
      const courseId = 'course123';

      const mockCourse = {
        _id: courseId,
        title: 'Test Course',
        isPublished: true
      };

      Course.findById.mockResolvedValue(mockCourse);
      Enrollment.findByStudentAndCourse.mockResolvedValue({ id: 1 });

      await expect(courseService.enrollStudent(studentId, courseId))
        .rejects.toThrow('Déjà inscrit');
    });
  });

  describe('getAllCourses', () => {
    it('devrait retourner tous les cours publiés', async () => {
      const mockCourses = [
        { _id: '1', title: 'Course 1', isPublished: true },
        { _id: '2', title: 'Course 2', isPublished: true }
      ];

      Course.find.mockReturnValue({
        sort: jest.fn().mockReturnValue({
          limit: jest.fn().mockReturnValue({
            skip: jest.fn().mockResolvedValue(mockCourses)
          })
        })
      });

      const result = await courseService.getAllCourses({});

      expect(result).toHaveProperty('courses');
      expect(result.courses).toHaveLength(2);
    });

    it('devrait utiliser le cache si disponible', async () => {
      const cachedCourses = [{ _id: '1', title: 'Cached Course' }];
      
      CacheService.get.mockResolvedValue(cachedCourses);

      const result = await courseService.getAllCourses({});

      expect(result.courses).toEqual(cachedCourses);
      expect(Course.find).not.toHaveBeenCalled();
    });
  });
});

