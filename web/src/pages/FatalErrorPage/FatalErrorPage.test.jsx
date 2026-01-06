import React from 'react'

import { render, screen, fireEvent } from '@testing-library/react'
import '@testing-library/jest-dom'

// ---- Mock i18n ----
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key) => {
      const translations = {
        somethingWentWrong: 'Something went wrong',
        fatalErrorDescription:
          'An unexpected error occurred. Please try reloading the page.',
        reloadPage: 'Reload Page',
      }
      return translations[key] || `T:${key}`
    },
  }),
}))

// ---- Mock MUI components ----
jest.mock('@mui/material', () => {
  const React = require('react')

  const MockBox = React.forwardRef(function MockBox(
    { children, sx, ...props },
    ref
  ) {
    return React.createElement(
      'div',
      {
        'data-testid': 'mui-box',
        'data-sx': JSON.stringify(sx || {}),
        ref,
        ...props,
      },
      children
    )
  })

  const MockTypography = React.forwardRef(function MockTypography(
    { children, variant, id, sx, ...props },
    ref
  ) {
    return React.createElement(
      'p',
      {
        'data-testid': 'mui-typography',
        'data-variant': variant,
        id,
        'data-sx': JSON.stringify(sx || {}),
        ref,
        ...props,
      },
      children
    )
  })

  return {
    Box: MockBox,
    Typography: MockTypography,
  }
})

// ---- Mock MUI icons ----
jest.mock('@mui/icons-material/ErrorOutline', () => {
  const React = require('react')
  return {
    __esModule: true,
    default: function MockErrorOutlineIcon(props) {
      return React.createElement('span', {
        'data-testid': 'error-outline-icon',
        'data-sx': JSON.stringify(props.sx || {}),
      })
    },
  }
})

// ---- Mock Redwood DevFatalErrorPage ----
jest.mock('@redwoodjs/web/dist/components/DevFatalErrorPage', () => ({
  DevFatalErrorPage: null, // Simulate production environment
}))

// ---- Mock Dialog component ----
let mockLastDialogProps

jest.mock('src/components/Dialog/Dialog', () => {
  const React = require('react')
  return {
    __esModule: true,
    default: function MockDialog(props) {
      mockLastDialogProps = props
      const { open, onClose, labelledBy, describedBy, children } = props
      return React.createElement(
        'div',
        {
          'data-testid': 'dialog',
          'data-open': String(open),
          'data-labelled-by': labelledBy,
          'data-described-by': describedBy,
          onClick: onClose,
        },
        children
      )
    },
  }
})

// ---- Mock UI Button ----
jest.mock('src/ui/Button/Button', () => {
  const React = require('react')
  return {
    __esModule: true,
    default: function MockButton({ children, onClick, ...props }) {
      return React.createElement(
        'button',
        {
          'data-testid': 'ui-button',
          onClick,
          ...props,
        },
        children
      )
    },
  }
})

// ---- Component under test ----
import FatalErrorPage from './FatalErrorPage'

// --------------------------------- TESTS ---------------------------------
describe('FatalErrorPage - @testing-library/react', () => {
  let originalLocation

  beforeEach(() => {
    mockLastDialogProps = undefined

    // Mock window.location.reload
    originalLocation = window.location
    delete window.location
    window.location = { reload: jest.fn() }
  })

  afterEach(() => {
    window.location = originalLocation
  })

  // ========== 1. SNAPSHOT TESTS ==========
  describe('Snapshots', () => {
    it('snapshot: base render', () => {
      const { container } = render(<FatalErrorPage />)
      expect(container.firstChild).toMatchSnapshot('fatal-error-page-initial')
    })
  })

  // ========== 2. RENDER & BEHAVIOR TESTS ==========
  describe('Render & behavior', () => {
    it('Dialog is rendered and open', () => {
      render(<FatalErrorPage />)

      const dialog = screen.getByTestId('dialog')
      expect(dialog).toBeInTheDocument()
      expect(dialog).toHaveAttribute('data-open', 'true')
    })

    it('Dialog has correct accessibility attributes', () => {
      render(<FatalErrorPage />)

      const dialog = screen.getByTestId('dialog')
      expect(dialog).toHaveAttribute(
        'data-labelled-by',
        'fatal-error-dialog-title'
      )
      expect(dialog).toHaveAttribute(
        'data-described-by',
        'fatal-error-dialog-desc'
      )
    })

    it('Dialog is configured to not close on backdrop click or escape key', () => {
      render(<FatalErrorPage />)

      expect(mockLastDialogProps.closeOnBackdropClick).toBe(false)
      expect(mockLastDialogProps.disableEscapeKeyDown).toBe(true)
    })

    it('ErrorOutlineIcon is rendered', () => {
      render(<FatalErrorPage />)

      const icon = screen.getByTestId('error-outline-icon')
      expect(icon).toBeInTheDocument()
    })

    it('Something went wrong heading is rendered with correct id', () => {
      render(<FatalErrorPage />)

      const heading = screen.getByText('Something went wrong')
      expect(heading).toBeInTheDocument()
      expect(heading).toHaveAttribute('id', 'fatal-error-dialog-title')
      expect(heading).toHaveAttribute('data-variant', 'h2')
    })

    it('Description text is rendered with correct id', () => {
      render(<FatalErrorPage />)

      const description = screen.getByText(
        'An unexpected error occurred. Please try reloading the page.'
      )
      expect(description).toBeInTheDocument()
      expect(description).toHaveAttribute('id', 'fatal-error-dialog-desc')
      expect(description).toHaveAttribute('data-variant', 'body1')
    })

    it('Reload Page button is rendered', () => {
      render(<FatalErrorPage />)

      const button = screen.getByRole('button', { name: 'Reload Page' })
      expect(button).toBeInTheDocument()
    })

    it('clicking Reload Page button calls window.location.reload', () => {
      render(<FatalErrorPage />)

      const button = screen.getByRole('button', { name: 'Reload Page' })
      fireEvent.click(button)

      expect(window.location.reload).toHaveBeenCalledTimes(1)
    })
  })

  // ========== 3. EDGE CASES & QUALITY CHECKS ==========
  describe('Edge cases & quality checks', () => {
    it('clicking button multiple times calls reload multiple times', () => {
      render(<FatalErrorPage />)

      const button = screen.getByRole('button', { name: 'Reload Page' })

      fireEvent.click(button)
      fireEvent.click(button)
      fireEvent.click(button)

      expect(window.location.reload).toHaveBeenCalledTimes(3)
    })

    it('unmount does not throw', () => {
      const { unmount } = render(<FatalErrorPage />)

      expect(() => {
        unmount()
      }).not.toThrow()
    })

    it('re-mounting after unmount works correctly', () => {
      const { unmount } = render(<FatalErrorPage />)
      unmount()

      render(<FatalErrorPage />)

      expect(screen.getByTestId('dialog')).toBeInTheDocument()
      expect(screen.getByText('Something went wrong')).toBeInTheDocument()
    })

    it('multiple FatalErrorPage instances render independently', () => {
      render(
        <div>
          <FatalErrorPage />
          <FatalErrorPage />
        </div>
      )

      const dialogs = screen.getAllByTestId('dialog')
      expect(dialogs).toHaveLength(2)

      const headings = screen.getAllByText('Something went wrong')
      expect(headings).toHaveLength(2)
    })

    it('component does not crash if window.location.reload is unavailable', () => {
      // Simulate environment without reload
      delete window.location.reload

      render(<FatalErrorPage />)

      const button = screen.getByRole('button', { name: 'Reload Page' })

      // Should not throw even if reload is undefined
      expect(() => {
        fireEvent.click(button)
      }).not.toThrow()

      // Restore
      window.location.reload = jest.fn()
    })
  })

  // ========== 4. TRANSLATION TESTS ==========
  describe('Translation keys', () => {
    it('uses correct translation keys for all text content', () => {
      const { rerender } = render(<FatalErrorPage />)

      // Verify the mock translation function receives correct keys
      expect(screen.getByText('Something went wrong')).toBeInTheDocument()
      expect(
        screen.getByText(
          'An unexpected error occurred. Please try reloading the page.'
        )
      ).toBeInTheDocument()
      expect(screen.getByText('Reload Page')).toBeInTheDocument()

      rerender(<FatalErrorPage />)

      // After rerender, translations should still be correct
      expect(screen.getByText('Something went wrong')).toBeInTheDocument()
    })
  })

  // ========== 5. DEVFATALERRORPAGE FALLBACK TESTS ==========
  describe('DevFatalErrorPage fallback behavior', () => {
    it('FatalErrorPageComponent is used when DevFatalErrorPage is null', () => {
      // This is already the case in our mock, but let's verify
      render(<FatalErrorPage />)

      // Our component should render
      expect(screen.getByTestId('dialog')).toBeInTheDocument()
      expect(screen.getByText('Something went wrong')).toBeInTheDocument()
    })
  })
})
