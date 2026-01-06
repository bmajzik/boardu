import { renderHook, act, waitFor } from '@testing-library/react'
import '@testing-library/jest-dom'

// ===== MOCKS =====

const mockMarkWelcomeAsSeenWithConsent = jest.fn()
const mockUseMutation = jest.fn()

jest.mock('@redwoodjs/web', () => ({
  useMutation: (...args) => mockUseMutation(...args),
}))

const mockGetDeviceId = jest.fn()

jest.mock('src/utils/deviceId/deviceId', () => ({
  getDeviceId: (...args) => mockGetDeviceId(...args),
}))

jest.mock('src/graphql/mutations', () => ({
  MARK_WELCOME_AS_SEEN_WITH_CONSENT_MUTATION: 'MOCK_MARK_WELCOME_AS_SEEN_WITH_CONSENT_MUTATION',
}))

import { useWelcomeConsent } from './useWelcomeConsent'

// ===== TEST HELPERS =====

beforeEach(() => {
  jest.clearAllMocks()

  // Default mock implementations
  mockUseMutation.mockReturnValue([mockMarkWelcomeAsSeenWithConsent, { loading: false }])
  mockGetDeviceId.mockResolvedValue('test-device-id')
  mockMarkWelcomeAsSeenWithConsent.mockResolvedValue({
    data: {
      markWelcomeAsSeenWithConsent: {
        success: true,
      },
    },
  })
})

// ===== TESTS =====

describe('useWelcomeConsent Hook', () => {
  describe('Initial State', () => {
    it('returns handleWelcomeClose function', () => {
      const mockSetShowWelcome = jest.fn()

      const { result } = renderHook(() => useWelcomeConsent(mockSetShowWelcome))

      expect(typeof result.current.handleWelcomeClose).toBe('function')
    })

    it('accepts setShowWelcome callback parameter', () => {
      const mockSetShowWelcome = jest.fn()

      renderHook(() => useWelcomeConsent(mockSetShowWelcome))

      expect(mockUseMutation).toHaveBeenCalled()
    })
  })

  describe('UseMutation Hook', () => {
    it('calls useMutation with correct mutation', () => {
      const mockSetShowWelcome = jest.fn()

      renderHook(() => useWelcomeConsent(mockSetShowWelcome))

      expect(mockUseMutation).toHaveBeenCalledWith('MOCK_MARK_WELCOME_AS_SEEN_WITH_CONSENT_MUTATION')
    })

    it('uses the mutation function returned by useMutation', async () => {
      const mockSetShowWelcome = jest.fn()
      const customMutationFn = jest.fn().mockResolvedValue({
        data: { markWelcomeAsSeenWithConsent: { success: true } },
      })

      mockUseMutation.mockReturnValue([customMutationFn, { loading: false }])

      const { result } = renderHook(() => useWelcomeConsent(mockSetShowWelcome))

      await act(async () => {
        await result.current.handleWelcomeClose(true)
      })

      expect(customMutationFn).toHaveBeenCalled()
    })
  })

  describe('handleWelcomeClose - Consent Given True', () => {
    it('calls mutation with consentGiven=true when passed true', async () => {
      const mockSetShowWelcome = jest.fn()

      const { result } = renderHook(() => useWelcomeConsent(mockSetShowWelcome))

      await act(async () => {
        await result.current.handleWelcomeClose(true)
      })

      expect(mockGetDeviceId).toHaveBeenCalledTimes(1)
      expect(mockMarkWelcomeAsSeenWithConsent).toHaveBeenCalledWith({
        variables: {
          deviceId: 'test-device-id',
          consentGiven: true,
        },
      })
    })

    it('closes welcome dialog after successful mutation', async () => {
      const mockSetShowWelcome = jest.fn()

      const { result } = renderHook(() => useWelcomeConsent(mockSetShowWelcome))

      await act(async () => {
        await result.current.handleWelcomeClose(true)
      })

      expect(mockSetShowWelcome).toHaveBeenCalledWith(false)
    })
  })

  describe('handleWelcomeClose - Consent Given False', () => {
    it('calls mutation with consentGiven=false when passed false', async () => {
      const mockSetShowWelcome = jest.fn()

      const { result } = renderHook(() => useWelcomeConsent(mockSetShowWelcome))

      await act(async () => {
        await result.current.handleWelcomeClose(false)
      })

      expect(mockMarkWelcomeAsSeenWithConsent).toHaveBeenCalledWith({
        variables: {
          deviceId: 'test-device-id',
          consentGiven: false,
        },
      })
    })

    it('closes welcome dialog after mutation with false consent', async () => {
      const mockSetShowWelcome = jest.fn()

      const { result } = renderHook(() => useWelcomeConsent(mockSetShowWelcome))

      await act(async () => {
        await result.current.handleWelcomeClose(false)
      })

      expect(mockSetShowWelcome).toHaveBeenCalledWith(false)
    })
  })

  describe('handleWelcomeClose - No Argument', () => {
    it('calls mutation with consentGiven=false when no argument passed', async () => {
      const mockSetShowWelcome = jest.fn()

      const { result } = renderHook(() => useWelcomeConsent(mockSetShowWelcome))

      await act(async () => {
        await result.current.handleWelcomeClose()
      })

      expect(mockMarkWelcomeAsSeenWithConsent).toHaveBeenCalledWith({
        variables: {
          deviceId: 'test-device-id',
          consentGiven: false,
        },
      })
    })

    it('calls mutation with consentGiven=false when undefined passed', async () => {
      const mockSetShowWelcome = jest.fn()

      const { result } = renderHook(() => useWelcomeConsent(mockSetShowWelcome))

      await act(async () => {
        await result.current.handleWelcomeClose(undefined)
      })

      expect(mockMarkWelcomeAsSeenWithConsent).toHaveBeenCalledWith({
        variables: {
          deviceId: 'test-device-id',
          consentGiven: false,
        },
      })
    })

    it('calls mutation with consentGiven=false when null passed', async () => {
      const mockSetShowWelcome = jest.fn()

      const { result } = renderHook(() => useWelcomeConsent(mockSetShowWelcome))

      await act(async () => {
        await result.current.handleWelcomeClose(null)
      })

      expect(mockMarkWelcomeAsSeenWithConsent).toHaveBeenCalledWith({
        variables: {
          deviceId: 'test-device-id',
          consentGiven: false,
        },
      })
    })

    it('calls mutation with consentGiven=false when 0 passed', async () => {
      const mockSetShowWelcome = jest.fn()

      const { result } = renderHook(() => useWelcomeConsent(mockSetShowWelcome))

      await act(async () => {
        await result.current.handleWelcomeClose(0)
      })

      expect(mockMarkWelcomeAsSeenWithConsent).toHaveBeenCalledWith({
        variables: {
          deviceId: 'test-device-id',
          consentGiven: false,
        },
      })
    })

    it('calls mutation with consentGiven=false when empty string passed', async () => {
      const mockSetShowWelcome = jest.fn()

      const { result } = renderHook(() => useWelcomeConsent(mockSetShowWelcome))

      await act(async () => {
        await result.current.handleWelcomeClose('')
      })

      expect(mockMarkWelcomeAsSeenWithConsent).toHaveBeenCalledWith({
        variables: {
          deviceId: 'test-device-id',
          consentGiven: false,
        },
      })
    })
  })

  describe('Device ID Retrieval', () => {
    it('gets device ID before calling mutation', async () => {
      const mockSetShowWelcome = jest.fn()
      mockGetDeviceId.mockResolvedValue('custom-device-123')

      const { result } = renderHook(() => useWelcomeConsent(mockSetShowWelcome))

      await act(async () => {
        await result.current.handleWelcomeClose(true)
      })

      expect(mockGetDeviceId).toHaveBeenCalledTimes(1)
      expect(mockMarkWelcomeAsSeenWithConsent).toHaveBeenCalledWith({
        variables: {
          deviceId: 'custom-device-123',
          consentGiven: true,
        },
      })
    })
  })

  describe('Error Handling', () => {
    it('logs error to console when mutation fails', async () => {
      const mockSetShowWelcome = jest.fn()
      const consoleError = jest.spyOn(console, 'error').mockImplementation()
      const testError = new Error('Mutation failed')

      mockMarkWelcomeAsSeenWithConsent.mockRejectedValue(testError)

      const { result } = renderHook(() => useWelcomeConsent(mockSetShowWelcome))

      await act(async () => {
        await result.current.handleWelcomeClose(true)
      })

      expect(consoleError).toHaveBeenCalledWith('Failed to mark welcome as seen:', testError)

      consoleError.mockRestore()
    })

    it('still closes welcome dialog when mutation fails', async () => {
      const mockSetShowWelcome = jest.fn()
      const consoleError = jest.spyOn(console, 'error').mockImplementation()

      mockMarkWelcomeAsSeenWithConsent.mockRejectedValue(new Error('Mutation failed'))

      const { result } = renderHook(() => useWelcomeConsent(mockSetShowWelcome))

      await act(async () => {
        await result.current.handleWelcomeClose(true)
      })

      expect(mockSetShowWelcome).toHaveBeenCalledWith(false)

      consoleError.mockRestore()
    })

    it('logs error and closes dialog when getDeviceId fails', async () => {
      const mockSetShowWelcome = jest.fn()
      const consoleError = jest.spyOn(console, 'error').mockImplementation()
      const testError = new Error('Failed to get device ID')

      mockGetDeviceId.mockRejectedValue(testError)

      const { result } = renderHook(() => useWelcomeConsent(mockSetShowWelcome))

      await act(async () => {
        await result.current.handleWelcomeClose(true)
      })

      expect(consoleError).toHaveBeenCalledWith('Failed to mark welcome as seen:', testError)
      expect(mockSetShowWelcome).toHaveBeenCalledWith(false)

      consoleError.mockRestore()
    })

    it('closes dialog even when mutation rejects with network error', async () => {
      const mockSetShowWelcome = jest.fn()
      const consoleError = jest.spyOn(console, 'error').mockImplementation()

      mockMarkWelcomeAsSeenWithConsent.mockRejectedValue(new Error('Network error'))

      const { result } = renderHook(() => useWelcomeConsent(mockSetShowWelcome))

      await act(async () => {
        await result.current.handleWelcomeClose(false)
      })

      expect(mockSetShowWelcome).toHaveBeenCalledWith(false)
      expect(consoleError).toHaveBeenCalled()

      consoleError.mockRestore()
    })
  })

  describe('SetShowWelcome Always Called', () => {
    it('calls setShowWelcome(false) in all success cases', async () => {
      const mockSetShowWelcome = jest.fn()

      const { result } = renderHook(() => useWelcomeConsent(mockSetShowWelcome))

      // Test with true
      await act(async () => {
        await result.current.handleWelcomeClose(true)
      })
      expect(mockSetShowWelcome).toHaveBeenLastCalledWith(false)

      mockSetShowWelcome.mockClear()

      // Test with false
      await act(async () => {
        await result.current.handleWelcomeClose(false)
      })
      expect(mockSetShowWelcome).toHaveBeenLastCalledWith(false)

      mockSetShowWelcome.mockClear()

      // Test with no argument
      await act(async () => {
        await result.current.handleWelcomeClose()
      })
      expect(mockSetShowWelcome).toHaveBeenLastCalledWith(false)
    })

    it('calls setShowWelcome(false) in all error cases', async () => {
      const mockSetShowWelcome = jest.fn()
      const consoleError = jest.spyOn(console, 'error').mockImplementation()

      mockMarkWelcomeAsSeenWithConsent.mockRejectedValue(new Error('Error 1'))

      const { result } = renderHook(() => useWelcomeConsent(mockSetShowWelcome))

      await act(async () => {
        await result.current.handleWelcomeClose(true)
      })

      expect(mockSetShowWelcome).toHaveBeenCalledWith(false)

      consoleError.mockRestore()
    })
  })

  describe('Multiple Calls', () => {
    it('handles multiple sequential calls correctly', async () => {
      const mockSetShowWelcome = jest.fn()

      const { result } = renderHook(() => useWelcomeConsent(mockSetShowWelcome))

      await act(async () => {
        await result.current.handleWelcomeClose(true)
      })

      expect(mockMarkWelcomeAsSeenWithConsent).toHaveBeenCalledTimes(1)
      expect(mockSetShowWelcome).toHaveBeenCalledTimes(1)

      await act(async () => {
        await result.current.handleWelcomeClose(false)
      })

      expect(mockMarkWelcomeAsSeenWithConsent).toHaveBeenCalledTimes(2)
      expect(mockSetShowWelcome).toHaveBeenCalledTimes(2)
    })

    it('handles concurrent calls correctly', async () => {
      const mockSetShowWelcome = jest.fn()

      const { result } = renderHook(() => useWelcomeConsent(mockSetShowWelcome))

      await act(async () => {
        await Promise.all([
          result.current.handleWelcomeClose(true),
          result.current.handleWelcomeClose(false),
        ])
      })

      expect(mockMarkWelcomeAsSeenWithConsent).toHaveBeenCalledTimes(2)
      expect(mockSetShowWelcome).toHaveBeenCalledTimes(2)
    })
  })

  describe('Consent Value Strict Equality', () => {
    it('uses strict equality check (consentGiven === true)', async () => {
      const mockSetShowWelcome = jest.fn()

      const { result } = renderHook(() => useWelcomeConsent(mockSetShowWelcome))

      // Test with truthy but not strictly true value
      await act(async () => {
        await result.current.handleWelcomeClose('yes')
      })

      expect(mockMarkWelcomeAsSeenWithConsent).toHaveBeenCalledWith({
        variables: {
          deviceId: 'test-device-id',
          consentGiven: false, // 'yes' === true is false
        },
      })
    })

    it('only accepts boolean true as consentGiven=true', async () => {
      const mockSetShowWelcome = jest.fn()

      const { result } = renderHook(() => useWelcomeConsent(mockSetShowWelcome))

      // Test with number 1 (truthy but not true)
      await act(async () => {
        await result.current.handleWelcomeClose(1)
      })

      expect(mockMarkWelcomeAsSeenWithConsent).toHaveBeenCalledWith({
        variables: {
          deviceId: 'test-device-id',
          consentGiven: false,
        },
      })
    })
  })
})
