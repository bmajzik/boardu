import React from 'react'

import { render, screen, fireEvent } from '@testing-library/react'
import '@testing-library/jest-dom'

// ---- Mock i18n ----
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key) => {
      const translations = {
        pageNotFound: 'Page Not Found',
        pageNotFoundDescription:
          'The page you are looking for does not exist or has been moved.',
        backToHome: 'Back to Home',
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

// ---- Mock Redwood router ----
jest.mock('@redwoodjs/router', () => {
  const mockNav = jest.fn()
  const mockRts = {
    home: jest.fn(() => '/'),
  }
  // Store references for test assertions
  global.mockNavigate = mockNav
  global.mockRoutes = mockRts
  return {
    navigate: mockNav,
    routes: mockRts,
  }
})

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
import NotFoundPage from './NotFoundPage'

// --------------------------------- TESTS ---------------------------------
describe('NotFoundPage - @testing-library/react', () => {
  beforeEach(() => {
    global.mockNavigate.mockClear()
    global.mockRoutes.home.mockClear()
    mockLastDialogProps = undefined
  })

  // ========== 1. SNAPSHOT TESTS ==========
  describe('Snapshots', () => {
    it('snapshot: base render', () => {
      const { container } = render(<NotFoundPage />)
      expect(container.firstChild).toMatchSnapshot('not-found-page-initial')
    })
  })

  // ========== 2. RENDER & BEHAVIOR TESTS ==========
  describe('Render & behavior', () => {
    it('Dialog is rendered and open', () => {
      render(<NotFoundPage />)

      const dialog = screen.getByTestId('dialog')
      expect(dialog).toBeInTheDocument()
      expect(dialog).toHaveAttribute('data-open', 'true')
    })

    it('Dialog has correct accessibility attributes', () => {
      render(<NotFoundPage />)

      const dialog = screen.getByTestId('dialog')
      expect(dialog).toHaveAttribute(
        'data-labelled-by',
        'not-found-dialog-title'
      )
      expect(dialog).toHaveAttribute(
        'data-described-by',
        'not-found-dialog-desc'
      )
    })

    it('Dialog is configured to not close on backdrop click or escape key', () => {
      render(<NotFoundPage />)

      expect(mockLastDialogProps.closeOnBackdropClick).toBe(false)
      expect(mockLastDialogProps.disableEscapeKeyDown).toBe(true)
    })

    it('404 heading is rendered with correct id', () => {
      render(<NotFoundPage />)

      const heading = screen.getByText('404')
      expect(heading).toBeInTheDocument()
      expect(heading).toHaveAttribute('id', 'not-found-dialog-title')
      expect(heading).toHaveAttribute('data-variant', 'h1')
    })

    it('Page Not Found text is rendered', () => {
      render(<NotFoundPage />)

      const pageNotFoundText = screen.getByText('Page Not Found')
      expect(pageNotFoundText).toBeInTheDocument()
      expect(pageNotFoundText).toHaveAttribute('data-variant', 'h3')
    })

    it('Description text is rendered with correct id', () => {
      render(<NotFoundPage />)

      const description = screen.getByText(
        'The page you are looking for does not exist or has been moved.'
      )
      expect(description).toBeInTheDocument()
      expect(description).toHaveAttribute('id', 'not-found-dialog-desc')
      expect(description).toHaveAttribute('data-variant', 'body1')
    })

    it('Back to Home button is rendered', () => {
      render(<NotFoundPage />)

      const button = screen.getByRole('button', { name: 'Back to Home' })
      expect(button).toBeInTheDocument()
    })

    it('clicking Back to Home button navigates to home route', () => {
      render(<NotFoundPage />)

      const button = screen.getByRole('button', { name: 'Back to Home' })
      fireEvent.click(button)

      expect(global.mockRoutes.home).toHaveBeenCalledTimes(1)
      expect(global.mockNavigate).toHaveBeenCalledTimes(1)
      expect(global.mockNavigate).toHaveBeenCalledWith('/')
    })
  })

  // ========== 3. EDGE CASES & QUALITY CHECKS ==========
  describe('Edge cases & quality checks', () => {
    it('clicking button multiple times calls navigate multiple times', () => {
      render(<NotFoundPage />)

      const button = screen.getByRole('button', { name: 'Back to Home' })

      fireEvent.click(button)
      fireEvent.click(button)
      fireEvent.click(button)

      expect(global.mockNavigate).toHaveBeenCalledTimes(3)
    })

    it('unmount does not throw', () => {
      const { unmount } = render(<NotFoundPage />)

      expect(() => {
        unmount()
      }).not.toThrow()
    })

    it('re-mounting after unmount works correctly', () => {
      const { unmount } = render(<NotFoundPage />)
      unmount()

      render(<NotFoundPage />)

      expect(screen.getByTestId('dialog')).toBeInTheDocument()
      expect(screen.getByText('404')).toBeInTheDocument()
    })

    it('multiple NotFoundPage instances render independently', () => {
      render(
        <div>
          <NotFoundPage />
          <NotFoundPage />
        </div>
      )

      const dialogs = screen.getAllByTestId('dialog')
      expect(dialogs).toHaveLength(2)

      const headings = screen.getAllByText('404')
      expect(headings).toHaveLength(2)
    })
  })

  // ========== 4. TRANSLATION TESTS ==========
  describe('Translation keys', () => {
    it('uses correct translation keys for all text content', () => {
      const { rerender } = render(<NotFoundPage />)

      // Verify the mock translation function receives correct keys
      expect(screen.getByText('Page Not Found')).toBeInTheDocument()
      expect(
        screen.getByText(
          'The page you are looking for does not exist or has been moved.'
        )
      ).toBeInTheDocument()
      expect(screen.getByText('Back to Home')).toBeInTheDocument()

      rerender(<NotFoundPage />)

      // After rerender, translations should still be correct
      expect(screen.getByText('Page Not Found')).toBeInTheDocument()
    })
  })
})
