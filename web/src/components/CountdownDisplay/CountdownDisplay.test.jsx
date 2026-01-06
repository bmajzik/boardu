import React, { useState, useEffect } from 'react'

import { render, screen, act } from '@testing-library/react'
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
        'div',
        {
          'data-testid': 'mui-typography',
          'data-variant': variant,
          'data-sx': JSON.stringify(sx),
          ...props,
        },
        children
      ),
    Grow: ({ children, in: inProp, timeout, style, ...props }) =>
      React.createElement(
        'div',
        {
          'data-testid': 'mui-grow',
          'data-in': String(inProp),
          'data-timeout': String(timeout),
          'data-style': JSON.stringify(style),
          ...props,
        },
        children
      ),
    Zoom: ({ children, in: inProp, timeout, ...props }) =>
      React.createElement(
        'div',
        {
          'data-testid': 'mui-zoom',
          'data-in': String(inProp),
          'data-timeout': String(timeout),
          ...props,
        },
        children
      ),
    keyframes: function (strings, ...values) {
      return (
        'keyframes-' + strings.map((str, i) => str + (values[i] || '')).join('')
      )
    },
  }
})

// ------- Component under test -------
import CountdownDisplay, { pulse } from './CountdownDisplay'

// Force the module to be evaluated
describe('CountdownDisplay — Module initialization', () => {
  it('loads the module successfully', () => {
    expect(CountdownDisplay).toBeDefined()
    expect(typeof CountdownDisplay).toBe('function')
  })

  it('exports pulse keyframes', () => {
    expect(pulse).toBeDefined()
    expect(typeof pulse).toBe('string')
  })

  it('pulse animation contains scale transform', () => {
    expect(pulse).toContain('transform')
    expect(pulse).toContain('scale')
  })
})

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

function TimerCountdownHarness({ initialCountdown, updatedCountdown, delay }) {
  const [countdown, setCountdown] = useState(initialCountdown)
  const [showMessage, setShowMessage] = useState(false)

  useEffect(() => {
    const id = setTimeout(() => {
      setCountdown(updatedCountdown)
      if (updatedCountdown === 0) {
        setShowMessage(true)
      }
    }, delay)
    return () => clearTimeout(id)
  }, [delay, updatedCountdown])

  return (
    <CountdownDisplay
      countdown={countdown}
      showMessage={showMessage}
      message="Time's up!"
    />
  )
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
describe('CountdownDisplay — Snapshots', () => {
  it('snapshot: countdown number (3)', () => {
    const { container } = render(
      <CountdownDisplay countdown={3} showMessage={false} message="Done!" />
    )
    expect(container.firstChild).toMatchSnapshot('countdown-3')
  })

  it('snapshot: countdown number (1)', () => {
    const { container } = render(
      <CountdownDisplay countdown={1} showMessage={false} message="Done!" />
    )
    expect(container.firstChild).toMatchSnapshot('countdown-1')
  })

  it('snapshot: countdown zero, no message (empty Box)', () => {
    const { container } = render(
      <CountdownDisplay countdown={0} showMessage={false} message="Done!" />
    )
    expect(container.firstChild).toMatchSnapshot('countdown-0-no-message')
  })

  it('snapshot: showMessage true (Grow animation)', () => {
    const { container } = render(
      <CountdownDisplay countdown={0} showMessage={true} message="Game Over!" />
    )
    expect(container.firstChild).toMatchSnapshot('show-message')
  })

  it('snapshot: long message text', () => {
    const { container } = render(
      <CountdownDisplay
        countdown={0}
        showMessage={true}
        message="This is a very long message that should still render correctly"
      />
    )
    expect(container.firstChild).toMatchSnapshot('long-message')
  })

  it('snapshot: prop matrix variants', () => {
    const variants = [
      { countdown: 3, showMessage: false, message: 'A' },
      { countdown: 2, showMessage: false, message: 'B' },
      { countdown: 1, showMessage: false, message: 'C' },
      { countdown: 0, showMessage: false, message: 'D' },
      { countdown: 0, showMessage: true, message: 'E' },
    ]
    variants.forEach((p, i) => {
      const { container } = render(<CountdownDisplay {...p} />)
      expect(container.firstChild).toMatchSnapshot('variant-' + i)
    })
  })

  it('snapshot: error boundary fallback when child throws', () => {
    const { container } = render(
      <ErrorBoundary fallback="EB-Fallback">
        <CountdownDisplay countdown={3} showMessage={false} message="Test">
          <BrokenChild shouldThrow={true} />
        </CountdownDisplay>
      </ErrorBoundary>
    )
    expect(container.firstChild).toMatchSnapshot('error-boundary-fallback')
  })
})

// ========== 2. BEHAVIOR TESTS ==========
describe('CountdownDisplay — Behavior', () => {
  it('renders countdown number when countdown > 0', () => {
    render(
      <CountdownDisplay countdown={3} showMessage={false} message="Done!" />
    )
    expect(screen.getByText('3')).toBeInTheDocument()
  })

  it('renders message when showMessage=true', () => {
    render(
      <CountdownDisplay countdown={0} showMessage={true} message="Game Over!" />
    )
    expect(screen.getByText('Game Over!')).toBeInTheDocument()
  })

  it('renders empty Box when countdown=0 and showMessage=false', () => {
    render(
      <CountdownDisplay countdown={0} showMessage={false} message="Done!" />
    )
    expect(screen.getByTestId('mui-box')).toBeInTheDocument()
    expect(screen.queryByTestId('mui-zoom')).not.toBeInTheDocument()
    expect(screen.queryByTestId('mui-grow')).not.toBeInTheDocument()
  })

  it('countdown uses Zoom animation with correct timeout', () => {
    render(
      <CountdownDisplay countdown={2} showMessage={false} message="Done!" />
    )
    const zoom = screen.getByTestId('mui-zoom')
    expect(zoom).toHaveAttribute('data-timeout', '300')
    expect(zoom).toHaveAttribute('data-in', 'true')
  })

  it('message uses Grow animation with correct timeout', () => {
    render(
      <CountdownDisplay countdown={0} showMessage={true} message="Done!" />
    )
    const grow = screen.getByTestId('mui-grow')
    expect(grow).toHaveAttribute('data-timeout', '1500')
    expect(grow).toHaveAttribute('data-in', 'true')
  })

  it('countdown Typography has variant h1 and correct sx', () => {
    render(
      <CountdownDisplay countdown={3} showMessage={false} message="Done!" />
    )
    const typography = screen.getByTestId('mui-typography')
    expect(typography).toHaveAttribute('data-variant', 'h1')
    const sx = JSON.parse(typography.getAttribute('data-sx'))
    expect(sx.color).toBe('primary.main')
    expect(sx.animation).toContain('keyframes')
  })

  it('message Typography has variant h7 and fontWeight 700', () => {
    render(
      <CountdownDisplay countdown={0} showMessage={true} message="Done!" />
    )
    const typography = screen.getByTestId('mui-typography')
    expect(typography).toHaveAttribute('data-variant', 'h7')
    const sx = JSON.parse(typography.getAttribute('data-sx'))
    expect(sx.fontWeight).toBe(700)
  })

  it('Grow has transformOrigin center in style', () => {
    render(
      <CountdownDisplay countdown={0} showMessage={true} message="Done!" />
    )
    const grow = screen.getByTestId('mui-grow')
    const style = JSON.parse(grow.getAttribute('data-style'))
    expect(style.transformOrigin).toBe('center')
  })
})

// ========== 3. EDGE CASES ==========
describe('CountdownDisplay — Edge cases', () => {
  it('renders with countdown=0 and showMessage=false (empty Box)', () => {
    render(
      <CountdownDisplay countdown={0} showMessage={false} message="Done!" />
    )
    const box = screen.getByTestId('mui-box')
    expect(box).toBeInTheDocument()
    expect(box).toBeEmptyDOMElement()
  })

  it('renders with negative countdown (edge case)', () => {
    render(
      <CountdownDisplay countdown={-1} showMessage={false} message="Done!" />
    )
    const box = screen.getByTestId('mui-box')
    expect(box).toBeInTheDocument()
  })

  it('renders with very large countdown number', () => {
    render(
      <CountdownDisplay countdown={999} showMessage={false} message="Done!" />
    )
    expect(screen.getByText('999')).toBeInTheDocument()
  })

  it('renders with empty message string', () => {
    render(<CountdownDisplay countdown={0} showMessage={true} message="" />)
    const typography = screen.getByTestId('mui-typography')
    expect(typography).toBeInTheDocument()
  })

  it('renders with special characters in message', () => {
    render(
      <CountdownDisplay
        countdown={0}
        showMessage={true}
        message="<script>alert('xss')</script>"
      />
    )
    expect(
      screen.getByText("<script>alert('xss')</script>")
    ).toBeInTheDocument()
  })

  it('renders with unicode characters in message', () => {
    render(
      <CountdownDisplay
        countdown={0}
        showMessage={true}
        message="🎉 Victory! 胜利"
      />
    )
    expect(screen.getByText('🎉 Victory! 胜利')).toBeInTheDocument()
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
    render(
      <CountdownDisplay countdown={3} showMessage={false} message="HiddenDoc" />
    )
    expect(screen.getByText('3')).toBeInTheDocument()
    if (originalHidden)
      Object.defineProperty(Document.prototype, 'hidden', originalHidden)
  })

  it('rapid prop changes remain stable', () => {
    const { rerender } = render(
      <CountdownDisplay countdown={3} showMessage={false} message="V1" />
    )
    expect(screen.getByText('3')).toBeInTheDocument()

    rerender(
      <CountdownDisplay countdown={2} showMessage={false} message="V2" />
    )
    expect(screen.getByText('2')).toBeInTheDocument()
    expect(screen.queryByText('3')).not.toBeInTheDocument()

    rerender(<CountdownDisplay countdown={0} showMessage={true} message="V3" />)
    expect(screen.getByText('V3')).toBeInTheDocument()
  })

  it('timers - countdown updates via TimerCountdownHarness', () => {
    jest.useFakeTimers()

    render(
      <TimerCountdownHarness
        initialCountdown={3}
        updatedCountdown={2}
        delay={300}
      />
    )

    expect(screen.getByText('3')).toBeInTheDocument()

    act(() => {
      jest.advanceTimersByTime(299)
    })
    expect(screen.getByText('3')).toBeInTheDocument()

    act(() => {
      jest.advanceTimersByTime(1)
    })
    expect(screen.getByText('2')).toBeInTheDocument()
  })
})

// ========== 4. GUARDS & CONDITIONAL RENDERING ==========
describe('CountdownDisplay — Guards & conditionals', () => {
  it('countdown > 0 renders Zoom with countdown number', () => {
    const { rerender } = render(
      <CountdownDisplay countdown={3} showMessage={false} message="Done!" />
    )
    expect(screen.getByTestId('mui-zoom')).toBeInTheDocument()
    expect(screen.getByText('3')).toBeInTheDocument()

    rerender(
      <CountdownDisplay countdown={1} showMessage={false} message="Done!" />
    )
    expect(screen.getByTestId('mui-zoom')).toBeInTheDocument()
    expect(screen.getByText('1')).toBeInTheDocument()
  })

  it('countdown <= 0 and showMessage=false renders empty Box', () => {
    render(
      <CountdownDisplay countdown={0} showMessage={false} message="Done!" />
    )
    expect(screen.getByTestId('mui-box')).toBeInTheDocument()
    expect(screen.queryByTestId('mui-zoom')).not.toBeInTheDocument()
    expect(screen.queryByTestId('mui-grow')).not.toBeInTheDocument()
  })

  it('showMessage=true renders Grow with message regardless of countdown', () => {
    const { rerender } = render(
      <CountdownDisplay countdown={0} showMessage={true} message="Done!" />
    )
    expect(screen.getByTestId('mui-grow')).toBeInTheDocument()
    expect(screen.getByText('Done!')).toBeInTheDocument()

    rerender(
      <CountdownDisplay
        countdown={5}
        showMessage={true}
        message="Still Done!"
      />
    )
    expect(screen.getByTestId('mui-grow')).toBeInTheDocument()
    expect(screen.getByText('Still Done!')).toBeInTheDocument()
    expect(screen.queryByTestId('mui-zoom')).not.toBeInTheDocument()
  })

  it('showMessage takes precedence over countdown rendering', () => {
    render(
      <CountdownDisplay countdown={3} showMessage={true} message="Override!" />
    )
    expect(screen.getByText('Override!')).toBeInTheDocument()
    expect(screen.queryByText('3')).not.toBeInTheDocument()
  })

  it('Zoom key prop changes with countdown to trigger animation', () => {
    const { rerender } = render(
      <CountdownDisplay countdown={3} showMessage={false} message="Done!" />
    )
    const zoom3 = screen.getByTestId('mui-zoom')
    expect(zoom3).toBeInTheDocument()

    rerender(
      <CountdownDisplay countdown={2} showMessage={false} message="Done!" />
    )
    const zoom2 = screen.getByTestId('mui-zoom')
    expect(zoom2).toBeInTheDocument()
  })
})

// ========== 5. ADDITIONAL QUALITY CHECKS ==========
describe('CountdownDisplay — Quality checks', () => {
  it('multiple instances render independently', () => {
    render(
      <div>
        <CountdownDisplay countdown={3} showMessage={false} message="A" />
        <CountdownDisplay countdown={0} showMessage={true} message="B" />
      </div>
    )
    expect(screen.getByText('3')).toBeInTheDocument()
    expect(screen.getByText('B')).toBeInTheDocument()
  })

  it('unmount does not throw', () => {
    const { unmount } = render(
      <CountdownDisplay countdown={3} showMessage={false} message="Done!" />
    )
    expect(() => unmount()).not.toThrow()
  })

  it('re-mount after unmount works correctly', () => {
    const { unmount } = render(
      <CountdownDisplay countdown={3} showMessage={false} message="First" />
    )
    unmount()
    render(
      <CountdownDisplay countdown={0} showMessage={true} message="Second" />
    )
    expect(screen.getByText('Second')).toBeInTheDocument()
    expect(screen.queryByText('3')).not.toBeInTheDocument()
  })

  it('keyframes function creates animation string', () => {
    render(
      <CountdownDisplay countdown={3} showMessage={false} message="Done!" />
    )
    const typography = screen.getByTestId('mui-typography')
    const sx = JSON.parse(typography.getAttribute('data-sx'))
    expect(sx.animation).toContain('keyframes')
    expect(sx.animation).toContain('1s ease-in-out')
  })

  it('pulse keyframes are defined and used in countdown animation', () => {
    const { rerender } = render(
      <CountdownDisplay countdown={5} showMessage={false} message="Done!" />
    )
    const typography1 = screen.getByTestId('mui-typography')
    const sx1 = JSON.parse(typography1.getAttribute('data-sx'))
    const animation1 = sx1.animation

    rerender(
      <CountdownDisplay countdown={4} showMessage={false} message="Done!" />
    )
    const typography2 = screen.getByTestId('mui-typography')
    const sx2 = JSON.parse(typography2.getAttribute('data-sx'))
    const animation2 = sx2.animation

    expect(animation1).toBeTruthy()
    expect(animation2).toBeTruthy()
    expect(animation1).toContain('keyframes')
    expect(animation2).toContain('keyframes')
  })

  it('pulse keyframes template literal is evaluated', () => {
    render(
      <CountdownDisplay countdown={1} showMessage={false} message="Test" />
    )
    const typography = screen.getByTestId('mui-typography')
    const sx = JSON.parse(typography.getAttribute('data-sx'))
    expect(sx.animation).toContain('keyframes-')
    expect(sx.animation).toContain('transform: scale')
    expect(sx.animation).toContain('1s ease-in-out')
    expect(sx.color).toBe('primary.main')
  })

  it('renders all three states correctly in sequence', () => {
    const { rerender } = render(
      <CountdownDisplay countdown={3} showMessage={false} message="Done!" />
    )
    expect(screen.getByText('3')).toBeInTheDocument()
    expect(screen.getByTestId('mui-zoom')).toBeInTheDocument()

    rerender(
      <CountdownDisplay countdown={0} showMessage={false} message="Done!" />
    )
    expect(screen.getByTestId('mui-box')).toBeInTheDocument()
    expect(screen.queryByTestId('mui-zoom')).not.toBeInTheDocument()

    rerender(
      <CountdownDisplay countdown={0} showMessage={true} message="Done!" />
    )
    expect(screen.getByText('Done!')).toBeInTheDocument()
    expect(screen.getByTestId('mui-grow')).toBeInTheDocument()
  })
})
