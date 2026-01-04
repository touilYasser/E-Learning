import { useState, useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../services/api'
import { 
  FaUser, 
  FaEdit, 
  FaEnvelope, 
  FaPhone,
  FaCalendarAlt,
  FaGraduationCap,
  FaChalkboardTeacher,
  FaCrown,
  FaSave,
  FaTimes,
  FaCamera
} from 'react-icons/fa'

const Profile = () => {
  const { user, updateUser } = useAuth()
  const [isEditing, setIsEditing] = useState(false)
  const [formData, setFormData] = useState({
    firstName: user?.firstName || user?.first_name || '',
    lastName: user?.lastName || user?.last_name || '',
    phone: user?.phone || '',
    bio: user?.bio || ''
  })
  const queryClient = useQueryClient()

  const updateMutation = useMutation({
    mutationFn: async (data) => {
      const response = await api.put('/users/me', data)
      return response.data
    },
    onSuccess: async () => {
      // Mettre à jour le contexte utilisateur
      await updateUser()
      queryClient.invalidateQueries(['user'])
      setIsEditing(false)
    }
  })

  // Mettre à jour formData quand user change ou quand on passe en mode édition
  useEffect(() => {
    if (user) {
      setFormData({
        firstName: user.firstName || user.first_name || '',
        lastName: user.lastName || user.last_name || '',
        phone: user.phone || '',
        bio: user.bio || ''
      })
    }
  }, [user, isEditing])

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    })
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    updateMutation.mutate(formData)
  }

  const handleCancel = () => {
    // Réinitialiser les données du formulaire avec les données utilisateur
    if (user) {
      setFormData({
        firstName: user.firstName || user.first_name || '',
        lastName: user.lastName || user.last_name || '',
        phone: user.phone || '',
        bio: user.bio || ''
      })
    }
    setIsEditing(false)
  }

  const getRoleIcon = () => {
    if (user?.role === 'student') return <FaGraduationCap className="text-blue-600" />
    if (user?.role === 'teacher') return <FaChalkboardTeacher className="text-green-600" />
    return <FaCrown className="text-purple-600" />
  }

  const getRoleLabel = () => {
    if (user?.role === 'student') return 'Étudiant'
    if (user?.role === 'teacher') return 'Enseignant'
    return 'Administrateur'
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 mb-6">
        <div className="px-6 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-1">Mon Profil</h1>
              <p className="text-gray-600 dark:text-gray-400">
                Gérez vos informations personnelles
              </p>
            </div>
            <div className="hidden md:flex items-center gap-3">
              <div className="w-12 h-12 bg-primary-100 dark:bg-primary-900/30 rounded-full flex items-center justify-center">
                <FaUser className="text-primary-600 dark:text-primary-400 text-xl" />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="px-6 pb-6">
        <div className="max-w-4xl mx-auto">
          {/* Profile Card */}
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm overflow-hidden">
            {/* Profile Header */}
            <div className="bg-gradient-to-r from-primary-600 to-primary-700 p-8">
              <div className="flex items-center gap-6">
                <div className="relative">
                  {(user?.avatar_url && user.avatar_url.trim()) || (user?.avatarUrl && user.avatarUrl.trim()) ? (
                    <img
                      src={user.avatar_url || user.avatarUrl}
                      alt="Avatar"
                      className="w-32 h-32 rounded-full border-4 border-white shadow-lg object-cover"
                    />
                  ) : (
                    <div className="w-32 h-32 rounded-full bg-white flex items-center justify-center text-4xl font-bold text-primary-600 border-4 border-white shadow-lg">
                      {(() => {
                        const firstName = user?.firstName || user?.first_name || ''
                        if (firstName && firstName.length > 0) {
                          return firstName[0].toUpperCase()
                        }
                        if (user?.email && user.email.length > 0) {
                          return user.email[0].toUpperCase()
                        }
                        return 'U'
                      })()}
                    </div>
                  )}
                  <button className="absolute bottom-0 right-0 w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-lg hover:bg-gray-100 transition border-2 border-primary-600">
                    <FaCamera className="text-primary-600 text-sm" />
                  </button>
                </div>
                <div className="flex-1 text-white">
                  <h2 className="text-3xl font-bold mb-2">
                    {user?.firstName || user?.first_name} {user?.lastName || user?.last_name}
                  </h2>
                  <div className="flex items-center gap-2 mb-3">
                    <FaEnvelope className="text-white/80" />
                    <span className="text-white/90">{user?.email}</span>
                  </div>
                  <span className="inline-flex items-center gap-2 px-4 py-2 bg-white/20 backdrop-blur-sm text-white rounded-full text-sm font-semibold">
                    {getRoleIcon()}
                    {getRoleLabel()}
                  </span>
                </div>
                <button
                  onClick={() => isEditing ? handleCancel() : setIsEditing(true)}
                  className="px-6 py-3 bg-white text-primary-600 rounded-lg hover:bg-gray-100 transition font-semibold shadow-lg flex items-center gap-2"
                >
                  {isEditing ? (
                    <>
                      <FaTimes />
                      Annuler
                    </>
                  ) : (
                    <>
                      <FaEdit />
                      Modifier
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Profile Content */}
            <div className="p-8">
              {isEditing ? (
                <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                        Prénom
                      </label>
                      <input
                        type="text"
                        name="firstName"
                        value={formData.firstName}
                        onChange={handleChange}
                        className="w-full px-4 py-3 border-2 border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-700 dark:text-white transition"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                        Nom
                      </label>
                      <input
                        type="text"
                        name="lastName"
                        value={formData.lastName}
                        onChange={handleChange}
                        className="w-full px-4 py-3 border-2 border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-700 dark:text-white transition"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                        <FaPhone className="inline mr-2" />
                        Téléphone
                      </label>
                      <input
                        type="tel"
                        name="phone"
                        value={formData.phone}
                        onChange={handleChange}
                        className="w-full px-4 py-3 border-2 border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-700 dark:text-white transition"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                        <FaEnvelope className="inline mr-2" />
                        Email
                      </label>
                      <input
                        type="email"
                        value={user?.email}
                        disabled
                        className="w-full px-4 py-3 border-2 border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-500 dark:text-gray-400 cursor-not-allowed"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                      Bio
                    </label>
                    <textarea
                      name="bio"
                      value={formData.bio}
                      onChange={handleChange}
                      rows="4"
                      className="w-full px-4 py-3 border-2 border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-700 dark:text-white transition"
                      placeholder="Parlez-nous de vous..."
                    />
                  </div>
                  <div className="flex gap-4">
                    <button
                      type="submit"
                      disabled={updateMutation.isLoading}
                      className="inline-flex items-center gap-2 px-8 py-3 bg-gradient-to-r from-primary-600 to-primary-700 text-white rounded-lg hover:from-primary-700 hover:to-primary-800 transition font-semibold disabled:opacity-50 shadow-lg"
                    >
                      <FaSave />
                      {updateMutation.isLoading ? 'Enregistrement...' : 'Enregistrer'}
                    </button>
                    <button
                      type="button"
                      onClick={handleCancel}
                      className="px-8 py-3 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition font-semibold"
                    >
                      Annuler
                    </button>
                  </div>
                </form>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div>
                    <div className="flex items-center gap-3 mb-6">
                      <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center">
                        <FaUser className="text-blue-600 dark:text-blue-400" />
                      </div>
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Informations personnelles</h3>
                    </div>
                    <dl className="space-y-4">
                      <div className="flex items-center justify-between py-3 border-b border-gray-200 dark:border-gray-700">
                        <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
                          <FaPhone className="text-sm" />
                          <dt>Téléphone</dt>
                        </div>
                        <dd className="font-semibold text-gray-900 dark:text-white">{user?.phone || 'Non renseigné'}</dd>
                      </div>
                      <div className="flex items-center justify-between py-3 border-b border-gray-200 dark:border-gray-700">
                        <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
                          <FaEnvelope className="text-sm" />
                          <dt>Email</dt>
                        </div>
                        <dd className="font-semibold text-gray-900 dark:text-white">{user?.email}</dd>
                      </div>
                      <div className="flex items-center justify-between py-3">
                        <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
                          <FaCalendarAlt className="text-sm" />
                          <dt>Membre depuis</dt>
                        </div>
                        <dd className="font-semibold text-gray-900 dark:text-white">
                          {(() => {
                            const createdAt = user?.createdAt || user?.created_at
                            if (createdAt) {
                              try {
                                return new Date(createdAt).toLocaleDateString('fr-FR', {
                                  day: 'numeric',
                                  month: 'long',
                                  year: 'numeric'
                                })
                              } catch (error) {
                                return 'Date invalide'
                              }
                            }
                            return 'N/A'
                          })()}
                        </dd>
                      </div>
                    </dl>
                  </div>
                  <div>
                    <div className="flex items-center gap-3 mb-6">
                      <div className="w-10 h-10 bg-purple-100 dark:bg-purple-900/30 rounded-lg flex items-center justify-center">
                        <FaUser className="text-purple-600 dark:text-purple-400" />
                      </div>
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">À propos</h3>
                    </div>
                    <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                      <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                        {user?.bio || 'Aucune bio disponible. Cliquez sur "Modifier" pour ajouter une bio.'}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Profile
