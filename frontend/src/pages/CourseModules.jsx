import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { moduleService } from '../services/moduleService'
import { noteService } from '../services/noteService'
import { useAuth } from '../contexts/AuthContext'
import VideoPlayer from '../components/VideoPlayer'
import QuizInline from '../components/QuizInline'
import {
  FaPlay,
  FaCheckCircle,
  FaLock,
  FaBook,
  FaVideo,
  FaFileAlt,
  FaQuestionCircle,
  FaComments,
  FaStickyNote,
  FaBookmark
} from 'react-icons/fa'

const CourseModules = () => {
  const { courseId } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [selectedLesson, setSelectedLesson] = useState(null)
  const [showNotes, setShowNotes] = useState(false)

  const { data, isLoading, error } = useQuery({
    queryKey: ['courseModules', courseId, user?.id],
    queryFn: async () => {
      try {
        const response = await moduleService.getCourseModules(courseId, user?.id)
        // Le service retourne déjà { modules: [...] }
        return response
      } catch (err) {
        console.error('❌ [CourseModules] Erreur API:', err)
        // Si erreur 403, rediriger vers la page du cours
        if (err.response?.status === 403) {
          navigate(`/courses/${courseId}`, { 
            state: { error: 'Vous devez être inscrit à ce cours pour accéder au contenu.' }
          })
        }
        throw err
      }
    },
    enabled: !!courseId && !!user?.id,
    retry: false
  })

  // Charger automatiquement la première leçon si disponible
  useEffect(() => {
    if (data?.modules && data.modules.length > 0 && !selectedLesson) {
      const firstModule = data.modules[0]
      if (firstModule.lessons && firstModule.lessons.length > 0) {
        const firstLesson = firstModule.lessons[0]
        if (!firstLesson.isLocked || user?.role === 'admin') {
          setSelectedLesson({
            moduleId: firstModule._id,
            lessonId: firstLesson._id.toString()
          })
        }
      }
    }
  }, [data, user?.role])

  const updateProgressMutation = useMutation({
    mutationFn: async ({ moduleId, lessonId, progressData }) => {
      return await moduleService.updateProgress(courseId, moduleId, lessonId, progressData)
    },
    onSuccess: () => {
      // Rafraîchir les données pour mettre à jour la progression
      queryClient.invalidateQueries(['courseModules', courseId, user?.id])
      queryClient.invalidateQueries(['dashboard'])
      queryClient.invalidateQueries(['courses'])
    }
  })

  const handleVideoTimeUpdate = (progress) => {
    if (selectedLesson) {
      updateProgressMutation.mutate({
        moduleId: selectedLesson.moduleId,
        lessonId: selectedLesson.lessonId,
        progressData: {
          videoTime: progress.currentTime,
          watchedDuration: progress.watchedDuration,
          status: progress.isCompleted ? 'completed' : 'in_progress'
        }
      })
    }
  }

  const handleVideoComplete = () => {
    if (selectedLesson) {
      updateProgressMutation.mutate({
        moduleId: selectedLesson.moduleId,
        lessonId: selectedLesson.lessonId,
        progressData: {
          status: 'completed'
        }
      })
    }
  }

  const handleQuizComplete = (result) => {
    if (result.passed && selectedLesson) {
      updateProgressMutation.mutate({
        moduleId: selectedLesson.moduleId,
        lessonId: selectedLesson.lessonId,
        progressData: {
          status: 'completed'
        }
      })
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center">
          <div className="spinner mx-auto mb-4"></div>
          <p className="text-gray-600">Chargement du cours...</p>
        </div>
      </div>
    )
  }

  // Vérifier si les modules sont disponibles
  const modules = data?.modules || data?.data?.modules || []
  
  if (error) {
    const errorMessage = error.response?.data?.message || error.message || 'Erreur lors du chargement du contenu'
    const is403 = error.response?.status === 403
    const is404 = error.response?.status === 404
    
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50 dark:bg-gray-900">
        <div className="text-center bg-white dark:bg-gray-800 rounded-lg border border-red-200 dark:border-red-800 shadow-sm p-12 max-w-md">
          <div className="w-16 h-16 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-red-600 dark:text-red-400 text-2xl">📚</span>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Erreur de chargement</h2>
          <p className="text-gray-600 dark:text-gray-400 mb-6">
            {is404 ? 'Route non trouvée' : is403 ? 'Vous devez être inscrit à ce cours' : errorMessage}
          </p>
          <div className="flex gap-3 justify-center">
            <button
              onClick={() => navigate(`/courses/${courseId}`)}
              className="inline-flex items-center gap-2 px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition font-medium"
            >
              ← Retour aux cours
            </button>
            <button
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-6 py-3 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition font-medium"
            >
              Réessayer
            </button>
          </div>
        </div>
      </div>
    )
  }

  if (!isLoading && modules.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50 dark:bg-gray-900">
        <div className="text-center bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm p-12 max-w-md">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Aucun contenu disponible</h2>
          <p className="text-gray-600 dark:text-gray-400 mb-4">Ce cours n'a pas encore de modules ou de leçons.</p>
          <button
            onClick={() => navigate(`/courses/${courseId}`)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition font-medium"
          >
            Retour au cours
          </button>
        </div>
      </div>
    )
  }

  const currentLesson = selectedLesson
    ? modules
        .find(m => m._id === selectedLesson.moduleId)
        ?.lessons?.find(l => l._id.toString() === selectedLesson.lessonId)
    : null

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="flex h-screen">
        {/* Sidebar - Modules et Leçons */}
        <div className="w-80 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 overflow-y-auto">
          <div className="p-4 border-b border-gray-200 dark:border-gray-700 sticky top-0 bg-white dark:bg-gray-800 z-10">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Contenu du cours</h2>
          </div>

          <div className="p-4 space-y-4">
            {modules.map((module) => (
              <div key={module._id} className="mb-6">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-semibold text-gray-900 dark:text-white">{module.title}</h3>
                  {module.progress && (
                    <span className="text-xs text-gray-600 dark:text-gray-400">
                      {module.progress.completed}/{module.progress.total}
                    </span>
                  )}
                </div>

                {module.progress && (
                  <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-1 mb-3">
                    <div
                      className="bg-blue-600 h-1 rounded-full transition-all"
                      style={{ width: `${module.progress.percentage}%` }}
                    ></div>
                  </div>
                )}

                <div className="space-y-1">
                  {module.lessons.map((lesson) => {
                    const isSelected = selectedLesson?.lessonId === lesson._id.toString()
                    const progress = lesson.progress
                    const isCompleted = progress?.status === 'completed'
                    const isLocked = lesson.isLocked && user?.role !== 'admin'

                    return (
                      <button
                        key={lesson._id}
                        onClick={() => !isLocked && setSelectedLesson({
                          moduleId: module._id,
                          lessonId: lesson._id.toString()
                        })}
                        disabled={isLocked}
                        className={`w-full text-left p-3 rounded-lg transition ${
                          isSelected
                            ? 'bg-blue-100 dark:bg-blue-900/30 border-2 border-blue-500 dark:border-blue-400'
                            : isLocked
                            ? 'bg-gray-50 dark:bg-gray-700 text-gray-400 dark:text-gray-500 cursor-not-allowed'
                            : 'hover:bg-gray-100 dark:hover:bg-gray-700 border-2 border-transparent'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className="flex-shrink-0">
                            {isLocked ? (
                              <FaLock className="text-gray-400" />
                            ) : isCompleted ? (
                              <FaCheckCircle className="text-green-600" />
                            ) : lesson.type === 'video' ? (
                              <FaVideo className="text-blue-600" />
                            ) : lesson.type === 'quiz' ? (
                              <FaQuestionCircle className="text-purple-600" />
                            ) : lesson.type === 'reading' ? (
                              <FaBook className="text-orange-600" />
                            ) : (
                              <FaFileAlt className="text-gray-600" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className={`text-sm font-medium truncate ${
                              isSelected ? 'text-blue-900 dark:text-blue-300' : 'text-gray-900 dark:text-white'
                            }`}>
                              {lesson.title}
                            </p>
                            {lesson.estimatedTime > 0 && (
                              <p className="text-xs text-gray-500 dark:text-gray-400">
                                {lesson.estimatedTime} min
                              </p>
                            )}
                          </div>
                        </div>
                      </button>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Contenu principal */}
        <div className="flex-1 overflow-y-auto">
          {currentLesson ? (
            <div className="max-w-5xl mx-auto p-6">
              <div className="mb-6">
                <button
                  onClick={() => setSelectedLesson(null)}
                  className="text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white mb-4"
                >
                  ← Retour aux modules
                </button>
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                  {currentLesson.title}
                </h1>
                {currentLesson.description && (
                  <p className="text-gray-600 dark:text-gray-400">{currentLesson.description}</p>
                )}
              </div>

              {/* Contenu selon le type */}
              {currentLesson.type === 'video' && currentLesson.content?.videoUrl && (
                <div className="mb-6">
                  <VideoPlayer
                    videoUrl={currentLesson.content.videoUrl}
                    subtitles={currentLesson.content.subtitles || []}
                    duration={currentLesson.content.videoDuration}
                    onTimeUpdate={handleVideoTimeUpdate}
                    onComplete={handleVideoComplete}
                  />
                </div>
              )}

              {currentLesson.type === 'quiz' && currentLesson.content?.quizId && (
                <QuizInline
                  quizId={currentLesson.content.quizId.toString()}
                  onComplete={handleQuizComplete}
                />
              )}

              {currentLesson.type === 'reading' && (
                <div className="space-y-4">
                  <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-6">
                    {currentLesson.content?.readingContent ? (
                      <div
                        className="prose max-w-none"
                        dangerouslySetInnerHTML={{ __html: currentLesson.content.readingContent }}
                      />
                    ) : currentLesson.content?.readingUrl ? (
                      <iframe
                        src={currentLesson.content.readingUrl}
                        className="w-full h-screen border-0 rounded-lg"
                        title={currentLesson.title}
                      />
                    ) : (
                      <p className="text-gray-600">Contenu de lecture non disponible</p>
                    )}
                  </div>
                  
                  {/* Bouton pour marquer comme complété */}
                  {currentLesson.progress?.status !== 'completed' && (
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-blue-900 mb-1">
                            Avez-vous terminé cette leçon ?
                          </p>
                          <p className="text-xs text-blue-700">
                            Cliquez sur le bouton ci-dessous pour marquer cette leçon comme complétée
                          </p>
                        </div>
                        <button
                          onClick={() => {
                            if (selectedLesson) {
                              updateProgressMutation.mutate({
                                moduleId: selectedLesson.moduleId,
                                lessonId: selectedLesson.lessonId,
                                progressData: {
                                  status: 'completed'
                                }
                              })
                            }
                          }}
                          disabled={updateProgressMutation.isLoading}
                          className="ml-4 inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <FaCheckCircle />
                          {updateProgressMutation.isLoading ? 'Enregistrement...' : 'Marquer comme complété'}
                        </button>
                      </div>
                    </div>
                  )}
                  
                  {currentLesson.progress?.status === 'completed' && (
                    <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                      <div className="flex items-center gap-2 text-green-800">
                        <FaCheckCircle />
                        <span className="font-medium">Cette leçon est marquée comme complétée</span>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Ressources */}
              {currentLesson.resources && currentLesson.resources.length > 0 && (
                <div className="mt-6 bg-white rounded-lg border border-gray-200 shadow-sm p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Ressources</h3>
                  <div className="space-y-2">
                    {currentLesson.resources.map((resource, index) => (
                      <a
                        key={index}
                        href={resource.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-3 p-3 border border-gray-200 rounded-lg hover:bg-gray-50 transition"
                      >
                        <FaFileAlt className="text-blue-600" />
                        <span className="text-gray-900">{resource.title}</span>
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {/* Notes et Discussions */}
              <div className="mt-6 flex gap-4">
                <button
                  onClick={() => setShowNotes(!showNotes)}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition"
                >
                  <FaStickyNote />
                  Notes
                </button>
                <button
                  className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition"
                >
                  <FaComments />
                  Discussions
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <FaBook className="text-gray-400 text-6xl mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  Sélectionnez une leçon
                </h3>
                <p className="text-gray-600">
                  Choisissez une leçon dans le menu de gauche pour commencer
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default CourseModules

