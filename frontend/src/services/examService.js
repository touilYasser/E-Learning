import api from './api'

export const examService = {
  // Obtenir tous les examens
  getAllExams: async (params = {}) => {
    const queryParams = new URLSearchParams()
    if (params.courseId) queryParams.append('courseId', params.courseId)
    if (params.isPublished !== undefined) queryParams.append('isPublished', params.isPublished)
    if (params.createdBy) queryParams.append('createdBy', params.createdBy)
    if (params.limit) queryParams.append('limit', params.limit)
    if (params.page) queryParams.append('page', params.page)

    const url = `/exams${queryParams.toString() ? '?' + queryParams.toString() : ''}`
    console.log('🔍 [examService] URL appelée:', url)
    const response = await api.get(url)
    console.log('🔍 [examService] Réponse reçue:', response.status, response.data)
    return {
      ...response.data,
      exams: response.data?.data?.exams || [],
      total: response.data?.total || 0,
      count: response.data?.count || 0,
      page: response.data?.page || 1,
      pages: response.data?.pages || 1
    }
  },

  // Obtenir un examen par ID
  getExamById: async (examId) => {
    const response = await api.get(`/exams/${examId}`)
    return response.data
  },

  // Obtenir les examens d'un cours
  getExamsByCourse: async (courseId) => {
    const response = await api.get(`/exams/course/${courseId}`)
    return response.data
  },

  // Commencer un examen (utiliser getExamById ou take)
  startExam: async (examId) => {
    // Utiliser la route take pour les étudiants
    const response = await api.get(`/exams/${examId}/take`)
    return response.data
  },

  // Soumettre un examen
  submitExam: async (examId, answers) => {
    const response = await api.post(`/exams/${examId}/submit`, { answers })
    return response.data
  },

  // Créer un examen
  createExam: async (examData) => {
    const response = await api.post('/exams', examData)
    return response.data
  },

  // Mettre à jour un examen
  updateExam: async (examId, examData) => {
    const response = await api.put(`/exams/${examId}`, examData)
    return response.data
  },

  // Supprimer un examen
  deleteExam: async (examId) => {
    const response = await api.delete(`/exams/${examId}`)
    return response.data
  },

  // Obtenir toutes les soumissions d'un examen
  getAllSubmissions: async (examId) => {
    const response = await api.get(`/exams/${examId}/submissions`)
    return response.data
  },

  // Obtenir une soumission par ID
  getSubmissionById: async (examId, submissionId) => {
    const response = await api.get(`/exams/${examId}/submissions/${submissionId}`)
    return response.data
  },

  // Noter une soumission
  gradeSubmission: async (examId, submissionId, data) => {
    const response = await api.put(`/exams/${examId}/submissions/${submissionId}/grade`, data)
    return response.data
  }
}


