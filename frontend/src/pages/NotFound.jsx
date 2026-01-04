import { Link } from 'react-router-dom'

const NotFound = () => {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-50 dark:from-gray-900 via-white dark:via-gray-900 to-primary-50 dark:to-gray-900 px-4">
      <div className="text-center">
        <div className="text-9xl font-bold text-primary-600 dark:text-primary-400 mb-4">404</div>
        <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">Page non trouvée</h1>
        <p className="text-xl text-gray-600 dark:text-gray-400 mb-8">
          Désolé, la page que vous recherchez n'existe pas ou a été déplacée.
        </p>
        <div className="flex gap-4 justify-center">
          <Link
            to="/"
            className="px-8 py-4 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition font-semibold text-lg"
          >
            Retour à l'accueil
          </Link>
          <Link
            to="/dashboard"
            className="px-8 py-4 bg-white dark:bg-gray-800 text-primary-600 dark:text-primary-400 border-2 border-primary-600 dark:border-primary-500 rounded-lg hover:bg-primary-50 dark:hover:bg-gray-700 transition font-semibold text-lg"
          >
            Aller au Dashboard
          </Link>
        </div>
      </div>
    </div>
  )
}

export default NotFound
