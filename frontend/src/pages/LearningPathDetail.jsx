import { useParams, Link, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { learningPathService } from '../services/learningPathService'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import { 
  FaRoute,
  FaBook, 
  FaUsers, 
  FaClock,
  FaCheckCircle,
  FaArrowLeft,
  FaPlay,
  FaLock,
  FaGraduationCap
} from 'react-icons/fa'

const LearningPathDetail = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const toast = useToast()

  const { data, isLoading, error } = useQuery({
    queryKey: ['learningPath', id],
    queryFn: async () => {
      const response = await learningPathService.getLearningPathById(id)
      return response.data?.learningPath || response.learningPath
    }
  })

  const enrollMutation = useMutation({
    mutationFn: async () => {
      const response = await learningPathService.enrollInLearningPath(id)
      return response.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['learningPath', id])
      queryClient.invalidateQueries(['learningPaths'])
      toast.success('Inscription au parcours réussie !')
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Erreur lors de l\'inscription')
    }
  })

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center">
          <div className="spinner mx-auto mb-4"></div>
          <p className="text-gray-600">Chargement du parcours...</p>
        </div>
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center bg-white rounded-lg border border-gray-200 shadow-sm p-12 max-w-md">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <FaRoute className="text-red-600 text-2xl" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Parcours non trouvé</h2>
          <p className="text-gray-600 mb-4">Le parcours que vous recherchez n'existe pas ou a été supprimé.</p>
          <Link 
            to="/learning-paths" 
            className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition font-medium"
          >
            <FaArrowLeft />
            Retour aux parcours
          </Link>
        </div>
      </div>
    )
  }

  const learningPath = data
  const isStudent = user?.role === 'student'
  const isEnrolled = learningPath.isEnrolled || false

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero Section */}
      <div className="relative bg-gradient-to-br from-blue-600 to-blue-800 text-white overflow-hidden">
        <div className="relative px-6 py-12">
          <div className="max-w-7xl mx-auto">
            <div className="flex items-center gap-2 mb-4">
              <Link
                to="/learning-paths"
                className="text-white/80 hover:text-white transition flex items-center gap-2 text-sm"
              >
                <FaArrowLeft />
                Retour aux parcours
              </Link>
            </div>
            
            <div className="flex flex-wrap gap-3 mb-6">
              <span className="inline-flex items-center gap-2 px-4 py-2 bg-white/20 backdrop-blur-sm text-white rounded-full text-sm font-medium">
                <FaGraduationCap />
                {learningPath.category || 'Général'}
              </span>
              <span className="inline-flex items-center gap-2 px-4 py-2 bg-white/20 backdrop-blur-sm text-white rounded-full text-sm font-medium">
                <FaCheckCircle />
                {learningPath.level || 'Tous niveaux'}
              </span>
            </div>
            
            <div className="flex items-start justify-between gap-6">
              <div className="flex-1">
                <h1 className="text-4xl md:text-5xl font-bold mb-4">{learningPath.title}</h1>
                <p className="text-xl text-white/90 mb-8 max-w-3xl">{learningPath.description}</p>
                <div className="flex flex-wrap gap-6 mb-8">
                  <div className="flex items-center gap-2">
                    <div className="w-10 h-10 bg-white/20 backdrop-blur-sm rounded-lg flex items-center justify-center">
                      <FaBook className="text-white" />
                    </div>
                    <div>
                      <div className="text-sm text-white/80">Cours</div>
                      <div className="font-semibold">{learningPath.courses?.length || 0}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-10 h-10 bg-white/20 backdrop-blur-sm rounded-lg flex items-center justify-center">
                      <FaClock className="text-white" />
                    </div>
                    <div>
                      <div className="text-sm text-white/80">Durée estimée</div>
                      <div className="font-semibold">{learningPath.estimatedDuration || 0}h</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-10 h-10 bg-white/20 backdrop-blur-sm rounded-lg flex items-center justify-center">
                      <FaUsers className="text-white" />
                    </div>
                    <div>
                      <div className="text-sm text-white/80">Étudiants</div>
                      <div className="font-semibold">{learningPath.stats?.totalEnrollments || 0}</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Progress Section */}
            {isEnrolled && learningPath.progress && (
              <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Votre progression</h2>
                <div className="mb-4">
                  <div className="flex items-center justify-between text-sm mb-2">
                    <span className="text-gray-600">
                      {learningPath.progress.completed} sur {learningPath.progress.total} cours complétés
                    </span>
                    <span className="font-semibold text-gray-900">{learningPath.progress.percentage}%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-3">
                    <div
                      className="bg-blue-600 h-3 rounded-full transition-all"
                      style={{ width: `${learningPath.progress.percentage}%` }}
                    ></div>
                  </div>
                </div>
              </div>
            )}

            {/* Courses List */}
            <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-6">Cours du parcours</h2>
              <div className="space-y-4">
                {learningPath.courses && learningPath.courses.length > 0 ? (
                  learningPath.courses.map((courseItem, index) => {
                    const course = courseItem.courseId || courseItem
                    return (
                      <div
                        key={course._id || course.id || index}
                        className="flex items-center gap-4 p-4 border border-gray-200 rounded-lg hover:border-blue-300 hover:shadow-sm transition"
                      >
                        <div className="flex-shrink-0 w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                          <span className="text-blue-600 font-bold">{index + 1}</span>
                        </div>
                        <div className="flex-1">
                          <h3 className="font-semibold text-gray-900 mb-1">{course.title}</h3>
                          <p className="text-sm text-gray-600 line-clamp-2">{course.description}</p>
                          <div className="flex items-center gap-4 mt-2 text-sm text-gray-500">
                            <span className="flex items-center gap-1">
                              <FaBook className="text-xs" />
                              {course.category || 'Général'}
                            </span>
                            <span className="flex items-center gap-1">
                              <FaCheckCircle className="text-xs" />
                              {course.level || 'Tous niveaux'}
                            </span>
                          </div>
                        </div>
                        <div className="flex-shrink-0">
                          <Link
                            to={`/courses/${course._id || course.id}`}
                            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-medium"
                          >
                            <FaPlay className="text-xs" />
                            Voir le cours
                          </Link>
                        </div>
                      </div>
                    )
                  })
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    Aucun cours dans ce parcours
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-6 sticky top-24">
              {isStudent && (
                <>
                  {!isEnrolled ? (
                    <button
                      onClick={() => enrollMutation.mutate()}
                      disabled={enrollMutation.isLoading}
                      className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 transition font-semibold disabled:opacity-50 shadow-lg mb-4"
                    >
                      <FaCheckCircle />
                      {enrollMutation.isLoading ? 'Inscription...' : 'S\'inscrire au parcours'}
                    </button>
                  ) : (
                    <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-lg">
                      <div className="flex items-center gap-2 text-green-800 mb-2">
                        <FaCheckCircle />
                        <span className="font-semibold">Vous êtes inscrit</span>
                      </div>
                      <p className="text-sm text-green-700">
                        Continuez votre apprentissage en suivant les cours dans l'ordre.
                      </p>
                    </div>
                  )}
                </>
              )}

              <div className="space-y-4 pt-4 border-t border-gray-200">
                <div>
                  <h3 className="text-sm font-semibold text-gray-700 mb-2">Informations</h3>
                  <dl className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <dt className="text-gray-600">Cours</dt>
                      <dd className="font-semibold text-gray-900">{learningPath.courses?.length || 0}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-gray-600">Durée estimée</dt>
                      <dd className="font-semibold text-gray-900">{learningPath.estimatedDuration || 0}h</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-gray-600">Étudiants</dt>
                      <dd className="font-semibold text-gray-900">{learningPath.stats?.totalEnrollments || 0}</dd>
                    </div>
                  </dl>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default LearningPathDetail

