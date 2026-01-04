import api from './api'

export const dashboardService = {
  // Obtenir les statistiques du dashboard étudiant
  getDashboardStats: async () => {
    const response = await api.get('/courses/dashboard')
    return response.data
  },

  // Obtenir les statistiques du dashboard enseignant
  getTeacherDashboard: async () => {
    try {
      // Utiliser la route backend dédiée
      const response = await api.get('/courses/teacher/dashboard')
      return response.data
    } catch (error) {
      console.error('Error fetching teacher dashboard:', error)
      return {
        success: true,
        data: {
          myCourses: [],
          totalStudents: 0,
          pendingExams: 0,
          averageRating: 0,
          totalCourses: 0,
          totalExams: 0
        }
      }
    }
  },

  // Obtenir les statistiques du dashboard admin
  getAdminDashboard: async () => {
    try {
      // Utiliser l'endpoint analytics si disponible
      try {
        const analyticsResponse = await api.get('/analytics/overview')
        if (analyticsResponse.data.success) {
          return analyticsResponse.data
        }
      } catch (err) {
        console.log('Analytics endpoint not available, using fallback')
      }
      
      // Fallback: Récupérer les statistiques globales
      const [usersResponse, coursesResponse, examsResponse] = await Promise.all([
        api.get('/users').catch(() => ({ data: { data: { users: [] } } })),
        api.get('/courses/admin/all').catch(() => api.get('/courses').catch(() => ({ data: { data: { courses: [] } } }))),
        api.get('/exams').catch(() => ({ data: { data: { exams: [] } } }))
      ])

      const users = usersResponse.data.data?.users || []
      const courses = coursesResponse.data.data?.courses || []
      const exams = examsResponse.data.data?.exams || []

      const totalUsers = users.length
      const activeUsers = users.filter(u => u.is_active !== false).length
      const totalCourses = courses.length
      const publishedCourses = courses.filter(c => c.isPublished).length
      const totalExams = exams.length
      const totalStudents = users.filter(u => u.role === 'student').length
      const totalTeachers = users.filter(u => u.role === 'teacher').length

      return {
        success: true,
        data: {
          totalUsers,
          activeUsers,
          totalCourses,
          publishedCourses,
          totalExams,
          totalStudents,
          totalTeachers
        }
      }
    } catch (error) {
      console.error('Error fetching admin dashboard:', error)
      return {
        success: true,
        data: {
          totalUsers: 0,
          activeUsers: 0,
          totalCourses: 0,
          publishedCourses: 0,
          totalExams: 0,
          totalStudents: 0,
          totalTeachers: 0
        }
      }
    }
  }
}
