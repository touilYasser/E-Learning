import api from './api'

export const moduleService = {
  // Obtenir tous les modules d'un cours
  getCourseModules: async (courseId, studentId = null) => {
    const params = studentId ? `?studentId=${studentId}` : ''
    const response = await api.get(`/courses/${courseId}/modules${params}`)
    // Le backend retourne { success: true, data: { modules: [...] } }
    // Retourner directement { modules: [...] } pour simplifier l'accès
    return { modules: response.data.data?.modules || response.data.modules || [] }
  },

  // Obtenir une leçon
  getLesson: async (courseId, moduleId, lessonId) => {
    const response = await api.get(`/courses/${courseId}/modules/${moduleId}/lessons/${lessonId}`)
    return response.data
  },

  // Mettre à jour la progression
  updateProgress: async (courseId, moduleId, lessonId, progressData) => {
    const response = await api.put(
      `/courses/${courseId}/modules/${moduleId}/lessons/${lessonId}/progress`,
      progressData
    )
    return response.data
  },

  // Créer un module (Teacher/Admin)
  createModule: async (courseId, moduleData) => {
    const response = await api.post(`/courses/${courseId}/modules`, moduleData)
    return response.data
  },

  // Ajouter une leçon (Teacher/Admin)
  addLesson: async (courseId, moduleId, lessonData) => {
    const response = await api.post(`/courses/${courseId}/modules/${moduleId}/lessons`, lessonData)
    return response.data
  }
}

