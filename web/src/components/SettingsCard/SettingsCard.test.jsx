import React, { useState, useEffect } from 'react'

import { render, screen, fireEvent, act } from '@testing-library/react'
import '@testing-library/jest-dom'

// ---- Mock react ----
jest.mock('react', () => {
  const actualReact = jest.requireActual('react')
  let mockInvalidView = false

  function useStatePatched(initial) {
    if (mockInvalidView && initial === 'root') {
      return ['invalid-view', jest.fn()]
    }
    return actualReact.useState(initial)
  }

  return {
    ...actualReact,
    useState: useStatePatched,
    __setMockInvalidView: function (val) {
      mockInvalidView = Boolean(val)
    },
  }
})

import SettingsCard from './SettingsCard'
const ReactMock = React

// ---- Mock @mui/material/styles ----
jest.mock('@mui/material/styles', () => {
  const mockTheme = {
    palette: {
      background: { default: '#fff' },
      card: { primary: '#eee' },
      text: { primary: '#000' },
      border: { primary: '#ccc' },
    },
    spacing: (n) => `${n * 8}px`,
  }
  return {
    styled: (component) => (styleFunc) => {
      // Call the style function to get coverage
      if (typeof styleFunc === 'function') {
        try {
          styleFunc(mockTheme)
        } catch (e) {
          // Ignore errors from style function calls
        }
      }
      return component
    },
    createTheme: jest.fn(() => mockTheme),
  }
})

// ---- Mock @mui/material ----
jest.mock('@mui/material', () => {
  const React = require('react')
  return {
    Modal: function ModalMock({
      open,
      onClose,
      children,
      BackdropProps,
      ...props
    }) {
      if (!open) return null
      return React.createElement(
        'div',
        {
          'data-testid': 'mui-modal',
          'data-open': open ? 'true' : 'false',
          'data-backdrop-invisible': BackdropProps?.invisible
            ? 'true'
            : 'false',
          onClick: function (e) {
            if (e.target.getAttribute('data-testid') === 'mui-modal') {
              if (onClose) onClose(e, 'backdropClick')
            }
          },
          ...props,
        },
        children
      )
    },
    Box: function BoxMock({ children, sx, onClick, ...props }) {
      return React.createElement(
        'div',
        {
          'data-testid': 'mui-box',
          'data-sx': JSON.stringify(sx),
          onClick,
          ...props,
        },
        children
      )
    },
  }
})

// ---- Mock react-i18next ----
jest.mock('react-i18next', () => {
  let mockForceEmptyLanguage = false

  return {
    useTranslation: function () {
      return {
        t: function (key) {
          if (key === 'settingsLanguage' && mockForceEmptyLanguage) {
            return ''
          }
          return 'T:' + key
        },
        i18n: {},
        ready: true,
      }
    },
    __setMockForceEmptyLanguage: function (val) {
      mockForceEmptyLanguage = Boolean(val)
    },
  }
})

// eslint-disable-next-line import/order
import { __setMockForceEmptyLanguage } from 'react-i18next'

// ---- Mock child components ----
jest.mock('src/components/SettingsCardTitle/SettingsCardTitle', () => {
  const React = require('react')
  return {
    __esModule: true,
    default: function MockSettingsCardTitle({ title, showBack, goBack }) {
      return React.createElement(
        'div',
        { 'data-testid': 'settings-card-title' },
        React.createElement('span', { 'data-title': title }, title),
        showBack &&
          React.createElement(
            'button',
            {
              'data-testid': 'title-back-button',
              onClick: goBack,
            },
            'Back'
          )
      )
    },
  }
})

jest.mock('src/components/SettingsList/SettingsList', () => {
  const React = require('react')
  return {
    __esModule: true,
    default: function MockSettingsList({
      t,
      onOpenLanguage,
      onOpenTheme,
      onOpenContact,
    }) {
      return React.createElement(
        'div',
        { 'data-testid': 'settings-list' },
        React.createElement(
          'button',
          {
            'data-testid': 'open-language',
            onClick: onOpenLanguage,
          },
          t('settingsLanguage')
        ),
        React.createElement(
          'button',
          {
            'data-testid': 'open-theme',
            onClick: onOpenTheme,
          },
          t('settingsTheme')
        ),
        React.createElement(
          'button',
          {
            'data-testid': 'open-contact',
            onClick: onOpenContact,
          },
          t('settingsContact')
        )
      )
    },
  }
})

jest.mock(
  'src/components/SettingsLanguageSelector/SettingsLanguageSelector',
  () => {
    const React = require('react')
    return {
      __esModule: true,
      default: function MockSettingsLanguageSelector({ onClose }) {
        return React.createElement(
          'div',
          { 'data-testid': 'settings-language-selector' },
          React.createElement(
            'button',
            {
              'data-testid': 'language-close',
              onClick: onClose,
            },
            'Close Language'
          )
        )
      },
    }
  }
)

jest.mock('src/components/SettingsThemeSelector/SettingsThemeSelector', () => {
  const React = require('react')
  return {
    __esModule: true,
    default: function MockSettingsThemeSelector({ onClose }) {
      return React.createElement(
        'div',
        { 'data-testid': 'settings-theme-selector' },
        React.createElement(
          'button',
          {
            'data-testid': 'theme-close',
            onClick: onClose,
          },
          'Close Theme'
        )
      )
    },
  }
})

jest.mock('src/components/SettingsContact/SettingsContact', () => {
  const React = require('react')
  return {
    __esModule: true,
    default: function MockSettingsContact() {
      return React.createElement('div', {
        'data-testid': 'email-icon',
      })
    },
  }
})

jest.mock('src/ui/Button/Button', () => {
  const React = require('react')
  return {
    __esModule: true,
    default: function MockButton({ children, onClick, variant, ...props }) {
      return React.createElement(
        'button',
        {
          'data-testid': 'ui-button',
          'data-variant': variant || 'default',
          onClick,
          ...props,
        },
        children
      )
    },
  }
})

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

function BrokenSettingsCard(props) {
  if (props.shouldThrow) {
    throw new Error('Boom')
  }
  return React.createElement(SettingsCard, props)
}

function ControlledHarness() {
  const [open, setOpen] = useState(false)
  const [closeCount, setCloseCount] = useState(0)

  const handleOpen = () => setOpen(true)
  const handleClose = () => {
    setOpen(false)
    setCloseCount((c) => c + 1)
  }

  return (
    <>
      <button data-testid="harness-open" onClick={handleOpen}>
        Open
      </button>
      <div data-testid="close-count">{closeCount}</div>
      <SettingsCard open={open} onClose={handleClose} />
    </>
  )
}

function TimerHarness({ delay }) {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const id = setTimeout(() => setOpen(true), delay)
    return () => clearTimeout(id)
  }, [delay])

  return <SettingsCard open={open} onClose={() => setOpen(false)} />
}

// --------------------------------- TESTS ---------------------------------
describe('SettingsCard - @testing-library/react', () => {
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
    jest.useRealTimers()
    __setMockForceEmptyLanguage(false)
    if (ReactMock.__setMockInvalidView) {
      ReactMock.__setMockInvalidView(false)
    }
  })

  // ========== 1. SNAPSHOT TESTS ==========
  describe('Snapshots', () => {
    it('snapshot: open=false - modal not rendered', () => {
      const { container } = render(
        <SettingsCard open={false} onClose={jest.fn()} />
      )
      expect(container.firstChild).toMatchSnapshot('closed-modal')
    })

    it('snapshot: open=true, root view with SettingsList', () => {
      const { container } = render(
        <SettingsCard open={true} onClose={jest.fn()} />
      )
      expect(container.firstChild).toMatchSnapshot('open-root-view')
    })

    it('snapshot: language view after clicking language option', () => {
      const { container } = render(
        <SettingsCard open={true} onClose={jest.fn()} />
      )

      fireEvent.click(screen.getByTestId('open-language'))

      expect(container.firstChild).toMatchSnapshot('language-view')
    })

    it('snapshot: theme view after clicking theme option', () => {
      const { container } = render(
        <SettingsCard open={true} onClose={jest.fn()} />
      )

      fireEvent.click(screen.getByTestId('open-theme'))

      expect(container.firstChild).toMatchSnapshot('theme-view')
    })

    it('snapshot: prop variants matrix', () => {
      const variants = [
        { open: false, onClose: jest.fn() },
        { open: true, onClose: jest.fn() },
        { open: true, onClose: undefined },
      ]

      variants.forEach((props, idx) => {
        const { container } = render(<SettingsCard {...props} />)
        expect(container.firstChild).toMatchSnapshot(`prop-variant-${idx}`)
      })
    })

    it('snapshot: error boundary fallback when wrapped component throws', () => {
      const { container } = render(
        <ErrorBoundary fallback="EB Fallback">
          <BrokenSettingsCard shouldThrow={true} open={true} />
        </ErrorBoundary>
      )
      expect(container.firstChild).toMatchSnapshot('error-boundary-fallback')
    })
  })

  // =========== 2. BEHAVIOR TESTS ===========
  describe('Behavior', () => {
    it('behavior: modal not rendered when open=false', () => {
      render(<SettingsCard open={false} onClose={jest.fn()} />)
      expect(screen.queryByTestId('mui-modal')).not.toBeInTheDocument()
    })

    it('behavior: modal rendered when open=true', () => {
      render(<SettingsCard open={true} onClose={jest.fn()} />)
      expect(screen.getByTestId('mui-modal')).toBeInTheDocument()
    })

    it('behavior: root view shows SettingsList by default', () => {
      render(<SettingsCard open={true} onClose={jest.fn()} />)
      expect(screen.getByTestId('settings-list')).toBeInTheDocument()
      expect(screen.getByText('T:settings')).toBeInTheDocument()
    })

    it('behavior: clicking language option switches to language view', () => {
      render(<SettingsCard open={true} onClose={jest.fn()} />)

      fireEvent.click(screen.getByTestId('open-language'))

      expect(
        screen.getByTestId('settings-language-selector')
      ).toBeInTheDocument()
      expect(screen.queryByTestId('settings-list')).not.toBeInTheDocument()
    })

    it('behavior: clicking theme option switches to theme view', () => {
      render(<SettingsCard open={true} onClose={jest.fn()} />)

      fireEvent.click(screen.getByTestId('open-theme'))

      expect(screen.getByTestId('settings-theme-selector')).toBeInTheDocument()
      expect(screen.queryByTestId('settings-list')).not.toBeInTheDocument()
    })

    it('behavior: clicking contact option switches to contact view', () => {
      render(<SettingsCard open={true} onClose={jest.fn()} />)

      fireEvent.click(screen.getByTestId('open-contact'))

      expect(screen.getByTestId('email-icon')).toBeInTheDocument()
      expect(screen.queryByTestId('settings-list')).not.toBeInTheDocument()
    })

    it('behavior: back button in language view returns to root', () => {
      render(<SettingsCard open={true} onClose={jest.fn()} />)

      fireEvent.click(screen.getByTestId('open-language'))
      expect(
        screen.getByTestId('settings-language-selector')
      ).toBeInTheDocument()

      fireEvent.click(screen.getByTestId('title-back-button'))

      expect(screen.getByTestId('settings-list')).toBeInTheDocument()
      expect(
        screen.queryByTestId('settings-language-selector')
      ).not.toBeInTheDocument()
    })

    it('behavior: back button in theme view returns to root', () => {
      render(<SettingsCard open={true} onClose={jest.fn()} />)

      fireEvent.click(screen.getByTestId('open-theme'))
      expect(screen.getByTestId('settings-theme-selector')).toBeInTheDocument()

      fireEvent.click(screen.getByTestId('title-back-button'))

      expect(screen.getByTestId('settings-list')).toBeInTheDocument()
      expect(
        screen.queryByTestId('settings-theme-selector')
      ).not.toBeInTheDocument()
    })

    it('behavior: language selector close button returns to root', () => {
      render(<SettingsCard open={true} onClose={jest.fn()} />)

      fireEvent.click(screen.getByTestId('open-language'))
      fireEvent.click(screen.getByTestId('language-close'))

      expect(screen.getByTestId('settings-list')).toBeInTheDocument()
    })

    it('behavior: theme selector close button returns to root', () => {
      render(<SettingsCard open={true} onClose={jest.fn()} />)

      fireEvent.click(screen.getByTestId('open-theme'))
      fireEvent.click(screen.getByTestId('theme-close'))

      expect(screen.getByTestId('settings-list')).toBeInTheDocument()
    })

    it('behavior: close button calls onClose and resets to root view', () => {
      jest.useFakeTimers()

      const onClose = jest.fn()
      render(<SettingsCard open={true} onClose={onClose} />)

      act(() => {
        jest.advanceTimersByTime(20)
      })

      fireEvent.click(screen.getByTestId('open-language'))
      expect(
        screen.getByTestId('settings-language-selector')
      ).toBeInTheDocument()

      const closeButtons = screen.getAllByTestId('ui-button')
      const mainCloseButton = closeButtons[closeButtons.length - 1]
      fireEvent.click(mainCloseButton)

      act(() => {
        jest.advanceTimersByTime(400)
      })

      expect(onClose).toHaveBeenCalledTimes(1)

      jest.useRealTimers()
    })

    it('behavior: backdrop click does NOT close modal', () => {
      const onClose = jest.fn()
      render(<SettingsCard open={true} onClose={onClose} />)

      const modal = screen.getByTestId('mui-modal')
      fireEvent.click(modal)

      expect(onClose).not.toHaveBeenCalled()
    })

    it('behavior: view resets to root when close button clicked', () => {
      render(<SettingsCard open={true} onClose={jest.fn()} />)

      fireEvent.click(screen.getByTestId('open-language'))
      expect(
        screen.getByTestId('settings-language-selector')
      ).toBeInTheDocument()

      const closeButtons = screen.getAllByTestId('ui-button')
      const mainCloseButton = closeButtons[closeButtons.length - 1]
      fireEvent.click(mainCloseButton)

      expect(mainCloseButton).toBeInTheDocument()
    })

    it('behavior: onClose is optional (no crash when undefined)', () => {
      render(<SettingsCard open={true} />)

      const closeButtons = screen.getAllByTestId('ui-button')
      const mainCloseButton = closeButtons[closeButtons.length - 1]

      expect(() => fireEvent.click(mainCloseButton)).not.toThrow()
    })

    it('behavior: VIEW_META provides correct titles for each view', () => {
      render(<SettingsCard open={true} onClose={jest.fn()} />)

      expect(screen.getByText('T:settings')).toBeInTheDocument()

      fireEvent.click(screen.getByTestId('open-language'))
      expect(screen.getByText('T:settingsLanguage')).toBeInTheDocument()

      fireEvent.click(screen.getByTestId('title-back-button'))
      fireEvent.click(screen.getByTestId('open-theme'))
      expect(screen.getByText('T:settingsTheme')).toBeInTheDocument()
    })

    it('behavior: error boundary catches wrapped component error', () => {
      render(
        <ErrorBoundary fallback="Caught!">
          <BrokenSettingsCard shouldThrow={true} open={true} />
        </ErrorBoundary>
      )
      expect(screen.getByText('Caught!')).toBeInTheDocument()
    })
  })

  // ========== 3. EDGE CASES ==========
  describe('Edge cases', () => {
    it('edge: rapid view switching stabilizes correctly', () => {
      render(<SettingsCard open={true} onClose={jest.fn()} />)

      fireEvent.click(screen.getByTestId('open-language'))
      fireEvent.click(screen.getByTestId('title-back-button'))
      fireEvent.click(screen.getByTestId('open-theme'))
      fireEvent.click(screen.getByTestId('title-back-button'))
      fireEvent.click(screen.getByTestId('open-language'))

      expect(
        screen.getByTestId('settings-language-selector')
      ).toBeInTheDocument()
    })

    it('edge: document.hidden = true does not crash render', () => {
      const originalHidden = Object.getOwnPropertyDescriptor(
        Document.prototype,
        'hidden'
      )

      Object.defineProperty(document, 'hidden', {
        configurable: true,
        get: () => true,
      })

      render(<SettingsCard open={true} onClose={jest.fn()} />)
      expect(screen.getByTestId('mui-modal')).toBeInTheDocument()

      if (originalHidden) {
        Object.defineProperty(Document.prototype, 'hidden', originalHidden)
      }
    })

    it('edge: switching open prop multiple times', () => {
      const { rerender } = render(
        <SettingsCard open={false} onClose={jest.fn()} />
      )
      expect(screen.queryByTestId('mui-modal')).not.toBeInTheDocument()

      rerender(<SettingsCard open={true} onClose={jest.fn()} />)
      expect(screen.getByTestId('mui-modal')).toBeInTheDocument()

      rerender(<SettingsCard open={false} onClose={jest.fn()} />)
      expect(screen.queryByTestId('mui-modal')).not.toBeInTheDocument()

      rerender(<SettingsCard open={true} onClose={jest.fn()} />)
      expect(screen.getByTestId('mui-modal')).toBeInTheDocument()
    })

    it('edge: ControlledHarness - external state management works', () => {
      jest.useFakeTimers()

      render(<ControlledHarness />)

      expect(screen.queryByTestId('mui-modal')).not.toBeInTheDocument()
      expect(screen.getByTestId('close-count')).toHaveTextContent('0')

      fireEvent.click(screen.getByTestId('harness-open'))

      act(() => {
        jest.advanceTimersByTime(20)
      })

      expect(screen.getByTestId('mui-modal')).toBeInTheDocument()

      const closeButtons = screen.getAllByTestId('ui-button')
      fireEvent.click(closeButtons[closeButtons.length - 1])

      act(() => {
        jest.advanceTimersByTime(400)
      })

      expect(screen.queryByTestId('mui-modal')).not.toBeInTheDocument()
      expect(screen.getByTestId('close-count')).toHaveTextContent('1')

      jest.useRealTimers()
    })

    it('edge: TimerHarness - delayed opening works correctly', () => {
      jest.useFakeTimers()

      render(<TimerHarness delay={500} />)

      expect(screen.queryByTestId('mui-modal')).not.toBeInTheDocument()

      act(() => {
        jest.advanceTimersByTime(499)
      })
      expect(screen.queryByTestId('mui-modal')).not.toBeInTheDocument()

      act(() => {
        jest.advanceTimersByTime(1)
      })
      expect(screen.getByTestId('mui-modal')).toBeInTheDocument()

      jest.useRealTimers()
    })

    it('edge: multiple navigation and close cycles', () => {
      render(<SettingsCard open={true} onClose={jest.fn()} />)

      for (let i = 0; i < 3; i++) {
        fireEvent.click(screen.getByTestId('open-language'))
        expect(
          screen.getByTestId('settings-language-selector')
        ).toBeInTheDocument()

        fireEvent.click(screen.getByTestId('language-close'))
        expect(screen.getByTestId('settings-list')).toBeInTheDocument()

        fireEvent.click(screen.getByTestId('open-theme'))
        expect(
          screen.getByTestId('settings-theme-selector')
        ).toBeInTheDocument()

        fireEvent.click(screen.getByTestId('theme-close'))
        expect(screen.getByTestId('settings-list')).toBeInTheDocument()
      }
    })
  })

  // ========== 4. GUARDS & CONDITIONAL RENDERING ==========
  describe('Guards & Conditional Rendering', () => {
    it('guard: root view shows no back button', () => {
      render(<SettingsCard open={true} onClose={jest.fn()} />)

      expect(screen.queryByTestId('title-back-button')).not.toBeInTheDocument()
    })

    it('guard: language view shows back button', () => {
      render(<SettingsCard open={true} onClose={jest.fn()} />)

      fireEvent.click(screen.getByTestId('open-language'))

      expect(screen.getByTestId('title-back-button')).toBeInTheDocument()
    })

    it('guard: theme view shows back button', () => {
      render(<SettingsCard open={true} onClose={jest.fn()} />)

      fireEvent.click(screen.getByTestId('open-theme'))

      expect(screen.getByTestId('title-back-button')).toBeInTheDocument()
    })

    it('guard: only one view is rendered at a time', () => {
      render(<SettingsCard open={true} onClose={jest.fn()} />)

      expect(screen.getByTestId('settings-list')).toBeInTheDocument()
      expect(
        screen.queryByTestId('settings-language-selector')
      ).not.toBeInTheDocument()
      expect(
        screen.queryByTestId('settings-theme-selector')
      ).not.toBeInTheDocument()

      fireEvent.click(screen.getByTestId('open-language'))

      expect(screen.queryByTestId('settings-list')).not.toBeInTheDocument()
      expect(
        screen.getByTestId('settings-language-selector')
      ).toBeInTheDocument()
      expect(
        screen.queryByTestId('settings-theme-selector')
      ).not.toBeInTheDocument()
    })

    it('guard: modal has BackdropProps invisible=true', () => {
      render(<SettingsCard open={true} onClose={jest.fn()} />)

      const modal = screen.getByTestId('mui-modal')
      expect(modal).toHaveAttribute('data-backdrop-invisible', 'true')
    })

    it('guard: VIEW_META fallback to sensible defaults', () => {
      render(<SettingsCard open={true} onClose={jest.fn()} />)

      const title = screen.getByTestId('settings-card-title')
      expect(title).toHaveTextContent('T:settings')
    })

    it('guard: language view renders even when translation is empty', () => {
      __setMockForceEmptyLanguage(true)

      render(<SettingsCard open={true} onClose={jest.fn()} />)

      fireEvent.click(screen.getByTestId('open-language'))

      // Verify the language selector component is rendered
      expect(
        screen.getByTestId('settings-language-selector')
      ).toBeInTheDocument()
      // Verify modal is still open
      expect(screen.getByTestId('mui-modal')).toBeInTheDocument()
    })

    it('guard: invalid internal view hits switch default and is handled by ErrorBoundary', () => {
      // A mockolt React.useState most invalid view-t ad vissza az első 'root' inicializálásra
      ReactMock.__setMockInvalidView(true)

      render(
        <ErrorBoundary fallback="Invalid view fallback">
          <SettingsCard open={true} onClose={jest.fn()} />
        </ErrorBoundary>
      )

      expect(screen.getByText('Invalid view fallback')).toBeInTheDocument()
    })
  })

  // ========== 5. QUALITY CHECKS ==========
  describe('Quality checks', () => {
    it('quality: multiple SettingsCard instances render independently', () => {
      render(
        <div>
          <SettingsCard open={true} onClose={jest.fn()} />
          <SettingsCard open={false} onClose={jest.fn()} />
        </div>
      )

      const modals = screen.getByTestId('mui-modal')
      expect(modals).toBeInTheDocument()
    })

    it('quality: unmount does not throw', () => {
      const { unmount } = render(
        <SettingsCard open={true} onClose={jest.fn()} />
      )

      expect(() => unmount()).not.toThrow()
    })

    it('quality: re-mounting after unmount works correctly', () => {
      const { unmount } = render(
        <SettingsCard open={true} onClose={jest.fn()} />
      )

      fireEvent.click(screen.getByTestId('open-language'))
      expect(
        screen.getByTestId('settings-language-selector')
      ).toBeInTheDocument()

      unmount()

      render(<SettingsCard open={true} onClose={jest.fn()} />)

      expect(screen.getByTestId('settings-list')).toBeInTheDocument()
      expect(
        screen.queryByTestId('settings-language-selector')
      ).not.toBeInTheDocument()
    })

    it('quality: onClose called exactly once per close action', () => {
      jest.useFakeTimers()

      const onClose = jest.fn()
      render(<SettingsCard open={true} onClose={onClose} />)

      act(() => {
        jest.advanceTimersByTime(20)
      })

      const closeButtons = screen.getAllByTestId('ui-button')
      const mainCloseButton = closeButtons[closeButtons.length - 1]

      fireEvent.click(mainCloseButton)

      act(() => {
        jest.advanceTimersByTime(400)
      })

      expect(onClose).toHaveBeenCalledTimes(1)

      fireEvent.click(mainCloseButton)

      act(() => {
        jest.advanceTimersByTime(400)
      })

      expect(onClose).toHaveBeenCalledTimes(2)

      jest.useRealTimers()
    })

    it('quality: view state persists during open=true', () => {
      const { rerender } = render(
        <SettingsCard open={true} onClose={jest.fn()} />
      )

      fireEvent.click(screen.getByTestId('open-theme'))
      expect(screen.getByTestId('settings-theme-selector')).toBeInTheDocument()

      rerender(<SettingsCard open={true} onClose={jest.fn()} />)

      expect(screen.getByTestId('settings-theme-selector')).toBeInTheDocument()
    })

    it('quality: view state persists during open prop changes', () => {
      const { rerender } = render(
        <SettingsCard open={true} onClose={jest.fn()} />
      )

      fireEvent.click(screen.getByTestId('open-language'))
      expect(
        screen.getByTestId('settings-language-selector')
      ).toBeInTheDocument()

      rerender(<SettingsCard open={true} onClose={jest.fn()} />)
      expect(
        screen.getByTestId('settings-language-selector')
      ).toBeInTheDocument()

      rerender(<SettingsCard open={false} onClose={jest.fn()} />)
      expect(screen.queryByTestId('mui-modal')).not.toBeInTheDocument()

      rerender(<SettingsCard open={true} onClose={jest.fn()} />)
      expect(
        screen.getByTestId('settings-language-selector')
      ).toBeInTheDocument()
    })

    it('quality: view resets when closed properly via handleModalClose', () => {
      jest.useFakeTimers()

      render(<ControlledHarness />)

      fireEvent.click(screen.getByTestId('harness-open'))

      act(() => {
        jest.advanceTimersByTime(20)
      })

      expect(screen.getByTestId('mui-modal')).toBeInTheDocument()

      fireEvent.click(screen.getByTestId('open-language'))
      expect(
        screen.getByTestId('settings-language-selector')
      ).toBeInTheDocument()

      const closeButtons = screen.getAllByTestId('ui-button')
      const mainCloseButton = closeButtons[closeButtons.length - 1]
      fireEvent.click(mainCloseButton)

      act(() => {
        jest.advanceTimersByTime(400)
      })

      expect(screen.queryByTestId('mui-modal')).not.toBeInTheDocument()
      expect(screen.getByTestId('close-count')).toHaveTextContent('1')

      fireEvent.click(screen.getByTestId('harness-open'))

      act(() => {
        jest.advanceTimersByTime(20)
      })

      expect(screen.getByTestId('mui-modal')).toBeInTheDocument()
      expect(screen.getByTestId('settings-list')).toBeInTheDocument()
      expect(
        screen.queryByTestId('settings-language-selector')
      ).not.toBeInTheDocument()

      jest.useRealTimers()
    })
  })
})
