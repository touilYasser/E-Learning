import api from './api'

export const userService = {
  // Obtenir tous les utilisateurs (admin)
  getAllUsers: async (filters = {}) => {
    const params = new URLSearchParams()
    if (filters.role) params.append('role', filters.role)
    if (filters.search) params.append('search', filters.search)
    if (filters.limit) params.append('limit', filters.limit)
    
    const response = await api.get(`/users?${params.toString()}`)
    return response.data
  },

  // Obtenir un utilisateur par ID (admin)
  getUserById: async (id) => {
    const response = await api.get(`/users/${id}`)
    return response.data
  },

  // Mettre à jour un utilisateur (admin)
  updateUser: async (id, userData) => {
    const response = await api.put(`/users/${id}`, userData)
    return response.data
  },

  // Supprimer un utilisateur (admin)
  deleteUser: async (id) => {
    const response = await api.delete(`/users/${id}`)
    return response.data
  },

  // Activer/Désactiver un utilisateur (admin)
  activateUser: async (id, isActive) => {
    const response = await api.put(`/users/${id}/activate`, { isActive })
    return response.data
  },

  // Obtenir tous les étudiants
  getAllStudents: async (filters = {}) => {
    const params = new URLSearchParams()
    if (filters.filiere) params.append('filiere', filters.filiere)
    if (filters.limit) params.append('limit', filters.limit)
    
    const response = await api.get(`/users/students?${params.toString()}`)
    return response.data
  },

  // Obtenir tous les enseignants
  getAllTeachers: async () => {
    const response = await api.get('/users/teachers')
    return response.data
  }
}


