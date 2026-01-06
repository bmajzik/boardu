import { useEffect } from 'react'

/**
 * Custom hook to set --vh CSS custom property for reliable viewport height
 * across all browsers and WebViews (including older Android WebView)
 *
 * Usage in CSS: height: calc(var(--vh, 1vh) * 100)
 */
export const useViewportHeight = () => {
  useEffect(() => {
    const setVhProperty = () => {
      // Get the actual viewport height
      const vh = window.innerHeight * 0.01
      // Set the custom property on the root element
      document.documentElement.style.setProperty('--vh', `${vh}px`)
    }

    // Set on mount
    setVhProperty()

    // Update on resize (with debounce for performance)
    let timeoutId
    const handleResize = () => {
      clearTimeout(timeoutId)
      timeoutId = setTimeout(setVhProperty, 100)
    }

    window.addEventListener('resize', handleResize)
    // Also listen to orientationchange for mobile devices
    window.addEventListener('orientationchange', setVhProperty)

    return () => {
      window.removeEventListener('resize', handleResize)
      window.removeEventListener('orientationchange', setVhProperty)
      clearTimeout(timeoutId)
    }
  }, [])
}
