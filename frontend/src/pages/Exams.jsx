import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router-dom'
import { examService } from '../services/examService'
import { useAuth } from '../contexts/AuthContext'
import Pagination from '../components/Pagination'
import { 
  FaClipboardList, 
  FaCalendarAlt, 
  FaClock, 
  FaQuestionCircle,
  FaCheckCircle,
  FaExclamationCircle,
  FaTimesCircle,
  FaPlus,
  FaEdit,
  FaEye,
  FaUsers,
  FaChartBar
} from 'react-icons/fa'

const Exams = () => {
  const { user } = useAuth()
  const navigate = useNavigate()
  const isTeacher = user?.role === 'teacher' || user?.role === 'admin'
  const isStudent = user?.role === 'student'
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 12

  const { data, isLoading, error } = useQuery({
    queryKey: ['exams', isTeacher ? 'my' : 'all', user?.id, currentPage],
    queryFn: async () => {
      try {
        if (isTeacher) {
          // Les enseignants voient leurs propres examens
          // S'assurer que l'ID est converti en string
          const userId = user?.id?.toString() || String(user?.id)
          const response = await examService.getAllExams({ 
            createdBy: userId,
            page: currentPage,
            limit: itemsPerPage
          })
          console.log('📚 [Exams] Réponse getAllExams (teacher):', response)
          return response
        } else {
          // Les étudiants voient tous les examens publiés des cours auxquels ils sont inscrits
          // Le backend filtre automatiquement par inscription
          const response = await examService.getAllExams({ 
            page: currentPage,
            limit: itemsPerPage
          })
          console.log('📚 [Exams] Réponse getAllExams (student):', response)
          console.log('📚 [Exams] Exams dans la réponse:', response?.exams)
          console.log('📚 [Exams] Nombre d\'examens:', response?.exams?.length)
          return response
        }
      } catch (err) {
        console.error('❌ [Exams] Erreur lors de la récupération des examens:', err)
        throw err
      }
    },
    enabled: !!user?.id, // Attendre que l'utilisateur soit chargé
    retry: 1
  })

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50 dark:bg-gray-900">
        <div className="text-center">
          <div className="spinner mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Chargement des examens...</p>
        </div>
      </div>
    )
  }

  // Debug: afficher les données reçues
  console.log('🔍 [Exams] Données complètes:', data)
  console.log('🔍 [Exams] User:', user)
  console.log('🔍 [Exams] isTeacher:', isTeacher)
  console.log('🔍 [Exams] Error:', error)
  
  const exams = data?.exams || data?.data?.exams || []
  console.log('🔍 [Exams] Exams extraits:', exams)
  console.log('🔍 [Exams] Nombre d\'examens:', exams.length)
  
  const stats = {
    total: exams.length,
    available: exams.filter(e => !e.hasSubmission && e.isPublished).length, // Disponible si pas encore soumis
    upcoming: exams.filter(e => !e.hasSubmission && e.isPublished).length, // Même logique que disponible
    completed: exams.filter(e => e.hasSubmission).length, // Basé sur les soumissions réelles
    published: exams.filter(e => e.isPublished).length,
    draft: exams.filter(e => !e.isPublished).length
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 mb-6 rounded-lg shadow-sm">
        <div className="px-6 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-1">
                {isTeacher ? 'Gérer les Examens' : 'Mes Examens'}
              </h1>
              <p className="text-gray-600 dark:text-gray-400">
                {isTeacher 
                  ? 'Créez et gérez vos examens' 
                  : 'Passez vos examens en ligne'}
              </p>
            </div>
            <div className="flex items-center gap-3">
              {isTeacher && (
                <button
                  onClick={() => navigate('/exams/create')}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition font-semibold"
                >
                  <FaPlus />
                  Créer un examen
                </button>
              )}
              <div className="hidden md:flex items-center gap-3">
                <div className="w-12 h-12 bg-orange-100 dark:bg-orange-900/30 rounded-full flex items-center justify-center">
                  <FaClipboardList className="text-orange-600 dark:text-orange-400 text-xl" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="px-6 pb-6">
        {/* Stats Summary */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm p-5 hover:shadow-md transition">
            <div className="flex items-center justify-between mb-4">
              <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center">
                <FaClipboardList className="text-blue-600 dark:text-blue-400" />
              </div>
            </div>
            <p className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">Total</p>
            <h3 className="text-2xl font-bold text-gray-900 dark:text-white">{stats.total}</h3>
          </div>

          {isTeacher ? (
            <>
              <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm p-5 hover:shadow-md transition">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-10 h-10 bg-green-100 dark:bg-green-900/30 rounded-lg flex items-center justify-center">
                    <FaCheckCircle className="text-green-600 dark:text-green-400" />
                  </div>
                </div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">Publiés</p>
                <h3 className="text-2xl font-bold text-gray-900 dark:text-white">{stats.published}</h3>
              </div>
              <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm p-5 hover:shadow-md transition">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-10 h-10 bg-yellow-100 dark:bg-yellow-900/30 rounded-lg flex items-center justify-center">
                    <FaEdit className="text-yellow-600 dark:text-yellow-400" />
                  </div>
                </div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">Brouillons</p>
                <h3 className="text-2xl font-bold text-gray-900 dark:text-white">{stats.draft}</h3>
              </div>
              <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm p-5 hover:shadow-md transition">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-10 h-10 bg-purple-100 dark:bg-purple-900/30 rounded-lg flex items-center justify-center">
                    <FaUsers className="text-purple-600 dark:text-purple-400" />
                  </div>
                </div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">Soumissions</p>
                <h3 className="text-2xl font-bold text-gray-900 dark:text-white">{stats.past}</h3>
              </div>
            </>
          ) : (
            <>
              <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm p-5 hover:shadow-md transition">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-10 h-10 bg-green-100 dark:bg-green-900/30 rounded-lg flex items-center justify-center">
                    <FaCheckCircle className="text-green-600 dark:text-green-400" />
                  </div>
                </div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">Disponibles</p>
                <h3 className="text-2xl font-bold text-gray-900 dark:text-white">{stats.available}</h3>
              </div>
              <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm p-5 hover:shadow-md transition">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-10 h-10 bg-orange-100 dark:bg-orange-900/30 rounded-lg flex items-center justify-center">
                    <FaExclamationCircle className="text-orange-600 dark:text-orange-400" />
                  </div>
                </div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">À venir</p>
                <h3 className="text-2xl font-bold text-gray-900 dark:text-white">{stats.upcoming}</h3>
              </div>
              <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm p-5 hover:shadow-md transition">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-10 h-10 bg-gray-100 dark:bg-gray-700 rounded-lg flex items-center justify-center">
                    <FaTimesCircle className="text-gray-600 dark:text-gray-400" />
                  </div>
                </div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">Terminés</p>
                <h3 className="text-2xl font-bold text-gray-900 dark:text-white">{stats.completed}</h3>
              </div>
            </>
          )}
        </div>

        {/* Exams List */}
        <div className="space-y-4">
          {exams.length > 0 ? (
            exams.map((exam) => {
              const hasSubmission = exam.hasSubmission || false
              const submissionStatus = exam.submissionStatus // 'pending', 'graded', etc.
              const isPassed = exam.isPassed || false
              const isAvailable = !hasSubmission // Disponible si pas encore soumis
              const isCompleted = hasSubmission && submissionStatus === 'graded' // Complété si noté
              const isPending = hasSubmission && submissionStatus === 'pending' // En attente de correction

              return (
                <div
                  key={exam._id}
                  className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm hover:shadow-md hover:border-primary-300 dark:hover:border-primary-600 transition-all group"
                >
                  <div className="p-6">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-3">
                          <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform">
                            <FaClipboardList className="text-white" />
                          </div>
                          <div className="flex-1">
                            <h3 className="text-xl font-semibold text-gray-900 dark:text-white group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors mb-1">
                              {exam.title}
                            </h3>
                            <p className="text-gray-600 dark:text-gray-400 line-clamp-2">{exam.description}</p>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold ${
                              isPending
                                ? 'bg-orange-100 dark:bg-orange-900/30 text-orange-800 dark:text-orange-300'
                                : isCompleted
                                ? isPassed
                                  ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300'
                                  : 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300'
                                : isAvailable 
                                ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300' 
                                : 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-300'
                            }`}>
                              {isPending ? (
                                <>
                                  <FaClock className="text-xs" />
                                  En attente
                                </>
                              ) : isCompleted ? (
                                <>
                                  <FaCheckCircle className="text-xs" />
                                  {isPassed ? 'Réussi' : 'Échoué'}
                                </>
                              ) : isAvailable ? (
                                <>
                                  <FaCheckCircle className="text-xs" />
                                  Disponible
                                </>
                              ) : null}
                            </span>
                            {isTeacher && (
                              <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold ${
                                exam.isPublished
                                  ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300'
                                  : 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300'
                              }`}>
                                {exam.isPublished ? 'Publié' : 'Brouillon'}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-4 mt-4 text-sm text-gray-600 dark:text-gray-400">
                          <div className="flex items-center gap-2">
                            <FaClock className="text-blue-500" />
                            <span>Durée: {exam.duration} min</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <FaQuestionCircle className="text-purple-500" />
                            <span>{exam.questions?.length || 0} questions</span>
                          </div>
                          {isTeacher && exam.stats && (
                            <div className="flex items-center gap-2">
                              <FaUsers className="text-green-500" />
                              <span>{exam.stats.totalSubmissions || 0} soumissions</span>
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 ml-4">
                        {isTeacher ? (
                          <>
                            <Link
                              to={`/exams/${exam._id}/edit`}
                              className="p-2 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg transition"
                              title="Modifier"
                            >
                              <FaEdit />
                            </Link>
                            <Link
                              to={`/exams/${exam._id}/results`}
                              className="p-2 text-purple-600 dark:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-900/30 rounded-lg transition"
                              title="Voir les résultats"
                            >
                              <FaChartBar />
                            </Link>
                          </>
                        ) : isPending ? (
                          <span className="inline-flex items-center gap-2 px-4 py-2 bg-orange-200 dark:bg-orange-900/50 text-orange-800 dark:text-orange-300 rounded-lg font-semibold cursor-not-allowed">
                            <FaClock />
                            En attente de correction
                          </span>
                        ) : isCompleted ? (
                          <Link
                            to={`/exams/${exam._id}`}
                            className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition font-semibold"
                          >
                            <FaCheckCircle />
                            Voir les résultats {exam.score !== null && `(${Math.round(exam.score)}%)`}
                          </Link>
                        ) : isAvailable ? (
                          <Link
                            to={`/exams/${exam._id}`}
                            className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition font-semibold"
                          >
                            <FaEye />
                            Passer l'examen
                          </Link>
                        ) : (
                          <Link
                            to={`/exams/${exam._id}`}
                            className="inline-flex items-center gap-2 px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition font-semibold"
                          >
                            <FaEye />
                            Voir les détails
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )
            })
          ) : (
            <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm p-12 text-center">
              <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                <FaClipboardList className="text-gray-400 dark:text-gray-500 text-2xl" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                {isTeacher ? 'Aucun examen créé' : 'Aucun examen disponible'}
              </h3>
              <p className="text-gray-600 dark:text-gray-400 mb-4">
                {isTeacher 
                  ? 'Commencez par créer votre premier examen'
                  : 'Les examens apparaîtront ici lorsqu\'ils seront disponibles'}
              </p>
              {isTeacher && (
                <button
                  onClick={() => navigate('/exams/create')}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition font-semibold"
                >
                  <FaPlus />
                  Créer un examen
                </button>
              )}
            </div>
          )}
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

export default Exams
