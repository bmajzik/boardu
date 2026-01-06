import * as storage from '../../utils/storage'

export const getInitialTheme = async () => {
  const STORAGE_KEY = 'themeMode'
  const USER_SELECTED_FLAG = 'themeMode_user_selected'

  try {
    const userSelected = (await storage.getItem(USER_SELECTED_FLAG)) === 'true'
    const storedMode = await storage.getItem(STORAGE_KEY)

    if (userSelected && storedMode && ['light', 'dark'].includes(storedMode)) {
      return storedMode
    }

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
    const prefersDark = mediaQuery.matches
    return prefersDark ? 'dark' : 'light'
  } catch (error) {
    console.error('🎨 [Theme] Error detecting theme:', error)
    return 'light'
  }
}
