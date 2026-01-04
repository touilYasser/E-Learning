import { useState, useEffect } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { courseService } from '../services/courseService'
import { examService } from '../services/examService'
import { userService } from '../services/userService'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import { 
  FaStar, 
  FaUsers, 
  FaBook, 
  FaDollarSign,
  FaPlay,
  FaFileAlt,
  FaVideo,
  FaLink,
  FaGraduationCap,
  FaClock,
  FaCheckCircle,
  FaEdit,
  FaTrash,
  FaEye,
  FaEyeSlash,
  FaPlus,
  FaArrowLeft,
  FaTimes,
  FaClipboardList,
  FaCalendarAlt,
  FaChalkboardTeacher,
  FaUserCheck
} from 'react-icons/fa'

const CourseDetail = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const toast = useToast()
  const [showAssignTeacherModal, setShowAssignTeacherModal] = useState(false)
  const [selectedTeacherId, setSelectedTeacherId] = useState('')
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [showAddMaterialModal, setShowAddMaterialModal] = useState(false)
  const [materialForm, setMaterialForm] = useState({
    type: 'video',
    title: '',
    description: '',
    url: '',
    duration: ''
  })
  const [materialToDelete, setMaterialToDelete] = useState(null)

  // Définir les variables de rôle IMMÉDIATEMENT après les hooks de base
  // pour éviter les erreurs "before initialization"
  const isAdmin = user?.role === 'admin'
  const isStudent = user?.role === 'student'

  const { data, isLoading, error } = useQuery({
    queryKey: ['course', id, user?.id],
    queryFn: async () => {
      try {
        const response = await courseService.getCourseById(id)
        console.log('📚 [CourseDetail] Response complète:', response)
        
        // Gérer différents formats de réponse
        let course = null
        if (response?.data?.course) {
          course = response.data.course
        } else if (response?.data && typeof response.data === 'object' && response.data._id) {
          course = response.data
        } else if (response && typeof response === 'object' && response._id) {
          course = response
        }
        
        if (!course) {
          console.error('❌ [CourseDetail] Format de réponse inattendu:', response)
          throw new Error('Cours non trouvé ou format de réponse invalide')
        }
        
        console.log('✅ [CourseDetail] Cours chargé:', {
          id: course._id,
          title: course.title,
          isEnrolled: course.isEnrolled,
          hasFullAccess: course.hasFullAccess,
          allKeys: Object.keys(course)
        })
        
        // S'assurer que isEnrolled est bien présent
        if (course.isEnrolled === undefined) {
          console.warn('⚠️ [CourseDetail] isEnrolled est undefined dans la réponse!', course)
        }
        
        return course
      } catch (err) {
        console.error('❌ [CourseDetail] Erreur chargement cours:', err)
        throw err
      }
    },
    enabled: !!id && !!user?.id,
    retry: 2,
    staleTime: 30000
  })

  // Définir les variables basées sur les données du cours
  // (doit être après le useQuery pour avoir accès à data)
  const isOwner = data?.teacherId === user?.id?.toString()
  const canEdit = isOwner || isAdmin

  // État local pour forcer la mise à jour après l'inscription
  const [localIsEnrolled, setLocalIsEnrolled] = useState(null)
  
  // Vérifier l'inscription - utiliser plusieurs sources pour être sûr
  const dataIsEnrolled = Boolean(
    data?.isEnrolled === true || 
    data?.isEnrolled === 'true' ||
    data?.is_enrolled === true ||
    data?.is_enrolled === 'true'
  )
  
  const isEnrolled = localIsEnrolled !== null ? localIsEnrolled : dataIsEnrolled
  
  // Mettre à jour l'état local quand les données changent (seulement si localIsEnrolled est null)
  // Ne pas réinitialiser si on vient de mettre à jour manuellement (localIsEnrolled !== null)
  useEffect(() => {
    // Seulement initialiser si localIsEnrolled est null (premier chargement)
    if (localIsEnrolled === null && data?.isEnrolled !== undefined) {
      const enrolled = Boolean(
        data?.isEnrolled === true || 
        data?.isEnrolled === 'true' ||
        data?.is_enrolled === true ||
        data?.is_enrolled === 'true'
      )
      console.log('🔄 [CourseDetail] Initialisation état local avec données:', { enrolled, dataIsEnrolled: data?.isEnrolled })
      setLocalIsEnrolled(enrolled)
    }
    // Si les données du serveur indiquent qu'on est inscrit et que localIsEnrolled est false, mettre à jour
    // (mais seulement si on n'a pas déjà mis à jour manuellement)
    else if (localIsEnrolled === false && dataIsEnrolled === true) {
      console.log('🔄 [CourseDetail] Mise à jour depuis false vers true basée sur les données serveur')
      setLocalIsEnrolled(true)
    }
    // Si localIsEnrolled est true mais que les données disent false, ne rien faire (on garde l'état optimiste)
    // jusqu'à ce que les données soient synchronisées
  }, [data?.isEnrolled, data?.is_enrolled, dataIsEnrolled, localIsEnrolled])
  
  // Debug: afficher l'état de l'inscription
  console.log('🔍 [CourseDetail] État inscription:', {
    isEnrolled,
    localIsEnrolled,
    dataIsEnrolled: data?.isEnrolled,
    dataIs_enrolled: data?.is_enrolled,
    userRole: user?.role,
    isStudent,
    canEdit,
    courseId: id,
    shouldDisablePlay: isStudent && !isEnrolled && !canEdit
  })

  // Fonction pour formater la durée (en secondes) en minutes ou heures
  const formatDuration = (seconds) => {
    if (!seconds || seconds === 0) return null
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    
    if (hours >= 1) {
      return `${hours}h${minutes > 0 ? ` ${minutes}min` : ''}`
    } else {
      return `${minutes}min`
    }
  }

  // Charger les examens du cours
  const { data: examsData } = useQuery({
    queryKey: ['exams', 'course', id],
    queryFn: async () => {
      const response = await examService.getExamsByCourse(id)
      return response.data || response
    },
    enabled: !!id && !!isEnrolled
  })

  const publishMutation = useMutation({
    mutationFn: async () => {
      const response = await courseService.updateCourse(id, { isPublished: !data.isPublished })
      return response.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['course', id])
      queryClient.invalidateQueries(['courses'])
      queryClient.invalidateQueries(['teacher', 'dashboard'])
      queryClient.invalidateQueries(['dashboard'])
      toast.success(data.isPublished ? 'Cours dépublié avec succès !' : 'Cours publié avec succès !')
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Erreur lors de la publication du cours')
    }
  })

  const deleteMutation = useMutation({
    mutationFn: async () => {
      await courseService.deleteCourse(id)
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['courses'])
      toast.success('Cours supprimé avec succès !')
      navigate('/courses')
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Erreur lors de la suppression du cours')
      setShowDeleteModal(false)
    }
  })

  const addMaterialMutation = useMutation({
    mutationFn: async (materialData) => {
      const response = await courseService.addMaterial(id, materialData)
      return response.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['course', id])
      toast.success('Contenu ajouté avec succès !')
      setShowAddMaterialModal(false)
      setMaterialForm({
        type: 'video',
        title: '',
        description: '',
        url: '',
        duration: ''
      })
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Erreur lors de l\'ajout du contenu')
    }
  })

  const deleteMaterialMutation = useMutation({
    mutationFn: async (materialId) => {
      await courseService.deleteMaterial(id, materialId)
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['course', id])
      toast.success('Contenu supprimé avec succès !')
      setMaterialToDelete(null)
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Erreur lors de la suppression du contenu')
      setMaterialToDelete(null)
    }
  })

  // Charger la progression du cours (pour les étudiants inscrits)
  const { data: progressData } = useQuery({
    queryKey: ['courseProgress', id, user?.id],
    queryFn: async () => {
      const response = await courseService.getCourseProgress(id)
      return response.data
    },
    enabled: !!id && !!user?.id && isStudent && isEnrolled,
    staleTime: 30000
  })

  // Mutation pour mettre à jour la progression d'un matériau
  const updateProgressMutation = useMutation({
    mutationFn: async ({ materialId, status, watchedDuration }) => {
      return await courseService.updateMaterialProgress(id, materialId, { status, watchedDuration })
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['courseProgress', id, user?.id])
      queryClient.invalidateQueries(['course', id, user?.id])
    }
  })

  const enrollMutation = useMutation({
    mutationFn: async () => {
      const response = await courseService.enrollInCourse(id)
      return response.data
    },
    onSuccess: async () => {
      console.log('🎉 [CourseDetail] Inscription réussie, mise à jour de l\'état...')
      console.log('🔍 [CourseDetail] État AVANT mise à jour:', { localIsEnrolled, isEnrolled })
      
      // Mise à jour optimiste immédiate de l'état local (AVANT tout le reste pour forcer le re-render)
      setLocalIsEnrolled(true)
      console.log('✅ [CourseDetail] setLocalIsEnrolled(true) appelé')
      
      // Utiliser setTimeout pour forcer un re-render après la mise à jour de l'état
      setTimeout(() => {
        console.log('🔍 [CourseDetail] État APRÈS setTimeout:', { localIsEnrolled: true, shouldBeEnrolled: true })
      }, 0)
      
      // Mise à jour optimiste des données du cache
      queryClient.setQueryData(['course', id, user?.id], (oldData) => {
        if (oldData) {
          console.log('✅ [CourseDetail] Mise à jour optimiste du cache:', {
            avant: { isEnrolled: oldData.isEnrolled },
            apres: { isEnrolled: true }
          })
          return { ...oldData, isEnrolled: true }
        }
        return oldData
      })
      
      // Invalider toutes les queries liées au cours (mais ne pas attendre pour ne pas bloquer le re-render)
      queryClient.invalidateQueries(['course', id, user?.id])
      queryClient.invalidateQueries(['course', id])
      queryClient.invalidateQueries(['courses'])
      queryClient.invalidateQueries(['dashboard'])
      
      // Forcer le rechargement en arrière-plan (ne pas attendre)
      queryClient.refetchQueries({
        queryKey: ['course', id, user?.id],
        exact: false
      }).catch(err => console.warn('⚠️ [CourseDetail] Erreur lors du rechargement:', err))
      
      toast.success('Inscription au cours réussie ! Vous pouvez maintenant accéder au contenu.')
    },
    onError: (error) => {
      console.error('❌ [CourseDetail] Erreur inscription:', error)
      const errorMessage = error.response?.data?.message || error.message || 'Erreur lors de l\'inscription'
      
      // Messages personnalisés selon l'erreur
      let displayMessage = errorMessage
      if (errorMessage.includes('Student not found')) {
        displayMessage = 'Votre profil étudiant n\'est pas complet. Le système va tenter de le créer automatiquement. Veuillez réessayer.'
      } else if (errorMessage.includes('already enrolled')) {
        displayMessage = 'Vous êtes déjà inscrit à ce cours'
      } else if (errorMessage.includes('not published')) {
        displayMessage = 'Ce cours n\'est pas encore publié'
      } else if (errorMessage.includes('Payment required')) {
        displayMessage = 'Un paiement est requis pour accéder à ce cours premium'
      } else if (errorMessage.includes('Impossible de créer le profil étudiant')) {
        displayMessage = 'Erreur lors de la création de votre profil. Veuillez contacter l\'administrateur.'
      }
      
      toast.error(displayMessage)
      // Si c'est un cours payant, rediriger vers la page de paiement
      if (errorMessage.includes('Payment required') || errorMessage.includes('paiement')) {
        setTimeout(() => {
          navigate(`/courses/${id}/payment`)
        }, 2000)
      }
    }
  })

  const unenrollMutation = useMutation({
    mutationFn: async () => {
      const response = await courseService.unenrollFromCourse(id)
      return response.data
    },
    onSuccess: async () => {
      // Mise à jour optimiste immédiate de l'état local
      setLocalIsEnrolled(false)
      console.log('✅ [CourseDetail] État local mis à jour: isEnrolled = false')
      
      // Mise à jour optimiste des données du cache
      queryClient.setQueryData(['course', id, user?.id], (oldData) => {
        if (oldData) {
          return { ...oldData, isEnrolled: false }
        }
        return oldData
      })
      
      // Invalider toutes les queries
      await queryClient.invalidateQueries(['course', id])
      await queryClient.invalidateQueries(['course', id, user?.id])
      await queryClient.invalidateQueries(['courses'])
      await queryClient.invalidateQueries(['dashboard'])
      
      // Forcer le rechargement
      await queryClient.refetchQueries({
        queryKey: ['course', id, user?.id],
        exact: false
      })
      
      toast.success('Désinscription réussie !')
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Erreur lors de la désinscription')
    }
  })

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50 dark:bg-gray-900">
        <div className="text-center">
          <div className="spinner mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Chargement du cours...</p>
        </div>
      </div>
    )
  }

  if (error) {
    console.error('❌ [CourseDetail] Erreur complète:', error)
    const errorMessage = error.response?.data?.message || error.message || 'Erreur lors du chargement du cours'
    const statusCode = error.response?.status
    
    // Messages personnalisés selon le code d'erreur
    let displayMessage = errorMessage
    if (statusCode === 403) {
      displayMessage = 'Vous n\'avez pas accès à ce cours'
    } else if (statusCode === 404) {
      displayMessage = 'Ce cours n\'existe pas ou a été supprimé'
    } else if (statusCode === 500) {
      displayMessage = 'Erreur serveur lors du chargement du cours. Veuillez réessayer plus tard.'
    }
    
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center bg-white dark:bg-gray-800 rounded-lg border border-red-200 dark:border-red-800 shadow-sm p-12 max-w-md">
          <div className="w-16 h-16 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
            <FaBook className="text-red-600 dark:text-red-400 text-2xl" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Erreur de chargement</h2>
          <p className="text-gray-600 dark:text-gray-400 mb-4">{displayMessage}</p>
          {process.env.NODE_ENV === 'development' && error.response?.data?.error && (
            <p className="text-xs text-gray-500 dark:text-gray-500 mb-4 font-mono">
              {error.response.data.error}
            </p>
          )}
          <div className="flex gap-3 justify-center">
            <Link 
              to="/courses" 
              className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition font-medium"
            >
              <FaArrowLeft />
              Retour aux cours
            </Link>
            <button
              onClick={() => {
                queryClient.invalidateQueries(['course', id])
                window.location.reload()
              }}
              className="inline-flex items-center gap-2 px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition font-medium"
            >
              Réessayer
            </button>
          </div>
        </div>
      </div>
    )
  }

  if (!data) {
    console.warn('⚠️ [CourseDetail] Pas de données de cours disponibles')
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm p-12 max-w-md">
          <div className="w-16 h-16 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
            <FaBook className="text-red-600 dark:text-red-400 text-2xl" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Cours non trouvé</h2>
          <p className="text-gray-600 dark:text-gray-400 mb-4">Le cours que vous recherchez n'existe pas ou a été supprimé.</p>
          <div className="flex gap-3 justify-center">
            <Link 
              to="/courses" 
              className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition font-medium"
            >
              <FaArrowLeft />
              Retour aux cours
            </Link>
            <button
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition font-medium"
            >
              Réessayer
            </button>
          </div>
        </div>
      </div>
    )
  }
  
  // Vérifier que les données essentielles sont présentes
  if (!data._id || !data.title) {
    console.error('❌ [CourseDetail] Données de cours incomplètes:', data)
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center bg-white dark:bg-gray-800 rounded-lg border border-red-200 dark:border-red-800 shadow-sm p-12 max-w-md">
          <div className="w-16 h-16 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
            <FaBook className="text-red-600 dark:text-red-400 text-2xl" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Données incomplètes</h2>
          <p className="text-gray-600 dark:text-gray-400 mb-4">Les données du cours sont incomplètes. Veuillez réessayer.</p>
          <button
            onClick={() => window.location.reload()}
            className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition font-medium"
          >
            Réessayer
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Hero Section */}
      <div className="relative bg-gradient-to-br from-primary-600 to-primary-800 dark:from-primary-700 dark:to-primary-900 text-white overflow-hidden">
        {data.thumbnail && (
          <div className="absolute inset-0">
            <img
              src={data.thumbnail.startsWith('http') ? data.thumbnail : `http://localhost:5000${data.thumbnail}`}
              alt={data.title}
              className="w-full h-full object-cover opacity-30"
            />
            <div className="absolute inset-0 bg-gradient-to-br from-primary-600/90 to-primary-800/90"></div>
          </div>
        )}
        <div className="relative px-6 py-12">
          <div className="max-w-7xl mx-auto">
            <div className="flex items-center gap-2 mb-4">
              <Link
                to="/courses"
                className="text-white/80 hover:text-white transition flex items-center gap-2 text-sm"
              >
                <FaArrowLeft />
                Retour aux cours
              </Link>
            </div>
            
            <div className="flex flex-wrap gap-3 mb-6">
              <span className="inline-flex items-center gap-2 px-4 py-2 bg-white/20 backdrop-blur-sm text-white rounded-full text-sm font-medium">
                <FaGraduationCap />
                {data.category || 'Général'}
              </span>
              <span className="inline-flex items-center gap-2 px-4 py-2 bg-white/20 backdrop-blur-sm text-white rounded-full text-sm font-medium">
                <FaCheckCircle />
                {data.level || 'Tous niveaux'}
              </span>
              {!data.isPublished && (
                <span className="inline-flex items-center gap-2 px-4 py-2 bg-yellow-500/80 backdrop-blur-sm text-white rounded-full text-sm font-medium">
                  <FaEyeSlash />
                  Brouillon
                </span>
              )}
            </div>
            
            <div className="flex items-start justify-between gap-6">
              <div className="flex-1">
                <h1 className="text-4xl md:text-5xl font-bold mb-4">{data.title}</h1>
                <p className="text-xl text-white/90 mb-8 max-w-3xl">{data.description}</p>
                <div className="flex flex-wrap gap-6 mb-8">
                  <div className="flex items-center gap-2">
                    <div className="w-10 h-10 bg-white/20 backdrop-blur-sm rounded-lg flex items-center justify-center">
                      <FaStar className="text-yellow-300" />
                    </div>
                    <div>
                      <div className="text-sm text-white/80">Note</div>
                      <div className="font-semibold">{data.stats?.averageRating?.toFixed(1) || '4.5'}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-10 h-10 bg-white/20 backdrop-blur-sm rounded-lg flex items-center justify-center">
                      <FaUsers className="text-white" />
                    </div>
                    <div>
                      <div className="text-sm text-white/80">Étudiants</div>
                      <div className="font-semibold">{data.stats?.totalEnrollments || 0}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-10 h-10 bg-white/20 backdrop-blur-sm rounded-lg flex items-center justify-center">
                      <FaBook className="text-white" />
                    </div>
                    <div>
                      <div className="text-sm text-white/80">Leçons</div>
                      <div className="font-semibold">{data.materials?.length || 0}</div>
                    </div>
                  </div>
                  {data.price && (
                    <div className="flex items-center gap-2">
                      <div className="w-10 h-10 bg-white/20 backdrop-blur-sm rounded-lg flex items-center justify-center">
                        <FaDollarSign className="text-white" />
                      </div>
                      <div>
                        <div className="text-sm text-white/80">Prix</div>
                        <div className="font-bold text-xl">{data.price} MAD</div>
                      </div>
                    </div>
                  )}
                </div>
                
                {/* Actions selon le rôle */}
                {canEdit ? (
                  <div className="flex flex-wrap gap-3">
                    <Link
                      to={`/courses/${id}/edit`}
                      className="inline-flex items-center gap-2 px-6 py-3 bg-white text-primary-600 rounded-lg hover:bg-gray-100 transition font-semibold shadow-lg"
                    >
                      <FaEdit />
                      Modifier le cours
                    </Link>
                    <button
                      onClick={() => publishMutation.mutate()}
                      disabled={publishMutation.isLoading}
                      className={`inline-flex items-center gap-2 px-6 py-3 rounded-lg transition font-semibold shadow-lg ${
                        data.isPublished
                          ? 'bg-yellow-500 text-white hover:bg-yellow-600'
                          : 'bg-green-500 text-white hover:bg-green-600'
                      }`}
                    >
                      {data.isPublished ? <FaEyeSlash /> : <FaEye />}
                      {publishMutation.isLoading 
                        ? 'Traitement...' 
                        : data.isPublished 
                        ? 'Dépublier' 
                        : 'Publier'}
                    </button>
                    <button
                      onClick={() => setShowDeleteModal(true)}
                      disabled={deleteMutation.isLoading}
                      className="inline-flex items-center gap-2 px-6 py-3 bg-red-500 text-white rounded-lg hover:bg-red-600 transition font-semibold shadow-lg disabled:opacity-50"
                    >
                      <FaTrash />
                      Supprimer
                    </button>
                  </div>
                ) : isStudent ? (
                  <div className="flex items-center gap-3">
                    {isEnrolled ? (
                      <>
                        <Link
                          to={`/courses/${id}/learn`}
                          className="inline-flex items-center gap-2 px-8 py-4 bg-white text-primary-600 rounded-lg hover:bg-gray-100 transition font-semibold text-lg shadow-lg"
                        >
                          <FaPlay />
                          Commencer le cours
                        </Link>
                        <button
                          onClick={() => {
                            // Utiliser une confirmation plus professionnelle
                            const confirmed = window.confirm(
                              'Êtes-vous sûr de vouloir vous désinscrire de ce cours ?\n\n' +
                              '⚠️ Vous perdrez l\'accès au contenu du cours.\n' +
                              '✅ Vos notes et certificats seront conservés.'
                            )
                            if (confirmed) {
                              unenrollMutation.mutate()
                            }
                          }}
                          disabled={unenrollMutation.isLoading}
                          className="inline-flex items-center gap-2 px-6 py-4 bg-red-500 text-white rounded-lg hover:bg-red-600 transition font-semibold text-lg shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
                          title="Annuler votre inscription à ce cours"
                        >
                          <FaTimes />
                          {unenrollMutation.isLoading ? 'Désinscription...' : 'Se désinscrire'}
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={() => enrollMutation.mutate()}
                        disabled={enrollMutation.isLoading || !data.isPublished}
                        className="inline-flex items-center gap-2 px-8 py-4 bg-white text-primary-600 rounded-lg hover:bg-gray-100 transition font-semibold text-lg shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
                        title={!data.isPublished ? 'Ce cours n\'est pas encore publié' : 'S\'inscrire à ce cours'}
                      >
                        <FaUserCheck />
                        {enrollMutation.isLoading ? 'Inscription...' : 'S\'inscrire'}
                      </button>
                    )}
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="px-6 py-6">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Main Content */}
            <div className="lg:col-span-2 space-y-6">
              {/* Course Progress Bar (for enrolled students) */}
              {isStudent && isEnrolled && progressData && (
                <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-6">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-sm font-medium text-gray-700">Progression du cours</h3>
                    <span className="text-sm font-semibold text-primary-600">{progressData.totalProgress || 0}%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-3 mb-2">
                    <div 
                      className="bg-primary-600 h-3 rounded-full transition-all duration-300"
                      style={{ width: `${progressData.totalProgress || 0}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs text-gray-600">
                    <span>Contenu: {progressData.materialProgress || 0}% ({progressData.completedMaterials || 0}/{progressData.totalMaterials || 0})</span>
                    <span>Examen: {progressData.examProgress || 0}% ({progressData.passedExams || 0}/{progressData.totalExams || 0})</span>
                  </div>
                </div>
              )}

              {/* Course Content */}
              <div className="bg-white rounded-lg border border-gray-200 shadow-sm">
                <div className="p-6 border-b border-gray-200">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                        <FaBook className="text-blue-600" />
                      </div>
                      <div>
                        <h2 className="text-lg font-semibold text-gray-900">Contenu du cours</h2>
                        <p className="text-sm text-gray-600">{data.materials?.length || 0} leçons disponibles</p>
                      </div>
                    </div>
                    {canEdit && (
                      <button 
                        onClick={() => setShowAddMaterialModal(true)}
                        className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition text-sm font-medium"
                      >
                        <FaPlus />
                        Ajouter du contenu
                      </button>
                    )}
                  </div>
                </div>
                <div className="p-6">
                  {data.materials?.length > 0 ? (
                    <div className="space-y-3">
                      {data.materials.map((material, index) => (
                        <div 
                          key={material._id || index} 
                          className="flex items-center justify-between p-4 rounded-lg border border-gray-200 hover:border-primary-300 hover:bg-primary-50/50 transition group"
                        >
                          <div className="flex items-center gap-4 flex-1">
                            <div className={`w-12 h-12 rounded-lg flex items-center justify-center flex-shrink-0 ${
                              material.type === 'video' ? 'bg-red-100' : 
                              material.type === 'pdf' ? 'bg-blue-100' : 
                              'bg-green-100'
                            }`}>
                              {material.type === 'video' ? (
                                <FaVideo className="text-red-600" />
                              ) : material.type === 'pdf' ? (
                                <FaFileAlt className="text-blue-600" />
                              ) : (
                                <FaLink className="text-green-600" />
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1">
                                <h3 className="font-semibold text-gray-900 group-hover:text-primary-600 transition-colors">
                                  {material.title}
                                </h3>
                                <span className="px-2 py-0.5 bg-gray-100 text-gray-600 rounded text-xs font-medium capitalize">
                                  {material.type}
                                </span>
                              </div>
                              <p className="text-sm text-gray-600">{material.description || 'Aucune description'}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            {material.duration && (
                              <div className="flex items-center gap-1 text-sm text-gray-600">
                                <FaClock className="text-xs" />
                                <span>{formatDuration(material.duration)}</span>
                              </div>
                            )}
                            <button 
                              onClick={() => {
                                if (material.url) {
                                  // Mettre à jour la progression si l'étudiant est inscrit
                                  if (isStudent && isEnrolled) {
                                    updateProgressMutation.mutate({
                                      materialId: material._id,
                                      status: 'completed',
                                      watchedDuration: material.duration || 0
                                    })
                                  }
                                  window.open(material.url, '_blank', 'noopener,noreferrer')
                                }
                              }}
                              disabled={isStudent && !isEnrolled && !canEdit}
                              className={`w-10 h-10 rounded-lg flex items-center justify-center transition ${
                                isStudent && !isEnrolled && !canEdit
                                  ? 'bg-gray-100 cursor-not-allowed opacity-50'
                                  : 'bg-primary-100 hover:bg-primary-200'
                              }`}
                              title={
                                isStudent && !isEnrolled && !canEdit
                                  ? 'Vous devez être inscrit pour accéder au contenu'
                                  : 'Ouvrir le contenu'
                              }
                            >
                              <FaPlay className={`text-xs ${
                                isStudent && !isEnrolled && !canEdit
                                  ? 'text-gray-400'
                                  : 'text-primary-600'
                              }`} />
                            </button>
                            {canEdit && (
                              <button 
                                onClick={() => setMaterialToDelete(material)}
                                className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center hover:bg-red-200 transition"
                                title="Supprimer le contenu"
                              >
                                <FaTrash className="text-red-600 text-xs" />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-12">
                      <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <FaBook className="text-gray-400 text-2xl" />
                      </div>
                      <h3 className="text-lg font-semibold text-gray-900 mb-2">Aucun matériel disponible</h3>
                      <p className="text-gray-600 mb-4">Aucun contenu n'a été ajouté à ce cours pour le moment.</p>
                      {canEdit && (
                        <button 
                          onClick={() => setShowAddMaterialModal(true)}
                          className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition font-medium"
                        >
                          <FaPlus />
                          Ajouter du contenu
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Instructions pour commencer le cours */}
              {data?.isEnrolled && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mb-6">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
                      <FaBook className="text-blue-600 text-xl" />
                    </div>
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-gray-900 mb-2">Comment commencer ce cours ?</h3>
                      <ol className="list-decimal list-inside space-y-2 text-gray-700">
                        <li>Cliquez sur <strong>"Commencer le cours"</strong> ci-dessus pour accéder aux modules et leçons</li>
                        <li>Complétez toutes les leçons du cours (vidéos, documents, etc.)</li>
                        <li>Une fois les leçons complétées, vous pourrez passer les examens du cours</li>
                        <li>Réussissez les examens pour obtenir votre certificat de complétion</li>
                      </ol>
                    </div>
                  </div>
                </div>
              )}

              {/* Exams Section */}
              {data?.isEnrolled && examsData?.exams && examsData.exams.length > 0 && (
                <div className="bg-white rounded-lg border border-gray-200 shadow-sm">
                  <div className="p-6 border-b border-gray-200">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                          <FaClipboardList className="text-purple-600" />
                        </div>
                        <div>
                          <h2 className="text-lg font-semibold text-gray-900">Examens du cours</h2>
                          <p className="text-sm text-gray-600">
                            {examsData.exams.length} examen(s) disponible(s) - 
                            Complétez d'abord les leçons pour passer les examens
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="p-6">
                    <div className="space-y-3">
                      {examsData.exams.map((exam) => {
                        return (
                          <div
                            key={exam._id}
                            className="flex items-center justify-between p-4 rounded-lg border border-gray-200 hover:border-purple-300 hover:bg-purple-50/50 transition"
                          >
                            <div className="flex items-center gap-4 flex-1">
                              <div className="w-12 h-12 rounded-lg bg-purple-100 flex items-center justify-center flex-shrink-0">
                                <FaClipboardList className="text-purple-600" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <h3 className="font-semibold text-gray-900 mb-1">{exam.title}</h3>
                                {exam.description && (
                                  <p className="text-sm text-gray-600 mb-2">{exam.description}</p>
                                )}
                                <div className="flex items-center gap-4 text-xs text-gray-500">
                                  <div className="flex items-center gap-1">
                                    <FaClock />
                                    <span>{exam.duration} min</span>
                                  </div>
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-3">
                              {/* Le bouton "Passer l'examen" ne doit apparaître que pour les étudiants */}
                              {isStudent ? (
                                // Vérifier que l'étudiant a terminé au moins 60% du contenu
                                progressData?.contentCompleted ? (
                                  <Link
                                    to={`/exams/${exam._id}/take`}
                                    className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition font-medium text-sm"
                                  >
                                    Passer l'examen
                                  </Link>
                                ) : (
                                  <span 
                                    className="px-4 py-2 bg-gray-200 text-gray-600 rounded-lg font-medium text-sm cursor-not-allowed"
                                    title="Vous devez terminer au moins 60% du contenu du cours avant de pouvoir passer l'examen"
                                  >
                                    Passer l'examen
                                  </span>
                                )
                              ) : null}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* About Course */}
              <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">À propos de ce cours</h2>
                <div className="prose max-w-none">
                  <p className="text-gray-600 leading-relaxed whitespace-pre-line">
                    {data.description || 'Aucune description disponible.'}
                  </p>
                </div>
                
                {/* Tags */}
                {data.tags && data.tags.length > 0 && (
                  <div className="mt-6 pt-6 border-t border-gray-200">
                    <h3 className="text-sm font-semibold text-gray-700 mb-3">Tags</h3>
                    <div className="flex flex-wrap gap-2">
                      {data.tags.map((tag, index) => (
                        <span
                          key={index}
                          className="px-3 py-1 bg-primary-100 text-primary-700 rounded-full text-sm font-medium"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Course Stats (pour enseignants) */}
              {canEdit && (
                <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-6">
                  <h2 className="text-lg font-semibold text-gray-900 mb-4">Statistiques du cours</h2>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="p-4 bg-blue-50 rounded-lg">
                      <p className="text-xs font-medium text-gray-600 mb-1">Inscriptions</p>
                      <p className="text-2xl font-bold text-gray-900">{data.stats?.totalEnrollments || 0}</p>
                    </div>
                    <div className="p-4 bg-green-50 rounded-lg">
                      <p className="text-xs font-medium text-gray-600 mb-1">Note moyenne</p>
                      <p className="text-2xl font-bold text-gray-900">{data.stats?.averageRating?.toFixed(1) || '0.0'}/5</p>
                    </div>
                    <div className="p-4 bg-purple-50 rounded-lg">
                      <p className="text-xs font-medium text-gray-600 mb-1">Validations</p>
                      <p className="text-2xl font-bold text-gray-900">{data.stats?.nbValidations || 0}</p>
                    </div>
                    <div className="p-4 bg-orange-50 rounded-lg">
                      <p className="text-xs font-medium text-gray-600 mb-1">Taux de réussite</p>
                      <p className="text-2xl font-bold text-gray-900">{data.stats?.tauxReussite?.toFixed(0) || 0}%</p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-6 sticky top-4">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                    <FaGraduationCap className="text-purple-600" />
                  </div>
                  <h3 className="font-semibold text-lg text-gray-900">Informations</h3>
                </div>
                <ul className="space-y-4">
                  <li className="flex items-center justify-between py-3 border-b border-gray-200">
                    <div className="flex items-center gap-2 text-gray-600">
                      <FaUsers className="text-sm" />
                      <span>Inscriptions</span>
                    </div>
                    <span className="font-semibold text-gray-900">{data.stats?.totalEnrollments || 0}</span>
                  </li>
                  <li className="flex items-center justify-between py-3 border-b border-gray-200">
                    <div className="flex items-center gap-2 text-gray-600">
                      <FaClock className="text-sm" />
                      <span>Durée</span>
                    </div>
                    <span className="font-semibold text-gray-900">
                      {data.duration 
                        ? `${data.duration} ${data.duration === 1 ? 'heure' : 'heures'}`
                        : 'N/A'}
                    </span>
                  </li>
                  <li className="flex items-center justify-between py-3 border-b border-gray-200">
                    <div className="flex items-center gap-2 text-gray-600">
                      <FaCheckCircle className="text-sm" />
                      <span>Niveau</span>
                    </div>
                    <span className="font-semibold text-gray-900 capitalize">{data.level || 'Tous'}</span>
                  </li>
                  <li className="flex items-center justify-between py-3 border-b border-gray-200">
                    <div className="flex items-center gap-2 text-gray-600">
                      <FaStar className="text-sm text-yellow-500" />
                      <span>Note moyenne</span>
                    </div>
                    <span className="font-semibold text-gray-900">{data.stats?.averageRating?.toFixed(1) || '4.5'}</span>
                  </li>
                  <li className="flex items-center justify-between py-3">
                    <div className="flex items-center gap-2 text-gray-600">
                      <FaBook className="text-sm" />
                      <span>Leçons</span>
                    </div>
                    <span className="font-semibold text-gray-900">{data.materials?.length || 0}</span>
                  </li>
                </ul>
                {isStudent && (
                  <div className="space-y-3 mt-6">
                    {isEnrolled ? (
                      <>
                        <Link
                          to={`/courses/${id}/learn`}
                          className="block w-full px-6 py-3 bg-gradient-to-r from-primary-600 to-primary-700 text-white rounded-lg hover:from-primary-700 hover:to-primary-800 transition font-semibold shadow-lg text-center"
                        >
                          <FaPlay className="inline mr-2" />
                          Commencer le cours
                        </Link>
                        <button
                          onClick={() => {
                            const confirmed = window.confirm(
                              'Êtes-vous sûr de vouloir vous désinscrire de ce cours ?\n\n' +
                              '⚠️ Vous perdrez l\'accès au contenu du cours.\n' +
                              '✅ Vos notes et certificats seront conservés.'
                            )
                            if (confirmed) {
                              unenrollMutation.mutate()
                            }
                          }}
                          disabled={unenrollMutation.isLoading}
                          className="w-full px-6 py-3 bg-red-500 text-white rounded-lg hover:bg-red-600 transition font-semibold shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <FaTimes className="inline mr-2" />
                          {unenrollMutation.isLoading ? 'Désinscription...' : 'Se désinscrire'}
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={() => enrollMutation.mutate()}
                        disabled={enrollMutation.isLoading || !data.isPublished}
                        className="block w-full px-6 py-3 bg-gradient-to-r from-primary-600 to-primary-700 text-white rounded-lg hover:from-primary-700 hover:to-primary-800 transition font-semibold shadow-lg text-center disabled:opacity-50 disabled:cursor-not-allowed"
                        title={!data.isPublished ? 'Ce cours n\'est pas encore publié' : 'S\'inscrire à ce cours'}
                      >
                        <FaUserCheck className="inline mr-2" />
                        {enrollMutation.isLoading ? 'Inscription...' : 'S\'inscrire'}
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Modal Assigner Enseignant (Admin) */}
      {showAssignTeacherModal && isAdmin && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white">Assigner un enseignant</h3>
              <button
                onClick={() => {
                  setShowAssignTeacherModal(false)
                  setSelectedTeacherId('')
                }}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                <FaTimes />
              </button>
            </div>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
              Sélectionnez un enseignant pour ce cours : <strong>{data?.title}</strong>
            </p>
            {teachersData && teachersData.length > 0 ? (
              <div className="space-y-2 mb-4 max-h-60 overflow-y-auto">
                {teachersData.map((teacher) => (
                  <label
                    key={teacher.id}
                    className={`flex items-center gap-3 p-3 rounded-lg border-2 cursor-pointer transition ${
                      selectedTeacherId === teacher.id.toString()
                        ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                        : 'border-gray-200 dark:border-gray-700 hover:border-primary-300'
                    }`}
                  >
                    <input
                      type="radio"
                      name="teacher"
                      value={teacher.id}
                      checked={selectedTeacherId === teacher.id.toString()}
                      onChange={(e) => setSelectedTeacherId(e.target.value)}
                      className="text-primary-600"
                    />
                    <div className="flex-1">
                      <div className="font-medium text-gray-900 dark:text-white">
                        {teacher.first_name} {teacher.last_name}
                      </div>
                      <div className="text-sm text-gray-500 dark:text-gray-400">
                        {teacher.email}
                      </div>
                      {teacher.specialization && (
                        <div className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                          {teacher.specialization}
                        </div>
                      )}
                    </div>
                  </label>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                <FaChalkboardTeacher className="text-4xl mx-auto mb-2 opacity-50" />
                <p>Aucun enseignant disponible</p>
              </div>
            )}
            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowAssignTeacherModal(false)
                  setSelectedTeacherId('')
                }}
                className="flex-1 px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition"
              >
                Annuler
              </button>
              <button
                onClick={() => {
                  if (selectedTeacherId) {
                    assignTeacherMutation.mutate(selectedTeacherId)
                  }
                }}
                disabled={!selectedTeacherId || assignTeacherMutation.isLoading}
                className="flex-1 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {assignTeacherMutation.isLoading ? 'Assignation...' : 'Assigner'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de confirmation de suppression */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 w-full max-w-md mx-4">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Confirmer la suppression</h2>
              <button
                onClick={() => setShowDeleteModal(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition"
              >
                <FaTimes className="text-xl" />
              </button>
            </div>

            <div className="mb-6">
              <div className="w-16 h-16 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                <FaTrash className="text-red-600 dark:text-red-400 text-2xl" />
              </div>
              <p className="text-gray-700 dark:text-gray-300 text-center mb-2">
                Êtes-vous sûr de vouloir supprimer ce cours ?
              </p>
              <p className="text-sm text-gray-500 dark:text-gray-400 text-center">
                <strong className="text-gray-900 dark:text-white">{data?.title}</strong>
              </p>
              <p className="text-xs text-red-600 dark:text-red-400 text-center mt-2">
                ⚠️ Cette action est irréversible et supprimera toutes les données associées au cours.
              </p>
            </div>

            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowDeleteModal(false)}
                disabled={deleteMutation.isLoading}
                className="px-6 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition font-semibold disabled:opacity-50"
              >
                Annuler
              </button>
              <button
                onClick={() => deleteMutation.mutate()}
                disabled={deleteMutation.isLoading}
                className="px-6 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition font-semibold disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                <FaTrash />
                {deleteMutation.isLoading ? 'Suppression...' : 'Supprimer définitivement'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Ajouter du contenu */}
      {showAddMaterialModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 w-full max-w-2xl mx-4">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Ajouter du contenu</h2>
              <button
                onClick={() => {
                  setShowAddMaterialModal(false)
                  setMaterialForm({
                    type: 'video',
                    title: '',
                    description: '',
                    url: '',
                    duration: ''
                  })
                }}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition"
              >
                <FaTimes className="text-xl" />
              </button>
            </div>

            <form onSubmit={(e) => {
              e.preventDefault()
              if (!materialForm.title || !materialForm.url) {
                toast.error('Veuillez remplir tous les champs requis')
                return
              }
              addMaterialMutation.mutate({
                type: materialForm.type,
                title: materialForm.title,
                description: materialForm.description || '',
                url: materialForm.url,
                duration: materialForm.duration ? parseInt(materialForm.duration) : undefined
              })
            }}>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                    Type de contenu *
                  </label>
                  <select
                    value={materialForm.type}
                    onChange={(e) => setMaterialForm({ ...materialForm, type: e.target.value })}
                    className="w-full px-4 py-2 border-2 border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition dark:bg-gray-700 dark:text-white"
                    required
                  >
                    <option value="video">Vidéo</option>
                    <option value="pdf">PDF</option>
                    <option value="document">Document</option>
                    <option value="link">Lien</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                    Titre *
                  </label>
                  <input
                    type="text"
                    value={materialForm.title}
                    onChange={(e) => setMaterialForm({ ...materialForm, title: e.target.value })}
                    className="w-full px-4 py-2 border-2 border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition dark:bg-gray-700 dark:text-white"
                    placeholder="Ex: Introduction à React"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                    Description
                  </label>
                  <textarea
                    value={materialForm.description}
                    onChange={(e) => setMaterialForm({ ...materialForm, description: e.target.value })}
                    className="w-full px-4 py-2 border-2 border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition dark:bg-gray-700 dark:text-white"
                    rows="3"
                    placeholder="Description du contenu..."
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                    URL / Lien *
                  </label>
                  <input
                    type="url"
                    value={materialForm.url}
                    onChange={(e) => setMaterialForm({ ...materialForm, url: e.target.value })}
                    className="w-full px-4 py-2 border-2 border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition dark:bg-gray-700 dark:text-white"
                    placeholder="https://..."
                    required
                  />
                </div>

                {materialForm.type === 'video' && (
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                      Durée (en secondes)
                    </label>
                    <input
                      type="number"
                      value={materialForm.duration}
                      onChange={(e) => setMaterialForm({ ...materialForm, duration: e.target.value })}
                      className="w-full px-4 py-2 border-2 border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition dark:bg-gray-700 dark:text-white"
                      placeholder="Ex: 3600 (pour 1 heure)"
                      min="0"
                    />
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddMaterialModal(false)
                    setMaterialForm({
                      type: 'video',
                      title: '',
                      description: '',
                      url: '',
                      duration: ''
                    })
                  }}
                  disabled={addMaterialMutation.isLoading}
                  className="px-6 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition font-semibold disabled:opacity-50"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={addMaterialMutation.isLoading}
                  className="px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition font-semibold disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  <FaPlus />
                  {addMaterialMutation.isLoading ? 'Ajout...' : 'Ajouter'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de confirmation de suppression de matériau */}
      {materialToDelete && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 w-full max-w-md mx-4">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Confirmer la suppression</h2>
              <button
                onClick={() => setMaterialToDelete(null)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition"
              >
                <FaTimes className="text-xl" />
              </button>
            </div>

            <div className="mb-6">
              <div className="w-16 h-16 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                <FaTrash className="text-red-600 dark:text-red-400 text-2xl" />
              </div>
              <p className="text-gray-700 dark:text-gray-300 text-center mb-2">
                Êtes-vous sûr de vouloir supprimer ce contenu ?
              </p>
              <p className="text-sm text-gray-500 dark:text-gray-400 text-center">
                <strong className="text-gray-900 dark:text-white">{materialToDelete.title}</strong>
              </p>
            </div>

            <div className="flex justify-end gap-3">
              <button
                onClick={() => setMaterialToDelete(null)}
                disabled={deleteMaterialMutation.isLoading}
                className="px-6 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition font-semibold disabled:opacity-50"
              >
                Annuler
              </button>
              <button
                onClick={() => {
                  const materialId = materialToDelete._id || materialToDelete.id
                  if (materialId) {
                    deleteMaterialMutation.mutate(materialId.toString())
                  } else {
                    toast.error('Impossible d\'identifier le contenu à supprimer')
                    setMaterialToDelete(null)
                  }
                }}
                disabled={deleteMaterialMutation.isLoading}
                className="px-6 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition font-semibold disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                <FaTrash />
                {deleteMaterialMutation.isLoading ? 'Suppression...' : 'Supprimer'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default CourseDetail
