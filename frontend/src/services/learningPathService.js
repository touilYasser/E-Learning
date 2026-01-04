import api from './api'

export const learningPathService = {
  // Obtenir tous les parcours
  getAllLearningPaths: async (filters = {}) => {
    const params = new URLSearchParams()
    if (filters.category) params.append('category', filters.category)
    if (filters.level) params.append('level', filters.level)
    if (filters.limit) params.append('limit', filters.limit)
    if (filters.page) params.append('page', filters.page)
    
    const response = await api.get(`/learning-paths?${params.toString()}`)
    return response.data
  },

  // Obtenir un parcours par ID
  getLearningPathById: async (id) => {
    const response = await api.get(`/learning-paths/${id}`)
    return response.data
  },

  // S'inscrire à un parcours
  enrollInLearningPath: async (id) => {
    const response = await api.post(`/learning-paths/${id}/enroll`)
    return response.data
  }
}

