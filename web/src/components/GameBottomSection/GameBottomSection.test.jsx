import React, { useEffect, useState } from 'react'

import { render, screen, fireEvent, waitFor, act } from '@testing-library/react'
import '@testing-library/jest-dom'

// ---- Mock MUI components ----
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
    CircularProgress: ({ size, ...props }) =>
      React.createElement(
        'div',
        {
          'data-testid': 'mui-circular-progress',
          'data-size': size,
          ...props,
        },
        'Loading...'
      ),
  }
})

// ------- Button mock -------
jest.mock('src/ui/Button/Button', () => {
  const React = require('react')
  return {
    __esModule: true,
    default: function MockButton({ onClick, disabled, children }) {
      return React.createElement(
        'button',
        { 'data-testid': 'button', onClick, disabled },
        children
      )
    },
  }
})

// ------- Component under test -------
import GameBottomSection from './GameBottomSection'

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

function AsyncHarness({ fetchFn }) {
  const [result, setResult] = useState(null)
  const onStart = function () {
    fetchFn()
      .then(function (data) {
        setResult(data)
      })
      .catch(function (e) {
        setResult('ERR:' + e.message)
      })
  }
  return (
    <>
      <GameBottomSection
        onStart={onStart}
        startLabel="Start"
        infoText="Async test"
      />
      <div data-testid="async-result">{result || 'none'}</div>
    </>
  )
}

function TimerHarness({ delay = 400 }) {
  const [tick, setTick] = useState(0)
  useEffect(() => {
    const id = setTimeout(function () {
      setTick(function (t) {
        return t + 1
      })
    }, delay)
    return function () {
      clearTimeout(id)
    }
  }, [tick, delay])
  return (
    <GameBottomSection
      onStart={() => {}}
      startLabel="Timer Start"
      infoText={'Tick: ' + tick}
    />
  )
}

// ------- Silence console.error for expected ErrorBoundary noise -------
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
describe('GameBottomSection — Snapshots', () => {
  it('snapshot: happy path with label and infoText', () => {
    const { container } = render(
      <GameBottomSection
        onStart={jest.fn()}
        startLabel="Start Game"
        infoText="Scan the code to join"
      />
    )
    expect(container.firstChild).toMatchSnapshot('happy-path')
  })

  it('snapshot: without infoText', () => {
    const { container } = render(
      <GameBottomSection onStart={jest.fn()} startLabel="Start Only" />
    )
    expect(container.firstChild).toMatchSnapshot('no-info-text')
  })

  it('snapshot: disabled button', () => {
    const { container } = render(
      <GameBottomSection
        onStart={jest.fn()}
        startLabel="Disabled"
        disabled={true}
      />
    )
    expect(container.firstChild).toMatchSnapshot('disabled')
  })

  it('snapshot: loading state', () => {
    const { container } = render(
      <GameBottomSection
        onStart={jest.fn()}
        startLabel="Start"
        loading={true}
      />
    )
    expect(container.firstChild).toMatchSnapshot('loading')
  })

  it('snapshot: prop variants matrix', () => {
    const variants = [
      { startLabel: 'Play', infoText: 'Welcome', disabled: false },
      { startLabel: 'Begin', infoText: '', disabled: false },
      { startLabel: 'Go', infoText: 'Rules apply', disabled: true },
    ]
    variants.forEach((p, i) => {
      const { container } = render(
        <GameBottomSection onStart={jest.fn()} {...p} />
      )
      expect(container.firstChild).toMatchSnapshot('variant-' + i)
    })
  })

  it('snapshot: error boundary fallback (child throws via startLabel)', () => {
    const { container } = render(
      <ErrorBoundary fallback="EB-Fallback">
        <GameBottomSection
          onStart={jest.fn()}
          startLabel={<BrokenChild shouldThrow={true} />}
          infoText="Info"
        />
      </ErrorBoundary>
    )
    expect(container.firstChild).toMatchSnapshot('error-boundary-fallback')
  })
})

// ========== 2. BEHAVIOR TESTS ==========
describe('GameBottomSection — Behavior', () => {
  it('clicking the button calls onStart', () => {
    const onStart = jest.fn()
    render(
      <GameBottomSection onStart={onStart} startLabel="Start" infoText="Join" />
    )
    fireEvent.click(screen.getByTestId('button'))
    expect(onStart).toHaveBeenCalledTimes(1)
  })

  it('disabled button cannot be clicked', () => {
    const onStart = jest.fn()
    render(
      <GameBottomSection onStart={onStart} startLabel="Start" disabled={true} />
    )
    const btn = screen.getByTestId('button')
    expect(btn).toBeDisabled()
    fireEvent.click(btn)
    expect(onStart).not.toHaveBeenCalled()
  })

  it('loading state shows CircularProgress instead of label', () => {
    render(
      <GameBottomSection
        onStart={jest.fn()}
        startLabel="Start Game"
        loading={true}
      />
    )
    expect(screen.getByTestId('mui-circular-progress')).toBeInTheDocument()
    expect(screen.queryByText('Start Game')).not.toBeInTheDocument()
  })

  it('loading state disables the button', () => {
    const onStart = jest.fn()
    render(
      <GameBottomSection onStart={onStart} startLabel="Start" loading={true} />
    )
    const btn = screen.getByTestId('button')
    expect(btn).toBeDisabled()
    fireEvent.click(btn)
    expect(onStart).not.toHaveBeenCalled()
  })

  it('prop changes update label and infoText', () => {
    const { rerender } = render(
      <GameBottomSection onStart={jest.fn()} startLabel="First" infoText="A" />
    )
    expect(screen.getByText('First')).toBeInTheDocument()
    expect(screen.getByText('A')).toBeInTheDocument()

    rerender(
      <GameBottomSection onStart={jest.fn()} startLabel="Second" infoText="B" />
    )
    expect(screen.getByText('Second')).toBeInTheDocument()
    expect(screen.getByText('B')).toBeInTheDocument()
    expect(screen.queryByText('First')).not.toBeInTheDocument()
  })

  it('async: onStart triggers promise (resolve)', async () => {
    const fetchFn = jest.fn(() => Promise.resolve('OK'))
    render(<AsyncHarness fetchFn={fetchFn} />)
    fireEvent.click(screen.getByTestId('button'))
    await waitFor(() =>
      expect(screen.getByTestId('async-result')).toHaveTextContent('OK')
    )
  })

  it('async: onStart triggers promise (reject)', async () => {
    const fetchFn = jest.fn(() => Promise.reject(new Error('Network')))
    render(<AsyncHarness fetchFn={fetchFn} />)
    fireEvent.click(screen.getByTestId('button'))
    await waitFor(() =>
      expect(screen.getByTestId('async-result')).toHaveTextContent(
        'ERR:Network'
      )
    )
  })

  it('timers: infoText updates over time (jest.useFakeTimers)', () => {
    jest.useFakeTimers()
    render(<TimerHarness delay={300} />)

    expect(screen.getByText('Tick: 0')).toBeInTheDocument()
    act(() => {
      jest.advanceTimersByTime(299)
    })
    expect(screen.getByText('Tick: 0')).toBeInTheDocument()

    act(() => {
      jest.advanceTimersByTime(1)
    })
    expect(screen.getByText('Tick: 1')).toBeInTheDocument()
  })
})

// ========== 3. EDGE CASES ==========
describe('GameBottomSection — Edge cases', () => {
  it('missing onStart does not throw on click', () => {
    render(<GameBottomSection startLabel="Start" infoText="No handler" />)
    expect(() => fireEvent.click(screen.getByTestId('button'))).not.toThrow()
  })

  it('empty string infoText does not render Typography', () => {
    render(
      <GameBottomSection onStart={() => {}} startLabel="Start" infoText="" />
    )
    expect(screen.queryByTestId('mui-typography')).not.toBeInTheDocument()
  })

  it('very long infoText renders without crashing', () => {
    const long = new Array(100).fill('lorem ipsum').join(' ')
    render(
      <GameBottomSection
        onStart={() => {}}
        startLabel="Start"
        infoText={long}
      />
    )
    expect(screen.getByText(/lorem ipsum/)).toBeInTheDocument()
  })

  it('renders fine when document.hidden === true', () => {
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
      <GameBottomSection
        onStart={() => {}}
        startLabel="Start"
        infoText="Hidden doc"
      />
    )
    expect(screen.getByTestId('mui-box')).toBeInTheDocument()
    if (originalHidden)
      Object.defineProperty(Document.prototype, 'hidden', originalHidden)
  })

  it('rapid prop changes remain stable', () => {
    const { rerender } = render(
      <GameBottomSection onStart={() => {}} startLabel="V1" infoText="I1" />
    )
    rerender(
      <GameBottomSection onStart={() => {}} startLabel="V2" infoText="I2" />
    )
    expect(screen.getByText('V2')).toBeInTheDocument()
    expect(screen.getByText('I2')).toBeInTheDocument()
    rerender(<GameBottomSection onStart={() => {}} startLabel="V3" />)
    expect(screen.getByText('V3')).toBeInTheDocument()
    expect(screen.queryByText('I2')).not.toBeInTheDocument()
  })
})

// ========== 4. GUARDS & CONDITIONAL RENDERING ==========
describe('GameBottomSection — Guards & conditionals', () => {
  it('renders Typography only when infoText is truthy', () => {
    const { rerender } = render(
      <GameBottomSection
        onStart={() => {}}
        startLabel="Start"
        infoText="Shown"
      />
    )
    expect(screen.getByTestId('mui-typography')).toBeInTheDocument()

    rerender(
      <GameBottomSection onStart={() => {}} startLabel="Start" infoText={''} />
    )
    expect(screen.queryByTestId('mui-typography')).not.toBeInTheDocument()
  })

  it('Box sx contains expected layout properties', () => {
    render(
      <GameBottomSection
        onStart={() => {}}
        startLabel="Start"
        infoText="Text"
      />
    )
    const boxes = screen.getAllByTestId('mui-box')
    const outer = boxes[0]
    const sx = JSON.parse(outer.getAttribute('data-sx'))
    expect(sx).toEqual(
      expect.objectContaining({
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 1.5,
        mb: 'clamp(56px, 25vh, 160px)',
      })
    )
  })
})

// ========== 5. ADDITIONAL QUALITY CHECKS ==========
describe('GameBottomSection — Quality checks', () => {
  it('multiple instances render independently', () => {
    render(
      <div>
        <GameBottomSection onStart={() => {}} startLabel="One" infoText="A" />
        <GameBottomSection onStart={() => {}} startLabel="Two" />
      </div>
    )
    expect(screen.getByText('One')).toBeInTheDocument()
    expect(screen.getByText('Two')).toBeInTheDocument()
    expect(screen.getByText('A')).toBeInTheDocument()
  })

  it('unmount does not throw', () => {
    const { unmount } = render(
      <GameBottomSection
        onStart={() => {}}
        startLabel="Unmount"
        infoText="Bye"
      />
    )
    expect(() => unmount()).not.toThrow()
  })

  it('re-mount after unmount works correctly', () => {
    const { unmount } = render(
      <GameBottomSection onStart={() => {}} startLabel="First" infoText="X" />
    )
    unmount()
    render(
      <GameBottomSection onStart={() => {}} startLabel="Second" infoText="Y" />
    )
    expect(screen.getByText('Second')).toBeInTheDocument()
    expect(screen.getByText('Y')).toBeInTheDocument()
    expect(screen.queryByText('First')).not.toBeInTheDocument()
  })
})
