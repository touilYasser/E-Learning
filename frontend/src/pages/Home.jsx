import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import ScrollReveal from '../components/ScrollReveal'
import HeroSlider from '../components/HeroSlider'
import CourseSlider from '../components/CourseSlider'
import TestimonialSlider from '../components/TestimonialSlider'
import MentorSlider from '../components/MentorSlider'
import LoginModal from '../components/LoginModal'
import RegisterModal from '../components/RegisterModal'

const Home = () => {
  const { isAuthenticated } = useAuth()
  const [isLoginOpen, setIsLoginOpen] = useState(false)
  const [isRegisterOpen, setIsRegisterOpen] = useState(false)

  const scrollToSection = (sectionId) => {
    const element = document.getElementById(sectionId)
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }
  
  // Données de démonstration pour les sliders
  const popularCourses = [
    { 
      _id: 1, 
      title: "Cours de programmation", 
      description: "Apprenez les bases de la programmation avec des projets pratiques", 
      category: "programming", 
      price: 20, 
      stats: { totalEnrollments: 150, averageRating: 4.5 }, 
      materials: [],
      thumbnail: "https://images.unsplash.com/photo-1461749280684-dccba630e2f6?w=800&q=80"
    },
    { 
      _id: 2, 
      title: "Design UI/UX", 
      description: "Maîtrisez le design d'interfaces utilisateur modernes", 
      category: "design", 
      price: 25, 
      stats: { totalEnrollments: 120, averageRating: 4.7 }, 
      materials: [],
      thumbnail: "https://images.unsplash.com/photo-1561070791-2526d94fc507?w=800&q=80"
    },
    { 
      _id: 3, 
      title: "Data Science", 
      description: "Analysez et visualisez des données avec Python et R", 
      category: "data-science", 
      price: 30, 
      stats: { totalEnrollments: 200, averageRating: 4.8 }, 
      materials: [],
      thumbnail: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800&q=80"
    },
    { 
      _id: 4, 
      title: "Web Development", 
      description: "Créez des sites web modernes avec React et Node.js", 
      category: "web-development", 
      price: 22, 
      stats: { totalEnrollments: 180, averageRating: 4.6 }, 
      materials: [],
      thumbnail: "https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=800&q=80"
    },
    { 
      _id: 5, 
      title: "Mobile Development", 
      description: "Développez des applications mobiles iOS et Android", 
      category: "programming", 
      price: 28, 
      stats: { totalEnrollments: 140, averageRating: 4.5 }, 
      materials: [],
      thumbnail: "https://images.unsplash.com/photo-1512941937669-90a1b58e7e9c?w=800&q=80"
    },
    { 
      _id: 6, 
      title: "Cloud Computing", 
      description: "Maîtrisez le cloud et DevOps avec AWS et Docker", 
      category: "programming", 
      price: 35, 
      stats: { totalEnrollments: 100, averageRating: 4.9 }, 
      materials: [],
      thumbnail: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=800&q=80"
    }
  ]

  const testimonials = [
    {
      name: "Robert Fox",
      role: "CEO, Parkview Int.Ltd",
      text: "Il existe de nombreuses variations de passages de Lorem Ipsum disponibles, mais la majorité ont subi une altération sous une forme ou une autre. Cette plateforme a transformé ma façon d'apprendre.",
      avatar: "https://i.pravatar.cc/150?img=12"
    },
    {
      name: "Leslie Alexander",
      role: "CEO, Parkview Int.Ltd",
      text: "Les cours sont excellents et les mentors sont très compétents. J'ai pu développer mes compétences rapidement grâce à cette plateforme.",
      avatar: "https://i.pravatar.cc/150?img=47"
    },
    {
      name: "Cody Fisher",
      role: "CEO, Parkview Int.Ltd",
      text: "Une expérience d'apprentissage exceptionnelle. La flexibilité et la qualité des cours sont remarquables. Je recommande vivement !",
      avatar: "https://i.pravatar.cc/150?img=13"
    },
    {
      name: "Sarah Johnson",
      role: "Développeuse Full Stack",
      text: "J'ai appris plus en 3 mois sur cette plateforme qu'en 2 ans d'études traditionnelles. Les projets pratiques sont excellents.",
      avatar: "https://i.pravatar.cc/150?img=45"
    },
    {
      name: "Michael Chen",
      role: "Data Scientist",
      text: "Les cours de data science sont à jour avec les dernières technologies. Les mentors sont accessibles et très pédagogues.",
      avatar: "https://i.pravatar.cc/150?img=33"
    },
    {
      name: "Emma Wilson",
      role: "Product Manager",
      text: "Une plateforme exceptionnelle qui m'a permis de développer mes compétences en gestion de produit. Les cours sont très pratiques.",
      avatar: "https://i.pravatar.cc/150?img=20"
    }
  ]

  const mentors = [
    { 
      name: "Shoo Thar Mien", 
      role: "Senior UX Designer", 
      linkedin: "#",
      avatar: "https://i.pravatar.cc/150?img=51"
    },
    { 
      name: "John Doe", 
      role: "Full Stack Developer", 
      linkedin: "#",
      github: "#",
      avatar: "https://i.pravatar.cc/150?img=52"
    },
    { 
      name: "Jane Smith", 
      role: "Data Scientist", 
      linkedin: "#",
      twitter: "#",
      avatar: "https://i.pravatar.cc/150?img=53"
    },
    { 
      name: "Mike Johnson", 
      role: "DevOps Engineer", 
      linkedin: "#",
      github: "#",
      avatar: "https://i.pravatar.cc/150?img=54"
    },
    { 
      name: "Sarah Williams", 
      role: "UI/UX Designer", 
      linkedin: "#",
      avatar: "https://i.pravatar.cc/150?img=55"
    },
    { 
      name: "David Brown", 
      role: "Mobile Developer", 
      linkedin: "#",
      github: "#",
      avatar: "https://i.pravatar.cc/150?img=56"
    },
    { 
      name: "Emily Davis", 
      role: "Cloud Architect", 
      linkedin: "#",
      twitter: "#",
      avatar: "https://i.pravatar.cc/150?img=57"
    },
    { 
      name: "Chris Wilson", 
      role: "Security Expert", 
      linkedin: "#",
      github: "#",
      avatar: "https://i.pravatar.cc/150?img=58"
    }
  ]

  return (
    <div className="min-h-screen bg-white">
      {/* Navigation */}
      <nav className="bg-white shadow-sm border-b sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <Link to="/" className="flex items-center text-2xl font-bold text-primary-600">
              🎓 Cipher Pol
            </Link>
            <div className="hidden md:flex items-center space-x-8">
              <button 
                onClick={() => scrollToSection('courses')}
                className="text-gray-700 hover:text-primary-600 transition"
              >
                Cours
              </button>
              <button 
                onClick={() => scrollToSection('mentors')}
                className="text-gray-700 hover:text-primary-600 transition"
              >
                Mentors
              </button>
              <button 
                onClick={() => scrollToSection('testimonials')}
                className="text-gray-700 hover:text-primary-600 transition"
              >
                Témoignages
              </button>
              {isAuthenticated ? (
                <Link to="/dashboard" className="px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 transition">
                  Dashboard
                </Link>
              ) : (
                <>
                  <button 
                    onClick={() => setIsLoginOpen(true)}
                    className="text-gray-700 hover:text-primary-600 transition"
                  >
                    Connexion
                  </button>
                  <button 
                    onClick={() => setIsRegisterOpen(true)}
                    className="px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 transition"
                  >
                    Inscription
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Slider Section */}
      <HeroSlider 
        onOpenLogin={() => setIsLoginOpen(true)}
        onOpenRegister={() => setIsRegisterOpen(true)}
      />

      {/* Features Section */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollReveal direction="up" delay={0}>
            <div className="text-center mb-16">
              <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
                Pourquoi choisir Cipher Pol ?
              </h2>
              <p className="text-xl text-gray-600">
                Une plateforme d'apprentissage moderne et complète
              </p>
            </div>
          </ScrollReveal>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <ScrollReveal direction="up" delay={100}>
              <div className="text-center p-8 rounded-xl hover-lift stagger-item">
                <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-4 transform hover:scale-110 transition-transform">
                  <span className="text-3xl">📚</span>
                </div>
                <h3 className="text-xl font-semibold mb-2">Cours de qualité</h3>
                <p className="text-gray-600">
                  Accédez à des cours créés par des experts de l'industrie
                </p>
              </div>
            </ScrollReveal>
            <ScrollReveal direction="up" delay={200}>
              <div className="text-center p-8 rounded-xl hover-lift stagger-item">
                <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-4 transform hover:scale-110 transition-transform">
                  <span className="text-3xl">👨‍🏫</span>
                </div>
                <h3 className="text-xl font-semibold mb-2">Mentors expérimentés</h3>
                <p className="text-gray-600">
                  Apprenez directement des meilleurs professionnels
                </p>
              </div>
            </ScrollReveal>
            <ScrollReveal direction="up" delay={300}>
              <div className="text-center p-8 rounded-xl hover-lift stagger-item">
                <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-4 transform hover:scale-110 transition-transform">
                  <span className="text-3xl">💬</span>
                </div>
                <h3 className="text-xl font-semibold mb-2">Communauté active</h3>
                <p className="text-gray-600">
                  Rejoignez une communauté d'apprenants passionnés
                </p>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* Popular Courses Slider Section */}
      <section id="courses" className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollReveal direction="up" delay={0}>
            <CourseSlider 
              courses={popularCourses} 
              title="Cours populaires"
              showViewAll={isAuthenticated}
            />
          </ScrollReveal>
        </div>
      </section>

      {/* Mentors Slider Section */}
      <section id="mentors" className="py-20 bg-white scroll-mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollReveal direction="up" delay={0}>
            <div className="text-center mb-12">
              <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
                Rencontrez nos mentors
              </h2>
              <p className="text-xl text-gray-600">
                Apprenez des meilleurs experts de l'industrie
              </p>
            </div>
          </ScrollReveal>
          <MentorSlider mentors={mentors} />
        </div>
      </section>

      {/* Testimonials Slider Section */}
      <section id="testimonials" className="py-20 bg-gray-50 scroll-mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollReveal direction="up" delay={0}>
            <div className="text-center mb-12">
              <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
                Ce que disent nos étudiants
              </h2>
              <p className="text-xl text-gray-600">
                Découvrez les témoignages de nos apprenants
              </p>
            </div>
          </ScrollReveal>
          <TestimonialSlider testimonials={testimonials} />
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gradient-to-r from-primary-600 to-primary-800 text-white relative overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 left-0 w-96 h-96 bg-white rounded-full blur-3xl animate-pulse"></div>
          <div className="absolute bottom-0 right-0 w-96 h-96 bg-white rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }}></div>
        </div>
        <ScrollReveal direction="scale" delay={0}>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
            <h2 className="text-3xl md:text-4xl font-bold mb-4 animate-fade-in-up">
              Prêt à commencer votre parcours d'apprentissage ?
            </h2>
            <p className="text-xl mb-8 opacity-90 animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
              Rejoignez des milliers d'étudiants qui apprennent avec nous
            </p>
            {!isAuthenticated && (
              <button
                onClick={() => setIsRegisterOpen(true)}
                className="inline-block px-8 py-4 bg-white text-primary-600 rounded-lg hover:bg-gray-100 transition-all font-semibold text-lg hover-lift transform hover:scale-105 animate-fade-in-up"
                style={{ animationDelay: '0.4s' }}
              >
                S'inscrire maintenant
              </button>
            )}
          </div>
        </ScrollReveal>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
            <div>
              <h3 className="text-2xl font-bold mb-4">🎓 Cipher Pol</h3>
              <p className="text-gray-400">
                Plateforme e-learning moderne pour développer vos compétences.
              </p>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Liens</h4>
              <ul className="space-y-2 text-gray-400">
                <li><Link to="/" className="hover:text-white transition">Accueil</Link></li>
                <li><Link to="/#courses" className="hover:text-white transition">Cours</Link></li>
                <li><Link to="/#mentors" className="hover:text-white transition">Mentors</Link></li>
                <li><Link to="/#testimonials" className="hover:text-white transition">Témoignages</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Autres</h4>
              <ul className="space-y-2 text-gray-400">
                <li><a href="#" className="hover:text-white transition">À propos</a></li>
                <li><a href="#" className="hover:text-white transition">Notre équipe</a></li>
                <li><a href="#" className="hover:text-white transition">Carrières</a></li>
                <li><a href="#" className="hover:text-white transition">Contact</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Contact</h4>
              <ul className="space-y-2 text-gray-400">
                <li>925 Filbert Street</li>
                <li>Pennsylvania 18072</li>
                <li>+45 3411-4411</li>
                <li>info@cipherpol.com</li>
              </ul>
            </div>
          </div>
          <div className="border-t border-gray-800 pt-8 text-center text-gray-400">
            <p>&copy; 2025 Cipher Pol. Tous droits réservés.</p>
          </div>
        </div>
      </footer>

      {/* Modals */}
      <LoginModal 
        isOpen={isLoginOpen} 
        onClose={() => setIsLoginOpen(false)}
        onSwitchToRegister={() => setIsRegisterOpen(true)}
      />
      <RegisterModal 
        isOpen={isRegisterOpen} 
        onClose={() => setIsRegisterOpen(false)}
        onSwitchToLogin={() => setIsLoginOpen(true)}
      />
    </div>
  )
}

export default Home

