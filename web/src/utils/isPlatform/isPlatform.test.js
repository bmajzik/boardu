import { Capacitor } from '@capacitor/core'

import {
  isNativeApp,
  isWebBrowser,
  isIOS,
  isAndroid,
  getPlatform,
  getPlatformInfo,
} from './isPlatform'

// Mock Capacitor
jest.mock('@capacitor/core', () => ({
  Capacitor: {
    isNativePlatform: jest.fn(),
    getPlatform: jest.fn(),
  },
}))

describe('isPlatform', () => {
  afterEach(() => {
    jest.clearAllMocks()
  })

  describe('isNativeApp', () => {
    it('returns true when running on native platform', () => {
      Capacitor.isNativePlatform.mockReturnValue(true)
      expect(isNativeApp()).toBe(true)
    })

    it('returns false when running on web', () => {
      Capacitor.isNativePlatform.mockReturnValue(false)
      expect(isNativeApp()).toBe(false)
    })

    it('returns true when in E2E test mode (simulates native app)', () => {
      // Set E2E test flag
      window.__E2E_TEST__ = true

      // Even if Capacitor says web, E2E mode forces native
      Capacitor.isNativePlatform.mockReturnValue(false)
      expect(isNativeApp()).toBe(true)

      // Cleanup
      delete window.__E2E_TEST__
    })
  })

  describe('isWebBrowser', () => {
    it('returns true when running on web', () => {
      Capacitor.isNativePlatform.mockReturnValue(false)
      expect(isWebBrowser()).toBe(true)
    })

    it('returns false when running on native platform', () => {
      Capacitor.isNativePlatform.mockReturnValue(true)
      expect(isWebBrowser()).toBe(false)
    })

    it('returns false when in E2E test mode (simulates native app)', () => {
      // Set E2E test flag
      window.__E2E_TEST__ = true

      // Even if Capacitor says native, E2E mode forces non-web
      Capacitor.isNativePlatform.mockReturnValue(true)
      expect(isWebBrowser()).toBe(false)

      // Cleanup
      delete window.__E2E_TEST__
    })

    it('returns false when in development mode (simulates native app)', () => {
      // Save original NODE_ENV
      const originalEnv = process.env.NODE_ENV

      // Set development mode
      process.env.NODE_ENV = 'development'

      // Even if Capacitor says web, development mode forces native
      Capacitor.isNativePlatform.mockReturnValue(false)
      expect(isWebBrowser()).toBe(false)

      // Cleanup
      process.env.NODE_ENV = originalEnv
    })
  })

  describe('isIOS', () => {
    it('returns true when running on iOS', () => {
      Capacitor.getPlatform.mockReturnValue('ios')
      expect(isIOS()).toBe(true)
    })

    it('returns false when running on Android', () => {
      Capacitor.getPlatform.mockReturnValue('android')
      expect(isIOS()).toBe(false)
    })

    it('returns false when running on web', () => {
      Capacitor.getPlatform.mockReturnValue('web')
      expect(isIOS()).toBe(false)
    })
  })

  describe('isAndroid', () => {
    it('returns true when running on Android', () => {
      Capacitor.getPlatform.mockReturnValue('android')
      expect(isAndroid()).toBe(true)
    })

    it('returns false when running on iOS', () => {
      Capacitor.getPlatform.mockReturnValue('ios')
      expect(isAndroid()).toBe(false)
    })

    it('returns false when running on web', () => {
      Capacitor.getPlatform.mockReturnValue('web')
      expect(isAndroid()).toBe(false)
    })
  })

  describe('getPlatform', () => {
    it('returns "ios" when running on iOS', () => {
      Capacitor.getPlatform.mockReturnValue('ios')
      expect(getPlatform()).toBe('ios')
    })

    it('returns "android" when running on Android', () => {
      Capacitor.getPlatform.mockReturnValue('android')
      expect(getPlatform()).toBe('android')
    })

    it('returns "web" when running on web', () => {
      Capacitor.getPlatform.mockReturnValue('web')
      expect(getPlatform()).toBe('web')
    })
  })

  describe('getPlatformInfo', () => {
    it('returns correct info for iOS native app', () => {
      Capacitor.getPlatform.mockReturnValue('ios')
      Capacitor.isNativePlatform.mockReturnValue(true)

      const info = getPlatformInfo()

      expect(info).toEqual({
        platform: 'ios',
        isNative: true,
        isWeb: false,
        isIOS: true,
        isAndroid: false,
      })
    })

    it('returns correct info for Android native app', () => {
      Capacitor.getPlatform.mockReturnValue('android')
      Capacitor.isNativePlatform.mockReturnValue(true)

      const info = getPlatformInfo()

      expect(info).toEqual({
        platform: 'android',
        isNative: true,
        isWeb: false,
        isIOS: false,
        isAndroid: true,
      })
    })

    it('returns correct info for web browser', () => {
      Capacitor.getPlatform.mockReturnValue('web')
      Capacitor.isNativePlatform.mockReturnValue(false)

      const info = getPlatformInfo()

      expect(info).toEqual({
        platform: 'web',
        isNative: false,
        isWeb: true,
        isIOS: false,
        isAndroid: false,
      })
    })
  })
})
