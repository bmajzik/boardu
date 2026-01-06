jest.mock('../utils/storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
}))

import i18n, {
  getInitialLanguage,
  STORAGE_KEY,
  USER_SELECTED_FLAG,
  SUPPORTED_LANGUAGES,
} from './i18n'
import * as storage from '../utils/storage'

describe('i18n configuration', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('i18n instance', () => {
    it('should export i18n instance', () => {
      expect(i18n).toBeDefined()
      expect(i18n.isInitialized).toBe(true)
    })

    it('should have english as default language', () => {
      expect(i18n.options.lng).toBe('en')
    })

    it('should have english as fallback language', () => {
      expect(i18n.options.fallbackLng).toEqual(['en'])
    })

    it('should support hu, en, and da languages', () => {
      expect(i18n.options.supportedLngs).toContain('hu')
      expect(i18n.options.supportedLngs).toContain('en')
      expect(i18n.options.supportedLngs).toContain('da')
    })

    it('should have common as default namespace', () => {
      expect(i18n.options.defaultNS).toBe('common')
    })

    it('should have common in namespaces', () => {
      expect(i18n.options.ns).toContain('common')
    })

    it('should have debug disabled', () => {
      expect(i18n.options.debug).toBe(false)
    })

    it('should have escapeValue disabled for interpolation', () => {
      expect(i18n.options.interpolation?.escapeValue).toBe(false)
    })

    it('should have loaded resources for all supported languages', () => {
      expect(i18n.hasResourceBundle('hu', 'common')).toBe(true)
      expect(i18n.hasResourceBundle('en', 'common')).toBe(true)
      expect(i18n.hasResourceBundle('da', 'common')).toBe(true)
    })
  })

  describe('exported constants', () => {
    it('should export STORAGE_KEY', () => {
      expect(STORAGE_KEY).toBe('app_lng')
    })

    it('should export USER_SELECTED_FLAG', () => {
      expect(USER_SELECTED_FLAG).toBe('app_lng_user_selected')
    })

    it('should export SUPPORTED_LANGUAGES', () => {
      expect(SUPPORTED_LANGUAGES).toEqual(['hu', 'en', 'da'])
    })
  })

  describe('getInitialLanguage', () => {
    const originalNavigator = global.navigator

    beforeEach(() => {
      Object.defineProperty(global, 'navigator', {
        value: { language: 'en-US' },
        writable: true,
        configurable: true,
      })
    })

    afterEach(() => {
      Object.defineProperty(global, 'navigator', {
        value: originalNavigator,
        writable: true,
        configurable: true,
      })
    })

    it('should return stored language when user has selected it', async () => {
      ;(storage.getItem as jest.Mock).mockImplementation((key) => {
        if (key === USER_SELECTED_FLAG) return Promise.resolve('true')
        if (key === STORAGE_KEY) return Promise.resolve('hu')
        return Promise.resolve(null)
      })

      const lang = await getInitialLanguage()

      expect(lang).toBe('hu')
      expect(storage.getItem).toHaveBeenCalledWith(USER_SELECTED_FLAG)
      expect(storage.getItem).toHaveBeenCalledWith(STORAGE_KEY)
    })

    it('should return stored danish language when user selected it', async () => {
      ;(storage.getItem as jest.Mock).mockImplementation((key) => {
        if (key === USER_SELECTED_FLAG) return Promise.resolve('true')
        if (key === STORAGE_KEY) return Promise.resolve('da')
        return Promise.resolve(null)
      })

      const lang = await getInitialLanguage()

      expect(lang).toBe('da')
    })

    it('should return browser language when no user selection', async () => {
      ;(storage.getItem as jest.Mock).mockResolvedValue(null)
      Object.defineProperty(global, 'navigator', {
        value: { language: 'hu-HU' },
        writable: true,
        configurable: true,
      })

      const lang = await getInitialLanguage()

      expect(lang).toBe('hu')
    })

    it('should extract language code from locale string', async () => {
      ;(storage.getItem as jest.Mock).mockResolvedValue(null)
      Object.defineProperty(global, 'navigator', {
        value: { language: 'da-DK' },
        writable: true,
        configurable: true,
      })

      const lang = await getInitialLanguage()

      expect(lang).toBe('da')
    })

    it('should default to en if browser language not supported', async () => {
      ;(storage.getItem as jest.Mock).mockResolvedValue(null)
      Object.defineProperty(global, 'navigator', {
        value: { language: 'fr-FR' },
        writable: true,
        configurable: true,
      })

      const lang = await getInitialLanguage()

      expect(lang).toBe('en')
    })

    it('should default to en if navigator.language is undefined', async () => {
      ;(storage.getItem as jest.Mock).mockResolvedValue(null)
      Object.defineProperty(global, 'navigator', {
        value: { language: undefined },
        writable: true,
        configurable: true,
      })

      const lang = await getInitialLanguage()

      expect(lang).toBe('en')
    })

    it('should ignore stored language if user_selected flag is false', async () => {
      ;(storage.getItem as jest.Mock).mockImplementation((key) => {
        if (key === USER_SELECTED_FLAG) return Promise.resolve('false')
        if (key === STORAGE_KEY) return Promise.resolve('hu')
        return Promise.resolve(null)
      })
      Object.defineProperty(global, 'navigator', {
        value: { language: 'da-DK' },
        writable: true,
        configurable: true,
      })

      const lang = await getInitialLanguage()

      expect(lang).toBe('da') // Should use browser language, not stored 'hu'
    })

    it('should ignore stored language if it is not supported', async () => {
      ;(storage.getItem as jest.Mock).mockImplementation((key) => {
        if (key === USER_SELECTED_FLAG) return Promise.resolve('true')
        if (key === STORAGE_KEY) return Promise.resolve('fr')
        return Promise.resolve(null)
      })
      Object.defineProperty(global, 'navigator', {
        value: { language: 'hu-HU' },
        writable: true,
        configurable: true,
      })

      const lang = await getInitialLanguage()

      expect(lang).toBe('hu') // Should fall back to browser language
    })

    it('should handle null user_selected flag', async () => {
      ;(storage.getItem as jest.Mock).mockImplementation((key) => {
        if (key === USER_SELECTED_FLAG) return Promise.resolve(null)
        if (key === STORAGE_KEY) return Promise.resolve('hu')
        return Promise.resolve(null)
      })
      Object.defineProperty(global, 'navigator', {
        value: { language: 'en-US' },
        writable: true,
        configurable: true,
      })

      const lang = await getInitialLanguage()

      expect(lang).toBe('en') // Should use browser language
    })

    it('should handle empty string for stored language', async () => {
      ;(storage.getItem as jest.Mock).mockImplementation((key) => {
        if (key === USER_SELECTED_FLAG) return Promise.resolve('true')
        if (key === STORAGE_KEY) return Promise.resolve('')
        return Promise.resolve(null)
      })
      Object.defineProperty(global, 'navigator', {
        value: { language: 'da-DK' },
        writable: true,
        configurable: true,
      })

      const lang = await getInitialLanguage()

      expect(lang).toBe('da') // Should fall back to browser language
    })

    it('should only accept hu, en, or da as valid languages', async () => {
      const invalidLangs = ['fr', 'de', 'es', 'it', 'auto']

      for (const invalidLang of invalidLangs) {
        ;(storage.getItem as jest.Mock).mockImplementation((key) => {
          if (key === USER_SELECTED_FLAG) return Promise.resolve('true')
          if (key === STORAGE_KEY) return Promise.resolve(invalidLang)
          return Promise.resolve(null)
        })
        Object.defineProperty(global, 'navigator', {
          value: { language: 'en-US' },
          writable: true,
          configurable: true,
        })

        const lang = await getInitialLanguage()

        expect(lang).toBe('en') // Should fall back to browser/default
      }
    })

    it('should handle browser language with different casing', async () => {
      ;(storage.getItem as jest.Mock).mockResolvedValue(null)
      Object.defineProperty(global, 'navigator', {
        value: { language: 'HU-hu' },
        writable: true,
        configurable: true,
      })

      const lang = await getInitialLanguage()

      expect(lang).toBe('hu')
    })

    it('should handle browser language without region code', async () => {
      ;(storage.getItem as jest.Mock).mockResolvedValue(null)
      Object.defineProperty(global, 'navigator', {
        value: { language: 'da' },
        writable: true,
        configurable: true,
      })

      const lang = await getInitialLanguage()

      expect(lang).toBe('da')
    })
  })
})
