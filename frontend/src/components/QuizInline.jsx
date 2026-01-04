import { useState } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { quizService } from '../services/quizService'
import {
  FaCheckCircle,
  FaTimesCircle,
  FaClock,
  FaQuestionCircle,
  FaCheck,
  FaTimes
} from 'react-icons/fa'

const QuizInline = ({ quiz, quizId, onComplete }) => {
  const { data: quizData, isLoading } = useQuery({
    queryKey: ['quiz', quizId || quiz?._id],
    queryFn: async () => {
      if (quiz) return { data: { quiz } }
      const response = await quizService.getQuiz(quizId)
      return response
    },
    enabled: !!quizId || !!quiz
  })

  const actualQuiz = quiz || quizData?.data?.quiz
  const [answers, setAnswers] = useState({})
  const [timeSpent, setTimeSpent] = useState(0)
  const [submitted, setSubmitted] = useState(false)
  const [results, setResults] = useState(null)
  const [startTime] = useState(Date.now())

  const submitMutation = useMutation({
    mutationFn: async (data) => {
      return await quizService.submitQuiz(quiz._id, data.answers, data.timeSpent)
    },
    onSuccess: (data) => {
      setResults(data.data.submission)
      setSubmitted(true)
      if (onComplete) {
        onComplete(data.data.submission)
      }
    }
  })

  const handleAnswerChange = (questionId, answer) => {
    setAnswers(prev => ({
      ...prev,
      [questionId]: answer
    }))
  }

  const handleSubmit = () => {
    const timeSpentSeconds = Math.floor((Date.now() - startTime) / 1000)
    const answersArray = Object.entries(answers).map(([questionId, answer]) => ({
      questionId,
      answer
    }))

    submitMutation.mutate({
      answers: answersArray,
      timeSpent: timeSpentSeconds
    })
  }

  if (isLoading) {
    return (
      <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-6">
        <div className="text-center py-8">
          <div className="spinner mx-auto mb-4"></div>
          <p className="text-gray-600">Chargement du quiz...</p>
        </div>
      </div>
    )
  }

  if (!actualQuiz) return null

  return (
    <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-6">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">{quiz.title}</h2>
        {quiz.description && (
          <p className="text-gray-600">{quiz.description}</p>
        )}
        <div className="flex items-center gap-4 mt-4 text-sm text-gray-600">
          <div className="flex items-center gap-2">
            <FaQuestionCircle />
            <span>{quiz.questions.length} questions</span>
          </div>
          {quiz.timeLimit > 0 && (
            <div className="flex items-center gap-2">
              <FaClock />
              <span>{quiz.timeLimit} minutes</span>
            </div>
          )}
          <div className="flex items-center gap-2">
            <span>Score de passage: {quiz.passingScore}%</span>
          </div>
        </div>
      </div>

      {submitted && results ? (
        <div className="space-y-4">
          <div className={`p-4 rounded-lg ${
            results.passed
              ? 'bg-green-50 border border-green-200'
              : 'bg-red-50 border border-red-200'
          }`}>
            <div className="flex items-center gap-3 mb-2">
              {results.passed ? (
                <FaCheckCircle className="text-green-600 text-2xl" />
              ) : (
                <FaTimesCircle className="text-red-600 text-2xl" />
              )}
              <div>
                <h3 className={`text-lg font-bold ${
                  results.passed ? 'text-green-900' : 'text-red-900'
                }`}>
                  {results.passed ? 'Quiz réussi !' : 'Quiz échoué'}
                </h3>
                <p className={`text-sm ${
                  results.passed ? 'text-green-700' : 'text-red-700'
                }`}>
                  Score: {results.percentage}% ({results.score}/{results.maxScore})
                </p>
              </div>
            </div>
          </div>

          {actualQuiz.showResults && results.gradedAnswers && (
            <div className="space-y-4">
              <h3 className="font-semibold text-gray-900">Résultats détaillés</h3>
              {actualQuiz.questions.map((question, index) => {
                const answer = results.gradedAnswers.find(a => a.questionId === question._id.toString())
                return (
                  <div
                    key={question._id}
                    className={`p-4 rounded-lg border ${
                      answer?.isCorrect
                        ? 'bg-green-50 border-green-200'
                        : 'bg-red-50 border-red-200'
                    }`}
                  >
                    <div className="flex items-start gap-3 mb-2">
                      {answer?.isCorrect ? (
                        <FaCheck className="text-green-600 mt-1" />
                      ) : (
                        <FaTimes className="text-red-600 mt-1" />
                      )}
                      <div className="flex-1">
                        <p className="font-medium text-gray-900">
                          {index + 1}. {question.question}
                        </p>
                        <p className="text-sm text-gray-600 mt-1">
                          Points: {answer?.pointsEarned || 0}/{question.points}
                        </p>
                        {actualQuiz.showCorrectAnswers && question.explanation && (
                          <p className="text-sm text-gray-700 mt-2">
                            {question.explanation}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {actualQuiz.questions.map((question, index) => (
            <div key={question._id} className="border-b border-gray-200 pb-6 last:border-0">
              <div className="mb-4">
                <p className="text-lg font-semibold text-gray-900 mb-2">
                  {index + 1}. {question.question}
                </p>
                <p className="text-sm text-gray-600">
                  {question.points} point{question.points > 1 ? 's' : ''}
                </p>
              </div>

              {question.type === 'mcq' || question.type === 'true_false' ? (
                <div className="space-y-2">
                  {question.options.map((option) => (
                    <label
                      key={option._id}
                      className="flex items-center gap-3 p-3 border-2 border-gray-200 rounded-lg cursor-pointer hover:border-blue-300 transition"
                    >
                      <input
                        type="radio"
                        name={`question-${question._id}`}
                        value={option._id}
                        checked={answers[question._id] === option._id.toString()}
                        onChange={() => handleAnswerChange(question._id, option._id.toString())}
                        className="w-4 h-4 text-blue-600"
                      />
                      <span className="flex-1">{option.text}</span>
                    </label>
                  ))}
                </div>
              ) : question.type === 'multiple' ? (
                <div className="space-y-2">
                  {question.options.map((option) => (
                    <label
                      key={option._id}
                      className="flex items-center gap-3 p-3 border-2 border-gray-200 rounded-lg cursor-pointer hover:border-blue-300 transition"
                    >
                      <input
                        type="checkbox"
                        checked={(answers[question._id] || []).includes(option._id.toString())}
                        onChange={(e) => {
                          const currentAnswers = answers[question._id] || []
                          if (e.target.checked) {
                            handleAnswerChange(question._id, [...currentAnswers, option._id.toString()])
                          } else {
                            handleAnswerChange(
                              question._id,
                              currentAnswers.filter(id => id !== option._id.toString())
                            )
                          }
                        }}
                        className="w-4 h-4 text-blue-600 rounded"
                      />
                      <span className="flex-1">{option.text}</span>
                    </label>
                  ))}
                </div>
              ) : (
                <textarea
                  className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  rows="4"
                  placeholder="Votre réponse..."
                  value={answers[question._id] || ''}
                  onChange={(e) => handleAnswerChange(question._id, e.target.value)}
                />
              )}
            </div>
          ))}

            <div className="flex items-center justify-between pt-4">
              <div className="text-sm text-gray-600">
                {Object.keys(answers).length} / {actualQuiz.questions.length} questions répondues
              </div>
            <button
              onClick={handleSubmit}
              disabled={submitMutation.isLoading || Object.keys(answers).length === 0}
              className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-semibold disabled:bg-gray-400 disabled:cursor-not-allowed"
            >
              {submitMutation.isLoading ? 'Envoi...' : 'Soumettre le quiz'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default QuizInline

