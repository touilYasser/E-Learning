import api from './api'

export const quizService = {
  // Obtenir un quiz
  getQuiz: async (quizId) => {
    const response = await api.get(`/quizzes/${quizId}`)
    return response.data
  },

  // Soumettre un quiz
  submitQuiz: async (quizId, answers, timeSpent) => {
    const response = await api.post(`/quizzes/${quizId}/submit`, {
      answers,
      timeSpent
    })
    return response.data
  },

  // Créer un quiz (Teacher/Admin)
  createQuiz: async (quizData) => {
    const response = await api.post('/quizzes', quizData)
    return response.data
  }
}

