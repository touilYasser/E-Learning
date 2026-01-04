import Slider from './Slider'
import { FaLinkedin, FaGithub, FaTwitter } from 'react-icons/fa'

const MentorSlider = ({ mentors }) => {
  if (!mentors || mentors.length === 0) {
    return null
  }

  const getAvatarImage = (name) => {
    const initials = name.split(' ').map(n => n[0]).join('').toUpperCase()
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=0284c7&color=fff&size=200&bold=true`
  }

  return (
    <div className="py-12">
      <Slider
        itemsPerView={4}
        autoPlay={true}
        autoPlayInterval={4500}
        showDots={true}
        showArrows={true}
        className="px-2"
      >
        {mentors.map((mentor, index) => (
          <div key={index} className="px-4">
            <div className="text-center hover-lift">
              <div className="relative mb-4 mx-auto w-32 h-32">
                <img
                  src={mentor.avatar || getAvatarImage(mentor.name)}
                  alt={mentor.name}
                  className="w-32 h-32 rounded-full object-cover border-4 border-primary-200 shadow-lg transform hover:scale-110 transition-transform duration-300"
                />
                <div className="absolute -bottom-2 -right-2 bg-primary-600 text-white rounded-full p-2 shadow-lg">
                  <FaLinkedin className="text-sm" />
                </div>
              </div>
              <h3 className="text-lg font-semibold mb-1">{mentor.name}</h3>
              <p className="text-sm text-gray-600 mb-3">{mentor.role}</p>
              <div className="flex justify-center gap-3">
                {mentor.linkedin && (
                  <a 
                    href={mentor.linkedin} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-gray-400 hover:text-blue-600 transform hover:scale-125 transition-transform"
                    aria-label="LinkedIn"
                  >
                    <FaLinkedin className="text-xl" />
                  </a>
                )}
                {mentor.github && (
                  <a 
                    href={mentor.github} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-gray-400 hover:text-gray-800 transform hover:scale-125 transition-transform"
                    aria-label="GitHub"
                  >
                    <FaGithub className="text-xl" />
                  </a>
                )}
                {mentor.twitter && (
                  <a 
                    href={mentor.twitter} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-gray-400 hover:text-blue-400 transform hover:scale-125 transition-transform"
                    aria-label="Twitter"
                  >
                    <FaTwitter className="text-xl" />
                  </a>
                )}
              </div>
            </div>
          </div>
        ))}
      </Slider>
    </div>
  )
}

export default MentorSlider
