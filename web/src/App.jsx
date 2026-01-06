import React, { useState, useEffect, useCallback, useMemo } from 'react'

import { ThemeProvider, CssBaseline } from '@mui/material'
import '@fontsource/fredoka/300.css'
import '@fontsource/fredoka/400.css'
import '@fontsource/fredoka/500.css'
import 'src/i18n/i18n'

import { FatalErrorBoundary, RedwoodProvider } from '@redwoodjs/web'
import { RedwoodApolloProvider } from '@redwoodjs/web/apollo'

import DeviceManager from 'src/components/DeviceManager/DeviceManager'
import DownloadAppMessage from 'src/components/DownloadAppMessage/DownloadAppMessage'
import FatalErrorPage from 'src/pages/FatalErrorPage'
import createAppTheme from 'src/theme'
import { ThemeModeContext } from 'src/theme/themeMode/themeMode'
import { getInitialTheme } from 'src/theme/themeUtils/themeUtils'
import * as storage from 'src/utils/storage'

const App = ({ children }) => {
  const [mode, setMode] = useState('light')
  const [isThemeLoaded, setIsThemeLoaded] = useState(false)

  // Load initial theme from storage
  useEffect(() => {
    const loadTheme = async () => {
      const initialTheme = await getInitialTheme()
      setMode(initialTheme)
      setIsThemeLoaded(true)
    }
    loadTheme()
  }, [])

  // Save theme changes to storage
  useEffect(() => {
    if (!isThemeLoaded) return

    const saveTheme = async () => {
      try {
        await storage.setItem('themeMode', mode)
      } catch {
        void mode
      }
    }
    saveTheme()
  }, [mode, isThemeLoaded])

  // Listen to system theme changes (only if user hasn't manually selected a theme)
  useEffect(() => {
    const USER_SELECTED_FLAG = 'themeMode_user_selected'
    let cleanup

    const checkUserPreference = async () => {
      try {
        const userSelected =
          (await storage.getItem(USER_SELECTED_FLAG)) === 'true'
        if (userSelected) return

        const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
        const handleChange = (e) => {
          setMode(e.matches ? 'dark' : 'light')
        }

        mediaQuery.addEventListener('change', handleChange)
        cleanup = () => mediaQuery.removeEventListener('change', handleChange)
      } catch {
        // ignore if matchMedia not supported
      }
    }

    checkUserPreference()

    return () => {
      if (cleanup) cleanup()
    }
  }, [])

  const toggleMode = useCallback(
    () => setMode((m) => (m === 'light' ? 'dark' : 'light')),
    []
  )

  const theme = useMemo(() => createAppTheme(mode), [mode])
  const ctxValue = useMemo(
    () => ({ mode, setMode, toggleMode }),
    [mode, toggleMode]
  )

  return (
    <FatalErrorBoundary page={FatalErrorPage}>
      <RedwoodProvider titleTemplate="%PageTitle | %AppTitle">
        <ThemeModeContext.Provider value={ctxValue}>
          <ThemeProvider theme={theme}>
            <CssBaseline />
            <RedwoodApolloProvider>
              {children}
              <DeviceManager />
              <DownloadAppMessage />
            </RedwoodApolloProvider>
          </ThemeProvider>
        </ThemeModeContext.Provider>
      </RedwoodProvider>
    </FatalErrorBoundary>
  )
}

export default App
