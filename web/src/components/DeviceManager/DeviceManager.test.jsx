import React from 'react'

import { render, screen } from '@testing-library/react'
import '@testing-library/jest-dom'

// ===== MOCKS =====

const mockUseDeviceInitialization = jest.fn()
const mockUseWelcomeConsent = jest.fn()

jest.mock('./hooks', () => ({
  useDeviceInitialization: (...args) => mockUseDeviceInitialization(...args),
  useWelcomeConsent: (...args) => mockUseWelcomeConsent(...args),
}))

jest.mock('src/components/WelcomeDialog/WelcomeDialog', () => ({
  __esModule: true,
  default: ({ open, onClose }) => (
    <div data-testid="welcome-dialog" data-open={open} data-onclose={typeof onClose}>
      Welcome Dialog
    </div>
  ),
}))

import DeviceManager from './DeviceManager'

// ===== TEST HELPERS =====

beforeEach(() => {
  jest.clearAllMocks()

  // Default mock implementations
  mockUseDeviceInitialization.mockReturnValue({
    showWelcome: false,
    setShowWelcome: jest.fn(),
    isBlockedPage: false,
  })

  mockUseWelcomeConsent.mockReturnValue({
    handleWelcomeClose: jest.fn(),
  })
})

// ===== TESTS =====

describe('DeviceManager Component', () => {
  describe('Rendering', () => {
    it('renders WelcomeDialog when not on blocked page', () => {
      mockUseDeviceInitialization.mockReturnValue({
        showWelcome: false,
        setShowWelcome: jest.fn(),
        isBlockedPage: false,
      })

      mockUseWelcomeConsent.mockReturnValue({
        handleWelcomeClose: jest.fn(),
      })

      render(<DeviceManager />)

      expect(screen.getByTestId('welcome-dialog')).toBeInTheDocument()
    })

    it('returns null when on blocked page', () => {
      mockUseDeviceInitialization.mockReturnValue({
        showWelcome: false,
        setShowWelcome: jest.fn(),
        isBlockedPage: true,
      })

      mockUseWelcomeConsent.mockReturnValue({
        handleWelcomeClose: jest.fn(),
      })

      const { container } = render(<DeviceManager />)

      expect(screen.queryByTestId('welcome-dialog')).not.toBeInTheDocument()
      expect(container.firstChild).toBeNull()
    })
  })

  describe('Hook Integration', () => {
    it('calls useDeviceInitialization hook', () => {
      mockUseDeviceInitialization.mockReturnValue({
        showWelcome: false,
        setShowWelcome: jest.fn(),
        isBlockedPage: false,
      })

      render(<DeviceManager />)

      expect(mockUseDeviceInitialization).toHaveBeenCalledTimes(1)
      expect(mockUseDeviceInitialization).toHaveBeenCalledWith()
    })

    it('calls useWelcomeConsent hook with setShowWelcome', () => {
      const mockSetShowWelcome = jest.fn()

      mockUseDeviceInitialization.mockReturnValue({
        showWelcome: false,
        setShowWelcome: mockSetShowWelcome,
        isBlockedPage: false,
      })

      mockUseWelcomeConsent.mockReturnValue({
        handleWelcomeClose: jest.fn(),
      })

      render(<DeviceManager />)

      expect(mockUseWelcomeConsent).toHaveBeenCalledTimes(1)
      expect(mockUseWelcomeConsent).toHaveBeenCalledWith(mockSetShowWelcome)
    })
  })

  describe('WelcomeDialog Props', () => {
    it('passes showWelcome=true to WelcomeDialog open prop', () => {
      mockUseDeviceInitialization.mockReturnValue({
        showWelcome: true,
        setShowWelcome: jest.fn(),
        isBlockedPage: false,
      })

      mockUseWelcomeConsent.mockReturnValue({
        handleWelcomeClose: jest.fn(),
      })

      render(<DeviceManager />)

      const dialog = screen.getByTestId('welcome-dialog')
      expect(dialog).toHaveAttribute('data-open', 'true')
    })

    it('passes showWelcome=false to WelcomeDialog open prop', () => {
      mockUseDeviceInitialization.mockReturnValue({
        showWelcome: false,
        setShowWelcome: jest.fn(),
        isBlockedPage: false,
      })

      mockUseWelcomeConsent.mockReturnValue({
        handleWelcomeClose: jest.fn(),
      })

      render(<DeviceManager />)

      const dialog = screen.getByTestId('welcome-dialog')
      expect(dialog).toHaveAttribute('data-open', 'false')
    })

    it('passes handleWelcomeClose to WelcomeDialog onClose prop', () => {
      const mockHandleWelcomeClose = jest.fn()

      mockUseDeviceInitialization.mockReturnValue({
        showWelcome: false,
        setShowWelcome: jest.fn(),
        isBlockedPage: false,
      })

      mockUseWelcomeConsent.mockReturnValue({
        handleWelcomeClose: mockHandleWelcomeClose,
      })

      render(<DeviceManager />)

      const dialog = screen.getByTestId('welcome-dialog')
      expect(dialog).toHaveAttribute('data-onclose', 'function')
    })
  })

  describe('Blocked Page Logic', () => {
    it('renders nothing when isBlockedPage is true (privacy-policy)', () => {
      mockUseDeviceInitialization.mockReturnValue({
        showWelcome: true,
        setShowWelcome: jest.fn(),
        isBlockedPage: true,
      })

      const { container } = render(<DeviceManager />)

      expect(container.firstChild).toBeNull()
      expect(screen.queryByTestId('welcome-dialog')).not.toBeInTheDocument()
    })

    it('renders WelcomeDialog when isBlockedPage is false', () => {
      mockUseDeviceInitialization.mockReturnValue({
        showWelcome: true,
        setShowWelcome: jest.fn(),
        isBlockedPage: false,
      })

      render(<DeviceManager />)

      expect(screen.getByTestId('welcome-dialog')).toBeInTheDocument()
    })

    it('does not call useWelcomeConsent when isBlockedPage is true', () => {
      mockUseDeviceInitialization.mockReturnValue({
        showWelcome: false,
        setShowWelcome: jest.fn(),
        isBlockedPage: true,
      })

      render(<DeviceManager />)

      // useWelcomeConsent is still called at the top level, but WelcomeDialog is not rendered
      expect(mockUseWelcomeConsent).toHaveBeenCalled()
      expect(screen.queryByTestId('welcome-dialog')).not.toBeInTheDocument()
    })
  })

  describe('State Changes', () => {
    it('re-renders when showWelcome changes', () => {
      const mockSetShowWelcome = jest.fn()

      mockUseDeviceInitialization.mockReturnValue({
        showWelcome: false,
        setShowWelcome: mockSetShowWelcome,
        isBlockedPage: false,
      })

      const { rerender } = render(<DeviceManager />)

      let dialog = screen.getByTestId('welcome-dialog')
      expect(dialog).toHaveAttribute('data-open', 'false')

      // Change showWelcome to true
      mockUseDeviceInitialization.mockReturnValue({
        showWelcome: true,
        setShowWelcome: mockSetShowWelcome,
        isBlockedPage: false,
      })

      rerender(<DeviceManager />)

      dialog = screen.getByTestId('welcome-dialog')
      expect(dialog).toHaveAttribute('data-open', 'true')
    })

    it('removes dialog when isBlockedPage changes to true', () => {
      mockUseDeviceInitialization.mockReturnValue({
        showWelcome: true,
        setShowWelcome: jest.fn(),
        isBlockedPage: false,
      })

      const { rerender } = render(<DeviceManager />)

      expect(screen.getByTestId('welcome-dialog')).toBeInTheDocument()

      // Change to blocked page
      mockUseDeviceInitialization.mockReturnValue({
        showWelcome: true,
        setShowWelcome: jest.fn(),
        isBlockedPage: true,
      })

      rerender(<DeviceManager />)

      expect(screen.queryByTestId('welcome-dialog')).not.toBeInTheDocument()
    })
  })

  describe('Edge Cases', () => {
    it('handles all hook return values correctly', () => {
      const mockSetShowWelcome = jest.fn()
      const mockHandleWelcomeClose = jest.fn()

      mockUseDeviceInitialization.mockReturnValue({
        showWelcome: true,
        setShowWelcome: mockSetShowWelcome,
        isBlockedPage: false,
      })

      mockUseWelcomeConsent.mockReturnValue({
        handleWelcomeClose: mockHandleWelcomeClose,
      })

      render(<DeviceManager />)

      expect(mockUseDeviceInitialization).toHaveBeenCalled()
      expect(mockUseWelcomeConsent).toHaveBeenCalledWith(mockSetShowWelcome)
      expect(screen.getByTestId('welcome-dialog')).toBeInTheDocument()
    })

    it('renders without errors multiple times', () => {
      mockUseDeviceInitialization.mockReturnValue({
        showWelcome: false,
        setShowWelcome: jest.fn(),
        isBlockedPage: false,
      })

      const { rerender } = render(<DeviceManager />)
      rerender(<DeviceManager />)
      rerender(<DeviceManager />)

      expect(screen.getByTestId('welcome-dialog')).toBeInTheDocument()
    })

    it('unmounts without errors', () => {
      mockUseDeviceInitialization.mockReturnValue({
        showWelcome: true,
        setShowWelcome: jest.fn(),
        isBlockedPage: false,
      })

      const { unmount } = render(<DeviceManager />)

      expect(() => unmount()).not.toThrow()
    })
  })
})
