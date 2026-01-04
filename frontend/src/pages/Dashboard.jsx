import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { dashboardService } from '../services/dashboardService'
import { useAuth } from '../contexts/AuthContext'
import { 
  FaBook, 
  FaClipboardList, 
  FaComments, 
  FaChartLine,
  FaGraduationCap,
  FaCalendarAlt,
  FaUsers,
  FaUserGraduate,
  FaChalkboardTeacher,
  FaTrophy,
  FaFileAlt,
  FaArrowUp,
  FaClock,
  FaCheckCircle,
  FaPlus,
  FaEdit,
  FaEye,
  FaChartBar,
  FaExclamationTriangle,
  FaCrown,
  FaCog
} from 'react-icons/fa'
import { HiTrendingUp } from 'react-icons/hi'

// Dashboard pour étudiants
const StudentDashboard = ({ dashboardData }) => {
  const enrolledCourses = dashboardData?.enrolledCourses?.length || 0
  const upcomingExams = dashboardData?.upcomingExams || []
  // Compter les examens disponibles (pas encore soumis)
  const availableExams = upcomingExams.filter(e => !e.hasSubmission).length
  // Compter les examens complétés (soumis et notés)
  const completedExams = upcomingExams.filter(e => e.hasSubmission && e.submissionStatus === 'graded').length
  const unreadMessages = dashboardData?.unreadMessages || 0
  const gpa = dashboardData?.gpa || 0
  const recentGrades = dashboardData?.recentGrades || []
  // Les cours complétés sont calculés côté serveur de manière cohérente
  const completedCourses = dashboardData?.completedCourses || 0
  // La progression moyenne est calculée côté serveur pour éviter les incohérences
  const averageProgress = dashboardData?.averageProgress || 0

  return (
    <>
      {/* Stats Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden group">
          <div className="p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                <FaBook className="text-white text-xl" />
              </div>
              <div className="flex items-center text-green-600 text-sm font-semibold">
                <FaArrowUp className="mr-1" />
                <span>+12%</span>
              </div>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">Mes Cours</p>
              <h3 className="text-2xl font-bold text-gray-900 dark:text-white">{enrolledCourses}</h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Cours actifs</p>
            </div>
          </div>
          <div className="h-1 bg-gray-100 dark:bg-gray-700">
            <div className="h-full bg-gradient-to-r from-blue-500 to-blue-600" style={{ width: `${Math.min((enrolledCourses / 10) * 100, 100)}%` }}></div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden group">
          <div className="p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                <FaClipboardList className="text-white text-xl" />
              </div>
              <div className="flex items-center text-orange-600 text-sm font-semibold">
                <FaClock className="mr-1" />
                <span>{availableExams}</span>
              </div>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">Examens disponibles</p>
              <h3 className="text-2xl font-bold text-gray-900 dark:text-white">{availableExams}</h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">À passer</p>
            </div>
          </div>
          <div className="h-1 bg-gray-100 dark:bg-gray-700">
            <div className="h-full bg-gradient-to-r from-orange-500 to-orange-600" style={{ width: `${Math.min((availableExams / 5) * 100, 100)}%` }}></div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden group">
          <div className="p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-green-600 rounded-lg flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                <FaComments className="text-white text-xl" />
              </div>
              {unreadMessages > 0 && (
                <div className="flex items-center justify-center w-6 h-6 bg-red-500 rounded-full">
                  <span className="text-white text-xs font-bold">{unreadMessages}</span>
                </div>
              )}
            </div>
            <div>
              <p className="text-sm font-medium text-gray-600 mb-1">Messages</p>
              <h3 className="text-2xl font-bold text-gray-900">{unreadMessages}</h3>
              <p className="text-xs text-gray-500 mt-1">Non lus</p>
            </div>
          </div>
          <div className="h-1 bg-gray-100">
            <div className="h-full bg-gradient-to-r from-green-500 to-green-600" style={{ width: `${Math.min((unreadMessages / 10) * 100, 100)}%` }}></div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-purple-600 to-purple-700 rounded-lg border border-purple-500 shadow-lg hover:shadow-xl transition-all duration-200 overflow-hidden group text-white">
          <div className="p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-white/20 backdrop-blur-sm rounded-lg flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                <FaTrophy className="text-white text-xl" />
              </div>
              <div className="flex items-center text-white/90 text-sm font-semibold">
                <HiTrendingUp className="mr-1" />
                <span>+5.2%</span>
              </div>
            </div>
            <div>
              <p className="text-sm font-medium text-white/90 mb-1">Moyenne générale</p>
              <h3 className="text-3xl font-bold text-white">{gpa.toFixed(2)}</h3>
              <p className="text-xs text-white/80 mt-1">GPA actuel (sur 100)</p>
            </div>
          </div>
          <div className="h-1 bg-white/20">
            <div className="h-full bg-white" style={{ width: `${Math.min(gpa, 100)}%` }}></div>
          </div>
        </div>
      </div>

      {/* Secondary Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 mb-6">
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm p-4 hover:shadow-md transition">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Cours complétés</p>
              <h4 className="text-xl font-bold text-gray-900 dark:text-white">{completedCourses}</h4>
            </div>
            <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center">
              <FaCheckCircle className="text-blue-600 dark:text-blue-400" />
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm p-4 hover:shadow-md transition">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Progression moyenne</p>
              <h4 className="text-xl font-bold text-gray-900 dark:text-white">{averageProgress}%</h4>
            </div>
            <div className="w-10 h-10 bg-green-100 dark:bg-green-900/30 rounded-lg flex items-center justify-center">
              <HiTrendingUp className="text-green-600 dark:text-green-400" />
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm p-4 hover:shadow-md transition">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Notes récentes</p>
              <h4 className="text-xl font-bold text-gray-900 dark:text-white">{recentGrades.length}</h4>
            </div>
            <div className="w-10 h-10 bg-purple-100 dark:bg-purple-900/30 rounded-lg flex items-center justify-center">
              <FaFileAlt className="text-purple-600 dark:text-purple-400" />
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Mes Cours */}
        <div className="lg:col-span-2 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
          <div className="p-6 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center">
                  <FaBook className="text-blue-600 dark:text-blue-400" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Mes Cours</h2>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Vos cours actifs</p>
                </div>
              </div>
              <Link
                to="/courses"
                className="text-sm font-medium text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 flex items-center gap-1"
              >
                Voir tout
                <FaArrowUp className="rotate-45 text-xs" />
              </Link>
            </div>
          </div>
          <div className="p-6">
            {dashboardData?.enrolledCourses?.length > 0 ? (
              <div className="space-y-4">
                {dashboardData.enrolledCourses.slice(0, 5).map((course) => (
                  <Link
                    key={course._id}
                    to={`/courses/${course._id}`}
                    className="block p-4 rounded-lg border border-gray-200 dark:border-gray-700 hover:border-primary-300 dark:hover:border-primary-600 hover:bg-primary-50/50 dark:hover:bg-primary-900/20 transition-all group"
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex-1">
                        <h3 className="font-semibold text-gray-900 dark:text-white group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors mb-1">
                          {course.title}
                        </h3>
                        <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-1">{course.description || 'Aucune description'}</p>
                      </div>
                      <div className="ml-4">
                        <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center shadow-sm">
                          <FaGraduationCap className="text-white" />
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center justify-between mt-3">
                      <div className="flex-1">
                        <div className="flex items-center justify-between text-xs text-gray-600 dark:text-gray-400 mb-1">
                          <span>Progression</span>
                          <span className="font-semibold">{course.progress || 0}%</span>
                        </div>
                        <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2 overflow-hidden">
                          <div
                            className="bg-gradient-to-r from-blue-500 to-blue-600 h-2 rounded-full transition-all duration-300"
                            style={{ width: `${course.progress || 0}%` }}
                          ></div>
                        </div>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                  <FaBook className="text-gray-400 dark:text-gray-500 text-2xl" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Aucun cours inscrit</h3>
                <p className="text-gray-600 dark:text-gray-400 mb-4">Commencez votre parcours d'apprentissage</p>
                <Link
                  to="/courses"
                  className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition font-medium"
                >
                  <FaBook className="text-sm" />
                  Explorer les cours
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Examens disponibles */}
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
          <div className="p-6 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-orange-100 dark:bg-orange-900/30 rounded-lg flex items-center justify-center">
                  <FaClipboardList className="text-orange-600 dark:text-orange-400" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Examens</h2>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Disponibles</p>
                </div>
              </div>
              <Link
                to="/exams"
                className="text-sm font-medium text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300"
              >
                Voir tout
              </Link>
            </div>
          </div>
          <div className="p-6">
            {dashboardData?.upcomingExams?.length > 0 ? (
              <div className="space-y-4">
                {dashboardData.upcomingExams.slice(0, 5).map((exam) => {
                  const hasSubmission = exam.hasSubmission || false
                  const isPending = exam.submissionStatus === 'pending'
                  const isPassed = exam.isPassed || false
                  
                  return (
                    <Link
                      key={exam._id}
                      to={`/exams/${exam._id}`}
                      className={`block p-4 rounded-lg border transition-all group ${
                        isPending
                          ? 'border-orange-300 dark:border-orange-600 bg-orange-50/50 dark:bg-orange-900/20'
                          : hasSubmission && isPassed
                          ? 'border-green-300 dark:border-green-600 bg-green-50/50 dark:bg-green-900/20'
                          : hasSubmission && !isPassed
                          ? 'border-red-300 dark:border-red-600 bg-red-50/50 dark:bg-red-900/20'
                          : 'border-gray-200 dark:border-gray-700 hover:border-orange-300 dark:hover:border-orange-600 hover:bg-orange-50/50 dark:hover:bg-orange-900/20'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${
                          isPending
                            ? 'bg-orange-500 dark:bg-orange-600'
                            : hasSubmission && isPassed
                            ? 'bg-green-500 dark:bg-green-600'
                            : hasSubmission && !isPassed
                            ? 'bg-red-500 dark:bg-red-600'
                            : 'bg-gradient-to-br from-orange-500 to-orange-600'
                        }`}>
                          {isPending ? (
                            <FaClock className="text-white text-sm" />
                          ) : hasSubmission ? (
                            <FaCheckCircle className="text-white text-sm" />
                          ) : (
                            <FaClipboardList className="text-white text-sm" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold text-gray-900 dark:text-white group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-colors mb-1 line-clamp-2">
                            {exam.title}
                          </h3>
                          <div className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-400">
                            <FaClock className="text-orange-500 dark:text-orange-400" />
                            <span>Durée: {exam.duration} min</span>
                            {isPending && (
                              <span className="ml-auto text-orange-600 dark:text-orange-400 font-medium">
                                En attente
                              </span>
                            )}
                            {hasSubmission && !isPending && (
                              <span className={`ml-auto font-medium ${
                                isPassed
                                  ? 'text-green-600 dark:text-green-400'
                                  : 'text-red-600 dark:text-red-400'
                              }`}>
                                {isPassed ? 'Réussi' : 'Échoué'}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </Link>
                  )
                })}
              </div>
            ) : (
              <div className="text-center py-8">
                <div className="w-12 h-12 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-3">
                  <FaClipboardList className="text-gray-400 dark:text-gray-500" />
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Aucun examen disponible</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  )
}

// Dashboard pour enseignants
const TeacherDashboard = ({ dashboardData }) => {
  const { user } = useAuth()
  const userRole = user?.role || 'teacher'
  const myCourses = dashboardData?.myCourses || []
  const totalStudents = dashboardData?.totalStudents || 0
  const pendingExams = dashboardData?.pendingExams || 0
  const averageRating = dashboardData?.averageRating || 0

  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm hover:shadow-md transition-all p-5 group">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
              <FaBook className="text-white text-xl" />
            </div>
          </div>
          <p className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">Mes Cours</p>
          <h3 className="text-2xl font-bold text-gray-900 dark:text-white">{myCourses.length}</h3>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Cours créés</p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm hover:shadow-md transition-all p-5 group">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-green-600 rounded-lg flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
              <FaUsers className="text-white text-xl" />
            </div>
          </div>
          <p className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">Étudiants</p>
          <h3 className="text-2xl font-bold text-gray-900 dark:text-white">{totalStudents}</h3>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Total inscrits</p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm hover:shadow-md transition-all p-5 group">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
              <FaClipboardList className="text-white text-xl" />
            </div>
          </div>
          <p className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">Examens en attente</p>
          <h3 className="text-2xl font-bold text-gray-900 dark:text-white">{pendingExams}</h3>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">À corriger</p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm hover:shadow-md transition-all p-5 group">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-purple-600 rounded-lg flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
              <FaTrophy className="text-white text-xl" />
            </div>
          </div>
          <p className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">Note moyenne</p>
          <h3 className="text-2xl font-bold text-gray-900 dark:text-white">{averageRating.toFixed(1)}/5</h3>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Évaluations</p>
        </div>
      </div>

      {/* Mes Cours */}
      <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm mb-6">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center">
                <FaBook className="text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Mes Cours</h2>
                <p className="text-sm text-gray-600 dark:text-gray-400">Gérez vos cours</p>
              </div>
            </div>
            {userRole === 'teacher' && (
              <Link
                to="/courses/create"
                className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition font-medium"
              >
                <FaPlus /> Créer un cours
              </Link>
            )}
          </div>
        </div>
        <div className="p-6">
          {myCourses.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {myCourses.map((course) => (
                <Link
                  key={course._id}
                  to={`/courses/${course._id}`}
                  className="block p-4 rounded-lg border border-gray-200 dark:border-gray-700 hover:border-primary-300 dark:hover:border-primary-600 hover:bg-primary-50/50 dark:hover:bg-primary-900/20 transition-all group"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-900 dark:text-white group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors mb-1">
                        {course.title}
                      </h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2">{course.description || 'Aucune description'}</p>
                    </div>
                    <div className="ml-4">
                      <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center shadow-sm">
                        <FaGraduationCap className="text-white text-sm" />
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-1 text-gray-600 dark:text-gray-400">
                        <FaUsers className="text-xs" />
                        <span>{course.stats?.totalEnrollments || 0} étudiants</span>
                      </div>
                      <div className="flex items-center gap-1 text-gray-600 dark:text-gray-400">
                        <FaTrophy className="text-xs" />
                        <span>{course.stats?.averageRating?.toFixed(1) || '0.0'}/5</span>
                      </div>
                    </div>
                    {!course.isPublished && (
                      <span className="px-2 py-1 bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300 rounded-full text-xs font-semibold">
                        Brouillon
                      </span>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                <FaBook className="text-gray-400 dark:text-gray-500 text-2xl" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Aucun cours créé</h3>
              <p className="text-gray-600 dark:text-gray-400 mb-4">Commencez par créer votre premier cours</p>
              <Link
                to="/courses/create"
                className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition font-medium"
              >
                <FaPlus /> Créer un cours
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Actions rapides */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {userRole === 'teacher' && (
          <Link
            to="/courses/create"
            className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm p-6 hover:border-primary-300 dark:hover:border-primary-600 hover:shadow-md transition-all group"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-gradient-to-br from-primary-500 to-primary-600 rounded-lg flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform">
                <FaPlus className="text-white" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900 dark:text-white group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors">Créer un cours</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">Nouveau cours</p>
              </div>
            </div>
          </Link>
        )}

        <Link
          to="/exams"
          className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm p-6 hover:border-orange-300 dark:hover:border-orange-600 hover:shadow-md transition-all group"
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform">
              <FaClipboardList className="text-white" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900 dark:text-white group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-colors">Gérer les examens</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">Créer et corriger</p>
            </div>
          </div>
        </Link>

        <Link
          to="/grades"
          className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm p-6 hover:border-purple-300 dark:hover:border-purple-600 hover:shadow-md transition-all group"
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-purple-600 rounded-lg flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform">
              <FaChartBar className="text-white" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900 dark:text-white group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors">Voir les notes</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">Statistiques</p>
            </div>
          </div>
        </Link>
      </div>
    </>
  )
}

// Dashboard pour admin
const AdminDashboard = ({ dashboardData }) => {
  const totalUsers = dashboardData?.totalUsers || 0
  const totalCourses = dashboardData?.totalCourses || 0
  const totalExams = dashboardData?.totalExams || 0
  const activeUsers = dashboardData?.activeUsers || 0
  const publishedCourses = dashboardData?.publishedCourses || 0
  const totalStudents = dashboardData?.totalStudents || 0
  const totalTeachers = dashboardData?.totalTeachers || 0

  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm hover:shadow-md transition-all p-5 group">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
              <FaUsers className="text-white text-xl" />
            </div>
          </div>
          <p className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">Utilisateurs</p>
          <h3 className="text-2xl font-bold text-gray-900 dark:text-white">{totalUsers}</h3>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{activeUsers} actifs</p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm hover:shadow-md transition-all p-5 group">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-green-600 rounded-lg flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
              <FaBook className="text-white text-xl" />
            </div>
          </div>
          <p className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">Cours</p>
          <h3 className="text-2xl font-bold text-gray-900 dark:text-white">{totalCourses}</h3>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{publishedCourses} publiés</p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm hover:shadow-md transition-all p-5 group">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
              <FaClipboardList className="text-white text-xl" />
            </div>
          </div>
          <p className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">Examens</p>
          <h3 className="text-2xl font-bold text-gray-900 dark:text-white">{totalExams}</h3>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Total créés</p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm hover:shadow-md transition-all p-5 group">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-purple-600 rounded-lg flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
              <FaUserGraduate className="text-white text-xl" />
            </div>
          </div>
          <p className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">Étudiants</p>
          <h3 className="text-2xl font-bold text-gray-900 dark:text-white">{totalStudents}</h3>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{totalTeachers} enseignants</p>
        </div>
      </div>

      {/* Statistiques détaillées */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center">
              <FaUsers className="text-blue-600 dark:text-blue-400" />
            </div>
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Répartition des utilisateurs</h2>
          </div>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
              <div className="flex items-center gap-2">
                <FaGraduationCap className="text-blue-600 dark:text-blue-400" />
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Étudiants</span>
              </div>
              <span className="text-lg font-bold text-gray-900 dark:text-white">{totalStudents}</span>
            </div>
            <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
              <div className="flex items-center gap-2">
                <FaChalkboardTeacher className="text-green-600 dark:text-green-400" />
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Enseignants</span>
              </div>
              <span className="text-lg font-bold text-gray-900 dark:text-white">{totalTeachers}</span>
            </div>
            <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
              <div className="flex items-center gap-2">
                <FaCrown className="text-purple-600 dark:text-purple-400" />
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Administrateurs</span>
              </div>
              <span className="text-lg font-bold text-gray-900 dark:text-white">{totalUsers - totalStudents - totalTeachers}</span>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-green-100 dark:bg-green-900/30 rounded-lg flex items-center justify-center">
              <FaBook className="text-green-600 dark:text-green-400" />
            </div>
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Statistiques des cours</h2>
          </div>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Total de cours</span>
              <span className="text-lg font-bold text-gray-900 dark:text-white">{totalCourses}</span>
            </div>
            <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Cours publiés</span>
              <span className="text-lg font-bold text-green-600 dark:text-green-400">{publishedCourses}</span>
            </div>
            <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Cours en brouillon</span>
              <span className="text-lg font-bold text-orange-600 dark:text-orange-400">{totalCourses - publishedCourses}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Actions rapides */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link
          to="/users"
          className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm p-6 hover:border-blue-300 dark:hover:border-blue-600 hover:shadow-md transition-all group"
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform">
              <FaUsers className="text-white" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">Gérer les utilisateurs</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">Voir et modifier</p>
            </div>
          </div>
        </Link>

        <Link
          to="/courses"
          className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm p-6 hover:border-green-300 dark:hover:border-green-600 hover:shadow-md transition-all group"
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-green-600 rounded-lg flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform">
              <FaBook className="text-white" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900 dark:text-white group-hover:text-green-600 dark:group-hover:text-green-400 transition-colors">Gérer les cours</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">Tous les cours</p>
            </div>
          </div>
        </Link>

        <Link
          to="/settings"
          className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm p-6 hover:border-purple-300 dark:hover:border-purple-600 hover:shadow-md transition-all group"
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-purple-600 rounded-lg flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform">
              <FaCog className="text-white" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900 dark:text-white group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors">Paramètres</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">Configuration</p>
            </div>
          </div>
        </Link>
      </div>
    </>
  )
}

// Composant principal Dashboard
const Dashboard = () => {
  const { user } = useAuth()
  const userRole = user?.role || 'student'

  const { data: dashboardData, isLoading } = useQuery({
    queryKey: ['dashboard', userRole],
    queryFn: async () => {
      // Appeler différentes APIs selon le rôle
      if (userRole === 'student') {
        const response = await dashboardService.getDashboardStats()
        return response.data
      } else if (userRole === 'teacher') {
        const response = await dashboardService.getTeacherDashboard()
        return response.data
      } else if (userRole === 'admin') {
        const response = await dashboardService.getAdminDashboard()
        return response.data
      }
      return {}
    }
  })

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center">
          <div className="spinner mx-auto mb-4"></div>
          <p className="text-gray-600">Chargement du dashboard...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 mb-6 rounded-lg shadow-sm">
        <div className="px-6 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-1">
                Bienvenue, {user?.first_name} {user?.last_name}
              </h1>
              <p className="text-gray-600 dark:text-gray-400">
                {userRole === 'student' && 'Voici un aperçu de votre activité d\'apprentissage'}
                {userRole === 'teacher' && 'Gérez vos cours et vos étudiants'}
                {userRole === 'admin' && 'Tableau de bord administrateur - Vue d\'ensemble de la plateforme'}
              </p>
            </div>
            <div className="hidden md:flex items-center gap-3">
              <div className="w-12 h-12 bg-primary-100 dark:bg-primary-900/30 rounded-full flex items-center justify-center">
                <FaUserGraduate className="text-primary-600 dark:text-primary-400 text-xl" />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="px-6 pb-6">
        {userRole === 'student' && <StudentDashboard dashboardData={dashboardData} />}
        {userRole === 'teacher' && <TeacherDashboard dashboardData={dashboardData} />}
        {userRole === 'admin' && <AdminDashboard dashboardData={dashboardData} />}
      </div>
    </div>
  )
}

export default Dashboard
