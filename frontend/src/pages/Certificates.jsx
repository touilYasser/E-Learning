import { useQuery } from '@tanstack/react-query'
import { certificateService } from '../services/certificateService'
import { useAuth } from '../contexts/AuthContext'
import {
  FaCertificate,
  FaDownload,
  FaCheckCircle,
  FaShare,
  FaCopy,
  FaGraduationCap,
  FaTrophy
} from 'react-icons/fa'
import { useState } from 'react'

const Certificates = () => {
  const { user } = useAuth()
  const [copiedId, setCopiedId] = useState(null)

  const { data, isLoading, error } = useQuery({
    queryKey: ['certificates'],
    queryFn: async () => {
      const response = await certificateService.getMyCertificates()
      console.log('🔍 [Certificates] Réponse API:', response)
      // Le backend retourne { success, data: { certificates } }
      return response.data || response
    },
    refetchOnWindowFocus: true, // Rafraîchir quand la fenêtre reprend le focus
    staleTime: 30000 // Considérer les données comme fraîches pendant 30 secondes
  })

  const copyToClipboard = (text, id) => {
    navigator.clipboard.writeText(text)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50 dark:bg-gray-900">
        <div className="text-center">
          <div className="spinner mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Chargement des certificats...</p>
        </div>
      </div>
    )
  }

  const certificates = data?.certificates || data?.data?.certificates || []

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50 dark:bg-gray-900">
        <div className="text-center bg-white dark:bg-gray-800 rounded-lg border border-red-200 dark:border-red-800 shadow-sm p-12 max-w-md">
          <h2 className="text-2xl font-bold text-red-900 dark:text-red-300 mb-2">Erreur</h2>
          <p className="text-gray-600 dark:text-gray-400 mb-4">{error.message || 'Erreur lors du chargement des certificats'}</p>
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
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-1">Mes Certificats</h1>
              <p className="text-gray-600 dark:text-gray-400">Vos certificats de complétion de cours</p>
            </div>
            <div className="hidden md:flex items-center gap-3">
              <div className="w-12 h-12 bg-yellow-100 dark:bg-yellow-900/30 rounded-full flex items-center justify-center">
                <FaCertificate className="text-yellow-600 dark:text-yellow-400 text-xl" />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="px-6 pb-6">
        {certificates.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {certificates.map((certificate) => (
              <div
                key={certificate._id}
                className="bg-gradient-to-br from-yellow-50 dark:from-yellow-900/20 to-yellow-100 dark:to-yellow-900/30 rounded-lg border-2 border-yellow-200 dark:border-yellow-800 shadow-lg hover:shadow-xl transition-all overflow-hidden"
              >
                <div className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-16 h-16 bg-yellow-500 dark:bg-yellow-600 rounded-full flex items-center justify-center shadow-lg">
                      <FaCertificate className="text-white text-2xl" />
                    </div>
                    <div className="text-right">
                      <div className="text-xs text-gray-600 dark:text-gray-400 mb-1">Score Final</div>
                      <div className="text-2xl font-bold text-yellow-700 dark:text-yellow-400">
                        {certificate.finalScore}%
                      </div>
                    </div>
                  </div>

                  <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
                    {certificate.courseId?.title || 'Cours'}
                  </h3>
                  
                  <div className="space-y-2 mb-4">
                    <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                      <FaCheckCircle className="text-green-600 dark:text-green-400" />
                      <span>Complété le {new Date(certificate.completionDate).toLocaleDateString('fr-FR')}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                      <FaGraduationCap className="text-blue-600 dark:text-blue-400" />
                      <span>Certificat #{certificate.certificateNumber}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 mt-4">
                    <button
                      onClick={() => copyToClipboard(
                        `${window.location.origin}${certificate.verificationUrl}`,
                        certificate._id
                      )}
                      className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 bg-white dark:bg-gray-700 text-gray-700 dark:text-white rounded-lg hover:bg-gray-50 dark:hover:bg-gray-600 transition font-semibold border border-gray-300 dark:border-gray-600"
                    >
                      {copiedId === certificate._id ? (
                        <>
                          <FaCheckCircle className="text-green-600 dark:text-green-400" />
                          Copié !
                        </>
                      ) : (
                        <>
                          <FaCopy />
                          Copier le lien
                        </>
                      )}
                    </button>
                    <button
                      className="p-2 bg-white dark:bg-gray-700 text-gray-700 dark:text-white rounded-lg hover:bg-gray-50 dark:hover:bg-gray-600 transition border border-gray-300 dark:border-gray-600"
                      title="Télécharger"
                    >
                      <FaDownload />
                    </button>
                    <button
                      className="p-2 bg-white dark:bg-gray-700 text-gray-700 dark:text-white rounded-lg hover:bg-gray-50 dark:hover:bg-gray-600 transition border border-gray-300 dark:border-gray-600"
                      title="Partager"
                    >
                      <FaShare />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm p-12 text-center">
            <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
              <FaCertificate className="text-gray-400 dark:text-gray-500 text-2xl" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">Aucun certificat</h3>
            <p className="text-gray-600 dark:text-gray-400 mb-4">
              Complétez des cours pour obtenir vos certificats
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

export default Certificates

