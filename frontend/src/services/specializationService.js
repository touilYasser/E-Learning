import api from './api'

export const specializationService = {
  // Obtenir toutes les spécialisations
  getAllSpecializations: async (filters = {}) => {
    const params = new URLSearchParams()
    if (filters.category) params.append('category', filters.category)
    if (filters.level) params.append('level', filters.level)
    if (filters.limit) params.append('limit', filters.limit)
    if (filters.page) params.append('page', filters.page)
    
    const response = await api.get(`/specializations?${params.toString()}`)
    return response.data
  },

  // Obtenir une spécialisation par ID
  getSpecializationById: async (id) => {
    const response = await api.get(`/specializations/${id}`)
    return response.data
  },

  // S'inscrire à une spécialisation
  enrollInSpecialization: async (id) => {
    const response = await api.post(`/specializations/${id}/enroll`)
    return response.data
  }
}

