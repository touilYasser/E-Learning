import api from './api'

export const courseService = {
  // Obtenir tous les cours
  getAllCourses: async (params = {}) => {
    const queryParams = new URLSearchParams()
    if (params.search) queryParams.append('search', params.search)
    if (params.category) queryParams.append('category', params.category)
    if (params.level) queryParams.append('level', params.level)
    if (params.isPremium !== undefined) queryParams.append('isPremium', params.isPremium)
    if (params.popular) queryParams.append('popular', 'true')
    if (params.limit) queryParams.append('limit', params.limit)
    if (params.page) queryParams.append('page', params.page)

    const response = await api.get(`/courses?${queryParams.toString()}`)
    // Le backend retourne { success, data: { courses } }
    // On retourne directement { courses } pour simplifier
    return {
      courses: response.data?.data?.courses || [],
      total: response.data?.total || 0,
      count: response.data?.count || 0,
      page: response.data?.page || 1,
      pages: response.data?.pages || 1
    }
  },

  // Obtenir un cours par ID
  getCourseById: async (courseId) => {
    try {
      const response = await api.get(`/courses/${courseId}`)
      // Gérer différents formats de réponse
      if (response.data?.data?.course) {
        return response.data
      }
      if (response.data?.course) {
        return response.data
      }
      return { data: { course: response.data } }
    } catch (error) {
      console.error('Erreur récupération cours:', error)
      throw error
    }
  },

  // Obtenir les recommandations
  getRecommendations: async () => {
    const response = await api.get('/courses/recommendations')
    return response.data
  },

  // S'inscrire à un cours
  enrollInCourse: async (courseId) => {
    const response = await api.post(`/courses/${courseId}/enroll`)
    return response.data
  },

  // Se désinscrire d'un cours
  unenrollFromCourse: async (courseId) => {
    const response = await api.delete(`/courses/${courseId}/enroll`)
    return response.data
  },

  // Obtenir mes cours
  getMyCourses: async () => {
    const response = await api.get('/users/me/courses')
    return response.data
  },

  // Créer un cours (Teacher/Admin)
  createCourse: async (courseData) => {
    const formData = new FormData()
    
    // Ajouter tous les champs texte
    Object.keys(courseData).forEach(key => {
      if (key !== 'thumbnail' && courseData[key] !== undefined && courseData[key] !== null) {
        if (Array.isArray(courseData[key])) {
          formData.append(key, JSON.stringify(courseData[key]))
        } else {
          formData.append(key, courseData[key])
        }
      }
    })
    
    // Ajouter l'image si présente
    if (courseData.thumbnail instanceof File) {
      formData.append('thumbnail', courseData.thumbnail)
    }
    
    const response = await api.post('/courses', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    })
    return response.data
  },

  // Mettre à jour un cours (Teacher/Admin)
  updateCourse: async (courseId, courseData) => {
    const formData = new FormData()
    
    // Ajouter tous les champs texte
    Object.keys(courseData).forEach(key => {
      if (key !== 'thumbnail' && courseData[key] !== undefined && courseData[key] !== null) {
        if (Array.isArray(courseData[key])) {
          formData.append(key, JSON.stringify(courseData[key]))
        } else if (typeof courseData[key] === 'boolean') {
          // Convertir les booléens en chaînes pour FormData
          formData.append(key, courseData[key].toString())
        } else {
          formData.append(key, courseData[key])
        }
      }
    })
    
    // Ajouter l'image si présente
    if (courseData.thumbnail instanceof File) {
      formData.append('thumbnail', courseData.thumbnail)
    }
    
    const response = await api.put(`/courses/${courseId}`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    })
    return response.data
  },

  // Supprimer un cours (Teacher/Admin)
  deleteCourse: async (courseId) => {
    const response = await api.delete(`/courses/${courseId}`)
    return response.data
  },

  // Ajouter un matériau à un cours (Teacher/Admin)
  addMaterial: async (courseId, materialData) => {
    const response = await api.post(`/courses/${courseId}/materials`, materialData)
    return response.data
  },

  // Supprimer un matériau d'un cours (Teacher/Admin)
  deleteMaterial: async (courseId, materialId) => {
    const response = await api.delete(`/courses/${courseId}/materials/${materialId}`)
    return response.data
  },

  // Obtenir la progression d'un cours (Student)
  getCourseProgress: async (courseId) => {
    const response = await api.get(`/courses/${courseId}/progress`)
    return response.data
  },

  // Mettre à jour la progression d'un matériau (Student)
  updateMaterialProgress: async (courseId, materialId, progressData) => {
    const response = await api.put(`/courses/${courseId}/materials/${materialId}/progress`, progressData)
    return response.data
  }
}


