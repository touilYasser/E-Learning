import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { examService } from '../services/examService'
import { useToast } from '../contexts/ToastContext'
import { 
  FaArrowLeft, 
  FaChartBar, 
  FaUsers, 
  FaCheckCircle, 
  FaTimesCircle, 
  FaExclamationCircle,
  FaClock,
  FaEdit,
  FaSave,
  FaTimes
} from 'react-icons/fa'
import { useState } from 'react'

const ExamResults = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const { showToast } = useToast()
  const queryClient = useQueryClient()
  const [editingSubmission, setEditingSubmission] = useState(null)
  const [gradeData, setGradeData] = useState({})

  const { data: examData, isLoading: examLoading } = useQuery({
    queryKey: ['exam', id],
    queryFn: async () => {
      const response = await examService.getExamById(id)
      return response.data.exam
    }
  })

  const { data: submissionsData, isLoading: submissionsLoading } = useQuery({
    queryKey: ['exam-submissions', id],
    queryFn: async () => {
      const response = await examService.getAllSubmissions(id)
      return response.data.submissions || []
    }
  })

  const gradeMutation = useMutation({
    mutationFn: async ({ submissionId, data }) => {
      return await examService.gradeSubmission(id, submissionId, data)
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['exam-submissions', id])
      queryClient.invalidateQueries(['exam-grades', id])
      queryClient.invalidateQueries(['certificates']) // Invalider les certificats si un étudiant a réussi
      queryClient.invalidateQueries(['dashboard']) // Invalider le dashboard pour mettre à jour les statistiques
      showToast('Soumission notée avec succès', 'success')
      setEditingSubmission(null)
      setGradeData({})
    },
    onError: (error) => {
      showToast(error.response?.data?.message || 'Erreur lors de la notation', 'error')
    }
  })

  const handleStartGrading = (submission) => {
    setEditingSubmission(submission._id)
    setGradeData({
      totalScore: submission.totalScore,
      passed: submission.passed,
      feedback: submission.feedback || ''
    })
  }

  const handleGrade = (submissionId) => {
    gradeMutation.mutate({
      submissionId,
      data: gradeData
    })
  }

  if (examLoading || submissionsLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50 dark:bg-gray-900">
        <div className="text-center">
          <div className="spinner mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Chargement des résultats...</p>
        </div>
      </div>
    )
  }

  const exam = examData
  const submissions = submissionsData || []
  
  const pendingSubmissions = submissions.filter(s => s.status === 'pending')
  const gradedSubmissions = submissions.filter(s => s.status === 'graded')
  const passedSubmissions = gradedSubmissions.filter(s => s.passed === true)
  const failedSubmissions = gradedSubmissions.filter(s => s.passed === false)

  const stats = {
    total: submissions.length,
    pending: pendingSubmissions.length,
    passed: passedSubmissions.length,
    failed: failedSubmissions.length,
    average: gradedSubmissions.length > 0
      ? gradedSubmissions.reduce((sum, s) => sum + (s.percentage || 0), 0) / gradedSubmissions.length
      : 0
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="px-6 py-6">
        <div className="max-w-7xl mx-auto">
          <div className="mb-6">
            <button
              onClick={() => navigate('/exams')}
              className="inline-flex items-center gap-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white mb-4"
            >
              <FaArrowLeft />
              Retour aux examens
            </button>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Résultats de l'examen</h1>
            <p className="text-gray-600 dark:text-gray-400 mt-1">{exam?.title}</p>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5 mb-6">
            <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total soumissions</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">{stats.total}</p>
                </div>
                <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center">
                  <FaUsers className="text-blue-600 dark:text-blue-400 text-xl" />
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">En attente</p>
                  <p className="text-2xl font-bold text-orange-600 dark:text-orange-400 mt-1">{stats.pending}</p>
                </div>
                <div className="w-12 h-12 bg-orange-100 dark:bg-orange-900/30 rounded-full flex items-center justify-center">
                  <FaClock className="text-orange-600 dark:text-orange-400 text-xl" />
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Réussis</p>
                  <p className="text-2xl font-bold text-green-600 dark:text-green-400 mt-1">{stats.passed}</p>
                </div>
                <div className="w-12 h-12 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center">
                  <FaCheckCircle className="text-green-600 dark:text-green-400 text-xl" />
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Échoués</p>
                  <p className="text-2xl font-bold text-red-600 dark:text-red-400 mt-1">{stats.failed}</p>
                </div>
                <div className="w-12 h-12 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center">
                  <FaTimesCircle className="text-red-600 dark:text-red-400 text-xl" />
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Moyenne</p>
                  <p className="text-2xl font-bold text-purple-600 dark:text-purple-400 mt-1">
                    {stats.average.toFixed(1)}%
                  </p>
                </div>
                <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900/30 rounded-full flex items-center justify-center">
                  <FaChartBar className="text-purple-600 dark:text-purple-400 text-xl" />
                </div>
              </div>
            </div>
          </div>

          {/* Submissions Table */}
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Soumissions des étudiants</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                <thead className="bg-gray-50 dark:bg-gray-700">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Étudiant
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Score
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Pourcentage
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Date
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Statut
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                  {submissions.length > 0 ? (
                    submissions.map((submission) => {
                      const isEditing = editingSubmission === submission._id
                      const isPending = submission.status === 'pending'
                      const isPassed = submission.passed === true
                      
                      return (
                        <tr key={submission._id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="text-sm font-medium text-gray-900 dark:text-white">
                              {submission.studentName || `Étudiant #${submission.studentId}`}
                            </div>
                            {submission.studentEmail && (
                              <div className="text-xs text-gray-500 dark:text-gray-400">
                                {submission.studentEmail}
                              </div>
                            )}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            {isEditing ? (
                              <input
                                type="number"
                                min="0"
                                max={submission.maxScore}
                                value={gradeData.totalScore || submission.totalScore}
                                onChange={(e) => setGradeData({
                                  ...gradeData,
                                  totalScore: parseFloat(e.target.value) || 0
                                })}
                                className="w-20 px-2 py-1 border border-gray-300 dark:border-gray-600 rounded text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                              />
                            ) : (
                              <div className="text-sm text-gray-900 dark:text-white">
                                {submission.totalScore || 0}/{submission.maxScore || 100}
                              </div>
                            )}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="text-sm font-semibold text-gray-900 dark:text-white">
                              {isEditing 
                                ? `${((gradeData.totalScore || submission.totalScore) / submission.maxScore * 100).toFixed(1)}%`
                                : `${(submission.percentage || 0).toFixed(1)}%`
                              }
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="text-sm text-gray-600 dark:text-gray-400">
                              {submission.submittedAt 
                                ? new Date(submission.submittedAt).toLocaleDateString('fr-FR')
                                : '-'
                              }
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            {isEditing ? (
                              <select
                                value={gradeData.passed === true ? 'true' : gradeData.passed === false ? 'false' : ''}
                                onChange={(e) => setGradeData({
                                  ...gradeData,
                                  passed: e.target.value === 'true'
                                })}
                                className="px-3 py-1 border border-gray-300 dark:border-gray-600 rounded text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                              >
                                <option value="">-</option>
                                <option value="true">Validé</option>
                                <option value="false">Non validé</option>
                              </select>
                            ) : (
                              <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold ${
                                isPending
                                  ? 'bg-orange-100 dark:bg-orange-900/30 text-orange-800 dark:text-orange-300'
                                  : isPassed
                                  ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300'
                                  : 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300'
                              }`}>
                                {isPending ? (
                                  <>
                                    <FaClock />
                                    En attente
                                  </>
                                ) : isPassed ? (
                                  <>
                                    <FaCheckCircle />
                                    Validé
                                  </>
                                ) : (
                                  <>
                                    <FaTimesCircle />
                                    Non validé
                                  </>
                                )}
                              </span>
                            )}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            {isEditing ? (
                              <div className="flex items-center gap-2">
                                <button
                                  onClick={() => handleGrade(submission._id)}
                                  disabled={gradeMutation.isLoading}
                                  className="p-2 bg-green-600 text-white rounded hover:bg-green-700 transition disabled:opacity-50"
                                  title="Enregistrer"
                                >
                                  <FaSave />
                                </button>
                                <button
                                  onClick={() => {
                                    setEditingSubmission(null)
                                    setGradeData({})
                                  }}
                                  className="p-2 bg-gray-600 text-white rounded hover:bg-gray-700 transition"
                                  title="Annuler"
                                >
                                  <FaTimes />
                                </button>
                              </div>
                            ) : (
                              <button
                                onClick={() => handleStartGrading(submission)}
                                className="p-2 bg-primary-600 text-white rounded hover:bg-primary-700 transition"
                                title="Noter"
                              >
                                <FaEdit />
                              </button>
                            )}
                          </td>
                        </tr>
                      )
                    })
                  ) : (
                    <tr>
                      <td colSpan="6" className="px-6 py-12 text-center text-gray-500 dark:text-gray-400">
                        Aucune soumission disponible
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ExamResults
