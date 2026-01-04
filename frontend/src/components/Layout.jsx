import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { 
  FaHome, 
  FaBook, 
  FaClipboardList, 
  FaChartBar, 
  FaComments, 
  FaCommentsDollar,
  FaUser,
  FaSignOutAlt,
  FaUsers,
  FaCog,
  FaGraduationCap,
  FaChalkboardTeacher,
  FaCrown,
  FaBars,
  FaTimes,
  FaCertificate,
  FaRoute,
  FaAward
} from 'react-icons/fa'
import { useState } from 'react'

const Layout = () => {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const handleLogout = async () => {
    await logout()
    navigate('/')
  }

  const isActive = (path) => location.pathname === path || location.pathname.startsWith(path + '/')

  // Déterminer le rôle de l'utilisateur
  const userRole = user?.role || 'student'
  const isAdmin = userRole === 'admin'
  const isTeacher = userRole === 'teacher'
  const isStudent = userRole === 'student'

  // Menu commun à tous
  const commonMenuItems = [
    { path: '/dashboard', label: 'Dashboard', icon: FaHome },
    { path: '/courses', label: 'Cours', icon: FaBook },
    { path: '/learning-paths', label: 'Parcours', icon: FaRoute },
    { path: '/specializations', label: 'Spécialisations', icon: FaAward },
    { path: '/messages', label: 'Messages', icon: FaComments },
    { path: '/forum', label: 'Forum', icon: FaCommentsDollar },
  ]

  // Menu pour étudiants
  const studentMenuItems = [
    { path: '/exams', label: 'Examens', icon: FaClipboardList },
    { path: '/grades', label: 'Notes', icon: FaChartBar },
    { path: '/certificates', label: 'Certificats', icon: FaCertificate },
  ]

  // Menu pour enseignants
  const teacherMenuItems = [
    { path: '/exams', label: 'Examens', icon: FaClipboardList },
    { path: '/grades', label: 'Notes', icon: FaChartBar },
  ]

  // Menu pour admin
  const adminMenuItems = [
    { path: '/users', label: 'Utilisateurs', icon: FaUsers },
    { path: '/settings', label: 'Paramètres', icon: FaCog },
  ]

  // Combiner les menus selon le rôle
  let menuItems = [...commonMenuItems]
  if (isStudent) {
    menuItems = [...menuItems, ...studentMenuItems]
  } else if (isTeacher) {
    menuItems = [...menuItems, ...teacherMenuItems]
  } else if (isAdmin) {
    menuItems = [...menuItems, ...adminMenuItems]
  }

  // Obtenir l'icône du rôle
  const getRoleIcon = () => {
    if (isAdmin) return <FaCrown className="text-purple-600 text-sm" />
    if (isTeacher) return <FaChalkboardTeacher className="text-green-600 text-sm" />
    return <FaGraduationCap className="text-blue-600 text-sm" />
  }

  // Obtenir le label du rôle
  const getRoleLabel = () => {
    if (isAdmin) return 'Admin'
    if (isTeacher) return 'Enseignant'
    return 'Étudiant'
  }

  // Obtenir la couleur du badge selon le rôle
  const getRoleBadgeColor = () => {
    if (isAdmin) return 'bg-purple-100 text-purple-700 border-purple-200'
    if (isTeacher) return 'bg-green-100 text-green-700 border-green-200'
    return 'bg-blue-100 text-blue-700 border-blue-200'
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <nav className="bg-white dark:bg-gray-800 shadow-sm border-b border-gray-200 dark:border-gray-700 sticky top-0 z-50">
        <div className="max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo à gauche */}
            <div className="flex-shrink-0 flex items-center">
              <Link 
                to="/dashboard" 
                className="flex items-center gap-2 group transition"
              >
                <div className="relative">
                  <FaGraduationCap className="text-2xl text-gray-700 dark:text-gray-300 group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors" />
                </div>
                <span className="text-xl font-bold text-primary-600 dark:text-primary-400 group-hover:text-primary-700 dark:group-hover:text-primary-300 transition-colors">
                  Cipher Pol
                </span>
              </Link>
            </div>
            
            {/* Navigation links au centre */}
            <div className="hidden md:flex md:items-center md:space-x-0 md:flex-1 md:justify-center md:ml-8">
              {menuItems.map((item, index) => {
                const Icon = item.icon
                const active = isActive(item.path)
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium transition-all ${
                      active
                        ? 'text-primary-700 dark:text-primary-400 bg-blue-50 dark:bg-blue-900/30'
                        : 'text-gray-700 dark:text-gray-300 hover:text-primary-600 dark:hover:text-primary-400 hover:bg-gray-50 dark:hover:bg-gray-700'
                    }`}
                    style={active ? {
                      borderTopLeftRadius: '0.375rem',
                      borderBottomLeftRadius: '0.375rem',
                      borderTopRightRadius: '0.5rem',
                      borderBottomRightRadius: '0.5rem',
                    } : {
                      borderRadius: '0.375rem',
                    }}
                  >
                    <Icon className={`text-sm ${active ? 'text-primary-600 dark:text-primary-400' : 'text-gray-600 dark:text-gray-400'}`} />
                    <span>{item.label}</span>
                  </Link>
                )
              })}
            </div>

            {/* Actions à droite */}
            <div className="hidden md:flex md:items-center md:gap-3 md:ml-4">
              {/* Bouton Créer un cours pour Teacher uniquement (pas Admin) */}
              {isTeacher && (
                <Link
                  to="/courses/create"
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 transition-all shadow-sm"
                >
                  <FaBook className="text-xs" />
                  <span>Créer un cours</span>
                </Link>
              )}

              {/* Badge du rôle */}
              <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg ${getRoleBadgeColor()} dark:border-opacity-50`}>
                {getRoleIcon()}
                <span className="text-xs font-semibold">{getRoleLabel()}</span>
              </div>
              
              {/* Avatar */}
              <Link
                to="/profile"
                className="flex items-center justify-center w-9 h-9 rounded-full bg-primary-600 hover:bg-primary-700 transition-colors cursor-pointer"
                title={`${user?.firstName || user?.first_name || ''} ${user?.lastName || user?.last_name || ''}`}
              >
                {(user?.avatar_url && user.avatar_url.trim()) || (user?.avatarUrl && user.avatarUrl.trim()) ? (
                  <img
                    src={user.avatar_url || user.avatarUrl}
                    alt="Avatar"
                    className="w-full h-full rounded-full object-cover"
                  />
                ) : (
                  <span className="text-white text-sm font-semibold">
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
                  </span>
                )}
              </Link>
              
              {/* Bouton Déconnexion */}
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 transition-all"
              >
                <FaSignOutAlt className="text-xs" />
                <span>Déconnexion</span>
              </button>
            </div>

            {/* Menu mobile button */}
            <div className="flex items-center md:hidden">
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="p-2 rounded-lg text-gray-600 hover:bg-gray-100 hover:text-primary-600 transition"
                aria-label="Toggle menu"
              >
                {mobileMenuOpen ? <FaTimes className="text-xl" /> : <FaBars className="text-xl" />}
              </button>
            </div>
          </div>
        </div>

        {/* Menu mobile */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
            <div className="px-4 pt-2 pb-4 space-y-1">
              {menuItems.map((item) => {
                const Icon = item.icon
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-lg transition ${
                      isActive(item.path)
                        ? 'bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-400'
                        : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 hover:text-primary-600 dark:hover:text-primary-400'
                    }`}
                  >
                    <Icon /> {item.label}
                  </Link>
                )
              })}
              {isTeacher && (
                <Link
                  to="/courses/create"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-3 px-4 py-3 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 transition"
                >
                  <FaBook /> Créer un cours
                </Link>
              )}
              <div className="pt-4 border-t border-gray-200 dark:border-gray-700 mt-2">
                <div className={`flex items-center gap-2 px-4 py-2 rounded-lg mb-2 ${getRoleBadgeColor()}`}>
                  {getRoleIcon()}
                  <span className="text-xs font-semibold">{getRoleLabel()}</span>
                </div>
                <Link
                  to="/profile"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-3 px-4 py-3 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"
                >
                  <FaUser /> Mon profil
                </Link>
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-3 px-4 py-3 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 transition"
                >
                  <FaSignOutAlt /> Déconnexion
                </button>
              </div>
            </div>
          </div>
        )}
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <Outlet />
      </main>
    </div>
  )
}

export default Layout
