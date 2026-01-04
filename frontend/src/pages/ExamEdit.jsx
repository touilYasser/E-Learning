import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useState, useEffect } from 'react'
import { examService } from '../services/examService'
import { courseService } from '../services/courseService'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import { FaArrowLeft, FaSave, FaTrash, FaPlus, FaTimes, FaEdit, FaQuestionCircle, FaChevronLeft, FaChevronRight } from 'react-icons/fa'

const ExamEdit = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const toast = useToast()
  const isCreating = !id || id === 'create'
  const [questions, setQuestions] = useState([])
  const [showQuestionModal, setShowQuestionModal] = useState(false)
  const [editingQuestion, setEditingQuestion] = useState(null)
  const [currentPage, setCurrentPage] = useState(1)
  const questionsPerPage = 5
  const [questionForm, setQuestionForm] = useState({
    type: 'mcq',
    question: '',
    points: 1,
    options: [{ text: '', isCorrect: false }, { text: '', isCorrect: false }],
    sampleAnswer: '',
    keywords: '',
    difficulty: 'medium',
    explanation: ''
  })

  const { data, isLoading } = useQuery({
    queryKey: ['exam', id],
    queryFn: async () => {
      if (isCreating) return null
      const response = await examService.getExamById(id)
      return response.data.exam
    },
    enabled: !isCreating
  })

  // Charger les questions quand les données sont disponibles
  useEffect(() => {
    if (data?.questions && !isCreating) {
      setQuestions(data.questions)
      // Réinitialiser la page à 1 quand on charge de nouvelles questions
      setCurrentPage(1)
    }
  }, [data, isCreating])
  
  // Réinitialiser la page si nécessaire après modification de questions
  useEffect(() => {
    const totalPages = Math.ceil(questions.length / questionsPerPage)
    if (currentPage > totalPages && totalPages > 0) {
      setCurrentPage(totalPages)
    }
  }, [questions.length, currentPage, questionsPerPage])

  // Charger les cours (seulement ceux de l'enseignant ou tous si admin)
  const { data: coursesData, isLoading: isLoadingCourses, error: coursesError } = useQuery({
    queryKey: ['courses', 'for-exam', user?.id],
    queryFn: async () => {
      const response = await courseService.getAllCourses()
      console.log('📚 [ExamEdit] Cours reçus:', response)
      // Filtrer les cours selon le rôle
      let courses = response.courses || []
      if (user?.role === 'teacher') {
        const teacherId = user.id?.toString()
        courses = courses.filter(course => {
          const courseTeacherId = course.teacherId?.toString()
          return courseTeacherId === teacherId
        })
        console.log('📚 [ExamEdit] Cours filtrés pour enseignant:', courses.length)
      }
      return { courses }
    },
    enabled: !!user
  })

  const createMutation = useMutation({
    mutationFn: async (examData) => {
      return await examService.createExam(examData)
    },
    onSuccess: (response) => {
      queryClient.invalidateQueries(['exams'])
      const examId = response.data?.exam?._id || response.data?._id
      if (examId) {
        toast.success('Examen créé avec succès ! Vous pouvez maintenant ajouter des questions.')
        navigate(`/exams/${examId}/edit`)
      } else {
        navigate('/exams')
      }
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Erreur lors de la création de l\'examen')
    }
  })

  const updateMutation = useMutation({
    mutationFn: async (examData) => {
      return await examService.updateExam(id, examData)
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['exam', id])
      queryClient.invalidateQueries(['exams'])
      toast.success('Examen mis à jour avec succès !')
      // Ne pas rediriger automatiquement pour permettre d'ajouter plus de questions
    },
    onError: (error) => {
      console.error('❌ [ExamEdit] Erreur mise à jour:', error)
      const errorMessage = error.response?.data?.message || 'Erreur lors de la mise à jour de l\'examen'
      const errors = error.response?.data?.errors
      if (errors && Array.isArray(errors)) {
        const errorDetails = errors.map(e => `${e.field}: ${e.message}`).join(', ')
        toast.error(`${errorMessage} - ${errorDetails}`)
      } else {
        toast.error(errorMessage)
      }
    }
  })

  const deleteMutation = useMutation({
    mutationFn: async () => {
      return await examService.deleteExam(id)
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['exams'])
      navigate('/exams')
    }
  })

  if (isLoading && !isCreating) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center">
          <div className="spinner mx-auto mb-4"></div>
          <p className="text-gray-600">Chargement de l'examen...</p>
        </div>
      </div>
    )
  }

  if (!isCreating && !data) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Examen non trouvé</h2>
          <button
            onClick={() => navigate('/exams')}
            className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition"
          >
            <FaArrowLeft />
            Retour aux examens
          </button>
        </div>
      </div>
    )
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    const formData = new FormData(e.target)
    const isPublished = formData.get('isPublished') === 'on'
    
    // Vérifier qu'il y a des questions si l'examen est publié
    if (isPublished && questions.length === 0) {
      toast.error('Vous ne pouvez pas publier un examen sans questions. Veuillez ajouter au moins une question.')
      return
    }
    
    // Avertir si création sans questions
    if (isCreating && questions.length === 0) {
      if (!window.confirm('Vous créez un examen sans questions. Vous pourrez les ajouter après la création. Continuer ?')) {
        return
      }
    }
    
    // Nettoyer les questions pour enlever les champs undefined
    const cleanedQuestions = questions.map(q => {
      const cleaned = {
        type: q.type,
        question: q.question,
        points: q.points || 1,
        order: q.order !== undefined ? q.order : questions.indexOf(q),
        difficulty: q.difficulty || 'medium'
      }
      
      if (['mcq', 'multiple', 'true_false'].includes(q.type) && q.options) {
        cleaned.options = q.options.map(opt => ({
          text: opt.text,
          isCorrect: opt.isCorrect || false
        }))
      }
      
      if (q.type === 'open') {
        if (q.sampleAnswer) cleaned.sampleAnswer = q.sampleAnswer
        if (q.keywords && q.keywords.length > 0) cleaned.keywords = q.keywords
      }
      
      if (q.explanation) cleaned.explanation = q.explanation
      
      return cleaned
    })
    
    const examData = {
      title: formData.get('title'),
      description: formData.get('description') || '',
      courseId: formData.get('courseId'),
      duration: parseInt(formData.get('duration')),
      passingScore: parseInt(formData.get('passingScore')),
      isPublished: isPublished,
      questions: cleanedQuestions
    }
    
    console.log('📝 [ExamEdit] Données à envoyer:', examData)
    
    if (isCreating) {
      createMutation.mutate(examData)
    } else {
      updateMutation.mutate(examData)
    }
  }

  const handleAddQuestion = () => {
    setEditingQuestion(null)
    setQuestionForm({
      type: 'mcq',
      question: '',
      points: 1,
      options: [{ text: '', isCorrect: false }, { text: '', isCorrect: false }],
      sampleAnswer: '',
      keywords: '',
      difficulty: 'medium',
      explanation: ''
    })
    setShowQuestionModal(true)
  }

  const handleEditQuestion = (question, index) => {
    setEditingQuestion(index)
    setQuestionForm({
      type: question.type || 'mcq',
      question: question.question || '',
      points: question.points || 1,
      options: question.options?.length > 0 
        ? question.options.map(opt => ({ text: opt.text || '', isCorrect: opt.isCorrect || false }))
        : [{ text: '', isCorrect: false }, { text: '', isCorrect: false }],
      sampleAnswer: question.sampleAnswer || '',
      keywords: question.keywords?.join(', ') || '',
      difficulty: question.difficulty || 'medium',
      explanation: question.explanation || ''
    })
    setShowQuestionModal(true)
  }

  const handleDeleteQuestion = (index) => {
    if (window.confirm('Êtes-vous sûr de vouloir supprimer cette question ?')) {
      setQuestions(questions.filter((_, i) => i !== index))
      toast.success('Question supprimée')
    }
  }

  const handleSaveQuestion = () => {
    if (!questionForm.question.trim()) {
      toast.error('Veuillez entrer le texte de la question')
      return
    }

    if (['mcq', 'multiple', 'true_false'].includes(questionForm.type)) {
      if (questionForm.options.length < 2) {
        toast.error('Veuillez ajouter au moins 2 options')
        return
      }
      if (!questionForm.options.some(opt => opt.isCorrect)) {
        toast.error('Veuillez sélectionner au moins une réponse correcte')
        return
      }
      if (questionForm.options.some(opt => !opt.text.trim())) {
        toast.error('Toutes les options doivent avoir un texte')
        return
      }
    }

    const newQuestion = {
      type: questionForm.type,
      question: questionForm.question,
      points: parseInt(questionForm.points) || 1,
      order: editingQuestion !== null ? questions[editingQuestion]?.order || questions.length : questions.length,
      difficulty: questionForm.difficulty,
      explanation: questionForm.explanation || undefined
    }

    if (['mcq', 'multiple', 'true_false'].includes(questionForm.type)) {
      newQuestion.options = questionForm.options.map(opt => ({
        text: opt.text,
        isCorrect: opt.isCorrect
      }))
    } else if (questionForm.type === 'open') {
      newQuestion.sampleAnswer = questionForm.sampleAnswer || undefined
      newQuestion.keywords = questionForm.keywords 
        ? questionForm.keywords.split(',').map(k => k.trim()).filter(k => k)
        : undefined
    }

    if (editingQuestion !== null) {
      setQuestions(questions.map((q, i) => i === editingQuestion ? newQuestion : q))
      toast.success('Question modifiée')
    } else {
      setQuestions([...questions, newQuestion])
      toast.success('Question ajoutée')
    }

    setShowQuestionModal(false)
    setEditingQuestion(null)
  }

  const handleAddOption = () => {
    setQuestionForm({
      ...questionForm,
      options: [...questionForm.options, { text: '', isCorrect: false }]
    })
  }

  const handleRemoveOption = (index) => {
    if (questionForm.options.length > 2) {
      setQuestionForm({
        ...questionForm,
        options: questionForm.options.filter((_, i) => i !== index)
      })
    } else {
      toast.error('Une question doit avoir au moins 2 options')
    }
  }

  const handleOptionChange = (index, field, value) => {
    const newOptions = [...questionForm.options]
    newOptions[index] = { ...newOptions[index], [field]: value }
    setQuestionForm({ ...questionForm, options: newOptions })
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="px-6 py-6">
        <div className="max-w-4xl mx-auto">
          <div className="mb-6">
            <button
              onClick={() => navigate('/exams')}
              className="inline-flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-4"
            >
              <FaArrowLeft />
              Retour aux examens
            </button>
            <h1 className="text-3xl font-bold text-gray-900">
              {isCreating ? 'Créer un examen' : 'Modifier l\'examen'}
            </h1>
          </div>

          <form onSubmit={handleSubmit} className="bg-white rounded-lg border border-gray-200 shadow-sm p-6">
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Titre de l'examen
                </label>
                <input
                  type="text"
                  name="title"
                  defaultValue={data?.title || ''}
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description
                </label>
                <textarea
                  name="description"
                  defaultValue={data?.description || ''}
                  rows="4"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Cours
                </label>
                <select
                  name="courseId"
                  defaultValue={data?.courseId || ''}
                  required
                  disabled={isLoadingCourses}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
                >
                  <option value="">{isLoadingCourses ? 'Chargement...' : 'Sélectionner un cours'}</option>
                  {coursesData?.courses?.length > 0 ? (
                    coursesData.courses.map(course => (
                      <option key={course._id} value={course._id}>
                        {course.title}
                      </option>
                    ))
                  ) : (
                    !isLoadingCourses && <option value="" disabled>Aucun cours disponible</option>
                  )}
                </select>
                {coursesError && (
                  <p className="mt-2 text-sm text-red-600">
                    Erreur lors du chargement des cours: {coursesError.message}
                  </p>
                )}
                {!isLoadingCourses && !coursesError && coursesData?.courses?.length === 0 && (
                  <div className="mt-2 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                    <p className="text-sm text-yellow-800">
                      <strong>Attention :</strong> Vous devez créer un cours avant de pouvoir créer un examen.
                    </p>
                    <button
                      type="button"
                      onClick={() => navigate('/courses/create')}
                      className="mt-2 text-sm text-yellow-700 hover:text-yellow-900 underline"
                    >
                      Créer un cours maintenant
                    </button>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Durée (minutes)
                  </label>
                  <input
                    type="number"
                    name="duration"
                    defaultValue={data?.duration || 60}
                    min="1"
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Score de passage (%)
                  </label>
                  <input
                    type="number"
                    name="passingScore"
                    defaultValue={data?.passingScore || 60}
                    min="0"
                    max="100"
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  />
                </div>
              </div>

              <div>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    name="isPublished"
                    defaultChecked={data?.isPublished || false}
                    className="w-4 h-4 text-primary-600 rounded focus:ring-primary-500"
                  />
                  <span className="text-sm font-medium text-gray-700">Publier l'examen</span>
                </label>
              </div>

              {/* Section Questions */}
              <div className="pt-4 border-t border-gray-200">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                      <FaQuestionCircle />
                      Questions ({questions.length})
                    </h3>
                    <p className="text-sm text-gray-600 mt-1">
                      {questions.length === 0 
                        ? 'Aucune question ajoutée. Cliquez sur "Ajouter une question" pour commencer.'
                        : `Total: ${questions.reduce((sum, q) => sum + (q.points || 1), 0)} points`}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddQuestion}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition font-medium"
                  >
                    <FaPlus />
                    Ajouter une question
                  </button>
                </div>

                {questions.length > 0 && (() => {
                  // Calculer la pagination
                  const totalPages = Math.ceil(questions.length / questionsPerPage)
                  const startIndex = (currentPage - 1) * questionsPerPage
                  const endIndex = startIndex + questionsPerPage
                  const currentQuestions = questions.slice(startIndex, endIndex)
                  
                  return (
                    <>
                      <div className="space-y-3 mb-4">
                        {currentQuestions.map((q, localIndex) => {
                          const globalIndex = startIndex + localIndex
                          return (
                            <div key={globalIndex} className="bg-gray-50 rounded-lg border border-gray-200 p-4">
                              <div className="flex items-start justify-between">
                                <div className="flex-1">
                                  <div className="flex items-center gap-2 mb-2">
                                    <span className="px-2 py-1 bg-primary-100 text-primary-700 rounded text-xs font-semibold">
                                      Question {globalIndex + 1}
                                    </span>
                                    <span className="px-2 py-1 bg-gray-200 text-gray-700 rounded text-xs font-medium capitalize">
                                      {q.type}
                                    </span>
                                    <span className="px-2 py-1 bg-purple-100 text-purple-700 rounded text-xs font-semibold">
                                      {q.points || 1} pt{q.points > 1 ? 's' : ''}
                                    </span>
                                  </div>
                                  <p className="text-gray-900 font-medium mb-1">{q.question}</p>
                                  {q.type === 'mcq' || q.type === 'multiple' ? (
                                    <div className="text-sm text-gray-600 mt-2">
                                      {q.options?.length || 0} option(s) - 
                                      {q.options?.filter(opt => opt.isCorrect).length || 0} correcte(s)
                                    </div>
                                  ) : (
                                    <p className="text-sm text-gray-600 mt-1">Question ouverte</p>
                                  )}
                                </div>
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => handleEditQuestion(q, globalIndex)}
                                    className="p-2 text-primary-600 hover:bg-primary-100 rounded-lg transition"
                                    title="Modifier"
                                  >
                                    <FaEdit />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      handleDeleteQuestion(globalIndex)
                                      // Ajuster la page si nécessaire après suppression
                                      if (currentQuestions.length === 1 && currentPage > 1) {
                                        setCurrentPage(currentPage - 1)
                                      }
                                    }}
                                    className="p-2 text-red-600 hover:bg-red-100 rounded-lg transition"
                                    title="Supprimer"
                                  >
                                    <FaTrash />
                                  </button>
                                </div>
                              </div>
                            </div>
                          )
                        })}
                      </div>
                      
                      {/* Pagination */}
                      {totalPages > 1 && (
                        <div className="flex items-center justify-between border-t border-gray-200 pt-4">
                          <div className="text-sm text-gray-600">
                            Affichage de {startIndex + 1} à {Math.min(endIndex, questions.length)} sur {questions.length} question(s)
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                              disabled={currentPage === 1}
                              className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
                              title="Page précédente"
                            >
                              <FaChevronLeft />
                            </button>
                            
                            <div className="flex items-center gap-1">
                              {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => {
                                // Afficher seulement quelques pages autour de la page actuelle
                                if (
                                  page === 1 ||
                                  page === totalPages ||
                                  (page >= currentPage - 1 && page <= currentPage + 1)
                                ) {
                                  return (
                                    <button
                                      key={page}
                                      type="button"
                                      onClick={() => setCurrentPage(page)}
                                      className={`px-3 py-1 rounded-lg transition ${
                                        currentPage === page
                                          ? 'bg-primary-600 text-white font-semibold'
                                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                      }`}
                                    >
                                      {page}
                                    </button>
                                  )
                                } else if (page === currentPage - 2 || page === currentPage + 2) {
                                  return (
                                    <span key={page} className="px-2 text-gray-500">
                                      ...
                                    </span>
                                  )
                                }
                                return null
                              })}
                            </div>
                            
                            <button
                              type="button"
                              onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                              disabled={currentPage === totalPages}
                              className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
                              title="Page suivante"
                            >
                              <FaChevronRight />
                            </button>
                          </div>
                        </div>
                      )}
                    </>
                  )
                })()}
              </div>

              <div className="flex items-center gap-4 pt-4 border-t border-gray-200">
                <button
                  type="submit"
                  disabled={isCreating ? createMutation.isLoading : updateMutation.isLoading}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition font-semibold disabled:opacity-50"
                >
                  <FaSave />
                  {isCreating 
                    ? (createMutation.isLoading ? 'Création...' : 'Créer')
                    : (updateMutation.isLoading ? 'Enregistrement...' : 'Enregistrer')
                  }
                </button>
                {!isCreating && (
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm('Êtes-vous sûr de vouloir supprimer cet examen ?')) {
                        deleteMutation.mutate()
                      }
                    }}
                    disabled={deleteMutation.isLoading}
                    className="inline-flex items-center gap-2 px-6 py-3 bg-red-500 text-white rounded-lg hover:bg-red-600 transition font-semibold disabled:opacity-50"
                  >
                    <FaTrash />
                    Supprimer
                  </button>
                )}
              </div>
            </div>
          </form>
        </div>
      </div>

      {/* Modal pour ajouter/modifier une question */}
      {showQuestionModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-3xl mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-900">
                {editingQuestion !== null ? 'Modifier la question' : 'Ajouter une question'}
              </h2>
              <button
                onClick={() => {
                  setShowQuestionModal(false)
                  setEditingQuestion(null)
                }}
                className="text-gray-400 hover:text-gray-600 transition"
              >
                <FaTimes className="text-xl" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Type de question *
                </label>
                <select
                  value={questionForm.type}
                  onChange={(e) => {
                    const newType = e.target.value
                    setQuestionForm({
                      ...questionForm,
                      type: newType,
                      options: ['mcq', 'multiple', 'true_false'].includes(newType)
                        ? questionForm.options.length >= 2 ? questionForm.options : [{ text: '', isCorrect: false }, { text: '', isCorrect: false }]
                        : []
                    })
                  }}
                  className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                >
                  <option value="mcq">Choix multiple (une seule réponse)</option>
                  <option value="multiple">Choix multiple (plusieurs réponses)</option>
                  <option value="true_false">Vrai/Faux</option>
                  <option value="open">Question ouverte</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Question *
                </label>
                <textarea
                  value={questionForm.question}
                  onChange={(e) => setQuestionForm({ ...questionForm, question: e.target.value })}
                  className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  rows="3"
                  placeholder="Entrez votre question..."
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Points *
                  </label>
                  <input
                    type="number"
                    value={questionForm.points}
                    onChange={(e) => setQuestionForm({ ...questionForm, points: parseInt(e.target.value) || 1 })}
                    className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                    min="1"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Difficulté
                  </label>
                  <select
                    value={questionForm.difficulty}
                    onChange={(e) => setQuestionForm({ ...questionForm, difficulty: e.target.value })}
                    className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  >
                    <option value="easy">Facile</option>
                    <option value="medium">Moyen</option>
                    <option value="hard">Difficile</option>
                  </select>
                </div>
              </div>

              {/* Options pour MCQ, Multiple, True/False */}
              {['mcq', 'multiple', 'true_false'].includes(questionForm.type) && (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-sm font-semibold text-gray-700">
                      Options *
                    </label>
                    <button
                      type="button"
                      onClick={handleAddOption}
                      className="text-sm text-primary-600 hover:text-primary-700 font-medium"
                    >
                      <FaPlus className="inline mr-1" />
                      Ajouter une option
                    </button>
                  </div>
                  <div className="space-y-2">
                    {questionForm.options.map((option, optIndex) => (
                      <div key={optIndex} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={option.text}
                          onChange={(e) => handleOptionChange(optIndex, 'text', e.target.value)}
                          className="flex-1 px-4 py-2 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                          placeholder={`Option ${optIndex + 1}`}
                          required
                        />
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type={questionForm.type === 'multiple' ? 'checkbox' : 'radio'}
                            name="correct-option"
                            checked={option.isCorrect}
                            onChange={(e) => {
                              if (questionForm.type === 'mcq' || questionForm.type === 'true_false') {
                                // Pour MCQ et True/False, une seule réponse correcte
                                setQuestionForm({
                                  ...questionForm,
                                  options: questionForm.options.map((opt, i) => ({
                                    ...opt,
                                    isCorrect: i === optIndex
                                  }))
                                })
                              } else {
                                // Pour multiple, plusieurs réponses possibles
                                handleOptionChange(optIndex, 'isCorrect', e.target.checked)
                              }
                            }}
                            className="w-5 h-5 text-primary-600 focus:ring-primary-500"
                          />
                          <span className="text-sm text-gray-700">Correcte</span>
                        </label>
                        {questionForm.options.length > 2 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveOption(optIndex)}
                            className="p-2 text-red-600 hover:bg-red-100 rounded-lg transition"
                          >
                            <FaTimes />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Champs pour question ouverte */}
              {questionForm.type === 'open' && (
                <>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Réponse type (optionnel)
                    </label>
                    <textarea
                      value={questionForm.sampleAnswer}
                      onChange={(e) => setQuestionForm({ ...questionForm, sampleAnswer: e.target.value })}
                      className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                      rows="3"
                      placeholder="Exemple de réponse attendue..."
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Mots-clés (séparés par des virgules)
                    </label>
                    <input
                      type="text"
                      value={questionForm.keywords}
                      onChange={(e) => setQuestionForm({ ...questionForm, keywords: e.target.value })}
                      className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                      placeholder="Ex: React, hooks, useState"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Explication (optionnel)
                </label>
                <textarea
                  value={questionForm.explanation}
                  onChange={(e) => setQuestionForm({ ...questionForm, explanation: e.target.value })}
                  className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  rows="2"
                  placeholder="Explication de la réponse..."
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-200">
              <button
                type="button"
                onClick={() => {
                  setShowQuestionModal(false)
                  setEditingQuestion(null)
                }}
                className="px-6 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition font-semibold"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={handleSaveQuestion}
                className="px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition font-semibold flex items-center gap-2"
              >
                <FaSave />
                {editingQuestion !== null ? 'Enregistrer' : 'Ajouter'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default ExamEdit

