import { useParams, Link, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { userService } from '../services/userService'
import api from '../services/api'
import {
  FaArrowLeft,
  FaUserGraduate,
  FaBook,
  FaChartLine,
  FaTrophy,
  FaCheckCircle,
  FaClock,
  FaGraduationCap,
  FaClipboardList
} from 'react-icons/fa'

const StudentProgress = () => {
  const { id } = useParams()
  const navigate = useNavigate()

  // Charger les données de l'étudiant
  const { data: studentData, isLoading: studentLoading } = useQuery({
    queryKey: ['student', id],
    queryFn: async () => {
      const response = await userService.getUserById(id)
      return response.data?.user || response.data?.student
    }
  })

  // Charger la progression de l'étudiant
  const { data: progressData, isLoading: progressLoading } = useQuery({
    queryKey: ['student-progress', id],
    queryFn: async () => {
      const response = await api.get(`/analytics/student/${id}/progress`)
      return response.data?.data || response.data
    },
    enabled: !!id
  })

  // Charger les notes de l'étudiant
  const { data: gradesData, isLoading: gradesLoading } = useQuery({
    queryKey: ['student-grades', id],
    queryFn: async () => {
      const response = await api.get(`/grades/student/${id}`)
      return response.data?.data?.grades || response.data?.grades || []
    },
    enabled: !!id
  })

  if (studentLoading || progressLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50 dark:bg-gray-900">
        <div className="text-center">
          <div className="spinner mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Chargement de la progression...</p>
        </div>
      </div>
    )
  }

  const student = studentData
  const progress = progressData || {}
  const grades = gradesData || []

  // Calculer les statistiques
  const totalCourses = progress.totalCourses || 0
  const completedCourses = progress.completedCourses || 0
  const activeCourses = progress.activeCourses || 0
  const overallProgress = progress.overallProgress || 0
  const overallAverage = progress.overallAverage || 0
  const totalGrades = grades.length

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 mb-6">
        <div className="px-6 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={() => navigate('/users')}
                className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition"
              >
                <FaArrowLeft className="text-gray-600 dark:text-gray-400" />
              </button>
              <div>
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-1">
                  Progression de l'étudiant
                </h1>
                <p className="text-gray-600 dark:text-gray-400">
                  {student?.first_name} {student?.last_name}
                  {student?.email && ` • ${student.email}`}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="px-6 pb-6">
        <div className="max-w-7xl mx-auto">
          {/* Stats Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
            <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm p-5">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center">
                  <FaBook className="text-blue-600 dark:text-blue-400 text-xl" />
                </div>
              </div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">Cours inscrits</p>
              <h3 className="text-2xl font-bold text-gray-900 dark:text-white">{totalCourses}</h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{completedCourses} complétés</p>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm p-5">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 bg-green-100 dark:bg-green-900/30 rounded-lg flex items-center justify-center">
                  <FaChartLine className="text-green-600 dark:text-green-400 text-xl" />
                </div>
              </div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">Progression globale</p>
              <h3 className="text-2xl font-bold text-gray-900 dark:text-white">{overallProgress}%</h3>
              <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2 mt-2">
                <div
                  className="bg-green-600 h-2 rounded-full transition-all"
                  style={{ width: `${overallProgress}%` }}
                ></div>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm p-5">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900/30 rounded-lg flex items-center justify-center">
                  <FaTrophy className="text-purple-600 dark:text-purple-400 text-xl" />
                </div>
              </div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">Moyenne générale</p>
              <h3 className="text-2xl font-bold text-gray-900 dark:text-white">{overallAverage.toFixed(1)}%</h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{totalGrades} notes</p>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm p-5">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 bg-orange-100 dark:bg-orange-900/30 rounded-lg flex items-center justify-center">
                  <FaClock className="text-orange-600 dark:text-orange-400 text-xl" />
                </div>
              </div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">Cours actifs</p>
              <h3 className="text-2xl font-bold text-gray-900 dark:text-white">{activeCourses}</h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">En cours</p>
            </div>
          </div>

          {/* Progression par cours */}
          {progress.courses && progress.courses.length > 0 && (
            <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm mb-6">
              <div className="p-6 border-b border-gray-200 dark:border-gray-700">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Progression par cours</h2>
              </div>
              <div className="p-6">
                <div className="space-y-4">
                  {progress.courses.map((course, index) => (
                    <div
                      key={index}
                      className="p-4 rounded-lg border border-gray-200 dark:border-gray-700 hover:border-primary-300 dark:hover:border-primary-600 transition"
                    >
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex-1">
                          <h3 className="font-semibold text-gray-900 dark:text-white mb-1">{course.title}</h3>
                          <div className="flex items-center gap-4 text-sm text-gray-600 dark:text-gray-400">
                            <span className="capitalize">{course.category}</span>
                            <span>•</span>
                            <span className="capitalize">{course.level}</span>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-lg font-bold text-gray-900 dark:text-white">
                            {course.progress || 0}%
                          </div>
                          {course.completed && (
                            <div className="flex items-center gap-1 text-green-600 dark:text-green-400 text-sm mt-1">
                              <FaCheckCircle />
                              <span>Complété</span>
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                        <div
                          className="bg-primary-600 h-2 rounded-full transition-all"
                          style={{ width: `${course.progress || 0}%` }}
                        ></div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Notes récentes */}
          {grades.length > 0 && (
            <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
              <div className="p-6 border-b border-gray-200 dark:border-gray-700">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Notes récentes</h2>
              </div>
              <div className="p-6">
                <div className="space-y-3">
                  {grades.slice(0, 10).map((grade, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between p-4 rounded-lg border border-gray-200 dark:border-gray-700"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 bg-purple-100 dark:bg-purple-900/30 rounded-lg flex items-center justify-center">
                          <FaClipboardList className="text-purple-600 dark:text-purple-400" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-gray-900 dark:text-white">
                            {grade.examTitle || 'Examen'}
                          </h3>
                          <p className="text-sm text-gray-600 dark:text-gray-400">
                            {grade.courseTitle || 'Cours'}
                          </p>
                          {grade.dateExamen && (
                            <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">
                              {new Date(grade.dateExamen).toLocaleDateString('fr-FR')}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className={`text-2xl font-bold ${
                          grade.pourcentage >= 50
                            ? 'text-green-600 dark:text-green-400'
                            : 'text-red-600 dark:text-red-400'
                        }`}>
                          {grade.pourcentage?.toFixed(1) || grade.score || 0}%
                        </div>
                        {grade.score && grade.maxScore && (
                          <div className="text-sm text-gray-500 dark:text-gray-400">
                            {grade.score}/{grade.maxScore}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default StudentProgress

