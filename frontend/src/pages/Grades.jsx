import { useState, useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { gradeService } from '../services/gradeService'
import { useAuth } from '../contexts/AuthContext'
import Pagination from '../components/Pagination'
import { 
  FaChartLine, 
  FaFileAlt, 
  FaCheckCircle, 
  FaTimesCircle,
  FaExclamationCircle,
  FaTrophy,
  FaGraduationCap,
  FaCalendarAlt,
  FaArrowUp,
  FaArrowDown,
  FaUsers,
  FaSearch,
  FaFilter
} from 'react-icons/fa'
import { HiTrendingUp, HiTrendingDown } from 'react-icons/hi'

const Grades = () => {
  const { user } = useAuth()
  const isTeacher = user?.role === 'teacher' || user?.role === 'admin'
  const isStudent = user?.role === 'student'
  const [search, setSearch] = useState('')
  const [courseFilter, setCourseFilter] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 15

  const { data, isLoading } = useQuery({
    queryKey: ['grades', isTeacher ? 'all' : 'my', courseFilter, currentPage],
    queryFn: async () => {
      if (isTeacher) {
        const response = await gradeService.getAllGrades({ 
          courseId: courseFilter || undefined,
          page: currentPage,
          limit: itemsPerPage
        })
        return response.data
      } else {
        const response = await gradeService.getMyGrades({ 
          courseId: courseFilter || undefined,
          page: currentPage,
          limit: itemsPerPage
        })
        return response.data
      }
    }
  })

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1)
  }, [courseFilter])

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50 dark:bg-gray-900">
        <div className="text-center">
          <div className="spinner mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Chargement des notes...</p>
        </div>
      </div>
    )
  }

  const grades = data?.grades || data?.data?.grades || []
  const averageGrade = grades.length > 0
    ? grades.reduce((sum, g) => sum + (Number(g.pourcentage) || 0), 0) / grades.length
    : 0
  
  const passedGrades = grades.filter(g => Number(g.pourcentage) >= 60).length
  const failedGrades = grades.filter(g => Number(g.pourcentage) < 50).length
  const passableGrades = grades.filter(g => Number(g.pourcentage) >= 50 && Number(g.pourcentage) < 60).length
  const passRate = grades.length > 0 ? (passedGrades / grades.length) * 100 : 0

  // Filtrer les notes selon la recherche
  const filteredGrades = grades.filter(grade => {
    const matchesSearch = !search || 
      (grade.courseName && grade.courseName.toLowerCase().includes(search.toLowerCase())) ||
      (grade.examName && grade.examName.toLowerCase().includes(search.toLowerCase()))
    const matchesCourse = !courseFilter || grade.courseId === courseFilter
    return matchesSearch && matchesCourse
  })

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 mb-6 rounded-lg shadow-sm">
        <div className="px-6 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-1">
                {isTeacher ? 'Gérer les Notes' : 'Mes Notes'}
              </h1>
              <p className="text-gray-600 dark:text-gray-400">
                {isTeacher 
                  ? 'Consultez et gérez les notes de vos étudiants' 
                  : 'Consultez vos résultats et suivez votre progression'}
              </p>
            </div>
            <div className="hidden md:flex items-center gap-3">
              <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900/30 rounded-full flex items-center justify-center">
                <FaGraduationCap className="text-purple-600 dark:text-purple-400 text-xl" />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="px-6 pb-6">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
          {/* Moyenne générale */}
          <div className="bg-gradient-to-br from-purple-600 to-purple-700 rounded-lg border border-purple-500 shadow-lg hover:shadow-xl transition-all duration-200 overflow-hidden group text-white">
            <div className="p-5">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 bg-white/20 backdrop-blur-sm rounded-lg flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                  <FaTrophy className="text-white text-xl" />
                </div>
                <div className="flex items-center text-white/90 text-sm font-semibold">
                  <HiTrendingUp className="mr-1" />
                  <span>+{((averageGrade - 50) / 50 * 100).toFixed(1)}%</span>
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-white/90 mb-1">
                  {isTeacher ? 'Moyenne générale' : 'Ma moyenne'}
                </p>
                <h3 className="text-3xl font-bold text-white">{averageGrade.toFixed(2)}%</h3>
                <p className="text-xs text-white/80 mt-1">GPA actuel</p>
              </div>
            </div>
            <div className="h-1 bg-white/20">
              <div className="h-full bg-white" style={{ width: `${Math.min((averageGrade / 100) * 100, 100)}%` }}></div>
            </div>
          </div>

          {/* Total des notes */}
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden group">
            <div className="p-5">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                  <FaFileAlt className="text-white text-xl" />
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">Total des notes</p>
                <h3 className="text-2xl font-bold text-gray-900 dark:text-white">{grades.length}</h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  {isTeacher ? 'Notes attribuées' : 'Examens passés'}
                </p>
              </div>
            </div>
          </div>

          {/* Notes réussies */}
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden group">
            <div className="p-5">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-green-600 rounded-lg flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                  <FaCheckCircle className="text-white text-xl" />
                </div>
                <div className="flex items-center text-green-600 dark:text-green-400 text-sm font-semibold">
                  <FaArrowUp className="mr-1" />
                  <span>{passRate.toFixed(0)}%</span>
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">Notes réussies</p>
                <h3 className="text-2xl font-bold text-gray-900 dark:text-white">{passedGrades}</h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">≥ 60%</p>
              </div>
            </div>
          </div>

          {/* Notes échouées */}
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden group">
            <div className="p-5">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 bg-gradient-to-br from-red-500 to-red-600 rounded-lg flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                  <FaTimesCircle className="text-white text-xl" />
                </div>
                <div className="flex items-center text-red-600 dark:text-red-400 text-sm font-semibold">
                  <FaArrowDown className="mr-1" />
                  <span>{failedGrades}</span>
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">Notes échouées</p>
                <h3 className="text-2xl font-bold text-gray-900 dark:text-white">{failedGrades}</h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">&lt; 50%</p>
              </div>
            </div>
          </div>
        </div>

        {/* Filters pour enseignants */}
        {isTeacher && (
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm p-6 mb-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <FaSearch className="text-gray-400 dark:text-gray-500" />
                </div>
                <input
                  type="text"
                  placeholder="Rechercher un étudiant ou un cours..."
                  className="w-full pl-12 pr-4 py-3 border-2 border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-700 dark:text-white transition"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <FaFilter className="text-gray-400 dark:text-gray-500" />
                </div>
                <select
                  className="w-full pl-12 pr-10 py-3 border-2 border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 bg-white dark:bg-gray-700 dark:text-white appearance-none cursor-pointer transition"
                  value={courseFilter}
                  onChange={(e) => setCourseFilter(e.target.value)}
                >
                  <option value="">Tous les cours</option>
                  {/* Les options de cours seraient chargées depuis l'API */}
                </select>
              </div>
            </div>
          </div>
        )}

        {/* Grades Table */}
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center">
                  <FaChartLine className="text-blue-600 dark:text-blue-400" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Détails des notes</h2>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    {isTeacher ? 'Historique complet des notes attribuées' : 'Historique complet de vos examens'}
                  </p>
                </div>
              </div>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-700/50">
                <tr>
                  {isTeacher && (
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                      Étudiant
                    </th>
                  )}
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                    Cours
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                    Examen
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                    Score
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                    Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                    Statut
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {filteredGrades.length > 0 ? (
                  filteredGrades.map((grade, index) => {
                    const pourcentage = Number(grade.pourcentage) || 0
                    const isPassed = pourcentage >= 60
                    const isPassable = pourcentage >= 50 && pourcentage < 60
                    const isFailed = pourcentage < 50
                    
                    return (
                      <tr key={grade.id || index} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                        {isTeacher && (
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center">
                              <div className="w-8 h-8 bg-gradient-to-br from-blue-400 to-blue-600 rounded-full flex items-center justify-center text-white font-semibold text-xs mr-3">
                                {grade.studentName?.[0] || 'E'}
                              </div>
                              <div className="text-sm font-medium text-gray-900 dark:text-white">
                                {grade.studentName || 'Étudiant'}
                              </div>
                            </div>
                          </td>
                        )}
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <div className={`w-2 h-2 rounded-full mr-3 ${
                              isPassed ? 'bg-green-500' : isPassable ? 'bg-yellow-500' : 'bg-red-500'
                            }`}></div>
                            <div className="text-sm font-medium text-gray-900 dark:text-white">
                              {grade.courseName || 'N/A'}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900 dark:text-white">
                            {grade.examName || 'N/A'}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <span className={`text-lg font-bold ${
                              isPassed ? 'text-green-600 dark:text-green-400' : isPassable ? 'text-yellow-600 dark:text-yellow-400' : 'text-red-600 dark:text-red-400'
                            }`}>
                              {grade.score || 0}/{grade.max_score || 100}
                            </span>
                            <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                              isPassed 
                                ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300' 
                                : isPassable
                                ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300'
                                : 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300'
                            }`}>
                              {grade.pourcentage ? Number(grade.pourcentage).toFixed(1) : 0}%
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center text-sm text-gray-600 dark:text-gray-400">
                            <FaCalendarAlt className="mr-2 text-gray-400 dark:text-gray-500" />
                            {new Date(grade.date_examen).toLocaleDateString('fr-FR', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric'
                            })}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold ${
                            isPassed 
                              ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300' 
                              : isPassable
                              ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300'
                              : 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300'
                          }`}>
                            {isPassed ? (
                              <>
                                <FaCheckCircle className="text-xs" />
                                Réussi
                              </>
                            ) : isPassable ? (
                              <>
                                <FaExclamationCircle className="text-xs" />
                                Passable
                              </>
                            ) : (
                              <>
                                <FaTimesCircle className="text-xs" />
                                Échec
                              </>
                            )}
                          </span>
                        </td>
                      </tr>
                    )
                  })
                ) : (
                  <tr>
                    <td colSpan={isTeacher ? 6 : 5} className="px-6 py-16 text-center">
                      <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                        <FaFileAlt className="text-gray-400 dark:text-gray-500 text-2xl" />
                      </div>
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                        {isTeacher ? 'Aucune note attribuée' : 'Aucune note disponible'}
                      </h3>
                      <p className="text-gray-600 dark:text-gray-400">
                        {isTeacher 
                          ? 'Les notes que vous attribuez apparaîtront ici'
                          : 'Vos notes apparaîtront ici après avoir passé des examens'}
                      </p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          {data?.pages > 1 && (
            <Pagination
              currentPage={currentPage}
              totalPages={data.pages}
              onPageChange={setCurrentPage}
              totalItems={data.total}
              itemsPerPage={itemsPerPage}
            />
          )}
        </div>
      </div>
    </div>
  )
}

export default Grades
