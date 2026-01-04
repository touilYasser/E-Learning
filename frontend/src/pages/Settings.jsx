import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../contexts/AuthContext'
import { useTheme } from '../contexts/ThemeContext'
import { useLanguage } from '../contexts/LanguageContext'
import { useToast } from '../contexts/ToastContext'
import {
  FaCog,
  FaSave,
  FaDatabase,
  FaServer,
  FaShieldAlt,
  FaBell,
  FaPalette,
  FaInfoCircle,
  FaCheckCircle,
  FaExclamationTriangle,
  FaFilePdf,
  FaFileExcel
} from 'react-icons/fa'
import api from '../services/api'

const Settings = () => {
  const { user } = useAuth()
  const { theme, changeTheme } = useTheme()
  const { language, changeLanguage } = useLanguage()
  const { success } = useToast()
  const queryClient = useQueryClient()
  const [activeTab, setActiveTab] = useState('general')

  const tabs = [
    { id: 'general', label: 'Général', icon: FaCog },
    { id: 'database', label: 'Bases de données', icon: FaDatabase },
    { id: 'security', label: 'Sécurité', icon: FaShieldAlt },
    { id: 'notifications', label: 'Notifications', icon: FaBell },
    { id: 'appearance', label: 'Apparence', icon: FaPalette },
    { id: 'reports', label: 'Rapports', icon: FaDatabase }
  ]

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 mb-6 rounded-lg shadow-sm">
        <div className="px-6 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-1">Paramètres</h1>
              <p className="text-gray-600 dark:text-gray-400">Gérez les paramètres de la plateforme</p>
            </div>
            <div className="hidden md:flex items-center gap-3">
              <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900/30 rounded-full flex items-center justify-center">
                <FaCog className="text-purple-600 dark:text-purple-400 text-xl" />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="px-6 pb-6">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Sidebar */}
          <div className="lg:col-span-1">
            <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm p-4">
              <nav className="space-y-1">
                {tabs.map((tab) => {
                  const Icon = tab.icon
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-lg transition ${
                        activeTab === tab.id
                          ? 'bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-400'
                          : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                      }`}
                    >
                      <Icon />
                      <span>{tab.label}</span>
                    </button>
                  )
                })}
              </nav>
            </div>
          </div>

          {/* Content */}
          <div className="lg:col-span-3">
            <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm p-6">
              {activeTab === 'general' && (
                <div>
                  <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-6">Paramètres généraux</h2>
                  <div className="space-y-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Nom de la plateforme
                      </label>
                      <input
                        type="text"
                        defaultValue="Cipher Pol"
                        className="w-full px-4 py-2 border-2 border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-700 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Description
                      </label>
                      <textarea
                        rows="4"
                        defaultValue="Plateforme d'apprentissage en ligne moderne"
                        className="w-full px-4 py-2 border-2 border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-700 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Email de contact
                      </label>
                      <input
                        type="email"
                        defaultValue="contact@cipherpol.com"
                        className="w-full px-4 py-2 border-2 border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-700 dark:text-white"
                      />
                    </div>
                    <button className="inline-flex items-center gap-2 px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition font-semibold">
                      <FaSave />
                      Enregistrer les modifications
                    </button>
                  </div>
                </div>
              )}

              {activeTab === 'database' && (
                <div>
                  <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-6">Bases de données</h2>
                  <div className="space-y-4">
                    <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                      <div className="flex items-start gap-3">
                        <FaInfoCircle className="text-blue-600 dark:text-blue-400 mt-1" />
                        <div>
                          <h3 className="font-semibold text-blue-900 dark:text-blue-300 mb-1">PostgreSQL</h3>
                          <p className="text-sm text-blue-700 dark:text-blue-400">Base de données relationnelle pour les données transactionnelles</p>
                          <p className="text-xs text-blue-600 dark:text-blue-400 mt-2">Statut: <span className="font-semibold">Connecté</span></p>
                        </div>
                      </div>
                    </div>
                    <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
                      <div className="flex items-start gap-3">
                        <FaInfoCircle className="text-green-600 dark:text-green-400 mt-1" />
                        <div>
                          <h3 className="font-semibold text-green-900 dark:text-green-300 mb-1">MongoDB</h3>
                          <p className="text-sm text-green-700 dark:text-green-400">Base de données NoSQL pour le contenu riche</p>
                          <p className="text-xs text-green-600 dark:text-green-400 mt-2">Statut: <span className="font-semibold">Connecté</span></p>
                        </div>
                      </div>
                    </div>
                    <div className="p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg border border-purple-200 dark:border-purple-800">
                      <div className="flex items-start gap-3">
                        <FaInfoCircle className="text-purple-600 dark:text-purple-400 mt-1" />
                        <div>
                          <h3 className="font-semibold text-purple-900 dark:text-purple-300 mb-1">Neo4j</h3>
                          <p className="text-sm text-purple-700 dark:text-purple-400">Base de données graphe pour les relations</p>
                          <p className="text-xs text-purple-600 dark:text-purple-400 mt-2">Statut: <span className="font-semibold">Connecté</span></p>
                        </div>
                      </div>
                    </div>
                    <div className="p-4 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-200 dark:border-red-800">
                      <div className="flex items-start gap-3">
                        <FaInfoCircle className="text-red-600 dark:text-red-400 mt-1" />
                        <div>
                          <h3 className="font-semibold text-red-900 dark:text-red-300 mb-1">Redis</h3>
                          <p className="text-sm text-red-700 dark:text-red-400">Cache et sessions</p>
                          <p className="text-xs text-red-600 dark:text-red-400 mt-2">Statut: <span className="font-semibold">Connecté</span></p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'security' && (
                <div>
                  <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-6">Sécurité</h2>
                  <div className="space-y-6">
                    <div className="p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg border border-yellow-200 dark:border-yellow-800">
                      <div className="flex items-start gap-3">
                        <FaExclamationTriangle className="text-yellow-600 dark:text-yellow-400 mt-1" />
                        <div>
                          <h3 className="font-semibold text-yellow-900 dark:text-yellow-300 mb-1">Configuration de sécurité</h3>
                          <p className="text-sm text-yellow-700 dark:text-yellow-400">Les paramètres de sécurité sont gérés côté serveur</p>
                        </div>
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Durée de session (heures)
                      </label>
                      <input
                        type="number"
                        defaultValue="24"
                        min="1"
                        max="168"
                        className="w-full px-4 py-2 border-2 border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-700 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="flex items-center gap-2">
                        <input type="checkbox" defaultChecked className="w-4 h-4 text-primary-600 rounded" />
                        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Activer la validation par email</span>
                      </label>
                    </div>
                    <div>
                      <label className="flex items-center gap-2">
                        <input type="checkbox" defaultChecked className="w-4 h-4 text-primary-600 rounded" />
                        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Exiger un mot de passe fort</span>
                      </label>
                    </div>
                    <button className="inline-flex items-center gap-2 px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition font-semibold">
                      <FaSave />
                      Enregistrer les modifications
                    </button>
                  </div>
                </div>
              )}

              {activeTab === 'notifications' && (
                <div>
                  <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-6">Notifications</h2>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg border border-gray-200 dark:border-gray-600">
                      <div>
                        <h3 className="font-semibold text-gray-900 dark:text-white">Notifications par email</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-400">Recevoir des notifications par email</p>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input type="checkbox" defaultChecked className="sr-only peer" />
                        <div className="w-11 h-6 bg-gray-200 dark:bg-gray-600 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
                      </label>
                    </div>
                    <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg border border-gray-200 dark:border-gray-600">
                      <div>
                        <h3 className="font-semibold text-gray-900 dark:text-white">Notifications d'examens</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-400">Notifications pour les nouveaux examens</p>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input type="checkbox" defaultChecked className="sr-only peer" />
                        <div className="w-11 h-6 bg-gray-200 dark:bg-gray-600 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
                      </label>
                    </div>
                    <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg border border-gray-200 dark:border-gray-600">
                      <div>
                        <h3 className="font-semibold text-gray-900 dark:text-white">Notifications de notes</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-400">Notifications lorsque les notes sont disponibles</p>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input type="checkbox" defaultChecked className="sr-only peer" />
                        <div className="w-11 h-6 bg-gray-200 dark:bg-gray-600 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
                      </label>
                    </div>
                    <button className="inline-flex items-center gap-2 px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition font-semibold">
                      <FaSave />
                      Enregistrer les modifications
                    </button>
                  </div>
                </div>
              )}

              {activeTab === 'appearance' && (
                <div>
                  <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-6">Apparence</h2>
                  <div className="space-y-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Thème
                      </label>
                      <select 
                        value={theme}
                        onChange={(e) => {
                          const newTheme = e.target.value
                          console.log('🎨 Changement de thème dans Settings:', newTheme, 'Ancien thème:', theme)
                          changeTheme(newTheme)
                          // Forcer un re-render en ajoutant un petit délai
                          setTimeout(() => {
                            success('Thème mis à jour avec succès')
                          }, 100)
                        }}
                        className="w-full px-4 py-2 border-2 border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                      >
                        <option value="light">Clair</option>
                        <option value="dark">Sombre</option>
                        <option value="auto">Auto (système)</option>
                      </select>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                        {theme === 'light' && 'Interface claire'}
                        {theme === 'dark' && 'Interface sombre'}
                        {theme === 'auto' && 'Suit la préférence de votre système'}
                      </p>
                      {/* Bouton de test pour forcer le changement */}
                      <div className="mt-2 flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            console.log('🧪 Test: Forcer mode clair')
                            document.documentElement.classList.remove('dark')
                            changeTheme('light')
                          }}
                          className="px-3 py-1 text-xs bg-blue-500 text-white rounded hover:bg-blue-600"
                        >
                          Test Clair
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            console.log('🧪 Test: Forcer mode sombre')
                            document.documentElement.classList.add('dark')
                            changeTheme('dark')
                          }}
                          className="px-3 py-1 text-xs bg-gray-800 text-white rounded hover:bg-gray-900"
                        >
                          Test Sombre
                        </button>
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Langue
                      </label>
                      <select 
                        value={language}
                        onChange={(e) => {
                          changeLanguage(e.target.value)
                          success('Langue mise à jour avec succès')
                        }}
                        className="w-full px-4 py-2 border-2 border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-700 dark:text-white"
                      >
                        <option value="fr">Français</option>
                        <option value="en">English</option>
                        <option value="ar">العربية</option>
                      </select>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                        {language === 'fr' && 'Interface en français'}
                        {language === 'en' && 'Interface in English'}
                        {language === 'ar' && 'واجهة بالعربية'}
                      </p>
                    </div>
                    <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                      <div className="flex items-start gap-3">
                        <FaInfoCircle className="text-blue-600 dark:text-blue-400 mt-1" />
                        <div>
                          <h3 className="font-semibold text-blue-900 dark:text-blue-300 mb-1">Aperçu</h3>
                          <p className="text-sm text-blue-700 dark:text-blue-400">
                            Les changements sont appliqués immédiatement. Vos préférences sont sauvegardées automatiquement.
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'reports' && (
                <div>
                  <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-6">Génération de Rapports</h2>
                  <div className="space-y-6">
                    <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                      <div className="flex items-start gap-3">
                        <FaInfoCircle className="text-blue-600 dark:text-blue-400 mt-1" />
                        <div>
                          <h3 className="font-semibold text-blue-900 dark:text-blue-300 mb-1">Rapports disponibles</h3>
                          <p className="text-sm text-blue-700 dark:text-blue-400">
                            Générez des rapports détaillés sur l'activité de la plateforme au format PDF ou Excel.
                          </p>
                        </div>
                      </div>
                    </div>

                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Rapport Global</h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                        Rapport complet sur tous les utilisateurs, cours, examens et statistiques de la plateforme.
                      </p>
                      <div className="flex gap-3">
                        <button
                          onClick={async () => {
                            try {
                              const response = await api.post('/reports/generate', { format: 'pdf' })
                              if (response.data.success) {
                                window.open(response.data.data.downloadUrl, '_blank')
                                success('Rapport PDF généré avec succès !')
                              }
                            } catch (error) {
                              console.error('Erreur génération rapport:', error)
                              const errorMsg = error.response?.data?.message || error.message || 'Erreur lors de la génération du rapport'
                              alert(`Erreur: ${errorMsg}\n\nVérifiez que le serveur backend est démarré et que la route /api/reports/generate est disponible.`)
                            }
                          }}
                          className="inline-flex items-center gap-2 px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition font-semibold"
                        >
                          <FaFilePdf />
                          Générer PDF
                        </button>
                        <button
                          onClick={async () => {
                            try {
                              const response = await api.post('/reports/generate', { format: 'excel' })
                              if (response.data.success) {
                                window.open(response.data.data.downloadUrl, '_blank')
                                success('Rapport Excel généré avec succès !')
                              }
                            } catch (error) {
                              console.error('Erreur génération rapport:', error)
                              const errorMsg = error.response?.data?.message || error.message || 'Erreur lors de la génération du rapport'
                              alert(`Erreur: ${errorMsg}\n\nVérifiez que le serveur backend est démarré et que la route /api/reports/generate est disponible.`)
                            }
                          }}
                          className="inline-flex items-center gap-2 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition font-semibold"
                        >
                          <FaFileExcel />
                          Générer Excel
                        </button>
                      </div>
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

export default Settings


