import React from 'react'

export const ThemeModeContext = React.createContext({
  mode: 'light',
  setMode: () => {},
  toggleMode: () => {},
})

export function useThemeMode() {
  return React.useContext(ThemeModeContext)
}
