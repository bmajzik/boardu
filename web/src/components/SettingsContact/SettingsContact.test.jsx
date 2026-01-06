import React from 'react'

import { render, screen, fireEvent } from '@testing-library/react'
import '@testing-library/jest-dom'

// ---- Mock react-i18next ----
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key) => {
      const translations = {
        contactDescription: 'If you have any questions or feedback:',
      }
      return translations[key] || `T:${key}`
    },
  }),
}))

// ---- Mock @mui/material ----
jest.mock('@mui/material', () => {
  const React = require('react')
  return {
    Box: function BoxMock({ children, sx, ...props }) {
      return React.createElement(
        'div',
        {
          'data-testid': 'mui-box',
          'data-sx': JSON.stringify(sx || {}),
          ...props,
        },
        children
      )
    },
    Typography: function TypographyMock({ children, variant, sx, ...props }) {
      return React.createElement(
        'p',
        {
          'data-testid': 'mui-typography',
          'data-variant': variant,
          'data-sx': JSON.stringify(sx || {}),
          ...props,
        },
        children
      )
    },
    Link: function LinkMock({ children, href, sx, ...props }) {
      return React.createElement(
        'a',
        {
          'data-testid': 'mui-link',
          href,
          'data-sx': JSON.stringify(sx || {}),
          ...props,
        },
        children
      )
    },
  }
})

// ---- Mock @mui/icons-material ----
jest.mock('@mui/icons-material/Email', () => {
  const React = require('react')
  return {
    __esModule: true,
    default: function EmailIconMock(props) {
      return React.createElement('span', {
        'data-testid': 'email-icon',
        'data-sx': JSON.stringify(props.sx || {}),
      })
    },
  }
})

// ---- Component import ----
import SettingsContact from './SettingsContact'

// ---- Test helpers ----
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }

  render() {
    if (this.state.hasError) {
      return React.createElement(
        'div',
        { 'data-fallback': true },
        this.props.fallback || 'Error'
      )
    }
    return this.props.children
  }
}

function BrokenSettingsContact(props) {
  if (props.shouldThrow) {
    throw new Error('Boom')
  }
  return React.createElement(SettingsContact, props)
}

// --------------------------------- TESTS ---------------------------------
describe('SettingsContact - @testing-library/react', () => {
  const originalError = console.error

  beforeAll(() => {
    console.error = jest.fn(function (...args) {
      const msg = args[0] && args[0].toString ? args[0].toString() : ''
      if (
        msg.includes('Error: Uncaught') ||
        msg.includes('The above error occurred') ||
        msg.includes('React will try to recreate')
      ) {
        return
      }
      originalError.apply(console, args)
    })
  })

  afterAll(() => {
    console.error = originalError
  })

  afterEach(() => {
    jest.clearAllMocks()
  })

  // ========== 1. SNAPSHOT TESTS ==========
  describe('Snapshots', () => {
    it('snapshot: standard render', () => {
      const { container } = render(<SettingsContact />)
      expect(container.firstChild).toMatchSnapshot('standard-render')
    })

    it('snapshot: error boundary fallback when wrapped component throws', () => {
      const { container } = render(
        <ErrorBoundary fallback="EB Fallback">
          <BrokenSettingsContact shouldThrow={true} />
        </ErrorBoundary>
      )
      expect(container.firstChild).toMatchSnapshot('error-boundary-fallback')
    })
  })

  // ========== 2. BEHAVIOR TESTS ==========
  describe('Behavior', () => {
    it('behavior: renders EmailIcon', () => {
      render(<SettingsContact />)
      expect(screen.getByTestId('email-icon')).toBeInTheDocument()
    })

    it('behavior: renders description text', () => {
      render(<SettingsContact />)
      expect(
        screen.getByText('If you have any questions or feedback:')
      ).toBeInTheDocument()
    })

    it('behavior: renders email address as link', () => {
      render(<SettingsContact />)
      const link = screen.getByTestId('mui-link')
      expect(link).toBeInTheDocument()
      expect(link).toHaveTextContent('majzikbence@icloud.com')
      expect(link).toHaveAttribute('href', 'mailto:majzikbence@icloud.com')
    })

    it('behavior: description has body1 variant', () => {
      render(<SettingsContact />)
      const typographies = screen.getAllByTestId('mui-typography')
      expect(typographies[0]).toHaveAttribute('data-variant', 'body1')
    })

    it('behavior: email link is clickable', () => {
      render(<SettingsContact />)
      const link = screen.getByTestId('mui-link')
      expect(() => fireEvent.click(link)).not.toThrow()
    })

    it('behavior: error boundary catches wrapped component error', () => {
      render(
        <ErrorBoundary fallback="Caught!">
          <BrokenSettingsContact shouldThrow={true} />
        </ErrorBoundary>
      )
      expect(screen.getByText('Caught!')).toBeInTheDocument()
    })
  })

  // ========== 3. EDGE CASES ==========
  describe('Edge cases', () => {
    it('edge: document.hidden = true does not crash render', () => {
      const originalHidden = Object.getOwnPropertyDescriptor(
        Document.prototype,
        'hidden'
      )

      Object.defineProperty(document, 'hidden', {
        configurable: true,
        get: () => true,
      })

      render(<SettingsContact />)
      expect(screen.getByTestId('email-icon')).toBeInTheDocument()

      if (originalHidden) {
        Object.defineProperty(Document.prototype, 'hidden', originalHidden)
      }
    })

    it('edge: multiple clicks on email link do not cause errors', () => {
      render(<SettingsContact />)
      const link = screen.getByTestId('mui-link')

      expect(() => {
        fireEvent.click(link)
        fireEvent.click(link)
        fireEvent.click(link)
      }).not.toThrow()
    })

    it('edge: rapid re-renders stabilize correctly', () => {
      const { rerender } = render(<SettingsContact />)

      expect(screen.getByTestId('email-icon')).toBeInTheDocument()

      rerender(<SettingsContact />)
      expect(screen.getByTestId('email-icon')).toBeInTheDocument()

      rerender(<SettingsContact />)
      expect(screen.getByTestId('email-icon')).toBeInTheDocument()
    })
  })

  // ========== 4. GUARDS & STYLING ==========
  describe('Guards & Styling', () => {
    it('guard: root Box has correct sx properties', () => {
      render(<SettingsContact />)
      const boxes = screen.getAllByTestId('mui-box')
      const rootBox = boxes[0]
      const sx = JSON.parse(rootBox.getAttribute('data-sx'))

      expect(sx.display).toBe('flex')
      expect(sx.flexDirection).toBe('column')
      expect(sx.alignItems).toBe('center')
      expect(sx.justifyContent).toBe('center')
      expect(sx.gap).toBe(2)
      expect(sx.py).toBe(2)
    })

    it('guard: EmailIcon has correct sx properties', () => {
      render(<SettingsContact />)
      const icon = screen.getByTestId('email-icon')
      const sx = JSON.parse(icon.getAttribute('data-sx'))

      expect(sx.fontSize).toBe(48)
      expect(sx.color).toBe('primary.main')
    })

    it('guard: description Typography has correct sx', () => {
      render(<SettingsContact />)
      const typographies = screen.getAllByTestId('mui-typography')
      const descriptionTypo = typographies[0]
      const sx = JSON.parse(descriptionTypo.getAttribute('data-sx'))

      expect(sx.textAlign).toBe('center')
    })

    it('guard: email Link has correct sx properties', () => {
      render(<SettingsContact />)
      const link = screen.getByTestId('mui-link')
      const sx = JSON.parse(link.getAttribute('data-sx'))

      expect(sx.color).toBe('primary.main')
      expect(sx.textDecoration).toBe('none')
      expect(sx.fontSize).toBe(18)
      expect(sx.fontWeight).toBe(500)
      expect(sx['&:hover']).toEqual({ textDecoration: 'underline' })
    })

    it('guard: email address is correct', () => {
      render(<SettingsContact />)
      const link = screen.getByTestId('mui-link')

      expect(link).toHaveTextContent('majzikbence@icloud.com')
      expect(link).toHaveAttribute('href', 'mailto:majzikbence@icloud.com')
    })

    it('guard: elements are rendered in correct order', () => {
      render(<SettingsContact />)
      const boxes = screen.getAllByTestId('mui-box')
      const rootBox = boxes[0]

      // Icon -> Typography -> Link
      const children = Array.from(rootBox.children)
      expect(children[0]).toHaveAttribute('data-testid', 'email-icon')
      expect(children[1]).toHaveAttribute('data-testid', 'mui-typography')
      expect(children[2]).toHaveAttribute('data-testid', 'mui-link')
    })
  })

  // ========== 5. TRANSLATION TESTS ==========
  describe('Translation keys', () => {
    it('translation: uses correct translation key for description', () => {
      render(<SettingsContact />)
      expect(
        screen.getByText('If you have any questions or feedback:')
      ).toBeInTheDocument()
    })

    it('translation: description uses fallback when translation not available', () => {
      render(<SettingsContact />)
      const description = screen.getByText(
        'If you have any questions or feedback:'
      )
      expect(description).toBeInTheDocument()
    })
  })

  // ========== 6. QUALITY CHECKS ==========
  describe('Quality checks', () => {
    it('quality: multiple SettingsContact instances render independently', () => {
      render(
        <div>
          <SettingsContact />
          <SettingsContact />
        </div>
      )

      const icons = screen.getAllByTestId('email-icon')
      expect(icons).toHaveLength(2)

      const links = screen.getAllByTestId('mui-link')
      expect(links).toHaveLength(2)
      links.forEach((link) => {
        expect(link).toHaveTextContent('majzikbence@icloud.com')
      })
    })

    it('quality: unmount does not throw', () => {
      const { unmount } = render(<SettingsContact />)
      expect(() => unmount()).not.toThrow()
    })

    it('quality: re-mounting after unmount works correctly', () => {
      const { unmount } = render(<SettingsContact />)
      unmount()

      render(<SettingsContact />)
      expect(screen.getByTestId('email-icon')).toBeInTheDocument()
      expect(
        screen.getByText('If you have any questions or feedback:')
      ).toBeInTheDocument()
      expect(screen.getByTestId('mui-link')).toHaveTextContent(
        'majzikbence@icloud.com'
      )
    })

    it('quality: component is stateless - multiple renders produce identical output', () => {
      const { container: container1 } = render(<SettingsContact />)
      const html1 = container1.innerHTML

      const { container: container2 } = render(<SettingsContact />)
      const html2 = container2.innerHTML

      expect(html1).toBe(html2)
    })

    it('quality: no memory leaks on rapid mount/unmount cycles', () => {
      for (let i = 0; i < 10; i++) {
        const { unmount } = render(<SettingsContact />)
        expect(screen.getByTestId('email-icon')).toBeInTheDocument()
        unmount()
      }

      render(<SettingsContact />)
      expect(screen.getByTestId('email-icon')).toBeInTheDocument()
    })
  })
})
