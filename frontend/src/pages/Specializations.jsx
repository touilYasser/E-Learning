import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { specializationService } from '../services/specializationService'
import { useAuth } from '../contexts/AuthContext'
import {
  FaAward,
  FaBook,
  FaClock,
  FaUsers,
  FaArrowRight,
  FaCheckCircle,
  FaGraduationCap,
  FaDollarSign
} from 'react-icons/fa'

const Specializations = () => {
  const { user } = useAuth()

  const { data, isLoading } = useQuery({
    queryKey: ['specializations'],
    queryFn: async () => {
      const response = await specializationService.getAllSpecializations()
      return response.data
    }
  })

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50 dark:bg-gray-900">
        <div className="text-center">
          <div className="spinner mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Chargement des spécialisations...</p>
        </div>
      </div>
    )
  }

  const specializations = data?.specializations || []

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 mb-6 rounded-lg shadow-sm">
        <div className="px-6 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-1">Spécialisations</h1>
              <p className="text-gray-600 dark:text-gray-400">Maîtrisez un domaine complet avec nos spécialisations</p>
            </div>
            <div className="hidden md:flex items-center gap-3">
              <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900/30 rounded-full flex items-center justify-center">
                <FaAward className="text-purple-600 dark:text-purple-400 text-xl" />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="px-6 pb-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {specializations.length > 0 ? (
            specializations.map((specialization) => (
              <Link
                key={specialization._id}
                to={`/specializations/${specialization._id}`}
                className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm hover:shadow-md hover:border-purple-300 dark:hover:border-purple-600 transition-all group"
              >
                <div className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-purple-600 rounded-lg flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform">
                      <FaAward className="text-white text-xl" />
                    </div>
                    {specialization.isEnrolled && (
                      <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300">
                        <FaCheckCircle />
                        Inscrit
                      </span>
                    )}
                  </div>

                  <h3 className="text-xl font-semibold text-gray-900 dark:text-white group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors mb-2">
                    {specialization.title}
                  </h3>
                  <p className="text-gray-600 dark:text-gray-400 text-sm mb-4 line-clamp-2">
                    {specialization.description}
                  </p>

                  <div className="space-y-2 mb-4">
                    <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                      <FaBook className="text-purple-600 dark:text-purple-400" />
                      <span>{specialization.courses.length} cours</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                      <FaClock className="text-orange-600 dark:text-orange-400" />
                      <span>{specialization.estimatedDuration} mois</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                      <FaUsers className="text-blue-600 dark:text-blue-400" />
                      <span>{specialization.stats.totalEnrollments} étudiants</span>
                    </div>
                    {specialization.isPremium && (
                      <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                        <FaDollarSign className="text-green-600 dark:text-green-400" />
                        <span className="font-semibold text-green-700 dark:text-green-400">
                          {specialization.price}€
                        </span>
                      </div>
                    )}
                  </div>

                  {specialization.progress && (
                    <div className="mb-4">
                      <div className="flex items-center justify-between text-sm mb-1">
                        <span className="text-gray-600 dark:text-gray-400">Progression</span>
                        <span className="font-semibold text-gray-900 dark:text-white">{specialization.progress.percentage}%</span>
                      </div>
                      <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                        <div
                          className="bg-purple-600 dark:bg-purple-500 h-2 rounded-full transition-all"
                          style={{ width: `${specialization.progress.percentage}%` }}
                        ></div>
                      </div>
                    </div>
                  )}

                  {specialization.capstoneProject && (
                    <div className="mb-4 p-3 bg-purple-50 dark:bg-purple-900/20 rounded-lg border border-purple-200 dark:border-purple-800">
                      <div className="flex items-center gap-2 text-sm font-semibold text-purple-900 dark:text-purple-300 mb-1">
                        <FaGraduationCap />
                        Projet Capstone
                      </div>
                      <p className="text-xs text-purple-700 dark:text-purple-400">{specialization.capstoneProject.title}</p>
                    </div>
                  )}

                  <div className="flex items-center gap-2 text-purple-600 dark:text-purple-400 font-semibold group-hover:gap-3 transition-all">
                    <span>Voir la spécialisation</span>
                    <FaArrowRight />
                  </div>
                </div>
              </Link>
            ))
          ) : (
            <div className="col-span-full bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm p-12 text-center">
              <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                <FaAward className="text-gray-400 dark:text-gray-500 text-2xl" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">Aucune spécialisation disponible</h3>
              <p className="text-gray-600 dark:text-gray-400">
                Les spécialisations apparaîtront ici
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default Specializations

