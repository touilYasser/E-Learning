import { useState, useEffect, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { courseService } from '../services/courseService'
import CourseCard from '../components/CourseCard'
import Pagination from '../components/Pagination'
import { FaSearch, FaFilter, FaBook } from 'react-icons/fa'

const Courses = () => {
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [category, setCategory] = useState('')
  const [level, setLevel] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 12

  // Debounce la recherche pour éviter les rechargements à chaque lettre
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search)
    }, 500) // Attendre 500ms après la dernière frappe

    return () => clearTimeout(timer)
  }, [search])

  const { data, isLoading, error } = useQuery({
    queryKey: ['courses', debouncedSearch, category, level, currentPage],
    queryFn: async () => {
      try {
        const result = await courseService.getAllCourses({ 
          search: debouncedSearch, 
          category,
          level,
          page: currentPage,
          limit: itemsPerPage
        })
        console.log('📚 [FRONTEND] Cours reçus:', result)
        return result
      } catch (err) {
        console.error('❌ [FRONTEND] Erreur récupération cours:', err)
        throw err
      }
    }
  })

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1)
  }, [debouncedSearch, category, level])
  
  const courses = data?.courses || []
  
  // Debug
  if (error) {
    console.error('❌ [FRONTEND] Erreur query:', error)
  }
  if (data) {
    console.log('📊 [FRONTEND] Data reçue:', data)
    console.log('📊 [FRONTEND] Nombre de cours:', courses.length)
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center">
          <div className="spinner mx-auto mb-4"></div>
          <p className="text-gray-600">Chargement des cours...</p>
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
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-1">Cours Disponibles</h1>
              <p className="text-gray-600 dark:text-gray-400">
                Explorez notre catalogue de cours et développez vos compétences
              </p>
            </div>
            <div className="hidden md:flex items-center gap-3">
              <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                <FaBook className="text-blue-600 text-xl" />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="px-6 pb-6">
        {/* Search and Filter */}
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm p-4 mb-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1 relative">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <FaSearch className="text-gray-400" />
              </div>
              <input
                type="text"
                placeholder="Rechercher un cours..."
                className="w-full pl-12 pr-4 py-3 border-2 border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="flex gap-3">
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <FaFilter className="text-gray-400" />
                </div>
                <select
                  className="pl-12 pr-10 py-3 border-2 border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white appearance-none cursor-pointer transition"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  <option value="">Toutes les catégories</option>
                  <option value="Programming">Programming</option>
                  <option value="Web Development">Web Development</option>
                  <option value="Data Science">Data Science</option>
                  <option value="Mobile">Mobile</option>
                  <option value="DevOps">DevOps</option>
                  <option value="Cloud">Cloud</option>
                  <option value="Security">Security</option>
                </select>
              </div>
              <div className="relative">
                <select
                  className="pl-4 pr-10 py-3 border-2 border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white appearance-none cursor-pointer transition"
                  value={level}
                  onChange={(e) => setLevel(e.target.value)}
                >
                  <option value="">Tous les niveaux</option>
                  <option value="Beginner">Débutant</option>
                  <option value="Intermediate">Intermédiaire</option>
                  <option value="Advanced">Avancé</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Results Count */}
        {data?.total > 0 && (
          <div className="mb-4 text-sm text-gray-600 dark:text-gray-400">
            {data.total} cours trouvé{data.total > 1 ? 's' : ''}
          </div>
        )}

        {/* Courses Grid */}
        {courses.length > 0 ? (
          <>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {courses.map((course, index) => (
                <div key={course._id} className="animate-fade-in-up" style={{ animationDelay: `${index * 50}ms` }}>
                  <CourseCard course={course} />
                </div>
              ))}
            </div>
            {data?.pages > 1 && (
              <Pagination
                currentPage={currentPage}
                totalPages={data.pages}
                onPageChange={setCurrentPage}
                totalItems={data.total}
                itemsPerPage={itemsPerPage}
              />
            )}
          </>
        ) : (
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm p-12 text-center">
            <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
              <FaBook className="text-gray-400 dark:text-gray-500 text-2xl" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">Aucun cours trouvé</h3>
            <p className="text-gray-600 dark:text-gray-400 mb-4">
              {search || category 
                ? 'Essayez de modifier vos critères de recherche'
                : 'Aucun cours disponible pour le moment'}
            </p>
            {(search || category) && (
              <button
                onClick={() => {
                  setSearch('')
                  setCategory('')
                }}
                className="px-4 py-2 text-primary-600 hover:text-primary-700 font-medium"
              >
                Réinitialiser les filtres
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default Courses
