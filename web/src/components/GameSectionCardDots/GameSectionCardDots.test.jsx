import React, { useState, useEffect } from 'react'

import { render, screen, fireEvent, waitFor, act } from '@testing-library/react'
import '@testing-library/jest-dom'

// ---- Mock MUI components ----
jest.mock('@mui/material', () => {
  const React = require('react')
  return {
    Box: ({ children, sx, component, ...props }) => {
      const Tag = component || 'div'
      return React.createElement(
        Tag,
        {
          'data-testid': 'mui-box',
          'data-sx': JSON.stringify(sx),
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
        t: function (key) {
          return key
        },
        i18n: {},
        ready: true,
      }
    },
    Trans: function TransMock(props) {
      return React.createElement('span', null, props.children)
    },
  }
})

// ---- Component under test ----
import GameSectionCardDots from './GameSectionCardDots'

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

function BrokenGameSectionCardDots({ shouldThrow, ...props }) {
  if (shouldThrow) {
    throw new Error('Boom')
  }
  return React.createElement(GameSectionCardDots, props)
}

function StatefulDots() {
  const [active, setActive] = useState(0)

  return (
    <GameSectionCardDots
      count={3}
      active={active}
      onSelect={function (index) {
        setActive(index)
      }}
    />
  )
}

function AsyncDotsHarness({ fetchFn }) {
  const [active, setActive] = useState(0)
  const [result, setResult] = useState(null)

  const handleSelect = function (index) {
    setActive(index)
    fetchFn(index)
      .then(function (value) {
        setResult(value)
      })
      .catch(function () {
        setResult('error')
      })
  }

  return (
    <>
      <GameSectionCardDots count={3} active={active} onSelect={handleSelect} />
      <div data-testid="async-result">{result || 'idle'}</div>
    </>
  )
}

function TimerDotsHarness({ delay, onTick }) {
  const [count, setCount] = useState(0)

  useEffect(
    function () {
      const id = setTimeout(function () {
        const next = count + 1
        setCount(next)
        if (onTick) {
          onTick(next)
        }
      }, delay)

      return function () {
        clearTimeout(id)
      }
    },
    [count, delay, onTick]
  )

  return (
    <GameSectionCardDots
      count={5}
      active={count % 5}
      onSelect={function () {}}
    />
  )
}

// --------------------------------- TESTS ---------------------------------
describe('GameSectionCardDots - @testing-library/react', () => {
  // Suppress noisy React error boundary logs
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

  afterEach(() => {
    jest.clearAllMocks()
    jest.useRealTimers()
  })

  // ========== 1. SNAPSHOT TESTS ==========
  describe('Snapshots', () => {
    it('snapshot: default props (no dots)', () => {
      const { container } = render(<GameSectionCardDots />)
      expect(container.firstChild).toMatchSnapshot('default-props')
    })

    it('snapshot: three dots, first active', () => {
      const { container } = render(<GameSectionCardDots count={3} active={0} />)
      expect(container.firstChild).toMatchSnapshot('three-dots-first-active')
    })

    it('snapshot: custom size and spacing, middle active', () => {
      const { container } = render(
        <GameSectionCardDots
          count={5}
          active={2}
          size={16}
          spacing={12}
          sx={{ mt: '24px' }}
        />
      )
      expect(container.firstChild).toMatchSnapshot(
        'custom-size-spacing-middle-active'
      )
    })

    it('snapshot: zero count explicitly', () => {
      const { container } = render(<GameSectionCardDots count={0} active={0} />)
      expect(container.firstChild).toMatchSnapshot('zero-count')
    })

    it('snapshot: prop variants matrix', () => {
      const variants = [
        { count: 1, active: 0 },
        { count: 4, active: 3, size: 10 },
        { count: 6, active: 1, spacing: 4 },
        { count: 3, active: 5 }, // active out of range
      ]

      variants.forEach(function (props, idx) {
        const { container } = render(<GameSectionCardDots {...props} />)
        expect(container.firstChild).toMatchSnapshot(
          'prop-variant-' + idx.toString()
        )
      })
    })

    it('snapshot: error boundary fallback when wrapped component throws', () => {
      const { container } = render(
        <ErrorBoundary fallback="EB Fallback">
          <BrokenGameSectionCardDots shouldThrow={true} count={3} active={1} />
        </ErrorBoundary>
      )
      expect(container.firstChild).toMatchSnapshot('error-boundary-fallback')
    })
  })

  // ========== 2. BEHAVIOR TESTS ==========
  describe('Behavior', () => {
    it('behavior: renders given number of dots with correct roles and labels', () => {
      render(<GameSectionCardDots count={4} active={0} />)

      const list = screen.getByRole('tablist')
      expect(list).toBeInTheDocument()
      expect(list).toHaveAttribute('aria-label', 'pagination')

      const tabs = screen.getAllByRole('tab')
      expect(tabs.length).toBe(4)
      expect(tabs[0]).toHaveAttribute('aria-label', '1')
      expect(tabs[3]).toHaveAttribute('aria-label', '4')
    })

    it('behavior: clicking a dot calls onSelect with correct index', () => {
      const onSelect = jest.fn()

      render(<GameSectionCardDots count={3} active={0} onSelect={onSelect} />)

      const tabs = screen.getAllByRole('tab')
      fireEvent.click(tabs[2])

      expect(onSelect).toHaveBeenCalledTimes(1)
      expect(onSelect).toHaveBeenCalledWith(2)
    })

    it('behavior: active dot has aria-current="true"', () => {
      render(<GameSectionCardDots count={3} active={1} />)

      const tabs = screen.getAllByRole('tab')
      expect(tabs[0]).not.toHaveAttribute('aria-current')
      expect(tabs[1]).toHaveAttribute('aria-current', 'true')
      expect(tabs[2]).not.toHaveAttribute('aria-current')
    })

    it('behavior: stateful harness updates active dot on click', () => {
      render(<StatefulDots />)

      let tabs = screen.getAllByRole('tab')
      expect(tabs[0]).toHaveAttribute('aria-current', 'true')

      fireEvent.click(tabs[1])

      tabs = screen.getAllByRole('tab')
      expect(tabs[1]).toHaveAttribute('aria-current', 'true')
      expect(tabs[0]).not.toHaveAttribute('aria-current')
    })

    it('behavior: prop change updates which dot is active', () => {
      const { rerender } = render(<GameSectionCardDots count={4} active={0} />)

      let tabs = screen.getAllByRole('tab')
      expect(tabs[0]).toHaveAttribute('aria-current', 'true')

      rerender(<GameSectionCardDots count={4} active={3} />)

      tabs = screen.getAllByRole('tab')
      expect(tabs[3]).toHaveAttribute('aria-current', 'true')
      expect(tabs[0]).not.toHaveAttribute('aria-current')
    })

    it('behavior: clicking without onSelect does not throw', () => {
      render(<GameSectionCardDots count={2} active={0} />)

      const tabs = screen.getAllByRole('tab')

      expect(function () {
        fireEvent.click(tabs[1])
      }).not.toThrow()
    })

    it('behavior: async - promise resolves successfully', async () => {
      const fetchFn = jest.fn(function (index) {
        return Promise.resolve('ok-' + index.toString())
      })

      render(<AsyncDotsHarness fetchFn={fetchFn} />)

      expect(screen.getByTestId('async-result')).toHaveTextContent('idle')

      const tabs = screen.getAllByRole('tab')
      fireEvent.click(tabs[1])

      await waitFor(function () {
        expect(screen.getByTestId('async-result')).toHaveTextContent('ok-1')
      })
    })

    it('behavior: async - promise rejects with error', async () => {
      const fetchFn = jest.fn(function () {
        return Promise.reject(new Error('Network error'))
      })

      render(<AsyncDotsHarness fetchFn={fetchFn} />)

      const tabs = screen.getAllByRole('tab')
      fireEvent.click(tabs[0])

      await waitFor(function () {
        expect(screen.getByTestId('async-result')).toHaveTextContent('error')
      })
    })

    it('behavior: timers - jest.useFakeTimers + advanceTimersByTime', () => {
      jest.useFakeTimers()
      const onTick = jest.fn()

      render(<TimerDotsHarness delay={300} onTick={onTick} />)

      let tabs = screen.getAllByRole('tab')
      // initial active index: 0
      expect(tabs[0]).toHaveAttribute('aria-current', 'true')

      act(() => {
        jest.advanceTimersByTime(299)
      })
      expect(onTick).not.toHaveBeenCalled()

      act(() => {
        jest.advanceTimersByTime(1)
      })

      expect(onTick).toHaveBeenCalledWith(1)

      tabs = screen.getAllByRole('tab')
      // after one tick, active index should be 1 (1 % 5)
      expect(tabs[1]).toHaveAttribute('aria-current', 'true')

      jest.useRealTimers()
    })

    it('behavior: error boundary catches wrapped component error', () => {
      render(
        <ErrorBoundary fallback="Caught!">
          <BrokenGameSectionCardDots shouldThrow={true} count={3} active={0} />
        </ErrorBoundary>
      )

      expect(screen.getByText('Caught!')).toBeInTheDocument()
    })
  })

  // ========== 3. EDGE CASES ==========
  describe('Edge cases', () => {
    it('edge: count = 0 renders no tabs', () => {
      render(<GameSectionCardDots count={0} active={0} />)

      const tabs = screen.queryAllByRole('tab')
      expect(tabs.length).toBe(0)
    })

    it('edge: active index greater than count results in no active tab', () => {
      render(<GameSectionCardDots count={3} active={10} />)

      const tabs = screen.getAllByRole('tab')
      tabs.forEach(function (tab) {
        expect(tab).not.toHaveAttribute('aria-current')
      })
    })

    it('edge: negative active index results in no active tab', () => {
      render(<GameSectionCardDots count={3} active={-1} />)

      const tabs = screen.getAllByRole('tab')
      tabs.forEach(function (tab) {
        expect(tab).not.toHaveAttribute('aria-current')
      })
    })

    it('edge: large count renders many dots without crashing', () => {
      render(<GameSectionCardDots count={50} active={25} />)

      const tabs = screen.getAllByRole('tab')
      expect(tabs.length).toBe(50)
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

      render(<GameSectionCardDots count={3} active={1} />)

      const tabs = screen.getAllByRole('tab')
      expect(tabs.length).toBe(3)

      if (originalHidden) {
        Object.defineProperty(Document.prototype, 'hidden', originalHidden)
      }
    })

    it('edge: rapid prop changes stabilize correctly', () => {
      const { rerender } = render(<GameSectionCardDots count={2} active={0} />)

      let tabs = screen.getAllByRole('tab')
      expect(tabs[0]).toHaveAttribute('aria-current', 'true')

      rerender(<GameSectionCardDots count={4} active={3} />)

      tabs = screen.getAllByRole('tab')
      expect(tabs.length).toBe(4)
      expect(tabs[3]).toHaveAttribute('aria-current', 'true')

      rerender(<GameSectionCardDots count={1} active={0} />)

      tabs = screen.getAllByRole('tab')
      expect(tabs.length).toBe(1)
      expect(tabs[0]).toHaveAttribute('aria-current', 'true')
    })
  })

  // ========== 4. GUARDS & CONDITIONAL RENDERING ==========
  describe('Guards & Conditional Rendering', () => {
    it('guard: count controls number of rendered dots', () => {
      const { rerender } = render(<GameSectionCardDots count={1} active={0} />)

      let tabs = screen.getAllByRole('tab')
      expect(tabs.length).toBe(1)

      rerender(<GameSectionCardDots count={3} active={0} />)

      tabs = screen.getAllByRole('tab')
      expect(tabs.length).toBe(3)
    })

    it('guard: only one dot can be active at a time', () => {
      render(<GameSectionCardDots count={5} active={2} />)

      const tabs = screen.getAllByRole('tab')
      const activeTabs = tabs.filter(function (tab) {
        return tab.getAttribute('aria-current') === 'true'
      })

      expect(activeTabs.length).toBe(1)
      expect(activeTabs[0]).toBe(tabs[2])
    })

    it('guard: sx size and spacing props are applied to Box sx', () => {
      render(
        <GameSectionCardDots count={3} active={1} size={16} spacing={10} />
      )

      const allBoxes = screen.getAllByTestId('mui-box')

      // Root Box (tablist)
      const root = allBoxes.find(function (node) {
        return node.getAttribute('role') === 'tablist'
      })
      const rootSx = JSON.parse(root.getAttribute('data-sx'))
      expect(rootSx.gap).toBe('10px')

      // One of the dot Boxes
      const tabs = screen.getAllByRole('tab')
      const dotSx = JSON.parse(tabs[0].getAttribute('data-sx'))

      expect(dotSx.width).toBe(16)
      expect(dotSx.height).toBe(16)
    })

    it('guard: active dot has full opacity and inactive dots are semi-transparent', () => {
      render(<GameSectionCardDots count={3} active={1} />)

      const tabs = screen.getAllByRole('tab')
      const sx0 = JSON.parse(tabs[0].getAttribute('data-sx'))
      const sx1 = JSON.parse(tabs[1].getAttribute('data-sx'))
      const sx2 = JSON.parse(tabs[2].getAttribute('data-sx'))

      expect(sx1.opacity).toBe(1)
      expect(sx0.opacity).toBe(0.4)
      expect(sx2.opacity).toBe(0.4)
    })
  })

  // ========== 5. ADDITIONAL QUALITY CHECKS ==========
  describe('Quality checks', () => {
    it('quality: multiple GameSectionCardDots instances render independently', () => {
      render(
        <div>
          <GameSectionCardDots count={2} active={0} />
          <GameSectionCardDots count={3} active={2} />
        </div>
      )

      const lists = screen.getAllByRole('tablist')
      expect(lists.length).toBe(2)

      const allTabs = screen.getAllByRole('tab')
      expect(allTabs.length).toBe(5)
    })

    it('quality: unmount does not throw', () => {
      const { unmount } = render(<GameSectionCardDots count={3} active={1} />)

      expect(function () {
        unmount()
      }).not.toThrow()
    })

    it('quality: re-mounting after unmount works correctly', () => {
      const { unmount } = render(<GameSectionCardDots count={2} active={0} />)

      unmount()

      render(<GameSectionCardDots count={4} active={3} />)

      const tabs = screen.getAllByRole('tab')
      expect(tabs.length).toBe(4)
      expect(tabs[3]).toHaveAttribute('aria-current', 'true')
    })

    it('quality: accessibility attributes are properly set on root', () => {
      render(<GameSectionCardDots count={3} active={1} />)

      const list = screen.getByRole('tablist')
      expect(list).toHaveAttribute('aria-label', 'pagination')
    })
  })
})
