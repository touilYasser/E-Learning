import api from './api'

export const gradeService = {
  // Obtenir toutes les notes
  getAllGrades: async (params = {}) => {
    const queryParams = new URLSearchParams()
    if (params.courseId) queryParams.append('courseId', params.courseId)
    if (params.examId) queryParams.append('examId', params.examId)
    if (params.limit) queryParams.append('limit', params.limit)
    if (params.page) queryParams.append('page', params.page)

    const response = await api.get(`/grades?${queryParams.toString()}`)
    return {
      ...response.data,
      grades: response.data?.data?.grades || [],
      total: response.data?.total || 0,
      count: response.data?.count || 0,
      page: response.data?.page || 1,
      pages: response.data?.pages || 1
    }
  },

  // Obtenir mes notes
  getMyGrades: async (params = {}) => {
    const queryParams = new URLSearchParams()
    if (params.courseId) queryParams.append('courseId', params.courseId)
    if (params.limit) queryParams.append('limit', params.limit)
    if (params.page) queryParams.append('page', params.page)
    
    const response = await api.get(`/grades/me?${queryParams.toString()}`)
    return {
      ...response.data,
      grades: response.data?.data?.grades || [],
      total: response.data?.total || 0,
      count: response.data?.count || 0,
      page: response.data?.page || 1,
      pages: response.data?.pages || 1
    }
  },

  // Obtenir une note par ID
  getGradeById: async (gradeId) => {
    const response = await api.get(`/grades/${gradeId}`)
    return response.data
  }
}


