jest.mock('../storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
}))

import * as storage from '../storage'

import { getDeviceId, getDeviceInfo } from './deviceId'

describe('deviceId utils', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    jest.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    console.error.mockRestore()
  })

  describe('getDeviceId', () => {
    it('should return existing device ID from storage', async () => {
      const existingId = 'existing-uuid-1234'
      storage.getItem.mockResolvedValue(existingId)

      const deviceId = await getDeviceId()

      expect(storage.getItem).toHaveBeenCalledWith('device_id')
      expect(storage.setItem).not.toHaveBeenCalled()
      expect(deviceId).toBe(existingId)
    })

    it('should generate and store new device ID if none exists', async () => {
      storage.getItem.mockResolvedValue(null)
      storage.setItem.mockResolvedValue(undefined)

      const deviceId = await getDeviceId()

      expect(storage.getItem).toHaveBeenCalledWith('device_id')
      expect(storage.setItem).toHaveBeenCalledWith('device_id', deviceId)
      // Check UUID v4 format
      expect(deviceId).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
      )
    })

    it('should generate temporary ID if storage.getItem throws error', async () => {
      const error = new Error('Storage not available')
      storage.getItem.mockRejectedValue(error)

      const deviceId = await getDeviceId()

      expect(console.error).toHaveBeenCalledWith(
        'Failed to access storage for device ID:',
        error
      )
      expect(deviceId).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
      )
      expect(storage.setItem).not.toHaveBeenCalled()
    })

    it('should generate temporary ID if storage.setItem throws error', async () => {
      const error = new Error('Storage write failed')
      storage.getItem.mockResolvedValue(null)
      storage.setItem.mockRejectedValue(error)

      const deviceId = await getDeviceId()

      expect(console.error).toHaveBeenCalledWith(
        'Failed to access storage for device ID:',
        error
      )
      expect(deviceId).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
      )
    })

    it('should generate different UUIDs on each call when storage fails', async () => {
      storage.getItem.mockRejectedValue(new Error('Storage error'))

      const id1 = await getDeviceId()
      const id2 = await getDeviceId()

      expect(id1).not.toBe(id2)
      expect(id1).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
      )
      expect(id2).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
      )
    })
  })

  describe('getDeviceInfo', () => {
    const mockNavigator = {
      platform: 'MacIntel',
      userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
      language: 'en-US',
    }

    const mockScreen = {
      width: 1920,
      height: 1080,
    }

    let originalNavigator
    let originalWindow

    beforeEach(() => {
      originalNavigator = global.navigator
      originalWindow = global.window

      Object.defineProperty(global, 'navigator', {
        value: mockNavigator,
        writable: true,
        configurable: true,
      })
      Object.defineProperty(global, 'window', {
        value: { screen: mockScreen },
        writable: true,
        configurable: true,
      })
    })

    afterEach(() => {
      // Restore navigator and window to their original state
      Object.defineProperty(global, 'navigator', {
        value: originalNavigator,
        writable: true,
        configurable: true,
      })
      Object.defineProperty(global, 'window', {
        value: originalWindow,
        writable: true,
        configurable: true,
      })
    })

    it('should return device info as JSON string', () => {
      const info = getDeviceInfo()
      const parsed = JSON.parse(info)

      expect(parsed).toEqual({
        platform: 'MacIntel',
        userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
        language: 'en-US',
        screenWidth: 1920,
        screenHeight: 1080,
      })
    })

    it('should handle missing navigator.platform', () => {
      Object.defineProperty(global, 'navigator', {
        value: { ...mockNavigator, platform: undefined },
        writable: true,
        configurable: true,
      })

      const info = getDeviceInfo()
      const parsed = JSON.parse(info)

      expect(parsed.platform).toBe('unknown')
    })

    it('should handle missing navigator.userAgent', () => {
      Object.defineProperty(global, 'navigator', {
        value: { ...mockNavigator, userAgent: undefined },
        writable: true,
        configurable: true,
      })

      const info = getDeviceInfo()
      const parsed = JSON.parse(info)

      expect(parsed.userAgent).toBe('unknown')
    })

    it('should handle missing navigator.language', () => {
      Object.defineProperty(global, 'navigator', {
        value: { ...mockNavigator, language: undefined },
        writable: true,
        configurable: true,
      })

      const info = getDeviceInfo()
      const parsed = JSON.parse(info)

      expect(parsed.language).toBe('unknown')
    })

    it('should return null and log error if getDeviceInfo throws', () => {
      // Temporarily replace navigator with a getter that throws
      const tempOriginalNavigator = global.navigator

      try {
        // Mock navigator to throw error when accessing platform
        Object.defineProperty(global, 'navigator', {
          get: () => {
            throw new Error('Navigator not available')
          },
          configurable: true,
        })

        const info = getDeviceInfo()

        expect(info).toBeNull()
        expect(console.error).toHaveBeenCalledWith(
          'Failed to get device info:',
          expect.any(Error)
        )
      } finally {
        // IMPORTANT: Restore navigator immediately to prevent MSW cleanup errors
        Object.defineProperty(global, 'navigator', {
          value: tempOriginalNavigator,
          writable: true,
          configurable: true,
        })
      }
    })
  })
})
