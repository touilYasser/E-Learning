import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import Slider from './Slider'
import CourseCard from './CourseCard'

const CourseSlider = ({ courses, title = "Cours populaires", showViewAll = true }) => {
  const [itemsPerView, setItemsPerView] = useState(4)

  useEffect(() => {
    const updateItemsPerView = () => {
      if (window.innerWidth >= 1280) setItemsPerView(4) // xl
      else if (window.innerWidth >= 1024) setItemsPerView(3) // lg
      else if (window.innerWidth >= 768) setItemsPerView(2) // md
      else setItemsPerView(1) // sm
    }

    updateItemsPerView()
    window.addEventListener('resize', updateItemsPerView)
    return () => window.removeEventListener('resize', updateItemsPerView)
  }, [])

  if (!courses || courses.length === 0) {
    return null
  }

  return (
    <div className="py-12">
      <div className="flex justify-between items-center mb-8">
        <h2 className="text-3xl md:text-4xl font-bold text-gray-900">{title}</h2>
        {showViewAll && (
          <Link
            to="/courses"
            className="px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-all hover-lift transform hover:scale-105"
          >
            Voir tout →
          </Link>
        )}
      </div>
      <Slider
        itemsPerView={itemsPerView}
        autoPlay={true}
        autoPlayInterval={4000}
        showDots={true}
        showArrows={true}
        className="px-2"
      >
        {courses.map((course) => (
          <div key={course._id} className="px-2">
            <CourseCard course={course} />
          </div>
        ))}
      </Slider>
    </div>
  )
}

export default CourseSlider
