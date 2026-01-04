/**
 * Tests unitaires pour examService
 */

const examService = require('../../services/examService');
const Exam = require('../../models/Exam');
const Submission = require('../../models/Submission');
const Grade = require('../../models/postgres/Grade');

jest.mock('../../models/Exam');
jest.mock('../../models/Submission');
jest.mock('../../models/postgres/Grade');

describe('ExamService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('submitExam', () => {
    it('devrait soumettre un examen avec succès', async () => {
      const examId = 'exam123';
      const studentId = 1;
      const answers = {
        'question1': 'answer1',
        'question2': 'answer2'
      };

      const mockExam = {
        _id: examId,
        courseId: 'course123',
        questions: [
          { _id: 'question1', correctAnswer: 'answer1', points: 10 },
          { _id: 'question2', correctAnswer: 'answer2', points: 10 }
        ],
        endDate: new Date(Date.now() + 3600000) // 1h dans le futur
      };

      Exam.findById.mockResolvedValue(mockExam);
      Submission.findOne.mockResolvedValue(null);
      Submission.create.mockResolvedValue({
        _id: 'sub123',
        examId,
        studentId: studentId.toString(),
        score: 20,
        maxScore: 20
      });
      Grade.create.mockResolvedValue({ id: 1 });

      const result = await examService.submitExam(examId, studentId, answers);

      expect(result).toHaveProperty('score');
      expect(result.score).toBe(20);
      expect(Submission.create).toHaveBeenCalled();
    });

    it('devrait refuser la soumission si l\'examen est expiré', async () => {
      const examId = 'exam123';
      const studentId = 1;
      const answers = {};

      const mockExam = {
        _id: examId,
        endDate: new Date(Date.now() - 3600000) // 1h dans le passé
      };

      Exam.findById.mockResolvedValue(mockExam);

      await expect(examService.submitExam(examId, studentId, answers))
        .rejects.toThrow('Exam has ended');
    });

    it('devrait refuser la soumission si déjà soumis', async () => {
      const examId = 'exam123';
      const studentId = 1;
      const answers = {};

      const mockExam = {
        _id: examId,
        endDate: new Date(Date.now() + 3600000)
      };

      Exam.findById.mockResolvedValue(mockExam);
      Submission.findOne.mockResolvedValue({
        submittedAt: new Date()
      });

      await expect(examService.submitExam(examId, studentId, answers))
        .rejects.toThrow('Exam already submitted');
    });
  });

  describe('calculateScore', () => {
    it('devrait calculer le score correctement pour QCM', () => {
      const exam = {
        questions: [
          {
            _id: 'q1',
            type: 'multiple-choice',
            correctAnswer: 'A',
            points: 10
          },
          {
            _id: 'q2',
            type: 'multiple-choice',
            correctAnswer: 'B',
            points: 10
          }
        ]
      };

      const answers = {
        'q1': 'A',
        'q2': 'B'
      };

      const result = examService.calculateScore(exam, answers);

      expect(result.score).toBe(20);
      expect(result.maxScore).toBe(20);
    });

    it('devrait donner 0 points pour mauvaise réponse', () => {
      const exam = {
        questions: [
          {
            _id: 'q1',
            type: 'multiple-choice',
            correctAnswer: 'A',
            points: 10
          }
        ]
      };

      const answers = {
        'q1': 'B' // Mauvaise réponse
      };

      const result = examService.calculateScore(exam, answers);

      expect(result.score).toBe(0);
      expect(result.maxScore).toBe(10);
    });
  });
});

