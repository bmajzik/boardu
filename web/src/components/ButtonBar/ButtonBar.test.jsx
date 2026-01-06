import React, { useState, useEffect } from 'react'

import { render, screen, fireEvent, act } from '@testing-library/react'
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
  }
})

// ---- Component under test ----
import ButtonBar from './ButtonBar'

// ---- Test helpers ----
function DynamicButtonBar({ showLeft = true }) {
  return (
    <ButtonBar
      left={showLeft ? <button>Left Button</button> : null}
      right={<button>Right Button</button>}
    />
  )
}

function StatefulButtonBar() {
  const [count, setCount] = useState(0)

  return (
    <ButtonBar
      left={
        <button onClick={() => setCount((c) => c + 1)}>Count: {count}</button>
      }
      right={<button>Right</button>}
    />
  )
}

function AsyncButtonBar({ fetchFn }) {
  const [loading, setLoading] = useState(false)
  const [data, setData] = useState(null)

  const handleClick = () => {
    setLoading(true)
    fetchFn()
      .then((result) => {
        setData(result)
        setLoading(false)
      })
      .catch(() => {
        setLoading(false)
      })
  }

  return (
    <ButtonBar
      left={
        <button onClick={handleClick}>
          {loading ? 'Loading...' : 'Fetch'}
        </button>
      }
      right={<div data-testid="data">{data || 'No data'}</div>}
    />
  )
}

function TimerButtonBar({ delay = 1000, onTick }) {
  const [count, setCount] = useState(0)

  useEffect(() => {
    const id = setTimeout(() => {
      setCount((c) => c + 1)
      if (onTick) onTick(count + 1)
    }, delay)
    return () => clearTimeout(id)
  }, [count, delay, onTick])

  return (
    <ButtonBar
      left={<span>Timer: {count}</span>}
      right={<button>Action</button>}
    />
  )
}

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

function BrokenChild({ shouldThrow }) {
  if (shouldThrow) {
    throw new Error('Boom!')
  }
  return <span>ok</span>
}

// --------------------------------- TESTS ---------------------------------
describe('ButtonBar - @testing-library/react', () => {
  // Suppress console.error for error boundary tests
  const originalError = console.error
  beforeAll(() => {
    console.error = jest.fn((...args) => {
      const errorString = args[0]?.toString() || ''
      // Suppress expected error boundary messages
      if (
        errorString.includes('Error: Uncaught') ||
        errorString.includes('The above error occurred') ||
        errorString.includes('React will try to recreate')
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
  describe('Snapshots', () => {
    it('snapshot: happy path - both left and right content', () => {
      const { container } = render(
        <ButtonBar
          left={<button>Left</button>}
          right={<button>Right</button>}
        />
      )
      expect(container.firstChild).toMatchSnapshot('happy-path-both-sides')
    })

    it('snapshot: only right content (no left)', () => {
      const { container } = render(
        <ButtonBar right={<button>Right Only</button>} />
      )
      expect(container.firstChild).toMatchSnapshot('right-only')
    })

    it('snapshot: with custom sx prop', () => {
      const { container } = render(
        <ButtonBar
          left={<span>Left</span>}
          right={<span>Right</span>}
          sx={{ padding: '20px', backgroundColor: 'red' }}
        />
      )
      expect(container.firstChild).toMatchSnapshot('custom-sx')
    })

    it('snapshot: complex children structure', () => {
      const { container } = render(
        <ButtonBar
          left={
            <div>
              <button>Button 1</button>
              <button>Button 2</button>
            </div>
          }
          right={
            <div>
              <span>Text</span>
              <button>Action</button>
            </div>
          }
        />
      )
      expect(container.firstChild).toMatchSnapshot('complex-children')
    })

    it('snapshot: error boundary fallback when child throws', () => {
      const { container } = render(
        <ErrorBoundary fallback="EB Fallback">
          <ButtonBar
            left={<BrokenChild shouldThrow={true} />}
            right={<button>Right</button>}
          />
        </ErrorBoundary>
      )
      expect(container.firstChild).toMatchSnapshot('error-boundary-fallback')
    })

    it('snapshot: prop variants matrix', () => {
      const variants = [
        { left: <button>L1</button>, right: <button>R1</button> },
        { right: <span>Only Right</span> },
        {
          left: <div>Complex Left</div>,
          right: <div>Complex Right</div>,
          sx: { gap: 2 },
        },
      ]

      variants.forEach((props, idx) => {
        const { container } = render(<ButtonBar {...props} />)
        expect(container.firstChild).toMatchSnapshot(`prop-variant-${idx}`)
      })
    })
  })

  // ========== 2. BEHAVIOR TESTS ==========
  describe('Behavior', () => {
    it('behavior: renders both left and right content when provided', () => {
      render(
        <ButtonBar
          left={<button>Left Button</button>}
          right={<button>Right Button</button>}
        />
      )

      expect(screen.getByText('Left Button')).toBeInTheDocument()
      expect(screen.getByText('Right Button')).toBeInTheDocument()
    })

    it('behavior: only renders right content when left is not provided', () => {
      render(<ButtonBar right={<button>Right Only</button>} />)

      expect(screen.getByText('Right Only')).toBeInTheDocument()
      expect(screen.queryByText('Left Button')).not.toBeInTheDocument()
    })

    it('behavior: click events work in left content', () => {
      const handleClick = jest.fn()
      render(
        <ButtonBar
          left={<button onClick={handleClick}>Click Me</button>}
          right={<span>Right</span>}
        />
      )

      fireEvent.click(screen.getByText('Click Me'))
      expect(handleClick).toHaveBeenCalledTimes(1)
    })

    it('behavior: click events work in right content', () => {
      const handleClick = jest.fn()
      render(
        <ButtonBar
          left={<span>Left</span>}
          right={<button onClick={handleClick}>Click Me</button>}
        />
      )

      fireEvent.click(screen.getByText('Click Me'))
      expect(handleClick).toHaveBeenCalledTimes(1)
    })

    it('behavior: prop change updates rendering', () => {
      const { rerender } = render(
        <ButtonBar
          left={<button>Initial Left</button>}
          right={<button>Initial Right</button>}
        />
      )

      expect(screen.getByText('Initial Left')).toBeInTheDocument()
      expect(screen.getByText('Initial Right')).toBeInTheDocument()

      rerender(
        <ButtonBar
          left={<button>Updated Left</button>}
          right={<button>Updated Right</button>}
        />
      )

      expect(screen.getByText('Updated Left')).toBeInTheDocument()
      expect(screen.getByText('Updated Right')).toBeInTheDocument()
      expect(screen.queryByText('Initial Left')).not.toBeInTheDocument()
    })

    it('behavior: dynamic left visibility toggle', () => {
      const { rerender } = render(<DynamicButtonBar showLeft={true} />)

      expect(screen.getByText('Left Button')).toBeInTheDocument()
      expect(screen.getByText('Right Button')).toBeInTheDocument()

      rerender(<DynamicButtonBar showLeft={false} />)

      expect(screen.queryByText('Left Button')).not.toBeInTheDocument()
      expect(screen.getByText('Right Button')).toBeInTheDocument()
    })

    it('behavior: stateful children update correctly', () => {
      render(<StatefulButtonBar />)

      const button = screen.getByText(/count: 0/i)
      expect(button).toBeInTheDocument()

      fireEvent.click(button)
      expect(screen.getByText(/count: 1/i)).toBeInTheDocument()

      fireEvent.click(screen.getByText(/count: 1/i))
      expect(screen.getByText(/count: 2/i)).toBeInTheDocument()
    })

    it('behavior: async - promise resolves successfully', async () => {
      const fetchFn = jest.fn(() => Promise.resolve('Success Data'))

      render(<AsyncButtonBar fetchFn={fetchFn} />)

      expect(screen.getByTestId('data')).toHaveTextContent('No data')

      fireEvent.click(screen.getByText('Fetch'))

      expect(screen.getByText('Loading...')).toBeInTheDocument()

      await screen.findByText('Fetch')
      expect(screen.getByTestId('data')).toHaveTextContent('Success Data')
    })

    it('behavior: async - promise rejects with error', async () => {
      const fetchFn = jest.fn(() => Promise.reject(new Error('Network error')))

      render(<AsyncButtonBar fetchFn={fetchFn} />)

      fireEvent.click(screen.getByText('Fetch'))

      await screen.findByText('Fetch')
      expect(screen.getByTestId('data')).toHaveTextContent('No data')
    })

    it('behavior: timers - jest.useFakeTimers + advanceTimersByTime', () => {
      jest.useFakeTimers()
      const onTick = jest.fn()

      render(<TimerButtonBar delay={500} onTick={onTick} />)

      expect(screen.getByText(/timer: 0/i)).toBeInTheDocument()

      act(() => {
        jest.advanceTimersByTime(499)
      })
      expect(onTick).not.toHaveBeenCalled()

      act(() => {
        jest.advanceTimersByTime(1)
      })

      expect(onTick).toHaveBeenCalledWith(1)
      expect(screen.getByText(/timer: 1/i)).toBeInTheDocument()

      jest.useRealTimers()
    })

    it('behavior: error boundary catches child error', () => {
      render(
        <ErrorBoundary fallback="Caught!">
          <ButtonBar
            left={<BrokenChild shouldThrow={true} />}
            right={<button>Right</button>}
          />
        </ErrorBoundary>
      )

      expect(screen.getByText('Caught!')).toBeInTheDocument()
    })
  })

  // ========== 3. EDGE CASES ==========
  describe('Edge cases', () => {
    it('edge: left is null renders only right', () => {
      render(<ButtonBar left={null} right={<button>Right</button>} />)

      expect(screen.queryByText('Left')).not.toBeInTheDocument()
      expect(screen.getByText('Right')).toBeInTheDocument()
    })

    it('edge: left is undefined renders only right', () => {
      render(<ButtonBar left={undefined} right={<button>Right</button>} />)

      expect(screen.getByText('Right')).toBeInTheDocument()
    })

    it('edge: left is false (falsy) renders only right', () => {
      render(<ButtonBar left={false} right={<button>Right</button>} />)

      expect(screen.getByText('Right')).toBeInTheDocument()
    })

    it('edge: left is empty string renders only right', () => {
      render(<ButtonBar left="" right={<button>Right</button>} />)

      expect(screen.getByText('Right')).toBeInTheDocument()
    })

    it('edge: left is 0 (falsy) renders only right', () => {
      // Note: Boolean(0) is false, so 0 is treated as no left content
      render(<ButtonBar left={0} right={<button>Right</button>} />)

      expect(screen.queryByText('0')).not.toBeInTheDocument()
      expect(screen.getByText('Right')).toBeInTheDocument()
    })

    it('edge: empty sx prop does not break component', () => {
      const { container } = render(
        <ButtonBar
          left={<button>Left</button>}
          right={<button>Right</button>}
          sx={{}}
        />
      )

      expect(container.firstChild).toBeInTheDocument()
    })

    it('edge: complex nested sx prop', () => {
      const complexSx = {
        display: 'flex',
        gap: { xs: 1, md: 2 },
        '@media (min-width: 600px)': { padding: 2 },
      }

      render(
        <ButtonBar
          left={<button>Left</button>}
          right={<button>Right</button>}
          sx={complexSx}
        />
      )

      const boxes = screen.getAllByTestId('mui-box')
      const outerBox = boxes[0]
      const parsedSx = JSON.parse(outerBox.getAttribute('data-sx'))

      expect(parsedSx).toMatchObject(
        expect.objectContaining({
          display: 'flex',
        })
      )
    })

    it('edge: rapid prop changes stabilize correctly', () => {
      const { rerender } = render(
        <ButtonBar left={<button>V1</button>} right={<button>R1</button>} />
      )

      expect(screen.getByText('V1')).toBeInTheDocument()

      rerender(
        <ButtonBar left={<button>V2</button>} right={<button>R2</button>} />
      )
      expect(screen.getByText('V2')).toBeInTheDocument()

      rerender(
        <ButtonBar left={<button>V3</button>} right={<button>R3</button>} />
      )
      expect(screen.getByText('V3')).toBeInTheDocument()

      rerender(
        <ButtonBar
          left={<button>Final</button>}
          right={<button>Final R</button>}
        />
      )
      expect(screen.getByText('Final')).toBeInTheDocument()
      expect(screen.getByText('Final R')).toBeInTheDocument()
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

      render(
        <ButtonBar
          left={<button>Left</button>}
          right={<button>Right</button>}
        />
      )

      expect(screen.getByText('Left')).toBeInTheDocument()
      expect(screen.getByText('Right')).toBeInTheDocument()

      if (originalHidden) {
        Object.defineProperty(Document.prototype, 'hidden', originalHidden)
      }
    })

    it('edge: flapping left content - present, absent, present', () => {
      const { rerender } = render(
        <ButtonBar
          left={<button>Present</button>}
          right={<button>Right</button>}
        />
      )

      expect(screen.getByText('Present')).toBeInTheDocument()

      rerender(<ButtonBar left={null} right={<button>Right</button>} />)
      expect(screen.queryByText('Present')).not.toBeInTheDocument()

      rerender(
        <ButtonBar
          left={<button>Back</button>}
          right={<button>Right</button>}
        />
      )
      expect(screen.getByText('Back')).toBeInTheDocument()
    })
  })

  // ========== 4. GUARDS & CONDITIONAL RENDERING ==========
  describe('Guards & Conditional Rendering', () => {
    it('guard: hasLeft is false when left is not provided', () => {
      render(<ButtonBar right={<button>Right Only</button>} />)

      // Should only render right content
      expect(screen.getByText('Right Only')).toBeInTheDocument()
      expect(screen.queryByText('Left')).not.toBeInTheDocument()
    })

    it('guard: justifyContent changes based on hasLeft', () => {
      const { container: withLeft } = render(
        <ButtonBar left={<button>L</button>} right={<button>R</button>} />
      )

      const { container: withoutLeft } = render(
        <ButtonBar right={<button>R</button>} />
      )

      const boxWithLeft = withLeft.querySelector('[data-testid="mui-box"]')
      const boxWithoutLeft = withoutLeft.querySelector(
        '[data-testid="mui-box"]'
      )

      const sxWithLeft = JSON.parse(boxWithLeft.getAttribute('data-sx'))
      const sxWithoutLeft = JSON.parse(boxWithoutLeft.getAttribute('data-sx'))

      expect(sxWithLeft.justifyContent).toBe('space-between')
      expect(sxWithoutLeft.justifyContent).toBe('flex-end')
    })

    it('guard: left content renders when Boolean(left) is truthy', () => {
      render(
        <ButtonBar
          left={<button>Truthy</button>}
          right={<button>Right</button>}
        />
      )

      expect(screen.getByText('Truthy')).toBeInTheDocument()
    })
  })

  // ========== 5. ADDITIONAL QUALITY CHECKS ==========
  describe('Quality checks', () => {
    it('quality: multiple ButtonBars render independently', () => {
      render(
        <div>
          <ButtonBar
            left={<button>Bar 1 Left</button>}
            right={<button>Bar 1 Right</button>}
          />
          <ButtonBar
            left={<button>Bar 2 Left</button>}
            right={<button>Bar 2 Right</button>}
          />
          <ButtonBar right={<button>Bar 3 Right</button>} />
        </div>
      )

      expect(screen.getByText('Bar 1 Left')).toBeInTheDocument()
      expect(screen.getByText('Bar 1 Right')).toBeInTheDocument()
      expect(screen.getByText('Bar 2 Left')).toBeInTheDocument()
      expect(screen.getByText('Bar 2 Right')).toBeInTheDocument()
      expect(screen.queryByText('Bar 3 Left')).not.toBeInTheDocument()
      expect(screen.getByText('Bar 3 Right')).toBeInTheDocument()
    })

    it('quality: unmount does not throw', () => {
      const { unmount } = render(
        <ButtonBar
          left={<button>Left</button>}
          right={<button>Right</button>}
        />
      )

      expect(() => {
        unmount()
      }).not.toThrow()
    })

    it('quality: re-mounting after unmount works correctly', () => {
      const { unmount } = render(
        <ButtonBar
          left={<button>First</button>}
          right={<button>Right</button>}
        />
      )

      unmount()

      render(
        <ButtonBar
          left={<button>Second</button>}
          right={<button>Right</button>}
        />
      )

      expect(screen.getByText('Second')).toBeInTheDocument()
      expect(screen.queryByText('First')).not.toBeInTheDocument()
    })
  })
})
