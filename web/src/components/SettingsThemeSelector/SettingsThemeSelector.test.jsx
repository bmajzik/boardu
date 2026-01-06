import React, { useState, useEffect } from 'react'

import { render, screen, fireEvent, waitFor, act } from '@testing-library/react'
import '@testing-library/jest-dom'

// ---- Global theme mock state ----
const mockThemeState = {
  mode: 'light',
  setMode: jest.fn(),
}

// ---- Mock MUI icons ----
jest.mock('@mui/icons-material/DarkMode', () => {
  const React = require('react')
  return {
    __esModule: true,
    default: function MockDarkModeIcon({ sx, ...props }) {
      return React.createElement(
        'span',
        {
          'data-testid': 'icon-dark',
          'data-sx': JSON.stringify(sx),
          ...props,
        },
        'DarkMode'
      )
    },
  }
})

jest.mock('@mui/icons-material/LightMode', () => {
  const React = require('react')
  return {
    __esModule: true,
    default: function MockLightModeIcon({ sx, ...props }) {
      return React.createElement(
        'span',
        {
          'data-testid': 'icon-light',
          'data-sx': JSON.stringify(sx),
          ...props,
        },
        'LightMode'
      )
    },
  }
})

// ---- Mock MUI components ----
jest.mock('@mui/material', () => {
  const React = require('react')
  return {
    ListItem: function ListItemMock({
      children,
      sx,
      disableGutters: _disableGutters,
      ...props
    }) {
      return React.createElement(
        'div',
        {
          'data-testid': 'mui-listitem',
          'data-sx': JSON.stringify(sx),
          ...props,
        },
        children
      )
    },
    ListItemText: function ListItemTextMock({ primary, secondary, ...props }) {
      return React.createElement(
        'div',
        {
          'data-testid': 'mui-listitemtext',
          ...props,
        },
        primary,
        secondary
      )
    },
    Typography: function TypographyMock({
      children,
      id,
      variant,
      sx,
      ...props
    }) {
      return React.createElement(
        'div',
        {
          'data-testid': 'mui-typography',
          id: id,
          'data-variant': variant,
          'data-sx': JSON.stringify(sx),
          ...props,
        },
        children
      )
    },
    Box: function BoxMock({ children, sx, ...props }) {
      return React.createElement(
        'div',
        {
          'data-testid': 'mui-box',
          'data-sx': JSON.stringify(sx),
          ...props,
        },
        children
      )
    },
    Switch: function SwitchMock({ checked, onChange, inputProps, ...props }) {
      return React.createElement(
        'label',
        {
          'data-testid': 'mui-switch-label',
        },
        React.createElement('input', {
          'data-testid': 'mui-switch',
          type: 'checkbox',
          checked: checked,
          onChange: onChange,
          'aria-label':
            inputProps && inputProps['aria-label']
              ? inputProps['aria-label']
              : undefined,
          ...props,
        })
      )
    },
  }
})

// ---- Mock i18n ----
jest.mock('react-i18next', () => {
  const React = require('react')
  return {
    __esModule: true,
    useTranslation: function () {
      return {
        t: function (key) {
          return 't:' + key
        },
      }
    },
    Trans: function TransMock(props) {
      return React.createElement('span', null, props.children)
    },
  }
})

// ---- Mock theme hook ----
jest.mock('src/theme/themeMode/themeMode', () => {
  return {
    __esModule: true,
    useThemeMode: function () {
      return {
        mode: mockThemeState.mode,
        setMode: mockThemeState.setMode,
      }
    },
  }
})

// ---- Component under test ----
import SettingsThemeSelector from './SettingsThemeSelector'

// ---- Test helpers ----
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error: error }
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

function BrokenSettingsThemeSelector(props) {
  if (props.shouldThrow) {
    throw new Error('Boom')
  }
  return React.createElement(SettingsThemeSelector, props)
}

function AsyncThemeHarness({ fetchFn }) {
  const [state, setState] = useState('idle')
  const [key, setKey] = useState(0)

  const handleAsyncToggle = function () {
    setState('loading')
    fetchFn()
      .then(function (newMode) {
        mockThemeState.mode = newMode
        setState('loaded:' + newMode)
        setKey(function (k) {
          return k + 1
        })
      })
      .catch(function (err) {
        setState('error:' + err.message)
      })
  }

  return (
    <>
      <button data-testid="async-toggle" onClick={handleAsyncToggle}>
        Async Toggle
      </button>
      <div data-testid="async-state">{state}</div>
      <SettingsThemeSelector key={key} />
    </>
  )
}

function TimerThemeHarness({ delay }) {
  const [, setTick] = useState(0)

  useEffect(
    function () {
      const id = setTimeout(function () {
        if (mockThemeState.mode === 'dark') {
          mockThemeState.mode = 'light'
        } else {
          mockThemeState.mode = 'dark'
        }
        setTick(function (n) {
          return n + 1
        })
      }, delay)

      return function () {
        clearTimeout(id)
      }
    },
    [delay]
  )

  return <SettingsThemeSelector />
}

// --------------------------------- TESTS ---------------------------------
describe('SettingsThemeSelector - @testing-library/react', () => {
  const originalError = console.error

  beforeAll(() => {
    console.error = jest.fn(function () {
      const errorString =
        arguments[0] && arguments[0].toString ? arguments[0].toString() : ''

      if (
        errorString.indexOf('Error: Uncaught') !== -1 ||
        errorString.indexOf('The above error occurred') !== -1 ||
        errorString.indexOf('React will try to recreate') !== -1
      ) {
        return
      }

      originalError.apply(console, arguments)
    })
  })

  afterAll(() => {
    console.error = originalError
  })

  beforeEach(() => {
    mockThemeState.mode = 'light'
    mockThemeState.setMode = jest.fn()
  })

  afterEach(() => {
    jest.clearAllMocks()
    jest.useRealTimers()
  })

  // ========== 1. SNAPSHOT TESTS ==========
  describe('Snapshots', () => {
    it('snapshot: light mode default', () => {
      mockThemeState.mode = 'light'
      const { container } = render(<SettingsThemeSelector />)
      expect(container.firstChild).toMatchSnapshot('light-mode')
    })

    it('snapshot: dark mode default', () => {
      mockThemeState.mode = 'dark'
      const { container } = render(<SettingsThemeSelector />)
      expect(container.firstChild).toMatchSnapshot('dark-mode')
    })

    it('snapshot: unknown mode falls back to unchecked', () => {
      mockThemeState.mode = 'system'
      const { container } = render(<SettingsThemeSelector />)
      expect(container.firstChild).toMatchSnapshot('unknown-mode')
    })

    it('snapshot: prop variants matrix via mode states', () => {
      const variants = ['light', 'dark', 'system']

      variants.forEach(function (mode, idx) {
        mockThemeState.mode = mode
        const { container } = render(<SettingsThemeSelector />)
        expect(container.firstChild).toMatchSnapshot(
          'prop-variant-' + idx.toString()
        )
      })
    })

    it('snapshot: error boundary fallback when wrapped component throws', () => {
      const { container } = render(
        <ErrorBoundary fallback="EB Fallback">
          <BrokenSettingsThemeSelector shouldThrow={true} />
        </ErrorBoundary>
      )
      expect(container.firstChild).toMatchSnapshot('error-boundary-fallback')
    })
  })

  // ========== 2. BEHAVIOR TESTS ==========
  describe('Behavior', () => {
    it('behavior: label uses t("settingsTheme")', () => {
      render(<SettingsThemeSelector />)

      const typo = screen.getByTestId('mui-typography')
      expect(typo).toHaveTextContent('t:settingsTheme')
    })

    it('behavior: Switch is unchecked in light mode', () => {
      mockThemeState.mode = 'light'

      render(<SettingsThemeSelector />)

      const input = screen.getByTestId('mui-switch')
      expect(input).not.toBeChecked()
    })

    it('behavior: Switch is checked in dark mode', () => {
      mockThemeState.mode = 'dark'

      render(<SettingsThemeSelector />)

      const input = screen.getByTestId('mui-switch')
      expect(input).toBeChecked()
    })

    it('behavior: toggling from light to dark calls setMode("dark")', () => {
      mockThemeState.mode = 'light'
      mockThemeState.setMode = jest.fn()

      render(<SettingsThemeSelector />)

      const input = screen.getByTestId('mui-switch')

      // React checkboxnál a click is kiváltja az onChange-et
      fireEvent.click(input)

      expect(mockThemeState.setMode).toHaveBeenCalledTimes(1)
      expect(mockThemeState.setMode).toHaveBeenCalledWith('dark')
    })

    it('behavior: toggling from dark to light calls setMode("light")', () => {
      mockThemeState.mode = 'dark'
      mockThemeState.setMode = jest.fn()

      render(<SettingsThemeSelector />)

      const input = screen.getByTestId('mui-switch')

      fireEvent.click(input)

      expect(mockThemeState.setMode).toHaveBeenCalledTimes(1)
      expect(mockThemeState.setMode).toHaveBeenCalledWith('light')
    })

    it('behavior: Switch has aria-label from t("settingsTheme")', () => {
      render(<SettingsThemeSelector />)

      const input = screen.getByTestId('mui-switch')
      expect(input).toHaveAttribute('aria-label', 't:settingsTheme')
    })

    it('behavior: icon colors reflect light mode', () => {
      mockThemeState.mode = 'light'

      render(<SettingsThemeSelector />)

      const darkIcon = screen.getByTestId('icon-dark')
      const lightIcon = screen.getByTestId('icon-light')

      const darkSx = JSON.parse(darkIcon.getAttribute('data-sx'))
      const lightSx = JSON.parse(lightIcon.getAttribute('data-sx'))

      expect(darkSx.fontSize).toBe(22)
      expect(lightSx.fontSize).toBe(22)
      expect(darkSx.color).toBe('text.disabled')
      expect(lightSx.color).toBe('lightThemeIcon')
    })

    it('behavior: icon colors reflect dark mode', () => {
      mockThemeState.mode = 'dark'

      render(<SettingsThemeSelector />)

      const darkIcon = screen.getByTestId('icon-dark')
      const lightIcon = screen.getByTestId('icon-light')

      const darkSx = JSON.parse(darkIcon.getAttribute('data-sx'))
      const lightSx = JSON.parse(lightIcon.getAttribute('data-sx'))

      expect(darkSx.color).toBe('primary.contrastText')
      expect(lightSx.color).toBe('text.disabled')
    })

    it('behavior: async - mode loaded from Promise and component updates', async () => {
      mockThemeState.mode = 'light'
      const fetchFn = jest.fn(function () {
        return Promise.resolve('dark')
      })

      render(<AsyncThemeHarness fetchFn={fetchFn} />)

      expect(screen.getByTestId('async-state')).toHaveTextContent('idle')
      expect(screen.getByTestId('mui-switch')).not.toBeChecked()

      fireEvent.click(screen.getByTestId('async-toggle'))

      expect(screen.getByTestId('async-state')).toHaveTextContent('loading')

      await waitFor(function () {
        expect(screen.getByTestId('async-state')).toHaveTextContent(
          'loaded:dark'
        )
      })

      const input = screen.getByTestId('mui-switch')
      expect(input).toBeChecked()
    })

    it('behavior: async - Promise rejects and error state is set', async () => {
      const fetchFn = jest.fn(function () {
        return Promise.reject(new Error('Network fail'))
      })

      render(<AsyncThemeHarness fetchFn={fetchFn} />)

      fireEvent.click(screen.getByTestId('async-toggle'))

      await waitFor(function () {
        expect(screen.getByTestId('async-state')).toHaveTextContent(
          'error:Network fail'
        )
      })
    })

    it('behavior: timers - jest.useFakeTimers + advanceTimersByTime toggles mode', () => {
      jest.useFakeTimers()
      mockThemeState.mode = 'light'

      render(<TimerThemeHarness delay={300} />)

      let input = screen.getByTestId('mui-switch')
      expect(input).not.toBeChecked()

      act(() => {
        jest.advanceTimersByTime(299)
      })

      input = screen.getByTestId('mui-switch')
      expect(input).not.toBeChecked()

      act(() => {
        jest.advanceTimersByTime(1)
      })

      input = screen.getByTestId('mui-switch')
      expect(input).toBeChecked()

      jest.useRealTimers()
    })

    it('behavior: error boundary catches wrapped component error', () => {
      render(
        <ErrorBoundary fallback="Caught!">
          <BrokenSettingsThemeSelector shouldThrow={true} />
        </ErrorBoundary>
      )

      expect(screen.getByText('Caught!')).toBeInTheDocument()
    })
  })

  // ========== 3. EDGE CASES ==========
  describe('Edge cases', () => {
    it('edge: mode undefined falls back to unchecked', () => {
      mockThemeState.mode = undefined

      render(<SettingsThemeSelector />)

      const input = screen.getByTestId('mui-switch')
      expect(input).not.toBeChecked()
    })

    it('edge: large number of re-renders with alternating modes', () => {
      const { rerender } = render(<SettingsThemeSelector />)

      for (let i = 0; i < 10; i += 1) {
        mockThemeState.mode = i % 2 === 0 ? 'light' : 'dark'
        rerender(<SettingsThemeSelector />)
        const input = screen.getByTestId('mui-switch')
        if (i % 2 === 0) {
          expect(input).not.toBeChecked()
        } else {
          expect(input).toBeChecked()
        }
      }
    })

    it('edge: document.hidden = true should not crash render', () => {
      const originalHidden = Object.getOwnPropertyDescriptor(
        Document.prototype,
        'hidden'
      )

      Object.defineProperty(document, 'hidden', {
        configurable: true,
        get: function () {
          return true
        },
      })

      render(<SettingsThemeSelector />)

      const input = screen.getByTestId('mui-switch')
      expect(input).toBeInTheDocument()

      if (originalHidden) {
        Object.defineProperty(Document.prototype, 'hidden', originalHidden)
      }
    })

    it('edge: rapid async changes of mode stabilize correctly', async () => {
      const calls = [
        function () {
          return Promise.resolve('dark')
        },
        function () {
          return Promise.resolve('light')
        },
      ]
      let idx = 0
      const fetchFn = jest.fn(function () {
        const fn = calls[idx]
        idx += 1
        return fn()
      })

      const { rerender } = render(<AsyncThemeHarness fetchFn={fetchFn} />)

      // First async change
      fireEvent.click(screen.getByTestId('async-toggle'))

      await waitFor(function () {
        expect(screen.getByTestId('async-state')).toHaveTextContent(
          'loaded:dark'
        )
      })

      let input = screen.getByTestId('mui-switch')
      expect(input).toBeChecked()

      // Second async change
      idx = 1
      rerender(<AsyncThemeHarness fetchFn={fetchFn} />)

      fireEvent.click(screen.getByTestId('async-toggle'))

      await waitFor(function () {
        expect(screen.getByTestId('async-state')).toHaveTextContent(
          'loaded:light'
        )
      })

      input = screen.getByTestId('mui-switch')
      expect(input).not.toBeChecked()
    })
  })

  // ========== 4. GUARDS & STYLING ==========
  describe('Guards & Styling', () => {
    it('guard: ListItem root has expected sx layout', () => {
      render(<SettingsThemeSelector />)

      const root = screen.getByTestId('mui-listitem')
      const sx = JSON.parse(root.getAttribute('data-sx'))

      expect(sx.alignItems).toBe('center')
      expect(sx.minHeight).toBe(56)
    })

    it('guard: Typography uses variant "h7"', () => {
      render(<SettingsThemeSelector />)

      const typo = screen.getByTestId('mui-typography')
      expect(typo).toHaveAttribute('data-variant', 'h7')
    })

    it('guard: Box wrapping icons and switch has proper flex layout', () => {
      render(<SettingsThemeSelector />)

      const box = screen.getByTestId('mui-box')
      const sx = JSON.parse(box.getAttribute('data-sx'))

      expect(sx.display).toBe('flex')
      expect(sx.alignItems).toBe('center')
      expect(sx.gap).toBe(1.5)
      expect(sx.ml).toBe(1)
    })

    it('guard: DarkModeIcon and LightModeIcon have transition defined', () => {
      render(<SettingsThemeSelector />)

      const darkIcon = screen.getByTestId('icon-dark')
      const lightIcon = screen.getByTestId('icon-light')

      const darkSx = JSON.parse(darkIcon.getAttribute('data-sx'))
      const lightSx = JSON.parse(lightIcon.getAttribute('data-sx'))

      expect(darkSx.transition).toBe('color 150ms ease')
      expect(lightSx.transition).toBe('color 150ms ease')
    })
  })

  // ========== 5. QUALITY CHECKS ==========
  describe('Quality checks', () => {
    it('quality: multiple SettingsThemeSelector instances render independently', () => {
      render(
        <div>
          <SettingsThemeSelector />
          <SettingsThemeSelector />
        </div>
      )

      const switches = screen.getAllByTestId('mui-switch')
      expect(switches.length).toBe(2)
    })

    it('quality: unmount does not throw', () => {
      const { unmount } = render(<SettingsThemeSelector />)

      expect(function () {
        unmount()
      }).not.toThrow()
    })

    it('quality: re-mounting after unmount works correctly', () => {
      const { unmount } = render(<SettingsThemeSelector />)

      unmount()

      render(<SettingsThemeSelector />)

      const input = screen.getByTestId('mui-switch')
      expect(input).toBeInTheDocument()
    })
  })
})
