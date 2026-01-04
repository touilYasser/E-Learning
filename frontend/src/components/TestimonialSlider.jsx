import Slider from './Slider'
import { FaStar, FaQuoteLeft } from 'react-icons/fa'

const TestimonialSlider = ({ testimonials }) => {
  if (!testimonials || testimonials.length === 0) {
    return null
  }

  const getAvatarImage = (name) => {
    // Utiliser des images d'avatar depuis un service comme UI Avatars ou placeholder
    const initials = name.split(' ').map(n => n[0]).join('').toUpperCase()
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=0284c7&color=fff&size=128&bold=true`
  }

  return (
    <div className="py-12">
      <Slider
        itemsPerView={3}
        autoPlay={true}
        autoPlayInterval={5000}
        showDots={true}
        showArrows={true}
        className="px-2"
      >
        {testimonials.map((testimonial, index) => (
          <div key={index} className="px-4">
            <div className="bg-white p-8 rounded-xl shadow-lg hover-lift h-full relative">
              <div className="absolute top-6 right-6 text-primary-200">
                <FaQuoteLeft className="text-4xl" />
              </div>
              <div className="flex items-center mb-4">
                {[...Array(5)].map((_, i) => (
                  <FaStar key={i} className="text-yellow-400 text-lg" />
                ))}
              </div>
              <p className="text-gray-600 mb-6 italic text-lg leading-relaxed relative z-10">
                "{testimonial.text}"
              </p>
              <div className="flex items-center pt-4 border-t border-gray-200">
                <img
                  src={testimonial.avatar || getAvatarImage(testimonial.name)}
                  alt={testimonial.name}
                  className="w-12 h-12 rounded-full object-cover mr-4 border-2 border-primary-200"
                />
                <div>
                  <h4 className="font-semibold text-lg">{testimonial.name}</h4>
                  <p className="text-sm text-gray-500">{testimonial.role}</p>
                </div>
              </div>
            </div>
          </div>
        ))}
      </Slider>
    </div>
  )
}

export default TestimonialSlider
