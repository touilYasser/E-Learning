import { useScrollReveal } from '../hooks/useScrollReveal'

const ScrollReveal = ({ 
  children, 
  direction = 'up', 
  delay = 0,
  className = '',
  threshold = 0.1 
}) => {
  const [ref, isRevealed] = useScrollReveal({ 
    threshold,
    once: true 
  })

  const getAnimationClass = () => {
    switch (direction) {
      case 'left':
        return 'scroll-reveal-left'
      case 'right':
        return 'scroll-reveal-right'
      case 'scale':
        return 'scroll-reveal-scale'
      default:
        return 'scroll-reveal'
    }
  }

  return (
    <div
      ref={ref}
      className={`${getAnimationClass()} ${isRevealed ? 'revealed' : ''} ${className}`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  )
}

export default ScrollReveal



