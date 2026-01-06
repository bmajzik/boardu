import React, { useEffect, useState } from 'react'

import { render, screen, fireEvent, waitFor, act } from '@testing-library/react'
import '@testing-library/jest-dom'

// ------- MUI mock -------
jest.mock('@mui/material', () => {
  const React = require('react')
  return {
    Box: ({ children, sx, ...props }) =>
      React.createElement(
        'div',
        {
          'data-testid': 'mui-box',
          'data-sx': JSON.stringify(sx),
          ...props,
        },
        children
      ),
    Typography: ({ children, variant, sx, ...props }) =>
      React.createElement(
        'span',
        {
          'data-testid': 'mui-typography',
          'data-variant': variant,
          'data-sx': JSON.stringify(sx),
          ...props,
        },
        children
      ),
  }
})

// ------- Mock styled components -------
jest.mock('./GameCard.styles', () => {
  const React = require('react')
  return {
    StyledGameCardContainer: ({ children, sx, compact, ...props }) =>
      React.createElement(
        'div',
        {
          'data-testid': 'styled-game-card-container',
          'data-sx': JSON.stringify(sx),
          'data-compact': compact,
          ...props,
        },
        children
      ),
    CardInterior: ({ children, ...props }) =>
      React.createElement(
        'div',
        {
          'data-testid': 'card-interior',
          ...props,
        },
        children
      ),
    CornerIndicator: ({ children, position, ...props }) =>
      React.createElement(
        'div',
        {
          'data-testid': 'corner-indicator',
          'data-position': position,
          ...props,
        },
        children
      ),
    CornerLetter: ({ children, ...props }) =>
      React.createElement(
        'span',
        {
          'data-testid': 'corner-letter',
          ...props,
        },
        children
      ),
    CornerSuit: ({ children, ...props }) =>
      React.createElement(
        'span',
        {
          'data-testid': 'corner-suit',
          ...props,
        },
        children
      ),
    ComingSoonRibbon: ({ children, ...props }) =>
      React.createElement(
        'div',
        {
          'data-testid': 'coming-soon-ribbon',
          ...props,
        },
        children
      ),
    ComingSoonBadge: ({ children, ...props }) =>
      React.createElement(
        'div',
        {
          'data-testid': 'coming-soon-badge',
          ...props,
        },
        children
      ),
  }
})

// ------- Mock react-i18next -------
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key) => key,
  }),
}))

// ------- Component under test -------
import GameCard from './GameCard'

// ------- Test helpers -------
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }
  static getDerivedStateFromError() {
    return { hasError: true }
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

function BrokenChild({ shouldThrow }) {
  if (shouldThrow) throw new Error('Boom')
  return React.createElement('span', null, 'ok')
}

// Async child embedded inside GameCard
function AsyncChild({ fetchFn }) {
  const [res, setRes] = useState(null)
  const [err, setErr] = useState(null)
  const run = function () {
    fetchFn()
      .then(function (d) {
        setRes(d)
      })
      .catch(function (e) {
        setErr(e.message)
      })
  }
  return (
    <div>
      <button data-testid="async-run" onClick={run}>
        Run
      </button>
      <div data-testid="async-res">{res || 'none'}</div>
      {err && <div data-testid="async-err">{err}</div>}
    </div>
  )
}

// Timer child to demonstrate timers within wrapper
function TimerChild({ delay = 250, onTick }) {
  const [count, setCount] = useState(0)
  useEffect(() => {
    const id = setTimeout(function () {
      const next = count + 1
      setCount(next)
      if (onTick) onTick(next)
    }, delay)
    return function () {
      clearTimeout(id)
    }
  }, [count, delay, onTick])
  return <div data-testid="timer">Count: {count}</div>
}

// ------- Silence console.error for expected ErrorBoundary logs -------
const originalError = console.error
beforeAll(() => {
  console.error = jest.fn(function (...args) {
    const s = args[0] && args[0].toString ? args[0].toString() : ''
    if (
      s.includes('Error: Uncaught') ||
      s.includes('The above error occurred') ||
      s.includes('React will try to recreate')
    ) {
      return
    }
    originalError.call(console, ...args)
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
describe('GameCard — Snapshots', () => {
  it('snapshot: happy path (default compact=false)', () => {
    const { container } = render(
      <GameCard>
        <div>Content</div>
      </GameCard>
    )
    expect(container.firstChild).toMatchSnapshot('happy-default')
  })

  it('snapshot: compact=true', () => {
    const { container } = render(
      <GameCard compact={true}>
        <div>Compact</div>
      </GameCard>
    )
    expect(container.firstChild).toMatchSnapshot('compact-true')
  })

  it('snapshot: with custom sx object', () => {
    const { container } = render(
      <GameCard sx={{ border: 1, height: 123 }}>
        <div>Styled</div>
      </GameCard>
    )
    expect(container.firstChild).toMatchSnapshot('sx-object')
  })

  it('snapshot: prop matrix variants', () => {
    const variants = [
      { compact: false, sx: { m: 1 } },
      { compact: true, sx: { p: 3 } },
      { compact: false, sx: [{ m: 2 }, { px: 1 }] },
      { compact: true, sx: [{ height: 88 }, { boxShadow: 2 }] },
    ]
    variants.forEach((p, i) => {
      const { container } = render(<GameCard {...p}>V{i}</GameCard>)
      expect(container.firstChild).toMatchSnapshot('variant-' + i)
    })
  })

  it('snapshot: error boundary fallback when child throws', () => {
    const { container } = render(
      <ErrorBoundary fallback="EB-Fallback">
        <GameCard>
          <BrokenChild shouldThrow={true} />
        </GameCard>
      </ErrorBoundary>
    )
    expect(container.firstChild).toMatchSnapshot('error-boundary-fallback')
  })
})

// ========== 2. BEHAVIOR TESTS ==========
describe('GameCard — Behavior', () => {
  it('renders children content', () => {
    render(
      <GameCard>
        <span>Inner</span>
      </GameCard>
    )
    expect(screen.getByText('Inner')).toBeInTheDocument()
  })

  it('compact toggle updates height in sx array', () => {
    const { rerender } = render(
      <GameCard compact={false}>
        <div>H</div>
      </GameCard>
    )
    const parseSx = function () {
      const outer = screen.getByTestId('styled-game-card-container')
      return JSON.parse(outer.getAttribute('data-sx'))
    }
    let sx = parseSx()
    expect(Array.isArray(sx)).toBe(true)
    expect(sx[0]).toEqual(expect.objectContaining({ height: '100%' }))

    rerender(
      <GameCard compact={true}>
        <div>H</div>
      </GameCard>
    )
    sx = parseSx()
    expect(sx[0]).toEqual(expect.objectContaining({ height: 50 }))
  })

  it('passes through rest props (role, data-*, onClick)', () => {
    const onClick = jest.fn()
    render(
      <GameCard role="article" data-foo="bar" onClick={onClick}>
        <div>Clickable</div>
      </GameCard>
    )
    const box = screen.getByTestId('styled-game-card-container')
    expect(box).toHaveAttribute('role', 'article')
    expect(box).toHaveAttribute('data-foo', 'bar')
    fireEvent.click(box)
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('async child: resolves', async () => {
    const fetchFn = jest.fn(() => Promise.resolve('OK'))
    render(
      <GameCard>
        <AsyncChild fetchFn={fetchFn} />
      </GameCard>
    )
    fireEvent.click(screen.getByTestId('async-run'))
    await waitFor(() =>
      expect(screen.getByTestId('async-res')).toHaveTextContent('OK')
    )
  })

  it('async child: rejects', async () => {
    const fetchFn = jest.fn(() => Promise.reject(new Error('Net')))
    render(
      <GameCard>
        <AsyncChild fetchFn={fetchFn} />
      </GameCard>
    )
    fireEvent.click(screen.getByTestId('async-run'))
    await waitFor(() =>
      expect(screen.getByTestId('async-err')).toHaveTextContent('Net')
    )
  })

  it('timers: content updates via TimerChild', () => {
    jest.useFakeTimers()
    const onTick = jest.fn()
    render(
      <GameCard>
        <TimerChild delay={200} onTick={onTick} />
      </GameCard>
    )
    expect(screen.getByTestId('timer')).toHaveTextContent('Count: 0')

    act(() => {
      jest.advanceTimersByTime(199)
    })
    expect(onTick).not.toHaveBeenCalled()
    expect(screen.getByTestId('timer')).toHaveTextContent('Count: 0')

    act(() => {
      jest.advanceTimersByTime(1)
    })
    expect(onTick).toHaveBeenCalledWith(1)
    expect(screen.getByTestId('timer')).toHaveTextContent('Count: 1')
  })
})

// ========== 3. EDGE CASES ==========
describe('GameCard — Edge cases', () => {
  it('renders when sx is undefined', () => {
    render(<GameCard>None</GameCard>)
    expect(screen.getByTestId('styled-game-card-container')).toBeInTheDocument()
  })

  it('renders with empty sx object', () => {
    render(<GameCard sx={{}}>EmptySX</GameCard>)
    expect(screen.getByText('EmptySX')).toBeInTheDocument()
  })

  it('renders with sx array (additional layers)', () => {
    render(
      <GameCard sx={[{ border: 2 }, { height: 123 }]}>
        <div>ArraySX</div>
      </GameCard>
    )
    const sx = JSON.parse(
      screen.getByTestId('styled-game-card-container').getAttribute('data-sx')
    )
    expect(Array.isArray(sx)).toBe(true)
    expect(sx[1]).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ border: 2 }),
        expect.objectContaining({ height: 123 }),
      ])
    )
  })

  it('document.hidden === true does not break render', () => {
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
    render(<GameCard>HiddenDoc</GameCard>)
    expect(screen.getByText('HiddenDoc')).toBeInTheDocument()
    if (originalHidden)
      Object.defineProperty(Document.prototype, 'hidden', originalHidden)
  })

  it('rapid prop changes remain stable', () => {
    const { rerender } = render(<GameCard compact={false}>V1</GameCard>)
    rerender(<GameCard compact={true}>V2</GameCard>)
    expect(screen.getByText('V2')).toBeInTheDocument()
    rerender(<GameCard compact={false}>V3</GameCard>)
    expect(screen.getByText('V3')).toBeInTheDocument()
  })
})

// ========== 4. GUARDS & CONDITIONAL RENDERING ==========
describe('GameCard — Guards & conditionals', () => {
  it('compact controls height layer in sx (50 vs "100%")', () => {
    const { rerender } = render(<GameCard compact={true}>C</GameCard>)
    const parse = function () {
      const sx = JSON.parse(
        screen.getByTestId('styled-game-card-container').getAttribute('data-sx')
      )
      return sx
    }
    let sx = parse()
    expect(sx[0]).toEqual(expect.objectContaining({ height: 50 }))

    rerender(<GameCard compact={false}>C</GameCard>)
    sx = parse()
    expect(sx[0]).toEqual(expect.objectContaining({ height: '100%' }))
  })

  it('user sx overrides height when provided (last wins)', () => {
    render(
      <GameCard compact={true} sx={{ height: 123 }}>
        Override
      </GameCard>
    )
    const sx = JSON.parse(
      screen.getByTestId('styled-game-card-container').getAttribute('data-sx')
    )
    // sx[1] is the user-provided sx object (after compact layer)
    expect(sx[1]).toEqual(expect.objectContaining({ height: 123 }))
  })
})

// ========== 5. ADDITIONAL QUALITY CHECKS ==========
describe('GameCard — Quality checks', () => {
  it('multiple instances render independently', () => {
    render(
      <div>
        <GameCard compact={false}>
          <span>Content A</span>
        </GameCard>
        <GameCard compact={true}>
          <span>Content B</span>
        </GameCard>
      </div>
    )
    expect(screen.getByText('Content A')).toBeInTheDocument()
    expect(screen.getByText('Content B')).toBeInTheDocument()
  })

  it('unmount does not throw', () => {
    const { unmount } = render(<GameCard>Bye</GameCard>)
    expect(() => unmount()).not.toThrow()
  })

  it('re-mount after unmount works correctly', () => {
    const { unmount } = render(<GameCard>First</GameCard>)
    unmount()
    render(<GameCard>Second</GameCard>)
    expect(screen.getByText('Second')).toBeInTheDocument()
    expect(screen.queryByText('First')).not.toBeInTheDocument()
  })
})
