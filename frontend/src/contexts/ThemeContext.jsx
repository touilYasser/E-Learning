import { createContext, useContext, useState, useEffect, useCallback } from 'react'

const ThemeContext = createContext(null)

export const useTheme = () => {
  const context = useContext(ThemeContext)
  if (!context) {
    throw new Error('useTheme must be used within ThemeProvider')
  }
  return context
}

// Fonction pour appliquer le thème
const applyTheme = (themeValue) => {
  const root = document.documentElement
  
  // Déterminer si on doit appliquer le mode sombre
  let shouldBeDark = false
  
  if (themeValue === 'auto') {
    // Mode auto : suivre la préférence système
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
    shouldBeDark = mediaQuery.matches
  } else if (themeValue === 'dark') {
    shouldBeDark = true
  } else if (themeValue === 'light') {
    shouldBeDark = false
  }
  
  // Appliquer ou retirer la classe dark de manière synchrone
  if (shouldBeDark) {
    root.classList.add('dark')
  } else {
    root.classList.remove('dark')
  }
  
  // Log pour débogage
  console.log('✅ Thème appliqué:', themeValue, 'shouldBeDark:', shouldBeDark, 'Classe dark sur html:', root.classList.contains('dark'))
  
  // Vérification visuelle dans la console
  if (root.classList.contains('dark') !== shouldBeDark) {
    console.error('❌ ERREUR: La classe dark n\'a pas été appliquée correctement!')
  }
}

export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem('theme')
    if (saved && ['light', 'dark', 'auto'].includes(saved)) {
      return saved
    }
    
    // Détecter la préférence système par défaut
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark'
    }
    return 'light'
  })

  // Appliquer le thème au montage et à chaque changement
  useEffect(() => {
    console.log('🔄 useEffect theme changé:', theme)
    applyTheme(theme)
    localStorage.setItem('theme', theme)
  }, [theme])

  // Écouter les changements de préférence système pour le mode "auto"
  useEffect(() => {
    if (theme === 'auto') {
      const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
      const handleChange = (e) => {
        applyTheme('auto') // Réappliquer le thème auto
        console.log('Préférence système changée, dark:', e.matches)
      }
      
      // Appliquer immédiatement
      handleChange(mediaQuery)
      
      // Écouter les changements
      if (mediaQuery.addEventListener) {
        mediaQuery.addEventListener('change', handleChange)
        return () => mediaQuery.removeEventListener('change', handleChange)
      } else {
        // Fallback pour les anciens navigateurs
        mediaQuery.addListener(handleChange)
        return () => mediaQuery.removeListener(handleChange)
      }
    }
    // Note: Si le thème n'est pas 'auto', applyTheme est déjà appelé dans le useEffect précédent
  }, [theme])

  const changeTheme = useCallback((newTheme) => {
    if (['light', 'dark', 'auto'].includes(newTheme)) {
      console.log('🔄 changeTheme appelé avec:', newTheme)
      // Sauvegarder dans localStorage d'abord
      localStorage.setItem('theme', newTheme)
      // Mettre à jour le state (cela déclenchera le useEffect qui appliquera le thème)
      setTheme(newTheme)
      // Appliquer immédiatement aussi pour une réponse instantanée
      applyTheme(newTheme)
    } else {
      console.warn('⚠️ Thème invalide:', newTheme)
    }
  }, [])

  return (
    <ThemeContext.Provider value={{ theme, changeTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}

