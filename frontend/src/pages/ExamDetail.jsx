import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useState, useEffect } from 'react'
import { examService } from '../services/examService'
import { 
  FaClipboardList,
  FaClock,
  FaQuestionCircle,
  FaCheckCircle,
  FaArrowLeft,
  FaTrophy,
  FaExclamationTriangle,
  FaCheck,
  FaTimes
} from 'react-icons/fa'

const ExamDetail = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const [answers, setAnswers] = useState({})
  const [submitted, setSubmitted] = useState(false)
  const [timeRemaining, setTimeRemaining] = useState(null)
  const queryClient = useQueryClient()

  const { data, isLoading, error } = useQuery({
    queryKey: ['exam', id, 'take'],
    queryFn: async () => {
      try {
        const response = await examService.startExam(id)
        return response.data
      } catch (err) {
        // Si c'est une erreur 403 (contenu non terminé, pas inscrit, etc.), on veut afficher le message
        if (err.response?.status === 403) {
          throw {
            ...err,
            customMessage: err.response?.data?.message || 'Vous n\'avez pas accès à cet examen'
          }
        }
        throw err
      }
    },
    enabled: !submitted,
    retry: false
  })

  // Vérifier si l'examen est en attente de correction
  const isPending = data?.isPending || data?.submission?.status === 'pending'

  const submitMutation = useMutation({
    mutationFn: async (answers) => {
      const response = await examService.submitExam(id, answers)
      return response
    },
    onSuccess: () => {
      setSubmitted(true)
      queryClient.invalidateQueries(['exams'])
    }
  })

  // Timer effect
  useEffect(() => {
    if (data?.exam?.duration && !submitted) {
      const durationInSeconds = data.exam.duration * 60
      setTimeRemaining(durationInSeconds)
      
      const timer = setInterval(() => {
        setTimeRemaining(prev => {
          if (prev <= 1) {
            clearInterval(timer)
            // Auto-submit when time is up
            if (Object.keys(answers).length > 0) {
              // Transformer l'objet answers en tableau pour le backend
              const answersArray = Object.entries(answers).map(([questionId, answer]) => ({
                questionId,
                answer
              }))
              submitMutation.mutate(answersArray)
            }
            return 0
          }
          return prev - 1
        })
      }, 1000)

      return () => clearInterval(timer)
    }
  }, [data?.exam?.duration, submitted])

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const unanswered = (data?.exam?.questions?.length || 0) - Object.keys(answers).length
    if (unanswered > 0) {
      if (!window.confirm(`Vous avez ${unanswered} question(s) non répondue(s). Êtes-vous sûr de vouloir soumettre ?`)) {
        return
      }
    } else {
      if (!window.confirm('Êtes-vous sûr de vouloir soumettre cet examen ?')) {
        return
      }
    }
    
    // Transformer l'objet answers en tableau pour le backend
    const answersArray = Object.entries(answers).map(([questionId, answer]) => ({
      questionId,
      answer
    }))
    
    submitMutation.mutate(answersArray)
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50 dark:bg-gray-900">
        <div className="text-center">
          <div className="spinner mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Chargement de l'examen...</p>
        </div>
      </div>
    )
  }

  if (submitted || submitMutation.isSuccess) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="max-w-2xl mx-auto bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-lg p-12 text-center">
          <div className="w-20 h-20 bg-gradient-to-br from-green-500 to-green-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg">
            <FaCheckCircle className="text-white text-4xl" />
          </div>
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">Examen soumis avec succès !</h2>
          <p className="text-gray-600 dark:text-gray-400 mb-8 text-lg">
            Vos réponses ont été enregistrées. Vos résultats seront disponibles bientôt. Vous recevrez une notification une fois la correction terminée.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button
              onClick={() => navigate('/exams')}
              className="px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition font-semibold shadow-lg flex items-center justify-center gap-2"
            >
              <FaArrowLeft />
              Retour aux examens
            </button>
            <button
              onClick={() => navigate('/grades')}
              className="px-6 py-3 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition font-semibold flex items-center justify-center gap-2"
            >
              <FaTrophy />
              Voir mes notes
            </button>
          </div>
        </div>
      </div>
    )
  }

  // Gérer les erreurs (403, 404, etc.)
  if (error || (!isLoading && !data?.exam)) {
    const errorMessage = error?.customMessage || error?.response?.data?.message || 'L\'examen que vous recherchez n\'existe pas ou n\'est plus disponible.'
    const isContentNotCompleted = errorMessage.includes('terminer tout le contenu') || errorMessage.includes('termine le contenu')
    const isNotEnrolled = errorMessage.includes('inscrit')
    const isNotAvailable = errorMessage.includes('pas encore disponible') || errorMessage.includes('plus disponible')
    
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm p-12 max-w-md">
          <div className={`w-16 h-16 ${isContentNotCompleted ? 'bg-orange-100 dark:bg-orange-900/30' : 'bg-red-100 dark:bg-red-900/30'} rounded-full flex items-center justify-center mx-auto mb-4`}>
            <FaExclamationTriangle className={`${isContentNotCompleted ? 'text-orange-600 dark:text-orange-400' : 'text-red-600 dark:text-red-400'} text-2xl`} />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
            {isContentNotCompleted ? 'Contenu non terminé' : isNotEnrolled ? 'Accès refusé' : 'Examen non trouvé'}
          </h2>
          <p className="text-gray-600 dark:text-gray-400 mb-4">{errorMessage}</p>
          {isContentNotCompleted && (
            <p className="text-sm text-gray-500 dark:text-gray-500 mb-4">
              Vous devez terminer 100% du contenu du cours avant de pouvoir passer l'examen.
            </p>
          )}
          <div className="flex flex-col gap-2">
            <button
              onClick={() => navigate('/exams')}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition font-medium"
            >
              <FaArrowLeft />
              Retour aux examens
            </button>
            {isContentNotCompleted && data?.exam?.courseId && (
              <button
                onClick={() => navigate(`/courses/${data.exam.courseId}`)}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition font-medium"
              >
                Voir le cours
              </button>
            )}
          </div>
        </div>
      </div>
    )
  }

  const exam = data.exam
  const submission = data.submission
  
  // Si l'examen est en attente de correction, afficher un message
  if (isPending) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center bg-white dark:bg-gray-800 rounded-lg border border-orange-200 dark:border-orange-700 shadow-sm p-12 max-w-md">
          <div className="w-16 h-16 bg-orange-100 dark:bg-orange-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
            <FaClock className="text-orange-600 dark:text-orange-400 text-2xl" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
            Examen soumis
          </h2>
          <p className="text-gray-600 dark:text-gray-400 mb-4">
            {submission?.message || 'Votre examen a été soumis et est en attente de correction par l\'enseignant.'}
          </p>
          {submission?.submittedAt && (
            <p className="text-sm text-gray-500 dark:text-gray-500 mb-4">
              Soumis le: {new Date(submission.submittedAt).toLocaleString('fr-FR')}
            </p>
          )}
          <div className="flex flex-col gap-2">
            <button
              onClick={() => navigate('/exams')}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition font-medium"
            >
              <FaArrowLeft />
              Retour aux examens
            </button>
          </div>
        </div>
      </div>
    )
  }
  
  // Debug: vérifier la structure des questions
  console.log('🔍 [ExamDetail] Exam chargé:', {
    totalQuestions: exam.questions?.length,
    firstQuestion: exam.questions?.[0] ? {
      type: exam.questions[0].type,
      hasOptions: !!exam.questions[0].options,
      optionsLength: exam.questions[0].options?.length,
      options: exam.questions[0].options
    } : null
  })
  
  const totalPoints = exam.questions?.reduce((sum, q) => sum + (q.points || 1), 0) || 0
  const answeredCount = Object.keys(answers).length
  const totalQuestions = exam.questions?.length || 0

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <div className="bg-gradient-to-br from-primary-600 to-primary-800 text-white">
        <div className="px-6 py-8">
          <div className="max-w-7xl mx-auto">
            <button
              onClick={() => navigate('/exams')}
              className="flex items-center gap-2 text-white/80 hover:text-white transition mb-4 text-sm"
            >
              <FaArrowLeft />
              Retour aux examens
            </button>
            
            <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-6">
              <div className="flex-1">
                <h1 className="text-4xl font-bold mb-4">{exam.title}</h1>
                <p className="text-xl text-white/90 mb-6">{exam.description}</p>
                <div className="flex flex-wrap gap-4 text-sm">
                  <div className="flex items-center gap-2 bg-white/20 backdrop-blur-sm px-4 py-2 rounded-lg">
                    <FaClock />
                    <span>Durée: {exam.duration} minutes</span>
                  </div>
                  <div className="flex items-center gap-2 bg-white/20 backdrop-blur-sm px-4 py-2 rounded-lg">
                    <FaQuestionCircle />
                    <span>{totalQuestions} questions</span>
                  </div>
                  <div className="flex items-center gap-2 bg-white/20 backdrop-blur-sm px-4 py-2 rounded-lg">
                    <FaTrophy />
                    <span>Score max: {totalPoints} points</span>
                  </div>
                </div>
              </div>
              
              {timeRemaining !== null && (
                <div className="bg-white/20 backdrop-blur-sm rounded-lg px-6 py-4 text-center border-2 border-white/30">
                  <div className="text-sm text-white/80 mb-2">Temps restant</div>
                  <div className={`text-4xl font-bold ${timeRemaining < 300 ? 'text-red-300 animate-pulse' : 'text-white'}`}>
                    {formatTime(timeRemaining)}
                  </div>
                  {timeRemaining < 300 && (
                    <div className="text-xs text-red-200 mt-1 flex items-center justify-center gap-1">
                      <FaExclamationTriangle />
                      Temps limité !
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="px-6 py-6">
        <div className="max-w-4xl mx-auto">
          {/* Progress Bar */}
          <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-4 mb-6 sticky top-4 z-10">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <FaCheckCircle className={`text-sm ${answeredCount === totalQuestions ? 'text-green-600' : 'text-gray-400'}`} />
                <span className="text-sm font-medium text-gray-700">
                  {answeredCount} / {totalQuestions} questions répondues
                </span>
              </div>
              <span className="text-sm font-semibold text-primary-600">
                {totalQuestions > 0 ? Math.round((answeredCount / totalQuestions) * 100) : 0}%
              </span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
              <div
                className="bg-gradient-to-r from-primary-500 to-primary-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${totalQuestions > 0 ? (answeredCount / totalQuestions) * 100 : 0}%` }}
              ></div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {exam.questions?.map((question, index) => {
              const isAnswered = answers[question._id] !== undefined
              
              // Debug: afficher la structure de la question
              if (index === 0) {
                console.log('🔍 [ExamDetail] Première question:', {
                  type: question.type,
                  hasOptions: !!question.options,
                  optionsLength: question.options?.length,
                  options: question.options
                })
              }
              
              return (
                <div 
                  key={question._id} 
                  className={`bg-white rounded-lg border-2 shadow-sm p-6 transition-all ${
                    isAnswered 
                      ? 'border-green-300 bg-green-50/30' 
                      : 'border-gray-200 hover:border-primary-300'
                  }`}
                >
                  <div className="flex items-start mb-4">
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center font-bold mr-4 flex-shrink-0 ${
                      isAnswered
                        ? 'bg-green-500 text-white'
                        : 'bg-primary-100 text-primary-600'
                    }`}>
                      {isAnswered ? <FaCheck className="text-sm" /> : index + 1}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-start justify-between gap-4">
                        <h3 className="text-lg font-semibold text-gray-900 mb-2">{question.question}</h3>
                        {question.points && (
                          <span className="px-3 py-1 bg-purple-100 text-purple-700 rounded-full text-xs font-semibold flex-shrink-0">
                            {question.points} pt{question.points > 1 ? 's' : ''}
                          </span>
                        )}
                      </div>
                      {question.type === 'essay' && question.instructions && (
                        <p className="text-sm text-gray-600 mt-2 italic">{question.instructions}</p>
                      )}
                    </div>
                  </div>
                  
                  {/* Questions à choix multiples (mcq, multiple, true_false) */}
                  {(question.type === 'mcq' || question.type === 'multiple' || question.type === 'true_false') && question.options && question.options.length > 0 ? (
                    <div className="space-y-3 ml-14">
                      {question.options.map((option, optIndex) => {
                        // Pour les questions à choix multiples (multiple), on peut sélectionner plusieurs options
                        // Pour les questions à choix unique (mcq, true_false), on ne peut sélectionner qu'une seule option
                        const isMultipleChoice = question.type === 'multiple'
                        const currentAnswer = answers[question._id]
                        const isSelected = isMultipleChoice
                          ? Array.isArray(currentAnswer) && currentAnswer.includes(option._id?.toString() || option.text)
                          : currentAnswer === (option._id?.toString() || option.text)
                        
                        return (
                          <label
                            key={option._id || optIndex}
                            className={`flex items-center p-4 border-2 rounded-lg cursor-pointer transition-all ${
                              isSelected
                                ? 'border-green-500 bg-green-50 dark:bg-green-900/20'
                                : 'border-gray-200 dark:border-gray-700 hover:border-primary-300 dark:hover:border-primary-600 hover:bg-primary-50/30 dark:hover:bg-primary-900/20'
                            }`}
                          >
                            <input
                              type={isMultipleChoice ? 'checkbox' : 'radio'}
                              name={`question-${question._id}`}
                              value={option._id?.toString() || option.text}
                              checked={isSelected}
                              onChange={(e) => {
                                if (isMultipleChoice) {
                                  // Pour les questions à choix multiples, gérer un tableau
                                  const currentAnswers = Array.isArray(currentAnswer) ? currentAnswer : []
                                  const optionValue = option._id?.toString() || option.text
                                  if (e.target.checked) {
                                    setAnswers({
                                      ...answers,
                                      [question._id]: [...currentAnswers, optionValue]
                                    })
                                  } else {
                                    setAnswers({
                                      ...answers,
                                      [question._id]: currentAnswers.filter(a => a !== optionValue)
                                    })
                                  }
                                } else {
                                  // Pour les questions à choix unique
                                  setAnswers({
                                    ...answers,
                                    [question._id]: e.target.value
                                  })
                                }
                              }}
                              className="mr-3 w-5 h-5 text-primary-600 focus:ring-primary-500"
                            />
                            <span className="flex-1 text-gray-900 dark:text-white">{option.text}</span>
                            {isSelected && (
                              <FaCheckCircle className="text-green-600 dark:text-green-400 ml-2" />
                            )}
                          </label>
                        )
                      })}
                    </div>
                  ) : (
                    /* Questions ouvertes (open) */
                    <div className="ml-14">
                      <textarea
                        className="w-full px-4 py-3 border-2 border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                        rows="6"
                        placeholder="Tapez votre réponse ici..."
                        value={answers[question._id] || ''}
                        onChange={(e) => setAnswers({
                          ...answers,
                          [question._id]: e.target.value
                        })}
                      />
                      {question.maxLength && (
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                          Maximum {question.maxLength} caractères
                          {(answers[question._id]?.length || 0) > 0 && (
                            <span className={`ml-2 ${
                              (answers[question._id]?.length || 0) > question.maxLength 
                                ? 'text-red-600 dark:text-red-400' 
                                : 'text-gray-600 dark:text-gray-400'
                            }`}>
                              ({(answers[question._id]?.length || 0)} / {question.maxLength})
                            </span>
                          )}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )
            })}

            {/* Submit Button */}
            <div className="bg-white rounded-lg border-2 border-gray-200 shadow-lg p-6 sticky bottom-4">
              <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    <FaCheckCircle className={`text-lg ${answeredCount === totalQuestions ? 'text-green-600' : 'text-gray-400'}`} />
                    <span className="text-sm font-medium text-gray-700">
                      {answeredCount === totalQuestions 
                        ? 'Toutes les questions sont répondues' 
                        : `${totalQuestions - answeredCount} question(s) restante(s)`}
                    </span>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={submitMutation.isLoading || answeredCount === 0}
                  className="px-8 py-3 bg-gradient-to-r from-primary-600 to-primary-700 text-white rounded-lg hover:from-primary-700 hover:to-primary-800 transition font-semibold shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  {submitMutation.isLoading ? (
                    <>
                      <div className="spinner-small"></div>
                      Soumission...
                    </>
                  ) : (
                    <>
                      <FaCheckCircle />
                      Soumettre l'examen
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

export default ExamDetail
