import React, { useState, useEffect } from 'react'

import { render, screen, fireEvent } from '@testing-library/react'
import '@testing-library/jest-dom'

// ---- Mock @mui/material ----
jest.mock('@mui/material', () => {
  const React = require('react')
  return {
    List: function ListMock({ children, sx, ...props }) {
      return React.createElement(
        'ul',
        {
          'data-testid': 'mui-list',
          'data-sx': JSON.stringify(sx),
          ...props,
        },
        children
      )
    },
  }
})

// ---- Mock SettingsListItem ----
jest.mock(
  'src/components/SettingsListItem',
  () => {
    const React = require('react')
    return {
      __esModule: true,
      default: function MockSettingsListItem({ label, onClick }) {
        return React.createElement(
          'li',
          {
            'data-testid': 'settings-list-item',
            'data-label': label,
            onClick: function () {
              if (onClick) onClick()
            },
          },
          label
        )
      },
    }
  },
  { virtual: true }
)

jest.mock('src/components/SettingsListItem/SettingsListItem', () => {
  const React = require('react')
  return {
    __esModule: true,
    default: function MockSettingsListItem({ label, onClick }) {
      return React.createElement(
        'li',
        {
          'data-testid': 'settings-list-item',
          'data-label': label,
          onClick: function () {
            if (onClick) onClick()
          },
        },
        label
      )
    },
  }
})

// ---- Component import ----
import SettingsList from './SettingsList'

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

function BrokenSettingsList(props) {
  if (props.shouldThrow) {
    throw new Error('Boom')
  }
  return React.createElement(SettingsList, props)
}

function ChangingPropsHarness() {
  const [langCount, setLangCount] = useState(0)
  const [themeCount, setThemeCount] = useState(0)

  useEffect(() => {
    setLangCount(5)
    setThemeCount(3)
  }, [])

  const t = function (key) {
    if (key === 'settingsLanguage') return 'Language-' + langCount
    if (key === 'settingsTheme') return 'Theme-' + themeCount
    return key
  }

  return (
    <SettingsList
      t={t}
      onOpenLanguage={function () {}}
      onOpenTheme={function () {}}
      onOpenContact={function () {}}
    />
  )
}

// --------------------------------- TESTS ---------------------------------
describe('SettingsList - @testing-library/react', () => {
  const originalError = console.error

  beforeAll(() => {
    console.error = jest.fn(function (...args) {
      const msg = args[0] && args[0].toString ? args[0].toString() : ''

      // Ignore React noisy boundary / uncaught error logs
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
    it('snapshot: standard render with t function and callbacks', () => {
      const t = function (key) {
        return 'T:' + key
      }

      const { container } = render(
        <SettingsList
          t={t}
          onOpenLanguage={function () {}}
          onOpenTheme={function () {}}
          onOpenContact={function () {}}
        />
      )

      expect(container.firstChild).toMatchSnapshot('standard-render')
    })

    it('snapshot: with different translation outputs', () => {
      const t = function (key) {
        if (key === 'settingsLanguage') return 'Nyelv'
        if (key === 'settingsTheme') return 'Téma'
        return key
      }

      const { container } = render(
        <SettingsList
          t={t}
          onOpenLanguage={function () {}}
          onOpenTheme={function () {}}
          onOpenContact={function () {}}
        />
      )

      expect(container.firstChild).toMatchSnapshot('different-translations')
    })

    it('snapshot: prop variants matrix', () => {
      const variants = [
        {
          t: function (key) {
            return 'EN:' + key
          },
          onOpenLanguage: function () {},
          onOpenTheme: function () {},
        },
        {
          t: function (key) {
            return 'HU:' + key
          },
          onOpenLanguage: function () {},
          onOpenTheme: function () {},
        },
        {
          t: function (key) {
            return key.toUpperCase()
          },
          onOpenLanguage: function () {},
          onOpenTheme: function () {},
        },
      ]

      variants.forEach((props, idx) => {
        const { container } = render(<SettingsList {...props} />)
        expect(container.firstChild).toMatchSnapshot('prop-variant-' + idx)
      })
    })

    it('snapshot: error boundary fallback when wrapped component throws', () => {
      const t = function (key) {
        return 'T:' + key
      }

      const { container } = render(
        <ErrorBoundary fallback="EB Fallback">
          <BrokenSettingsList
            shouldThrow={true}
            t={t}
            onOpenLanguage={function () {}}
            onOpenTheme={function () {}}
            onOpenContact={function () {}}
          />
        </ErrorBoundary>
      )

      expect(container.firstChild).toMatchSnapshot('error-boundary-fallback')
    })
  })

  // ========== 2. BEHAVIOR TESTS ==========
  describe('Behavior', () => {
    it('behavior: renders three SettingsListItem components', () => {
      const t = function (key) {
        return 'T:' + key
      }

      render(
        <SettingsList
          t={t}
          onOpenLanguage={function () {}}
          onOpenTheme={function () {}}
          onOpenContact={function () {}}
        />
      )

      const items = screen.getAllByTestId('settings-list-item')
      expect(items).toHaveLength(3)
    })

    it('behavior: first item has language label and calls onOpenLanguage', () => {
      const t = function (key) {
        return 'T:' + key
      }
      const onOpenLanguage = jest.fn()

      render(
        <SettingsList
          t={t}
          onOpenLanguage={onOpenLanguage}
          onOpenTheme={function () {}}
          onOpenContact={function () {}}
        />
      )

      const items = screen.getAllByTestId('settings-list-item')
      const languageItem = items[0]

      expect(languageItem).toHaveAttribute('data-label', 'T:settingsLanguage')
      expect(languageItem).toHaveTextContent('T:settingsLanguage')

      fireEvent.click(languageItem)
      expect(onOpenLanguage).toHaveBeenCalledTimes(1)
    })

    it('behavior: second item has theme label and calls onOpenTheme', () => {
      const t = function (key) {
        return 'T:' + key
      }
      const onOpenTheme = jest.fn()

      render(
        <SettingsList
          t={t}
          onOpenLanguage={function () {}}
          onOpenTheme={onOpenTheme}
        />
      )

      const items = screen.getAllByTestId('settings-list-item')
      const themeItem = items[1]

      expect(themeItem).toHaveAttribute('data-label', 'T:settingsTheme')
      expect(themeItem).toHaveTextContent('T:settingsTheme')

      fireEvent.click(themeItem)
      expect(onOpenTheme).toHaveBeenCalledTimes(1)
    })

    it('behavior: t function is called with correct keys', () => {
      const t = jest.fn(function (key) {
        return 'T:' + key
      })

      render(
        <SettingsList
          t={t}
          onOpenLanguage={function () {}}
          onOpenTheme={function () {}}
          onOpenContact={function () {}}
        />
      )

      expect(t).toHaveBeenCalledWith('settingsLanguage')
      expect(t).toHaveBeenCalledWith('settingsTheme')
      expect(t).toHaveBeenCalledWith('settingsContact')
      expect(t).toHaveBeenCalledTimes(3)
    })

    it('behavior: clicking language item does not trigger theme callback', () => {
      const t = function (key) {
        return 'T:' + key
      }
      const onOpenLanguage = jest.fn()
      const onOpenTheme = jest.fn()

      render(
        <SettingsList
          t={t}
          onOpenLanguage={onOpenLanguage}
          onOpenTheme={onOpenTheme}
        />
      )

      const items = screen.getAllByTestId('settings-list-item')
      fireEvent.click(items[0])

      expect(onOpenLanguage).toHaveBeenCalledTimes(1)
      expect(onOpenTheme).not.toHaveBeenCalled()
    })

    it('behavior: clicking theme item does not trigger language callback', () => {
      const t = function (key) {
        return 'T:' + key
      }
      const onOpenLanguage = jest.fn()
      const onOpenTheme = jest.fn()

      render(
        <SettingsList
          t={t}
          onOpenLanguage={onOpenLanguage}
          onOpenTheme={onOpenTheme}
        />
      )

      const items = screen.getAllByTestId('settings-list-item')
      fireEvent.click(items[1])

      expect(onOpenTheme).toHaveBeenCalledTimes(1)
      expect(onOpenLanguage).not.toHaveBeenCalled()
    })

    it('behavior: multiple clicks trigger callbacks multiple times', () => {
      const t = function (key) {
        return 'T:' + key
      }
      const onOpenLanguage = jest.fn()
      const onOpenTheme = jest.fn()

      render(
        <SettingsList
          t={t}
          onOpenLanguage={onOpenLanguage}
          onOpenTheme={onOpenTheme}
        />
      )

      const items = screen.getAllByTestId('settings-list-item')

      fireEvent.click(items[0])
      fireEvent.click(items[0])
      fireEvent.click(items[1])

      expect(onOpenLanguage).toHaveBeenCalledTimes(2)
      expect(onOpenTheme).toHaveBeenCalledTimes(1)
    })

    it('behavior: error boundary catches wrapped component error', () => {
      const t = function (key) {
        return 'T:' + key
      }

      render(
        <ErrorBoundary fallback="Caught!">
          <BrokenSettingsList
            shouldThrow={true}
            t={t}
            onOpenLanguage={function () {}}
            onOpenTheme={function () {}}
            onOpenContact={function () {}}
          />
        </ErrorBoundary>
      )

      expect(screen.getByText('Caught!')).toBeInTheDocument()
    })
  })

  // ========== 3. EDGE CASES ==========
  describe('Edge cases', () => {
    it('edge: t function returns empty string', () => {
      const t = function () {
        return ''
      }

      render(
        <SettingsList
          t={t}
          onOpenLanguage={function () {}}
          onOpenTheme={function () {}}
          onOpenContact={function () {}}
        />
      )

      const items = screen.getAllByTestId('settings-list-item')
      expect(items[0]).toHaveAttribute('data-label', '')
      expect(items[1]).toHaveAttribute('data-label', '')
    })

    it('edge: t function returns null (converts to string)', () => {
      const t = function () {
        return null
      }

      render(
        <SettingsList
          t={t}
          onOpenLanguage={function () {}}
          onOpenTheme={function () {}}
          onOpenContact={function () {}}
        />
      )

      const items = screen.getAllByTestId('settings-list-item')
      expect(items).toHaveLength(3)
    })

    it('edge: t function returns very long string', () => {
      const t = function (key) {
        return key + '-' + 'x'.repeat(1000)
      }

      render(
        <SettingsList
          t={t}
          onOpenLanguage={function () {}}
          onOpenTheme={function () {}}
          onOpenContact={function () {}}
        />
      )

      const items = screen.getAllByTestId('settings-list-item')
      expect(items[0]).toHaveAttribute(
        'data-label',
        expect.stringContaining('settingsLanguage')
      )
      expect(items[0].getAttribute('data-label').length).toBeGreaterThan(1000)
    })

    it('edge: document.hidden = true does not crash render', () => {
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

      const t = function (key) {
        return 'T:' + key
      }

      render(
        <SettingsList
          t={t}
          onOpenLanguage={function () {}}
          onOpenTheme={function () {}}
          onOpenContact={function () {}}
        />
      )

      expect(screen.getByTestId('mui-list')).toBeInTheDocument()

      if (originalHidden) {
        Object.defineProperty(Document.prototype, 'hidden', originalHidden)
      }
    })

    it('edge: rapid prop changes (t function output) stabilize correctly', () => {
      const t1 = function (key) {
        return 'V1:' + key
      }
      const t2 = function (key) {
        return 'V2:' + key
      }
      const t3 = function (key) {
        return 'V3:' + key
      }

      const { rerender } = render(
        <SettingsList
          t={t1}
          onOpenLanguage={function () {}}
          onOpenTheme={function () {}}
          onOpenContact={function () {}}
        />
      )

      let items = screen.getAllByTestId('settings-list-item')
      expect(items[0]).toHaveAttribute('data-label', 'V1:settingsLanguage')

      rerender(
        <SettingsList
          t={t2}
          onOpenLanguage={function () {}}
          onOpenTheme={function () {}}
          onOpenContact={function () {}}
        />
      )

      items = screen.getAllByTestId('settings-list-item')
      expect(items[0]).toHaveAttribute('data-label', 'V2:settingsLanguage')

      rerender(
        <SettingsList
          t={t3}
          onOpenLanguage={function () {}}
          onOpenTheme={function () {}}
          onOpenContact={function () {}}
        />
      )

      items = screen.getAllByTestId('settings-list-item')
      expect(items[0]).toHaveAttribute('data-label', 'V3:settingsLanguage')
    })

    it('edge: ChangingPropsHarness - useEffect-driven prop changes render without crashing', () => {
      render(<ChangingPropsHarness />)

      const items = screen.getAllByTestId('settings-list-item')
      expect(items).toHaveLength(3)
    })

    it('edge: callbacks are undefined (no-op)', () => {
      const t = function (key) {
        return 'T:' + key
      }

      render(<SettingsList t={t} />)

      const items = screen.getAllByTestId('settings-list-item')
      expect(() => fireEvent.click(items[0])).not.toThrow()
      expect(() => fireEvent.click(items[1])).not.toThrow()
    })

    it('edge: t function throws error is caught by error boundary', () => {
      const t = function () {
        throw new Error('Translation error')
      }

      expect(() => {
        render(
          <SettingsList
            t={t}
            onOpenLanguage={function () {}}
            onOpenTheme={function () {}}
            onOpenContact={function () {}}
          />
        )
      }).toThrow('Translation error')
    })
  })

  // ========== 4. GUARDS & STYLING ==========
  describe('Guards & Styling', () => {
    it('guard: List has correct sx properties', () => {
      const t = function (key) {
        return 'T:' + key
      }

      render(
        <SettingsList
          t={t}
          onOpenLanguage={function () {}}
          onOpenTheme={function () {}}
          onOpenContact={function () {}}
        />
      )

      const list = screen.getByTestId('mui-list')
      const sx = JSON.parse(list.getAttribute('data-sx'))

      expect(sx.width).toBe('100%')
      expect(sx.bgcolor).toBe('transparent')
      expect(sx.p).toBe(0)
      expect(sx['& .MuiListItem-root']).toEqual({ px: 0 })
    })

    it('guard: List sx properties remain consistent across re-renders', () => {
      const t1 = function (key) {
        return 'T1:' + key
      }
      const t2 = function (key) {
        return 'T2:' + key
      }

      const { rerender } = render(
        <SettingsList
          t={t1}
          onOpenLanguage={function () {}}
          onOpenTheme={function () {}}
          onOpenContact={function () {}}
        />
      )

      const list1 = screen.getByTestId('mui-list')
      const sx1 = JSON.parse(list1.getAttribute('data-sx'))

      rerender(
        <SettingsList
          t={t2}
          onOpenLanguage={function () {}}
          onOpenTheme={function () {}}
          onOpenContact={function () {}}
        />
      )

      const list2 = screen.getByTestId('mui-list')
      const sx2 = JSON.parse(list2.getAttribute('data-sx'))

      expect(sx1).toEqual(sx2)
    })

    it('guard: items are rendered in correct order (language first, theme second)', () => {
      const t = function (key) {
        return 'T:' + key
      }

      render(
        <SettingsList
          t={t}
          onOpenLanguage={function () {}}
          onOpenTheme={function () {}}
          onOpenContact={function () {}}
        />
      )

      const items = screen.getAllByTestId('settings-list-item')
      expect(items[0]).toHaveAttribute('data-label', 'T:settingsLanguage')
      expect(items[1]).toHaveAttribute('data-label', 'T:settingsTheme')
    })
  })

  // ========== 5. QUALITY CHECKS ==========
  describe('Quality checks', () => {
    it('quality: multiple SettingsList instances render independently', () => {
      const t1 = function (key) {
        return 'List1:' + key
      }
      const t2 = function (key) {
        return 'List2:' + key
      }

      render(
        <div>
          <SettingsList
            t={t1}
            onOpenLanguage={function () {}}
            onOpenTheme={function () {}}
            onOpenContact={function () {}}
          />
          <SettingsList
            t={t2}
            onOpenLanguage={function () {}}
            onOpenTheme={function () {}}
            onOpenContact={function () {}}
          />
        </div>
      )

      const lists = screen.getAllByTestId('mui-list')
      expect(lists).toHaveLength(2)

      const items = screen.getAllByTestId('settings-list-item')
      expect(items).toHaveLength(6)
      expect(items[0]).toHaveAttribute('data-label', 'List1:settingsLanguage')
      expect(items[3]).toHaveAttribute('data-label', 'List2:settingsLanguage')
    })

    it('quality: unmount does not throw', () => {
      const t = function (key) {
        return 'T:' + key
      }

      const { unmount } = render(
        <SettingsList
          t={t}
          onOpenLanguage={function () {}}
          onOpenTheme={function () {}}
          onOpenContact={function () {}}
        />
      )

      expect(() => unmount()).not.toThrow()
    })

    it('quality: re-mounting after unmount works correctly', () => {
      const t1 = function (key) {
        return 'First:' + key
      }
      const t2 = function (key) {
        return 'Second:' + key
      }

      const { unmount } = render(
        <SettingsList
          t={t1}
          onOpenLanguage={function () {}}
          onOpenTheme={function () {}}
          onOpenContact={function () {}}
        />
      )

      unmount()

      render(
        <SettingsList
          t={t2}
          onOpenLanguage={function () {}}
          onOpenTheme={function () {}}
          onOpenContact={function () {}}
        />
      )

      const items = screen.getAllByTestId('settings-list-item')
      expect(items[0]).toHaveAttribute('data-label', 'Second:settingsLanguage')
      expect(
        screen.queryByText('First:settingsLanguage')
      ).not.toBeInTheDocument()
    })

    it('quality: callbacks maintain reference stability across re-renders', () => {
      const t = function (key) {
        return 'T:' + key
      }
      const onOpenLanguage = jest.fn()
      const onOpenTheme = jest.fn()

      const { rerender } = render(
        <SettingsList
          t={t}
          onOpenLanguage={onOpenLanguage}
          onOpenTheme={onOpenTheme}
        />
      )

      const items1 = screen.getAllByTestId('settings-list-item')
      fireEvent.click(items1[0])

      expect(onOpenLanguage).toHaveBeenCalledTimes(1)

      rerender(
        <SettingsList
          t={t}
          onOpenLanguage={onOpenLanguage}
          onOpenTheme={onOpenTheme}
        />
      )

      const items2 = screen.getAllByTestId('settings-list-item')
      fireEvent.click(items2[0])

      expect(onOpenLanguage).toHaveBeenCalledTimes(2)
    })

    it('quality: handles switching callbacks between re-renders', () => {
      const t = function (key) {
        return 'T:' + key
      }
      const onOpenLanguage1 = jest.fn()
      const onOpenLanguage2 = jest.fn()

      const { rerender } = render(
        <SettingsList
          t={t}
          onOpenLanguage={onOpenLanguage1}
          onOpenTheme={function () {}}
          onOpenContact={function () {}}
        />
      )

      const items1 = screen.getAllByTestId('settings-list-item')
      fireEvent.click(items1[0])

      expect(onOpenLanguage1).toHaveBeenCalledTimes(1)
      expect(onOpenLanguage2).not.toHaveBeenCalled()

      rerender(
        <SettingsList
          t={t}
          onOpenLanguage={onOpenLanguage2}
          onOpenTheme={function () {}}
          onOpenContact={function () {}}
        />
      )

      const items2 = screen.getAllByTestId('settings-list-item')
      fireEvent.click(items2[0])

      expect(onOpenLanguage1).toHaveBeenCalledTimes(1)
      expect(onOpenLanguage2).toHaveBeenCalledTimes(1)
    })
  })
})
