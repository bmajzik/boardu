import { renderHook, act, waitFor } from '@testing-library/react'
import '@testing-library/jest-dom'

// ===== MOCKS =====

const mockRegisterOrUpdateDevice = jest.fn()
const mockUseMutation = jest.fn()

jest.mock('@redwoodjs/web', () => ({
  useMutation: (...args) => mockUseMutation(...args),
}))

const mockGetDeviceId = jest.fn()
const mockGetDeviceInfo = jest.fn()

jest.mock('src/utils/deviceId/deviceId', () => ({
  getDeviceId: (...args) => mockGetDeviceId(...args),
  getDeviceInfo: (...args) => mockGetDeviceInfo(...args),
}))

jest.mock('src/graphql/mutations', () => ({
  REGISTER_OR_UPDATE_DEVICE_MUTATION: 'MOCK_REGISTER_OR_UPDATE_DEVICE_MUTATION',
}))

import {
  useDeviceInitialization,
  checkIsBlockedPage,
} from './useDeviceInitialization'

// ===== TEST HELPERS =====

let originalPathname

beforeEach(() => {
  jest.clearAllMocks()

  // Save original pathname
  originalPathname = window.location.pathname

  // Default mock implementations
  mockUseMutation.mockReturnValue([
    mockRegisterOrUpdateDevice,
    { loading: false },
  ])
  mockGetDeviceId.mockResolvedValue('test-device-id')
  mockGetDeviceInfo.mockReturnValue({ browser: 'Chrome', os: 'Windows' })
  // Set hasSeenWelcome to true by default to avoid act warnings in tests that don't test welcome dialog
  mockRegisterOrUpdateDevice.mockResolvedValue({
    data: {
      registerOrUpdateDevice: {
        hasSeenWelcome: true,
      },
    },
  })

  // Default pathname
  delete window.location
  window.location = { pathname: '/home' }
})

afterEach(() => {
  // Restore pathname
  if (originalPathname !== undefined) {
    window.location.pathname = originalPathname
  }
})

// ===== TESTS =====

describe('useDeviceInitialization Hook', () => {
  describe('Initial State', () => {
    it('returns initial state with showWelcome false', () => {
      window.location.pathname = '/privacy-policy'

      const { result } = renderHook(() => useDeviceInitialization())

      expect(result.current.showWelcome).toBe(false)
      expect(typeof result.current.setShowWelcome).toBe('function')
      expect(typeof result.current.isBlockedPage).toBe('boolean')
    })
  })

  describe('Blocked Pages Detection', () => {
    it('detects /privacy-policy as blocked page', () => {
      window.location.pathname = '/privacy-policy'

      const { result } = renderHook(() => useDeviceInitialization())

      expect(result.current.isBlockedPage).toBe(true)
    })

    it('detects /welcome as blocked page', () => {
      window.location.pathname = '/welcome'

      const { result } = renderHook(() => useDeviceInitialization())

      expect(result.current.isBlockedPage).toBe(true)
    })

    it('detects /game/ as blocked page', () => {
      window.location.pathname = '/game/123'

      const { result } = renderHook(() => useDeviceInitialization())

      expect(result.current.isBlockedPage).toBe(true)
    })

    it('detects /in-game/ as blocked page', () => {
      window.location.pathname = '/in-game/abc'

      const { result } = renderHook(() => useDeviceInitialization())

      expect(result.current.isBlockedPage).toBe(true)
    })

    it('detects /home as non-blocked page', () => {
      window.location.pathname = '/home'

      const { result } = renderHook(() => useDeviceInitialization())

      expect(result.current.isBlockedPage).toBe(false)
    })

    it('detects / as non-blocked page', () => {
      window.location.pathname = '/'

      const { result } = renderHook(() => useDeviceInitialization())

      expect(result.current.isBlockedPage).toBe(false)
    })

    it('detects /settings as non-blocked page', () => {
      window.location.pathname = '/settings'

      const { result } = renderHook(() => useDeviceInitialization())

      expect(result.current.isBlockedPage).toBe(false)
    })
  })

  describe('Device Registration - Blocked Pages', () => {
    it('does not register device on /privacy-policy page', async () => {
      window.location.pathname = '/privacy-policy'

      renderHook(() => useDeviceInitialization())

      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 50))
      })

      expect(mockRegisterOrUpdateDevice).not.toHaveBeenCalled()
    })

    it('does not register device on /welcome page', async () => {
      window.location.pathname = '/welcome'

      renderHook(() => useDeviceInitialization())

      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 50))
      })

      expect(mockRegisterOrUpdateDevice).not.toHaveBeenCalled()
    })

    it('does not register device on /game/ page', async () => {
      window.location.pathname = '/game/session-123'

      renderHook(() => useDeviceInitialization())

      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 50))
      })

      expect(mockRegisterOrUpdateDevice).not.toHaveBeenCalled()
    })

    it('does not register device on /in-game/ page', async () => {
      window.location.pathname = '/in-game/player-456'

      renderHook(() => useDeviceInitialization())

      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 50))
      })

      expect(mockRegisterOrUpdateDevice).not.toHaveBeenCalled()
    })
  })

  describe('Device Registration - Non-Blocked Pages', () => {
    it('registers device on /home page', async () => {
      window.location.pathname = '/home'

      // Set hasSeenWelcome to true to avoid state update warning
      mockRegisterOrUpdateDevice.mockResolvedValue({
        data: {
          registerOrUpdateDevice: {
            hasSeenWelcome: true,
          },
        },
      })

      await act(async () => {
        renderHook(() => useDeviceInitialization())
      })

      await waitFor(() => {
        expect(mockGetDeviceId).toHaveBeenCalled()
        expect(mockGetDeviceInfo).toHaveBeenCalled()
        expect(mockRegisterOrUpdateDevice).toHaveBeenCalledWith({
          variables: {
            deviceId: 'test-device-id',
            deviceInfo: { browser: 'Chrome', os: 'Windows' },
          },
        })
      })
    })

    it('registers device on / page', async () => {
      window.location.pathname = '/'

      // Set hasSeenWelcome to true to avoid state update warning
      mockRegisterOrUpdateDevice.mockResolvedValue({
        data: {
          registerOrUpdateDevice: {
            hasSeenWelcome: true,
          },
        },
      })

      await act(async () => {
        renderHook(() => useDeviceInitialization())
      })

      await waitFor(() => {
        expect(mockRegisterOrUpdateDevice).toHaveBeenCalled()
      })
    })

    it('calls getDeviceId and getDeviceInfo', async () => {
      window.location.pathname = '/home'

      // Set hasSeenWelcome to true to avoid state update warning
      mockRegisterOrUpdateDevice.mockResolvedValue({
        data: {
          registerOrUpdateDevice: {
            hasSeenWelcome: true,
          },
        },
      })

      await act(async () => {
        renderHook(() => useDeviceInitialization())
      })

      await waitFor(() => {
        expect(mockGetDeviceId).toHaveBeenCalledTimes(1)
        expect(mockGetDeviceInfo).toHaveBeenCalledTimes(1)
      })
    })
  })

  describe('Welcome Dialog Display', () => {
    it('shows welcome dialog when hasSeenWelcome is false', async () => {
      window.location.pathname = '/home'

      mockRegisterOrUpdateDevice.mockResolvedValue({
        data: {
          registerOrUpdateDevice: {
            hasSeenWelcome: false,
          },
        },
      })

      let result
      await act(async () => {
        const hook = renderHook(() => useDeviceInitialization())
        result = hook.result
      })

      await waitFor(() => {
        expect(result.current.showWelcome).toBe(true)
      })
    })

    it('does not show welcome dialog when hasSeenWelcome is true', async () => {
      window.location.pathname = '/home'

      mockRegisterOrUpdateDevice.mockResolvedValue({
        data: {
          registerOrUpdateDevice: {
            hasSeenWelcome: true,
          },
        },
      })

      let result
      await act(async () => {
        const hook = renderHook(() => useDeviceInitialization())
        result = hook.result
      })

      await waitFor(() => {
        expect(mockRegisterOrUpdateDevice).toHaveBeenCalled()
      })

      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 50))
      })

      expect(result.current.showWelcome).toBe(false)
    })

    it('does not show welcome dialog when data is null', async () => {
      window.location.pathname = '/home'

      mockRegisterOrUpdateDevice.mockResolvedValue({
        data: null,
      })

      let result
      await act(async () => {
        const hook = renderHook(() => useDeviceInitialization())
        result = hook.result
      })

      await waitFor(() => {
        expect(mockRegisterOrUpdateDevice).toHaveBeenCalled()
      })

      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 50))
      })

      expect(result.current.showWelcome).toBe(false)
    })

    it('does not show welcome dialog when registerOrUpdateDevice is null', async () => {
      window.location.pathname = '/home'

      mockRegisterOrUpdateDevice.mockResolvedValue({
        data: {
          registerOrUpdateDevice: null,
        },
      })

      let result
      await act(async () => {
        const hook = renderHook(() => useDeviceInitialization())
        result = hook.result
      })

      await waitFor(() => {
        expect(mockRegisterOrUpdateDevice).toHaveBeenCalled()
      })

      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 50))
      })

      expect(result.current.showWelcome).toBe(false)
    })
  })

  describe('Error Handling', () => {
    it('handles device registration error and logs to console', async () => {
      window.location.pathname = '/home'

      const consoleError = jest.spyOn(console, 'error').mockImplementation()
      const testError = new Error('Registration failed')

      mockRegisterOrUpdateDevice.mockRejectedValue(testError)

      let result
      await act(async () => {
        const hook = renderHook(() => useDeviceInitialization())
        result = hook.result
      })

      await waitFor(() => {
        expect(mockRegisterOrUpdateDevice).toHaveBeenCalled()
      })

      await waitFor(() => {
        expect(consoleError).toHaveBeenCalledWith(
          'Failed to initialize device:',
          testError
        )
      })

      expect(result.current.showWelcome).toBe(false)

      consoleError.mockRestore()
    })

    it('handles getDeviceId error', async () => {
      window.location.pathname = '/home'

      const consoleError = jest.spyOn(console, 'error').mockImplementation()
      const testError = new Error('Failed to get device ID')

      mockGetDeviceId.mockRejectedValue(testError)

      await act(async () => {
        renderHook(() => useDeviceInitialization())
      })

      await waitFor(() => {
        expect(consoleError).toHaveBeenCalledWith(
          'Failed to initialize device:',
          testError
        )
      })

      consoleError.mockRestore()
    })

    it('handles getDeviceInfo error', async () => {
      window.location.pathname = '/home'

      const consoleError = jest.spyOn(console, 'error').mockImplementation()

      mockGetDeviceInfo.mockImplementation(() => {
        throw new Error('Failed to get device info')
      })

      await act(async () => {
        renderHook(() => useDeviceInitialization())
      })

      await waitFor(() => {
        expect(consoleError).toHaveBeenCalled()
      })

      consoleError.mockRestore()
    })
  })

  describe('UseMutation Hook', () => {
    it('calls useMutation with correct mutation', () => {
      window.location.pathname = '/home'

      renderHook(() => useDeviceInitialization())

      expect(mockUseMutation).toHaveBeenCalledWith(
        'MOCK_REGISTER_OR_UPDATE_DEVICE_MUTATION'
      )
    })

    it('uses the mutation function returned by useMutation', async () => {
      window.location.pathname = '/home'

      const customMutationFn = jest.fn().mockResolvedValue({
        data: { registerOrUpdateDevice: { hasSeenWelcome: true } },
      })

      mockUseMutation.mockReturnValue([customMutationFn, { loading: false }])

      await act(async () => {
        renderHook(() => useDeviceInitialization())
      })

      await waitFor(() => {
        expect(customMutationFn).toHaveBeenCalled()
      })
    })
  })

  describe('setShowWelcome Function', () => {
    it('provides setShowWelcome function that can be called', async () => {
      window.location.pathname = '/home'

      mockRegisterOrUpdateDevice.mockResolvedValue({
        data: {
          registerOrUpdateDevice: {
            hasSeenWelcome: false,
          },
        },
      })

      let result
      await act(async () => {
        const hook = renderHook(() => useDeviceInitialization())
        result = hook.result
      })

      await waitFor(() => {
        expect(result.current.showWelcome).toBe(true)
      })

      act(() => {
        result.current.setShowWelcome(false)
      })

      expect(result.current.showWelcome).toBe(false)
    })
  })

  describe('Effect Dependencies', () => {
    it('runs effect only once on mount', async () => {
      window.location.pathname = '/home'

      // Set hasSeenWelcome to true to avoid state update warning
      mockRegisterOrUpdateDevice.mockResolvedValue({
        data: {
          registerOrUpdateDevice: {
            hasSeenWelcome: true,
          },
        },
      })

      let hookResult
      await act(async () => {
        const { rerender, result } = renderHook(() => useDeviceInitialization())
        hookResult = { rerender, result }
      })

      await waitFor(() => {
        expect(mockRegisterOrUpdateDevice).toHaveBeenCalledTimes(1)
      })

      hookResult.rerender()
      hookResult.rerender()

      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 50))
      })

      // Should still only be called once
      expect(mockRegisterOrUpdateDevice).toHaveBeenCalledTimes(1)
    })
  })

  describe('Window Object', () => {
    it('handles empty pathname gracefully', () => {
      window.location.pathname = ''

      const { result } = renderHook(() => useDeviceInitialization())

      expect(result.current.isBlockedPage).toBe(false)
    })

    it('handles pathname with special characters', () => {
      window.location.pathname = '/some-other-page?query=test'

      const { result } = renderHook(() => useDeviceInitialization())

      expect(result.current.isBlockedPage).toBe(false)
    })

    it('checkIsBlockedPage handles SSR environment (line 42 branch coverage)', () => {
      // This test covers the `typeof window !== 'undefined'` false branch (line 42)
      // By testing the exported function directly, we can simulate SSR without breaking React

      // Temporarily remove window to simulate SSR
      const originalWindow = global.window
      delete global.window

      try {
        // Test SSR branch - when window is undefined, should return empty string '' as path
        // Empty path '' doesn't match any blocked pages, so should return false
        expect(checkIsBlockedPage()).toBe(false)

        // Also test with explicit pathname parameter (bypasses window check)
        expect(checkIsBlockedPage('/home')).toBe(false)
        expect(checkIsBlockedPage('/privacy-policy')).toBe(true)
        expect(checkIsBlockedPage('/game/123')).toBe(true)
        expect(checkIsBlockedPage('/in-game/abc')).toBe(true)
      } finally {
        // Restore window
        global.window = originalWindow
      }
    })
  })
})
