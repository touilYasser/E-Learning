import api from './api'

export const noteService = {
  // Créer une note
  createNote: async (noteData) => {
    const response = await api.post('/notes', noteData)
    return response.data
  },

  // Obtenir mes notes
  getMyNotes: async (filters = {}) => {
    const params = new URLSearchParams()
    if (filters.courseId) params.append('courseId', filters.courseId)
    if (filters.lessonId) params.append('lessonId', filters.lessonId)
    if (filters.isBookmark) params.append('isBookmark', filters.isBookmark)
    
    const response = await api.get(`/notes?${params.toString()}`)
    return response.data
  },

  // Mettre à jour une note
  updateNote: async (noteId, noteData) => {
    const response = await api.put(`/notes/${noteId}`, noteData)
    return response.data
  },

  // Supprimer une note
  deleteNote: async (noteId) => {
    const response = await api.delete(`/notes/${noteId}`)
    return response.data
  }
}

