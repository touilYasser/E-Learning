import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { courseService } from '../services/courseService'
import { useToast } from '../contexts/ToastContext'
import { 
  FaBook, 
  FaSave, 
  FaTimes,
  FaDollarSign,
  FaTag,
  FaGraduationCap,
  FaUsers,
  FaFileAlt
} from 'react-icons/fa'

const CreateCourse = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const toast = useToast()
  const isEditMode = !!id
  
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: '',
    level: '',
    tags: '',
    isPremium: false,
    price: '',
    maxStudents: '',
    duration: '',
    thumbnail: null
  })
  const [thumbnailPreview, setThumbnailPreview] = useState(null)

  // Charger les données du cours en mode édition
  const { data: courseData, isLoading: isLoadingCourse, error: courseError } = useQuery({
    queryKey: ['course', id],
    queryFn: async () => {
      const response = await courseService.getCourseById(id)
      return response.data?.course || response.data
    },
    enabled: isEditMode && !!id,
    retry: 1
  })

  // Pré-remplir le formulaire en mode édition
  useEffect(() => {
    if (isEditMode && courseData && !isLoadingCourse) {
      try {
        console.log('📝 [CreateCourse] Pré-remplissage du formulaire avec:', courseData)
        
        // Mapper le niveau de la base (Beginner, Intermediate, Advanced) vers le format du formulaire (beginner, intermediate, advanced)
        const levelMap = {
          'Beginner': 'beginner',
          'Intermediate': 'intermediate',
          'Advanced': 'advanced'
        }
        const mappedLevel = courseData.level ? (levelMap[courseData.level] || courseData.level.toLowerCase()) : ''
        
        const newFormData = {
          title: courseData.title || '',
          description: courseData.description || '',
          category: courseData.category || '',
          level: mappedLevel,
          tags: Array.isArray(courseData.tags) ? courseData.tags.join(', ') : (courseData.tags || ''),
          isPremium: Boolean(courseData.isPremium),
          price: courseData.price ? courseData.price.toString() : '',
          maxStudents: courseData.maxStudents ? courseData.maxStudents.toString() : '',
          duration: courseData.duration ? courseData.duration.toString() : '',
          thumbnail: null
        }
        
        console.log('📝 [CreateCourse] Données du formulaire:', newFormData)
        setFormData(newFormData)
        
        if (courseData.thumbnail) {
          // Si c'est une URL complète, l'utiliser directement, sinon construire l'URL
          const thumbnailUrl = courseData.thumbnail.startsWith('http') 
            ? courseData.thumbnail 
            : `http://localhost:5000${courseData.thumbnail}`
          setThumbnailPreview(thumbnailUrl)
        }
      } catch (error) {
        console.error('❌ [CreateCourse] Erreur lors du pré-remplissage du formulaire:', error)
        if (toast && toast.error) {
          toast.error('Erreur lors du chargement des données du cours')
        }
      }
    }
  }, [courseData, isEditMode, isLoadingCourse])

  const createMutation = useMutation({
    mutationFn: async (data) => {
      const response = await courseService.createCourse(data)
      return response.data
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries(['courses'])
      toast.success('Cours créé avec succès !')
      navigate(`/courses/${data.course._id}`)
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Erreur lors de la création du cours')
    }
  })

  const updateMutation = useMutation({
    mutationFn: async (data) => {
      const response = await courseService.updateCourse(id, data)
      return response.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['course', id])
      queryClient.invalidateQueries(['courses'])
      toast.success('Cours modifié avec succès !')
      navigate(`/courses/${id}`)
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Erreur lors de la modification du cours')
    }
  })

  const handleChange = (e) => {
    const { name, value, type, checked, files } = e.target
    if (type === 'file' && files && files[0]) {
      const file = files[0]
      setFormData(prev => ({
        ...prev,
        [name]: file
      }))
      // Créer une preview
      const reader = new FileReader()
      reader.onloadend = () => {
        setThumbnailPreview(reader.result)
      }
      reader.readAsDataURL(file)
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: type === 'checkbox' ? checked : value
      }))
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    // Préparer les données
    const courseData = {
      title: formData.title,
      description: formData.description,
      category: formData.category,
      level: formData.level,
      tags: formData.tags ? formData.tags.split(',').map(tag => tag.trim()).filter(tag => tag) : [],
      isPremium: formData.isPremium,
      price: formData.isPremium && formData.price ? parseFloat(formData.price) : (formData.isPremium ? 0 : undefined),
      maxStudents: formData.maxStudents ? parseInt(formData.maxStudents) : undefined,
      duration: formData.duration ? parseInt(formData.duration) : undefined // Durée en heures
    }

    console.log('📝 [CreateCourse] Données à envoyer:', courseData)
    console.log('📝 [CreateCourse] Mode édition:', isEditMode)

    if (isEditMode) {
      updateMutation.mutate(courseData)
    } else {
      createMutation.mutate(courseData)
    }
  }

  if (isEditMode && isLoadingCourse) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50 dark:bg-gray-900">
        <div className="text-center">
          <div className="spinner mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Chargement du cours...</p>
        </div>
      </div>
    )
  }

  if (isEditMode && courseError) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50 dark:bg-gray-900">
        <div className="text-center bg-white dark:bg-gray-800 rounded-lg border border-red-200 dark:border-red-800 shadow-sm p-12 max-w-md">
          <div className="w-16 h-16 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
            <FaBook className="text-red-600 dark:text-red-400 text-2xl" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Erreur de chargement</h2>
          <p className="text-gray-600 dark:text-gray-400 mb-4">
            {courseError.response?.data?.message || 'Impossible de charger le cours'}
          </p>
          <div className="flex gap-3 justify-center">
            <button
              onClick={() => navigate(`/courses/${id}`)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition font-medium"
            >
              Retour au cours
            </button>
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

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 mb-6">
        <div className="px-6 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-1">
                {isEditMode ? 'Modifier le cours' : 'Créer un nouveau cours'}
              </h1>
              <p className="text-gray-600 dark:text-gray-400">
                {isEditMode 
                  ? 'Modifiez les informations de votre cours'
                  : 'Remplissez les informations pour créer votre cours'}
              </p>
            </div>
            <div className="hidden md:flex items-center gap-3">
              <div className="w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center">
                <FaBook className="text-primary-600 text-xl" />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="px-6 pb-6">
        <div className="max-w-4xl mx-auto">
          <form onSubmit={handleSubmit} className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm p-6">
            {isEditMode && courseData && courseData.title && (
              <div className="mb-6 p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
                <p className="text-sm text-blue-800 dark:text-blue-300">
                  <strong>Mode édition :</strong> Vous modifiez le cours "{courseData.title}". Les modifications seront enregistrées sans changer le statut de publication.
                </p>
              </div>
            )}
            {isEditMode && !courseData && !isLoadingCourse && (
              <div className="mb-6 p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
                <p className="text-sm text-yellow-800 dark:text-yellow-300">
                  <strong>Attention :</strong> Les données du cours ne sont pas encore chargées. Le formulaire sera pré-rempli automatiquement.
                </p>
              </div>
            )}
            {/* Titre */}
            <div className="mb-6">
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                <FaBook className="inline mr-2" />
                Titre du cours *
              </label>
              <input
                type="text"
                name="title"
                value={formData.title}
                onChange={handleChange}
                required
                className="w-full px-4 py-3 border-2 border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition dark:bg-gray-700 dark:text-white"
                placeholder="Ex: Introduction à React"
              />
            </div>

            {/* Description */}
            <div className="mb-6">
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                Description *
              </label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleChange}
                required
                rows="5"
                className="w-full px-4 py-3 border-2 border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition dark:bg-gray-700 dark:text-white"
                placeholder="Décrivez votre cours en détail..."
              />
            </div>

            {/* Catégorie et Niveau */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                  <FaTag className="inline mr-2" />
                  Catégorie *
                </label>
                <select
                  name="category"
                  value={formData.category}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-3 border-2 border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition dark:bg-gray-700 dark:text-white"
                >
                  <option value="">Sélectionner une catégorie</option>
                  <option value="programming">Programmation</option>
                  <option value="design">Design</option>
                  <option value="business">Business</option>
                  <option value="data-science">Data Science</option>
                  <option value="web-development">Développement Web</option>
                  <option value="mobile-development">Développement Mobile</option>
                  <option value="ai-ml">IA & Machine Learning</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                  <FaGraduationCap className="inline mr-2" />
                  Niveau *
                </label>
                <select
                  name="level"
                  value={formData.level}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-3 border-2 border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition dark:bg-gray-700 dark:text-white"
                >
                  <option value="">Sélectionner un niveau</option>
                  <option value="beginner">Débutant</option>
                  <option value="intermediate">Intermédiaire</option>
                  <option value="advanced">Avancé</option>
                  <option value="expert">Expert</option>
                </select>
              </div>
            </div>

            {/* Tags */}
            <div className="mb-6">
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                <FaTag className="inline mr-2" />
                Tags (séparés par des virgules)
              </label>
              <input
                type="text"
                name="tags"
                value={formData.tags}
                onChange={handleChange}
                className="w-full px-4 py-3 border-2 border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition dark:bg-gray-700 dark:text-white"
                placeholder="Ex: react, javascript, frontend"
              />
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Séparez les tags par des virgules</p>
            </div>

            {/* Image de couverture */}
            <div className="mb-6">
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                Image de couverture
              </label>
              <div className="mt-2">
                {thumbnailPreview ? (
                  <div className="mb-4">
                    <img
                      src={thumbnailPreview}
                      alt="Preview"
                      className="w-full h-48 object-cover rounded-lg border-2 border-gray-300 dark:border-gray-600"
                    />
                  </div>
                ) : null}
                <input
                  type="file"
                  name="thumbnail"
                  accept="image/*"
                  onChange={handleChange}
                  className="w-full px-4 py-3 border-2 border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition dark:bg-gray-700 dark:text-white"
                />
                <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                  Formats acceptés: JPG, PNG, GIF, WebP (max 5MB)
                </p>
              </div>
            </div>

            {/* Durée et Max étudiants */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                  <FaFileAlt className="inline mr-2" />
                  Durée (heures)
                </label>
                <input
                  type="number"
                  name="duration"
                  value={formData.duration}
                  onChange={handleChange}
                  min="1"
                  className="w-full px-4 py-3 border-2 border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition dark:bg-gray-700 dark:text-white"
                  placeholder="Ex: 10"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                  <FaUsers className="inline mr-2" />
                  Nombre maximum d'étudiants
                </label>
                <input
                  type="number"
                  name="maxStudents"
                  value={formData.maxStudents}
                  onChange={handleChange}
                  min="1"
                  className="w-full px-4 py-3 border-2 border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition dark:bg-gray-700 dark:text-white"
                  placeholder="Ex: 50"
                />
              </div>
            </div>

            {/* Premium */}
            <div className="mb-6">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  name="isPremium"
                  checked={formData.isPremium}
                  onChange={handleChange}
                  className="w-5 h-5 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                />
                <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                  <FaDollarSign className="inline mr-2" />
                  Cours premium (payant)
                </span>
              </label>
            </div>

            {/* Prix (si premium) */}
            {formData.isPremium && (
              <div className="mb-6">
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                  <FaDollarSign className="inline mr-2" />
                  Prix (MAD) *
                </label>
                <input
                  type="number"
                  name="price"
                  value={formData.price}
                  onChange={handleChange}
                  required={formData.isPremium}
                  min="0"
                  step="0.01"
                  className="w-full px-4 py-3 border-2 border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition dark:bg-gray-700 dark:text-white"
                  placeholder="Ex: 299.99"
                />
              </div>
            )}

            {/* Actions */}
            <div className="flex items-center justify-end gap-4 pt-6 border-t border-gray-200 dark:border-gray-700">
              <button
                type="button"
                onClick={() => navigate('/courses')}
                className="px-6 py-3 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition font-semibold flex items-center gap-2"
              >
                <FaTimes />
                Annuler
              </button>
              <button
                type="submit"
                disabled={isEditMode ? updateMutation.isLoading : createMutation.isLoading}
                className="px-6 py-3 bg-gradient-to-r from-primary-600 to-primary-700 text-white rounded-lg hover:from-primary-700 hover:to-primary-800 transition font-semibold flex items-center gap-2 shadow-lg disabled:opacity-50"
              >
                <FaSave />
                {isEditMode 
                  ? (updateMutation.isLoading ? 'Enregistrement...' : 'Enregistrer les modifications')
                  : (createMutation.isLoading ? 'Création...' : 'Créer le cours')}
              </button>
            </div>

            {(createMutation.isError || updateMutation.isError) && (
              <div className="mt-4 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                <p className="text-sm text-red-600 dark:text-red-400">
                  Erreur: {(isEditMode ? updateMutation.error : createMutation.error)?.response?.data?.message || 'Une erreur est survenue'}
                </p>
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  )
}

export default CreateCourse


