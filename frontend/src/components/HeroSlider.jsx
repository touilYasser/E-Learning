import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

const HeroSlider = ({ onOpenLogin, onOpenRegister }) => {
  const { isAuthenticated } = useAuth()
  const [currentSlide, setCurrentSlide] = useState(0)

  const slides = [
    {
      title: "Développez vos compétences avec nous",
      subtitle: "Construisez vos compétences avec nos cours et mentors de classe mondiale",
      badge: "🎉 30% de réduction sur la première inscription",
      image: "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=800&q=80",
      cta: "Commencer maintenant",
      ctaLink: "/register"
    },
    {
      title: "Apprenez à votre rythme",
      subtitle: "Accédez à des cours flexibles adaptés à votre emploi du temps",
      badge: "✨ Apprentissage flexible",
      image: "https://images.unsplash.com/photo-1501504905252-473c47e087f8?w=800&q=80",
      cta: "Explorer les cours",
      ctaLink: "/#courses"
    },
    {
      title: "Rejoignez une communauté active",
      subtitle: "Échangez avec des milliers d'apprenants et de mentors passionnés",
      badge: "💬 Communauté active",
      image: "https://images.unsplash.com/photo-1524178232363-1fb2b075b655?w=800&q=80",
      cta: "Découvrir la communauté",
      ctaLink: "/#mentors"
    }
  ]

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length)
    }, 6000)
    return () => clearInterval(interval)
  }, [slides.length])

  const goToSlide = (index) => {
    setCurrentSlide(index)
  }

  return (
    <section className="relative bg-gradient-to-br from-primary-50 via-white to-primary-50 py-20 lg:py-32 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative">
          {/* Slides */}
          <div className="relative h-[600px] lg:h-[500px]">
            {slides.map((slide, index) => (
              <div
                key={index}
                className={`absolute inset-0 transition-opacity duration-1000 ${
                  index === currentSlide ? 'opacity-100 z-10' : 'opacity-0 z-0'
                }`}
              >
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center h-full">
                  <div className="animate-fade-in-up">
                    <div className="inline-block px-4 py-2 bg-primary-100 text-primary-800 rounded-full text-sm font-medium mb-6 animate-bounce">
                      {slide.badge}
                    </div>
                    <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-gray-900 mb-6 leading-tight">
                      {slide.title}
                    </h1>
                    <p className="text-xl text-gray-600 mb-8">
                      {slide.subtitle}
                    </p>
                    {!isAuthenticated && (
                      <button
                        onClick={() => {
                          if (slide.ctaLink === '/register') {
                            onOpenRegister?.()
                          } else {
                            onOpenLogin?.()
                          }
                        }}
                        className="inline-block px-8 py-4 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-all font-semibold text-lg hover-lift transform hover:scale-105"
                      >
                        {slide.cta}
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <div className="relative z-10 animate-float">
                      <img
                        src={slide.image}
                        alt={slide.title}
                        className="rounded-2xl shadow-2xl hover-lift"
                      />
                    </div>
                    <div className="absolute -bottom-6 -left-6 w-72 h-72 bg-primary-200 rounded-full opacity-20 blur-3xl animate-pulse"></div>
                    <div className="absolute -top-6 -right-6 w-72 h-72 bg-blue-200 rounded-full opacity-20 blur-3xl animate-pulse" style={{ animationDelay: '1s' }}></div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Navigation Dots */}
          <div className="flex justify-center gap-3 mt-8">
            {slides.map((_, index) => (
              <button
                key={index}
                onClick={() => goToSlide(index)}
                className={`h-3 rounded-full transition-all ${
                  index === currentSlide
                    ? 'bg-primary-600 w-12'
                    : 'bg-gray-300 w-3 hover:bg-gray-400'
                }`}
                aria-label={`Aller au slide ${index + 1}`}
              />
            ))}
          </div>

          {/* Navigation Arrows */}
          <button
            onClick={() => goToSlide((currentSlide - 1 + slides.length) % slides.length)}
            className="absolute left-4 top-1/2 -translate-y-1/2 z-20 bg-white/90 hover:bg-white text-gray-800 rounded-full p-3 shadow-lg transition-all hover:scale-110"
            aria-label="Slide précédent"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <button
            onClick={() => goToSlide((currentSlide + 1) % slides.length)}
            className="absolute right-4 top-1/2 -translate-y-1/2 z-20 bg-white/90 hover:bg-white text-gray-800 rounded-full p-3 shadow-lg transition-all hover:scale-110"
            aria-label="Slide suivant"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>
      </div>
    </section>
  )
}

export default HeroSlider

