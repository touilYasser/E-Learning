import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { learningPathService } from '../services/learningPathService'
import { useAuth } from '../contexts/AuthContext'
import Pagination from '../components/Pagination'
import {
  FaRoute,
  FaBook,
  FaClock,
  FaUsers,
  FaArrowRight,
  FaCheckCircle,
  FaGraduationCap
} from 'react-icons/fa'

const LearningPaths = () => {
  const { user } = useAuth()
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 9

  const { data, isLoading, error } = useQuery({
    queryKey: ['learningPaths', currentPage],
    queryFn: async () => {
      const response = await learningPathService.getAllLearningPaths({
        page: currentPage,
        limit: itemsPerPage
      })
      // Le backend retourne { success, data: { learningPaths } }
      return response.data || response
    }
  })

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50 dark:bg-gray-900">
        <div className="text-center">
          <div className="spinner mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Chargement des parcours...</p>
        </div>
      </div>
    )
  }

  const learningPaths = data?.learningPaths || data?.data?.learningPaths || []

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50 dark:bg-gray-900">
        <div className="text-center bg-white dark:bg-gray-800 rounded-lg border border-red-200 dark:border-red-800 shadow-sm p-12 max-w-md">
          <h2 className="text-2xl font-bold text-red-900 dark:text-red-300 mb-2">Erreur</h2>
          <p className="text-gray-600 dark:text-gray-400 mb-4">{error.message || 'Erreur lors du chargement des parcours'}</p>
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
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-1">Parcours d'Apprentissage</h1>
              <p className="text-gray-600 dark:text-gray-400">Suivez des parcours structurés pour maîtriser un sujet</p>
            </div>
            <div className="hidden md:flex items-center gap-3">
              <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center">
                <FaRoute className="text-blue-600 dark:text-blue-400 text-xl" />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="px-6 pb-6">
        {learningPaths.length > 0 ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {learningPaths.map((path) => (
              <Link
                key={path._id}
                to={`/learning-paths/${path._id}`}
                className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm hover:shadow-md hover:border-blue-300 dark:hover:border-blue-600 transition-all group"
              >
                <div className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform">
                      <FaRoute className="text-white text-xl" />
                    </div>
                    {path.isEnrolled && (
                      <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300">
                        <FaCheckCircle />
                        Inscrit
                      </span>
                    )}
                  </div>

                  <h3 className="text-xl font-semibold text-gray-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors mb-2">
                    {path.title}
                  </h3>
                  <p className="text-gray-600 dark:text-gray-400 text-sm mb-4 line-clamp-2">
                    {path.description}
                  </p>

                  <div className="space-y-2 mb-4">
                    <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                      <FaBook className="text-blue-600 dark:text-blue-400" />
                      <span>{path.courses?.length || 0} cours</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                      <FaClock className="text-orange-600 dark:text-orange-400" />
                      <span>{path.estimatedDuration || 0}h estimées</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                      <FaUsers className="text-purple-600 dark:text-purple-400" />
                      <span>{path.stats?.totalEnrollments || 0} étudiants</span>
                    </div>
                  </div>

                  {path.progress && (
                    <div className="mb-4">
                      <div className="flex items-center justify-between text-sm mb-1">
                        <span className="text-gray-600 dark:text-gray-400">Progression</span>
                        <span className="font-semibold text-gray-900 dark:text-white">{path.progress.percentage}%</span>
                      </div>
                      <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                        <div
                          className="bg-blue-600 dark:bg-blue-500 h-2 rounded-full transition-all"
                          style={{ width: `${path.progress.percentage}%` }}
                        ></div>
                      </div>
                    </div>
                  )}

                  <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400 font-semibold group-hover:gap-3 transition-all">
                    <span>Voir le parcours</span>
                    <FaArrowRight />
                  </div>
                </div>
              </Link>
              ))}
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
          </>
        ) : (
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm p-12 text-center">
            <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
              <FaRoute className="text-gray-400 dark:text-gray-500 text-2xl" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">Aucun parcours disponible</h3>
            <p className="text-gray-600 dark:text-gray-400">
              Les parcours d'apprentissage apparaîtront ici
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

export default LearningPaths

