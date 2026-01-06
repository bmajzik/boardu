import React, { useState, useEffect } from 'react'

import { render, screen, fireEvent, waitFor, act } from '@testing-library/react'
import '@testing-library/jest-dom'

// ---- Global i18n mock state ----
const mockI18nState = {
  supportedLngs: ['hu', 'en', 'de', 'cimode', null],
  resolvedLanguage: 'hu-HU',
  language: 'hu-HU',
  changeLanguage: jest.fn(),
}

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
    Select: function SelectMock({
      children,
      value,
      onChange,
      sx,
      size,
      ...props
    }) {
      return React.createElement(
        'select',
        {
          'data-testid': 'mui-select',
          'data-sx': JSON.stringify(sx),
          'data-size': size,
          value: value,
          onChange: onChange,
          ...props,
        },
        children
      )
    },
    MenuItem: function MenuItemMock({ children, value, ...props }) {
      return React.createElement(
        'option',
        {
          'data-testid': 'mui-menuitem',
          value: value,
          ...props,
        },
        children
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
        i18n: {
          options: {
            supportedLngs: mockI18nState.supportedLngs,
          },
          resolvedLanguage: mockI18nState.resolvedLanguage,
          language: mockI18nState.language,
          changeLanguage: mockI18nState.changeLanguage,
        },
        t: function (key, options) {
          if (key.indexOf('languages.') === 0) {
            const parts = key.split('.')
            const code = parts[1]
            const def =
              options && options.defaultValue ? options.defaultValue : ''
            return 'L:' + code + ':' + def
          }
          return 't:' + key
        },
      }
    },
    Trans: function TransMock(props) {
      return React.createElement('span', null, props.children)
    },
  }
})

// ---- Component under test ----
import SettingsLanguageSelector from './SettingsLanguageSelector'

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

function BrokenSettingsLanguageSelector(props) {
  if (props.shouldThrow) {
    throw new Error('Boom')
  }
  return React.createElement(SettingsLanguageSelector, props)
}

function AsyncLangHarness({ fetchFn }) {
  const [refreshKey, setRefreshKey] = useState(0)
  const [state, setState] = useState('idle')

  const handleLoad = function () {
    setState('loading')
    fetchFn()
      .then(function (langs) {
        mockI18nState.supportedLngs = langs
        setState('loaded')
        setRefreshKey(function (k) {
          return k + 1
        })
      })
      .catch(function (err) {
        setState('error:' + err.message)
      })
  }

  return (
    <>
      <button data-testid="load-langs" onClick={handleLoad}>
        Load
      </button>
      <div data-testid="async-state">{state}</div>
      <SettingsLanguageSelector key={refreshKey} />
    </>
  )
}

function TimerLangHarness({ delay }) {
  const [refreshKey, setRefreshKey] = useState(0)
  const [toggle, setToggle] = useState(false)

  useEffect(
    function () {
      const id = setTimeout(function () {
        const next = !toggle
        setToggle(next)
        if (next) {
          mockI18nState.supportedLngs = ['hu', 'en']
        } else {
          mockI18nState.supportedLngs = ['hu']
        }
        setRefreshKey(function (k) {
          return k + 1
        })
      }, delay)

      return function () {
        clearTimeout(id)
      }
    },
    [toggle, delay]
  )

  return <SettingsLanguageSelector key={refreshKey} />
}

// --------------------------------- TESTS ---------------------------------
describe('SettingsLanguageSelector - @testing-library/react', () => {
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
    // reset i18n mock state before each test
    mockI18nState.supportedLngs = ['hu', 'en', 'de', 'cimode', null]
    mockI18nState.resolvedLanguage = 'hu-HU'
    mockI18nState.language = 'hu-HU'
    mockI18nState.changeLanguage = jest.fn()
  })

  afterEach(() => {
    jest.clearAllMocks()
    jest.useRealTimers()
  })

  // ========== 1. SNAPSHOT TESTS ==========
  describe('Snapshots', () => {
    it('snapshot: default state with supported languages from i18n', () => {
      const { container } = render(<SettingsLanguageSelector />)
      expect(container.firstChild).toMatchSnapshot('default-languages')
    })

    it('snapshot: only one supported language', () => {
      mockI18nState.supportedLngs = ['hu']
      const { container } = render(<SettingsLanguageSelector />)
      expect(container.firstChild).toMatchSnapshot('single-language')
    })

    it('snapshot: no supportedLngs defined (fallback empty list)', () => {
      mockI18nState.supportedLngs = null
      const { container } = render(<SettingsLanguageSelector />)
      expect(container.firstChild).toMatchSnapshot('no-supported-languages')
    })

    it('snapshot: prop variants matrix via different i18n states', () => {
      const variants = [
        {
          supportedLngs: ['hu', 'en'],
          resolvedLanguage: 'hu-HU',
          language: 'hu-HU',
        },
        {
          supportedLngs: ['en', 'de'],
          resolvedLanguage: 'en-US',
          language: 'hu-HU',
        },
        {
          supportedLngs: ['hu', 'en', 'de'],
          resolvedLanguage: null,
          language: 'de-DE',
        },
      ]

      variants.forEach(function (cfg, idx) {
        mockI18nState.supportedLngs = cfg.supportedLngs
        mockI18nState.resolvedLanguage = cfg.resolvedLanguage
        mockI18nState.language = cfg.language

        const { container } = render(<SettingsLanguageSelector />)
        expect(container.firstChild).toMatchSnapshot(
          'prop-variant-' + idx.toString()
        )
      })
    })

    it('snapshot: error boundary fallback when wrapped component throws', () => {
      const { container } = render(
        <ErrorBoundary fallback="EB Fallback">
          <BrokenSettingsLanguageSelector shouldThrow={true} />
        </ErrorBoundary>
      )
      expect(container.firstChild).toMatchSnapshot('error-boundary-fallback')
    })
  })

  // ========== 2. BEHAVIOR TESTS ==========
  describe('Behavior', () => {
    it('behavior: label uses t("settingsLanguage")', () => {
      render(<SettingsLanguageSelector />)

      const typo = screen.getByTestId('mui-typography')
      expect(typo).toHaveTextContent('t:settingsLanguage')
    })

    it('behavior: SUPPORTED filters out falsy and "cimode"', () => {
      mockI18nState.supportedLngs = ['hu', '', 'en', 'cimode', null, 'de']

      render(<SettingsLanguageSelector />)

      const items = screen.getAllByTestId('mui-menuitem')
      // Should only include "hu", "en", "de"
      expect(items.length).toBe(3)
    })

    it('behavior: language labels use t("languages.code", defaultValue)', () => {
      mockI18nState.supportedLngs = ['hu', 'en']

      render(<SettingsLanguageSelector />)

      const items = screen.getAllByTestId('mui-menuitem')

      expect(items[0]).toHaveTextContent('L:hu:HU')
      expect(items[1]).toHaveTextContent('L:en:EN')
    })

    it('behavior: currLang derived from resolvedLanguage ("en-US" - "en")', () => {
      mockI18nState.supportedLngs = ['hu', 'en', 'de']
      mockI18nState.resolvedLanguage = 'en-US'
      mockI18nState.language = 'hu-HU'

      render(<SettingsLanguageSelector />)

      const select = screen.getByTestId('mui-select')
      expect(select).toHaveValue('en')
    })

    it('behavior: if resolvedLanguage missing, currLang uses language ("de-DE" - "de")', () => {
      mockI18nState.resolvedLanguage = null
      mockI18nState.language = 'de-DE'
      mockI18nState.supportedLngs = ['hu', 'de']

      render(<SettingsLanguageSelector />)

      const select = screen.getByTestId('mui-select')
      expect(select).toHaveValue('de')
    })

    it('behavior: if both resolvedLanguage and language missing, currLang defaults to "hu"', () => {
      mockI18nState.resolvedLanguage = null
      mockI18nState.language = null
      mockI18nState.supportedLngs = ['hu', 'en']

      render(<SettingsLanguageSelector />)

      const select = screen.getByTestId('mui-select')
      expect(select).toHaveValue('hu')
    })

    it('behavior: changing Select value calls i18n.changeLanguage with new code', () => {
      mockI18nState.supportedLngs = ['hu', 'en', 'de']
      mockI18nState.resolvedLanguage = 'hu-HU'

      render(<SettingsLanguageSelector />)

      const select = screen.getByTestId('mui-select')

      fireEvent.change(select, { target: { value: 'en' } })

      expect(mockI18nState.changeLanguage).toHaveBeenCalledTimes(1)
      expect(mockI18nState.changeLanguage).toHaveBeenCalledWith('en')
    })

    it('behavior: async - supported languages loaded via Promise and component updates', async () => {
      const fetchFn = jest.fn(function () {
        return Promise.resolve(['hu', 'en', 'fr'])
      })

      render(<AsyncLangHarness fetchFn={fetchFn} />)

      expect(screen.getByTestId('async-state')).toHaveTextContent('idle')

      fireEvent.click(screen.getByTestId('load-langs'))

      expect(screen.getByTestId('async-state')).toHaveTextContent('loading')

      await waitFor(function () {
        expect(screen.getByTestId('async-state')).toHaveTextContent('loaded')
      })

      const items = screen.getAllByTestId('mui-menuitem')
      expect(items.length).toBe(3)
      expect(items[2]).toHaveTextContent('L:fr:FR')
    })

    it('behavior: async - Promise rejects and error state is set', async () => {
      const fetchFn = jest.fn(function () {
        return Promise.reject(new Error('Network fail'))
      })

      render(<AsyncLangHarness fetchFn={fetchFn} />)

      fireEvent.click(screen.getByTestId('load-langs'))

      await waitFor(function () {
        expect(screen.getByTestId('async-state')).toHaveTextContent(
          'error:Network fail'
        )
      })
    })

    it('behavior: timers - jest.useFakeTimers + advanceTimersByTime toggles supported languages', () => {
      jest.useFakeTimers()

      mockI18nState.supportedLngs = ['hu']

      render(<TimerLangHarness delay={300} />)

      let items = screen.getAllByTestId('mui-menuitem')
      expect(items.length).toBe(1)

      act(() => {
        jest.advanceTimersByTime(299)
      })

      items = screen.getAllByTestId('mui-menuitem')
      expect(items.length).toBe(1)

      act(() => {
        jest.advanceTimersByTime(1)
      })

      // After first tick we expect ['hu', 'en']
      items = screen.getAllByTestId('mui-menuitem')
      expect(items.length).toBe(2)

      jest.useRealTimers()
    })

    it('behavior: error boundary catches wrapped component error', () => {
      render(
        <ErrorBoundary fallback="Caught!">
          <BrokenSettingsLanguageSelector shouldThrow={true} />
        </ErrorBoundary>
      )

      expect(screen.getByText('Caught!')).toBeInTheDocument()
    })
  })

  // ========== 3. EDGE CASES ==========
  describe('Edge cases', () => {
    it('edge: supportedLngs includes only invalid entries - no MenuItem rendered', () => {
      mockI18nState.supportedLngs = ['cimode', '', null]

      render(<SettingsLanguageSelector />)

      const items = screen.queryAllByTestId('mui-menuitem')
      expect(items.length).toBe(0)
    })

    it('edge: large number of supported languages renders without crashing', () => {
      const langs = []
      for (let i = 0; i < 50; i += 1) {
        langs.push('l' + i.toString())
      }
      mockI18nState.supportedLngs = langs

      render(<SettingsLanguageSelector />)

      const items = screen.getAllByTestId('mui-menuitem')
      expect(items.length).toBe(50)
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

      render(<SettingsLanguageSelector />)

      const select = screen.getByTestId('mui-select')
      expect(select).toBeInTheDocument()

      if (originalHidden) {
        Object.defineProperty(Document.prototype, 'hidden', originalHidden)
      }
    })

    it('edge: flapping supported languages - first one set, then expanded', async () => {
      const fetchFn = jest.fn()
      const calls = [
        function () {
          return Promise.resolve(['hu'])
        },
        function () {
          return Promise.resolve(['hu', 'en', 'de'])
        },
      ]
      let idx = 0

      fetchFn.mockImplementation(function () {
        const fn = calls[idx]
        idx += 1
        return fn()
      })

      const { rerender } = render(<AsyncLangHarness fetchFn={fetchFn} />)

      // First load
      fireEvent.click(screen.getByTestId('load-langs'))

      await waitFor(function () {
        expect(screen.getByTestId('async-state')).toHaveTextContent('loaded')
      })

      let items = screen.getAllByTestId('mui-menuitem')
      expect(items.length).toBe(1)

      // Second load
      idx = 1
      rerender(<AsyncLangHarness fetchFn={fetchFn} />)

      fireEvent.click(screen.getByTestId('load-langs'))

      await waitFor(function () {
        expect(screen.getByTestId('async-state')).toHaveTextContent('loaded')
      })

      items = screen.getAllByTestId('mui-menuitem')
      expect(items.length).toBe(3)
    })

    it('edge: rapid language state changes stabilize correctly', () => {
      const { rerender } = render(<SettingsLanguageSelector />)

      mockI18nState.supportedLngs = ['hu', 'en']
      rerender(<SettingsLanguageSelector />)
      let items = screen.getAllByTestId('mui-menuitem')
      expect(items.length).toBe(2)

      mockI18nState.supportedLngs = ['hu', 'en', 'de']
      rerender(<SettingsLanguageSelector />)
      items = screen.getAllByTestId('mui-menuitem')
      expect(items.length).toBe(3)

      mockI18nState.supportedLngs = ['hu']
      rerender(<SettingsLanguageSelector />)
      items = screen.getAllByTestId('mui-menuitem')
      expect(items.length).toBe(1)
    })
  })

  // ========== 4. GUARDS & CONDITIONAL RENDERING ==========
  describe('Guards & Conditional Rendering', () => {
    it('guard: ListItem root has expected layout sx', () => {
      render(<SettingsLanguageSelector />)

      const root = screen.getByTestId('mui-listitem')
      const sx = JSON.parse(root.getAttribute('data-sx'))

      expect(sx.alignItems).toBe('center')
    })

    it('guard: Typography has correct variant for title', () => {
      render(<SettingsLanguageSelector />)

      const typo = screen.getByTestId('mui-typography')
      expect(typo).toHaveAttribute('data-variant', 'h7')
    })

    it('guard: Select uses size="small" and has expected sx props', () => {
      render(<SettingsLanguageSelector />)

      const select = screen.getByTestId('mui-select')
      const sx = JSON.parse(select.getAttribute('data-sx'))

      expect(select).toHaveAttribute('data-size', 'small')
      expect(sx.width).toBe('150px')
      expect(sx.bgcolor).toBe('background.default')
      expect(sx['& .MuiSelect-select'].py).toBe(0.75)
    })

    it('guard: current language value on Select matches computed currLang', () => {
      mockI18nState.supportedLngs = ['hu', 'en']
      mockI18nState.resolvedLanguage = 'en-US'
      mockI18nState.language = 'hu-HU'

      render(<SettingsLanguageSelector />)

      const select = screen.getByTestId('mui-select')
      expect(select).toHaveValue('en')
    })
  })

  // ========== 5. QUALITY CHECKS ==========
  describe('Quality checks', () => {
    it('quality: multiple SettingsLanguageSelector instances render independently', () => {
      mockI18nState.supportedLngs = ['hu', 'en']

      render(
        <div>
          <SettingsLanguageSelector />
          <SettingsLanguageSelector />
        </div>
      )

      const selects = screen.getAllByTestId('mui-select')
      expect(selects.length).toBe(2)
    })

    it('quality: unmount does not throw', () => {
      const { unmount } = render(<SettingsLanguageSelector />)

      expect(function () {
        unmount()
      }).not.toThrow()
    })

    it('quality: re-mounting after unmount works correctly', () => {
      const { unmount } = render(<SettingsLanguageSelector />)

      unmount()

      render(<SettingsLanguageSelector />)

      const select = screen.getByTestId('mui-select')
      expect(select).toBeInTheDocument()
    })
  })
})
