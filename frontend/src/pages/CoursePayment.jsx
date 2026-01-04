import { useParams, useNavigate, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { courseService } from '../services/courseService'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import { 
  FaDollarSign,
  FaLock,
  FaCheckCircle,
  FaArrowLeft,
  FaCreditCard,
  FaMobileAlt,
  FaUniversity
} from 'react-icons/fa'
import api from '../services/api'

const CoursePayment = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const toast = useToast()

  const { data: course, isLoading } = useQuery({
    queryKey: ['course', id],
    queryFn: async () => {
      const response = await courseService.getCourseById(id)
      return response.data.course
    }
  })

  const createPaymentMutation = useMutation({
    mutationFn: async (paymentData) => {
      const response = await api.post(`/payments/course/${id}`, paymentData)
      return response.data
    },
    onSuccess: (data) => {
      // Simuler la vérification du paiement (à remplacer par un vrai service)
      setTimeout(() => {
        verifyPaymentMutation.mutate(data.data.payment.id)
      }, 2000)
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Erreur lors de la création du paiement')
    }
  })

  const verifyPaymentMutation = useMutation({
    mutationFn: async (paymentId) => {
      const response = await api.post(`/payments/${paymentId}/verify`)
      return response.data
    },
    onSuccess: () => {
      toast.success('Paiement réussi ! Vous êtes maintenant inscrit au cours.')
      queryClient.invalidateQueries(['course', id])
      queryClient.invalidateQueries(['courses'])
      queryClient.invalidateQueries(['dashboard'])
      setTimeout(() => {
        navigate(`/courses/${id}`)
      }, 2000)
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Erreur lors de la vérification du paiement')
    }
  })

  const handlePayment = (method) => {
    if (!course) return

    createPaymentMutation.mutate({
      amount: course.price,
      currency: 'XOF',
      paymentMethod: method,
      metadata: {
        courseId: id,
        courseTitle: course.title
      }
    })
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50 dark:bg-gray-900">
        <div className="text-center">
          <div className="spinner mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Chargement...</p>
        </div>
      </div>
    )
  }

  if (!course) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm p-12 max-w-md">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Cours non trouvé</h2>
          <p className="text-gray-600 dark:text-gray-400 mb-4">Le cours que vous recherchez n'existe pas.</p>
          <Link
            to="/courses"
            className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition font-medium"
          >
            <FaArrowLeft />
            Retour aux cours
          </Link>
        </div>
      </div>
    )
  }

  if (!course.isPremium || course.price <= 0) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm p-12 max-w-md">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Cours gratuit</h2>
          <p className="text-gray-600 dark:text-gray-400 mb-4">Ce cours est gratuit. Vous pouvez vous inscrire directement.</p>
          <Link
            to={`/courses/${id}`}
            className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition font-medium"
          >
            Retour au cours
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-12">
      <div className="max-w-4xl mx-auto px-6">
        {/* Header */}
        <div className="mb-8">
          <Link
            to={`/courses/${id}`}
            className="inline-flex items-center gap-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white mb-4 transition"
          >
            <FaArrowLeft />
            Retour au cours
          </Link>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Paiement du cours</h1>
          <p className="text-gray-600 dark:text-gray-400">Finalisez votre inscription en payant le cours</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Course Summary */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm p-6">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Résumé de la commande</h2>
              <div className="space-y-4">
                <div className="flex items-start gap-4">
                  {course.thumbnail || course.imageUrl ? (
                    <img
                      src={course.thumbnail || course.imageUrl}
                      alt={course.title}
                      className="w-24 h-24 object-cover rounded-lg"
                    />
                  ) : (
                    <div className="w-24 h-24 bg-primary-100 rounded-lg flex items-center justify-center">
                      <FaBook className="text-primary-600 text-2xl" />
                    </div>
                  )}
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-900 dark:text-white mb-1">{course.title}</h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">{course.category} • {course.level}</p>
                    <div className="flex items-center gap-2">
                      <span className="text-2xl font-bold text-primary-600">{course.price.toLocaleString('fr-FR')} XOF</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Payment Methods */}
            <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Méthode de paiement</h2>
              <div className="space-y-3">
                <button
                  onClick={() => handlePayment('mobile_money')}
                  disabled={createPaymentMutation.isLoading || verifyPaymentMutation.isLoading}
                  className="w-full flex items-center justify-between p-4 border-2 border-gray-200 rounded-lg hover:border-primary-500 hover:bg-primary-50 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                      <FaMobileAlt className="text-green-600 text-xl" />
                    </div>
                    <div className="text-left">
                      <p className="font-semibold text-gray-900">Mobile Money</p>
                      <p className="text-sm text-gray-600">Orange Money, MTN Mobile Money</p>
                    </div>
                  </div>
                  <FaCheckCircle className="text-primary-600" />
                </button>

                <button
                  onClick={() => handlePayment('card')}
                  disabled={createPaymentMutation.isLoading || verifyPaymentMutation.isLoading}
                  className="w-full flex items-center justify-between p-4 border-2 border-gray-200 rounded-lg hover:border-primary-500 hover:bg-primary-50 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                      <FaCreditCard className="text-blue-600 text-xl" />
                    </div>
                    <div className="text-left">
                      <p className="font-semibold text-gray-900">Carte bancaire</p>
                      <p className="text-sm text-gray-600">Visa, Mastercard</p>
                    </div>
                  </div>
                  <FaCheckCircle className="text-primary-600" />
                </button>

                <button
                  onClick={() => handlePayment('bank_transfer')}
                  disabled={createPaymentMutation.isLoading || verifyPaymentMutation.isLoading}
                  className="w-full flex items-center justify-between p-4 border-2 border-gray-200 rounded-lg hover:border-primary-500 hover:bg-primary-50 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                      <FaUniversity className="text-purple-600 text-xl" />
                    </div>
                    <div className="text-left">
                      <p className="font-semibold text-gray-900">Virement bancaire</p>
                      <p className="text-sm text-gray-600">Transfert direct</p>
                    </div>
                  </div>
                  <FaCheckCircle className="text-primary-600" />
                </button>
              </div>

              {(createPaymentMutation.isLoading || verifyPaymentMutation.isLoading) && (
                <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="spinner"></div>
                    <p className="text-blue-800">
                      {createPaymentMutation.isLoading 
                        ? 'Traitement du paiement...' 
                        : 'Vérification du paiement...'}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Security Notice */}
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <FaLock className="text-yellow-600 mt-1" />
                <div>
                  <p className="font-semibold text-yellow-900 mb-1">Paiement sécurisé</p>
                  <p className="text-sm text-yellow-800">
                    Vos informations de paiement sont sécurisées et cryptées. Nous ne stockons jamais vos données bancaires.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Order Summary Sidebar */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-6 sticky top-4">
              <h3 className="font-semibold text-gray-900 mb-4">Résumé</h3>
              <div className="space-y-3 mb-4">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Prix du cours</span>
                  <span className="font-semibold text-gray-900">{course.price.toLocaleString('fr-FR')} XOF</span>
                </div>
                <div className="border-t border-gray-200 pt-3">
                  <div className="flex justify-between">
                    <span className="font-semibold text-gray-900">Total</span>
                    <span className="text-2xl font-bold text-primary-600">{course.price.toLocaleString('fr-FR')} XOF</span>
                  </div>
                </div>
              </div>
              <div className="pt-4 border-t border-gray-200">
                <p className="text-xs text-gray-600">
                  En procédant au paiement, vous acceptez nos conditions d'utilisation et notre politique de remboursement.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default CoursePayment

