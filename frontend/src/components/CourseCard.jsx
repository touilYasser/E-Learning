import { Link } from 'react-router-dom'
import { FaBook, FaUsers, FaStar, FaPlayCircle } from 'react-icons/fa'
import { HiAcademicCap } from 'react-icons/hi'

const CourseCard = ({ course }) => {
  const getCategoryIcon = (category) => {
    const icons = {
      programming: <FaBook className="text-2xl" />,
      design: <HiAcademicCap className="text-2xl" />,
      business: <FaBook className="text-2xl" />,
      'data-science': <FaBook className="text-2xl" />,
      'web-development': <FaBook className="text-2xl" />
    }
    return icons[category] || <FaBook className="text-2xl" />
  }

  return (
    <Link
      to={`/courses/${course._id}`}
      className="bg-white rounded-xl shadow-md overflow-hidden hover-lift group"
    >
      <div className="h-48 bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center relative overflow-hidden">
        {course.thumbnail ? (
          <img
            src={course.thumbnail.startsWith('http') ? course.thumbnail : `http://localhost:5000${course.thumbnail}`}
            alt={course.title}
            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
            onError={(e) => {
              e.target.style.display = 'none'
            }}
          />
        ) : null}
        {!course.thumbnail && (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary-500 to-primary-700">
            <div className="text-white opacity-80 group-hover:scale-125 transition-transform duration-300">
              {getCategoryIcon(course.category)}
            </div>
          </div>
        )}
        {course.stats?.totalEnrollments > 100 && (
          <span className="absolute top-3 left-3 px-3 py-1 bg-yellow-400 text-yellow-900 text-xs font-bold rounded-full animate-pulse flex items-center gap-1">
            <FaStar className="text-xs" />
            Best Seller
          </span>
        )}
        <div className="absolute inset-0 bg-black opacity-0 group-hover:opacity-10 transition-opacity duration-300"></div>
        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          <div className="bg-white/20 backdrop-blur-sm rounded-full p-4">
            <FaPlayCircle className="text-white text-4xl" />
          </div>
        </div>
      </div>
      <div className="p-6">
        <div className="flex items-center justify-between mb-3">
          <span className="px-3 py-1 bg-primary-100 text-primary-800 text-xs font-semibold rounded-full flex items-center gap-1">
            {getCategoryIcon(course.category)}
            <span>{course.category || 'Général'}</span>
          </span>
          <span className="text-primary-600 font-bold text-lg">
            {course.price ? `${course.price} MAD` : 'Gratuit'}
          </span>
        </div>
        <h3 className="text-lg font-semibold mb-2 line-clamp-2">{course.title}</h3>
        <p className="text-sm text-gray-500 mb-4 line-clamp-2">{course.description}</p>
        <div className="flex items-center justify-between text-sm text-gray-600 pt-4 border-t">
          <div className="flex items-center gap-1">
            <FaStar className="text-yellow-400" />
            <span>{course.stats?.averageRating?.toFixed(1) || '4.5'}</span>
          </div>
          <div className="flex items-center gap-1">
            <FaUsers className="text-gray-400" />
            <span>{course.stats?.totalEnrollments || 0}</span>
          </div>
          <div className="flex items-center gap-1">
            <FaPlayCircle className="text-gray-400" />
            <span>{course.materials?.length || 0}</span>
          </div>
        </div>
      </div>
    </Link>
  )
}

export default CourseCard
