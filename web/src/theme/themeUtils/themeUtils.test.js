jest.mock('../../utils/storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
  keys: jest.fn(),
}))

import * as storage from '../../utils/storage'

import { getInitialTheme } from './themeUtils'

describe('themeUtils', () => {
  let mockMatchMedia

  beforeEach(() => {
    jest.clearAllMocks()
    jest.spyOn(console, 'error').mockImplementation(() => {})

    // Mock window.matchMedia
    mockMatchMedia = {
      matches: false,
      media: '(prefers-color-scheme: dark)',
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
      addListener: jest.fn(),
      removeListener: jest.fn(),
      dispatchEvent: jest.fn(),
    }

    window.matchMedia = jest.fn().mockReturnValue(mockMatchMedia)
  })

  afterEach(() => {
    console.error.mockRestore()
  })

  describe('getInitialTheme', () => {
    it('should return stored theme when user has selected it', async () => {
      storage.getItem.mockImplementation((key) => {
        if (key === 'themeMode_user_selected') return Promise.resolve('true')
        if (key === 'themeMode') return Promise.resolve('dark')
        return Promise.resolve(null)
      })

      const theme = await getInitialTheme()

      expect(theme).toBe('dark')
      expect(storage.getItem).toHaveBeenCalledWith('themeMode_user_selected')
      expect(storage.getItem).toHaveBeenCalledWith('themeMode')
    })

    it('should return light theme when user selected light', async () => {
      storage.getItem.mockImplementation((key) => {
        if (key === 'themeMode_user_selected') return Promise.resolve('true')
        if (key === 'themeMode') return Promise.resolve('light')
        return Promise.resolve(null)
      })

      const theme = await getInitialTheme()

      expect(theme).toBe('light')
    })

    it('should use system preference when user has not selected theme', async () => {
      storage.getItem.mockResolvedValue(null)
      mockMatchMedia.matches = true // System prefers dark

      const theme = await getInitialTheme()

      expect(theme).toBe('dark')
      expect(window.matchMedia).toHaveBeenCalledWith(
        '(prefers-color-scheme: dark)'
      )
    })

    it('should default to light when system prefers light and no user selection', async () => {
      storage.getItem.mockResolvedValue(null)
      mockMatchMedia.matches = false // System prefers light

      const theme = await getInitialTheme()

      expect(theme).toBe('light')
    })

    it('should ignore stored theme if user_selected flag is false', async () => {
      storage.getItem.mockImplementation((key) => {
        if (key === 'themeMode_user_selected') return Promise.resolve('false')
        if (key === 'themeMode') return Promise.resolve('dark')
        return Promise.resolve(null)
      })
      mockMatchMedia.matches = false

      const theme = await getInitialTheme()

      expect(theme).toBe('light') // Should use system preference, not stored 'dark'
    })

    it('should ignore stored theme if it is invalid', async () => {
      storage.getItem.mockImplementation((key) => {
        if (key === 'themeMode_user_selected') return Promise.resolve('true')
        if (key === 'themeMode') return Promise.resolve('invalid-mode')
        return Promise.resolve(null)
      })
      mockMatchMedia.matches = true

      const theme = await getInitialTheme()

      expect(theme).toBe('dark') // Should fall back to system preference
    })

    it('should return light theme if storage throws error', async () => {
      const error = new Error('Storage error')
      storage.getItem.mockRejectedValue(error)

      const theme = await getInitialTheme()

      expect(theme).toBe('light')
      expect(console.error).toHaveBeenCalledWith(
        '🎨 [Theme] Error detecting theme:',
        error
      )
    })

    it('should handle null user_selected flag', async () => {
      storage.getItem.mockImplementation((key) => {
        if (key === 'themeMode_user_selected') return Promise.resolve(null)
        if (key === 'themeMode') return Promise.resolve('dark')
        return Promise.resolve(null)
      })
      mockMatchMedia.matches = false

      const theme = await getInitialTheme()

      expect(theme).toBe('light') // Should use system preference
    })

    it('should handle empty string for stored theme', async () => {
      storage.getItem.mockImplementation((key) => {
        if (key === 'themeMode_user_selected') return Promise.resolve('true')
        if (key === 'themeMode') return Promise.resolve('')
        return Promise.resolve(null)
      })
      mockMatchMedia.matches = true

      const theme = await getInitialTheme()

      expect(theme).toBe('dark') // Should fall back to system preference
    })

    it('should only accept light or dark as valid theme modes', async () => {
      const invalidModes = ['auto', 'blue', 'default', '1', 'true']

      for (const invalidMode of invalidModes) {
        storage.getItem.mockImplementation((key) => {
          if (key === 'themeMode_user_selected') return Promise.resolve('true')
          if (key === 'themeMode') return Promise.resolve(invalidMode)
          return Promise.resolve(null)
        })
        mockMatchMedia.matches = true

        const theme = await getInitialTheme()

        expect(theme).toBe('dark') // Should fall back to system preference
      }
    })

    it('should call matchMedia with correct query', async () => {
      storage.getItem.mockResolvedValue(null)

      await getInitialTheme()

      expect(window.matchMedia).toHaveBeenCalledWith(
        '(prefers-color-scheme: dark)'
      )
    })
  })
})
