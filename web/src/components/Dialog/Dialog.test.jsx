import React, { useEffect, useState } from 'react'

import { render, screen, fireEvent, waitFor, act } from '@testing-library/react'
import '@testing-library/jest-dom'

// ------- MUI MOCKS -------
// Modal: if open=false - null; if open=true - simple shell to simulate "backdropClick" and "escapeKeyDown".
// Box: simple <div> that echoes props (role, tabIndex, sx) for assertions.

jest.mock('@mui/material', () => {
  const React = require('react')
  return {
    Modal: ({
      open,
      onClose,
      children,
      closeAfterTransition,
      slotProps,
      ...rest
    }) => {
      if (!open) return null
      const labelled = rest['aria-labelledby']
      const described = rest['aria-describedby']
      const backdropSx =
        slotProps && slotProps.backdrop && slotProps.backdrop.sx
          ? JSON.stringify(slotProps.backdrop.sx)
          : undefined

      return React.createElement(
        'div',
        {
          'data-testid': 'mui-modal',
          'data-open': String(Boolean(open)),
          'data-aria-labelledby': labelled,
          'data-aria-describedby': described,
          'data-close-after-transition': String(Boolean(closeAfterTransition)),
          'data-backdrop-sx': backdropSx,
          tabIndex: 0,
          onClick: function () {
            if (onClose) onClose({}, 'backdropClick')
          },
          onKeyDown: function (e) {
            if (e && e.key === 'Escape' && onClose) {
              onClose({}, 'escapeKeyDown')
            }
          },
        },
        children
      )
    },
    Box: ({ children, sx, role, tabIndex, ...props }) =>
      React.createElement(
        'div',
        {
          'data-testid': 'mui-box',
          role,
          tabIndex,
          'data-sx': JSON.stringify(sx),
          ...props,
        },
        children
      ),
  }
})

// Mock @mui/material/styles to provide theme for styled components
jest.mock('@mui/material/styles', () => {
  const React = require('react')
  const mockTheme = {
    palette: {
      card: { primary: '#fff' },
      text: { primary: '#000' },
      border: { primary: '#ccc' },
    },
    shape: { borderRadius: 4 },
    shadows: ['none', '0px 2px 4px rgba(0,0,0,0.1)'],
    spacing: (n) => `${n * 8}px`,
  }
  // Ensure we actually call the style function with the theme
  return {
    styled: (component) => (stylesFn) => {
      // Call the styles function to get coverage
      const styles = typeof stylesFn === 'function' ? stylesFn({ theme: mockTheme }) : {}
      // Return a component that applies those styles
      return ({ children, ...props }) =>
        React.createElement(component, { ...props, 'data-styled': 'true' }, children)
    },
    createTheme: jest.fn(() => mockTheme),
  }
})

// ------- Component under test -------
import Dialog from './Dialog'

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

// Async child — triggers a promise and renders result/error
function AsyncChild({ fetchFn }) {
  const [loading, setLoading] = useState(false)
  const [data, setData] = useState(null)
  const [err, setErr] = useState(null)

  const run = function () {
    setLoading(true)
    setErr(null)
    fetchFn()
      .then(function (res) {
        setData(res)
        setLoading(false)
      })
      .catch(function (e) {
        setErr(e.message)
        setLoading(false)
      })
  }

  return (
    <div>
      <button data-testid="async-run" onClick={run}>
        {loading ? 'Loading...' : 'Run'}
      </button>
      <div data-testid="async-data">{data || 'No data'}</div>
      {err && <div data-testid="async-error">{err}</div>}
    </div>
  )
}

// Timer child — increments a counter after delay
function TimerChild({ delay = 300, onTick }) {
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
describe('Dialog — Snapshots', () => {
  it('snapshot: happy path (open=true, aria, children, slotProps)', () => {
    const { container } = render(
      <Dialog
        open={true}
        onClose={jest.fn()}
        labelledBy="heading-id"
        describedBy="desc-id"
      >
        <div>Dialog content</div>
      </Dialog>
    )
    expect(container.firstChild).toMatchSnapshot('happy-path-open')
  })

  it('snapshot: closed (open=false) - renders null', () => {
    const { container } = render(
      <Dialog open={false} onClose={jest.fn()}>
        <div>Hidden</div>
      </Dialog>
    )
    expect(container.firstChild).toMatchSnapshot('closed')
  })

  it('snapshot: prop-matrix variants', () => {
    const variants = [
      { closeOnBackdropClick: true, disableEscapeKeyDown: false },
      { closeOnBackdropClick: false, disableEscapeKeyDown: false },
      { closeOnBackdropClick: true, disableEscapeKeyDown: true },
      { closeOnBackdropClick: false, disableEscapeKeyDown: true },
    ]
    variants.forEach((p, i) => {
      const { container } = render(
        <Dialog
          open={true}
          onClose={jest.fn()}
          labelledBy={`l-${i}`}
          describedBy={`d-${i}`}
          {...p}
        >
          <div>V{i}</div>
        </Dialog>
      )
      expect(container.firstChild).toMatchSnapshot(`prop-variant-${i}`)
    })
  })

  it('snapshot: error boundary fallback (child throws)', () => {
    const { container } = render(
      <ErrorBoundary fallback="EB-Fallback">
        <Dialog open={true} onClose={jest.fn()}>
          <BrokenChild shouldThrow={true} />
        </Dialog>
      </ErrorBoundary>
    )
    expect(container.firstChild).toMatchSnapshot('error-boundary-fallback')
  })
})

// ========== 2. BEHAVIOR TESTS ==========
describe('Dialog — Behavior', () => {
  it('backdrop click - calls onClose when closeOnBackdropClick=true (default)', () => {
    const onClose = jest.fn()
    render(
      <Dialog open={true} onClose={onClose}>
        <div>Body</div>
      </Dialog>
    )
    fireEvent.click(screen.getByTestId('mui-modal'))
    expect(onClose).toHaveBeenCalledWith({}, 'backdropClick')
  })

  it('backdrop click - does NOT call onClose when closeOnBackdropClick=false', () => {
    const onClose = jest.fn()
    render(
      <Dialog
        open={true}
        onClose={onClose}
        closeOnBackdropClick={false}
      ></Dialog>
    )
    fireEvent.click(screen.getByTestId('mui-modal'))
    expect(onClose).not.toHaveBeenCalled()
  })

  it('Escape - calls onClose when disableEscapeKeyDown=false (default)', () => {
    const onClose = jest.fn()
    render(
      <Dialog open={true} onClose={onClose}>
        <div>Body</div>
      </Dialog>
    )
    fireEvent.keyDown(screen.getByTestId('mui-modal'), { key: 'Escape' })
    expect(onClose).toHaveBeenCalledWith({}, 'escapeKeyDown')
  })

  it('Escape - does NOT call onClose when disableEscapeKeyDown=true', () => {
    const onClose = jest.fn()
    render(
      <Dialog open={true} onClose={onClose} disableEscapeKeyDown={true}>
        <div>Body</div>
      </Dialog>
    )
    fireEvent.keyDown(screen.getByTestId('mui-modal'), { key: 'Escape' })
    expect(onClose).not.toHaveBeenCalled()
  })

  it('prop changes: aria ids update', () => {
    const { rerender } = render(
      <Dialog open={true} onClose={jest.fn()} labelledBy="l1" describedBy="d1">
        <div>Body</div>
      </Dialog>
    )
    const modal1 = screen.getByTestId('mui-modal')
    expect(modal1).toHaveAttribute('data-aria-labelledby', 'l1')
    expect(modal1).toHaveAttribute('data-aria-describedby', 'd1')

    rerender(
      <Dialog open={true} onClose={jest.fn()} labelledBy="l2" describedBy="d2">
        <div>Body</div>
      </Dialog>
    )
    const modal2 = screen.getByTestId('mui-modal')
    expect(modal2).toHaveAttribute('data-aria-labelledby', 'l2')
    expect(modal2).toHaveAttribute('data-aria-describedby', 'd2')
  })

  it('async child: resolves', async () => {
    const fetchFn = jest.fn(() => Promise.resolve('OK'))
    render(
      <Dialog open={true} onClose={jest.fn()}>
        <AsyncChild fetchFn={fetchFn} />
      </Dialog>
    )
    fireEvent.click(screen.getByTestId('async-run'))
    expect(screen.getByText('Loading...')).toBeInTheDocument()
    await waitFor(() =>
      expect(screen.getByTestId('async-data')).toHaveTextContent('OK')
    )
  })

  it('async child: rejects', async () => {
    const fetchFn = jest.fn(() => Promise.reject(new Error('Net error')))
    render(
      <Dialog open={true} onClose={jest.fn()}>
        <AsyncChild fetchFn={fetchFn} />
      </Dialog>
    )
    fireEvent.click(screen.getByTestId('async-run'))
    await waitFor(() =>
      expect(screen.getByTestId('async-error')).toHaveTextContent('Net error')
    )
  })

  it('timers: jest.useFakeTimers + advanceTimersByTime', () => {
    jest.useFakeTimers()
    const onTick = jest.fn()
    render(
      <Dialog open={true} onClose={jest.fn()}>
        <TimerChild delay={200} onTick={onTick} />
      </Dialog>
    )
    expect(screen.getByTestId('timer')).toHaveTextContent('Count: 0')

    act(() => {
      jest.advanceTimersByTime(199)
    })
    expect(onTick).not.toHaveBeenCalled()

    act(() => {
      jest.advanceTimersByTime(1)
    })
    expect(onTick).toHaveBeenCalledWith(1)
    expect(screen.getByTestId('timer')).toHaveTextContent('Count: 1')
  })
})

// ========== 3. EDGE CASES ==========
describe('Dialog — Edge cases', () => {
  it('missing onClose - backdrop click does not throw', () => {
    render(
      <Dialog open={true}>
        <div>Body</div>
      </Dialog>
    )
    expect(() => {
      fireEvent.click(screen.getByTestId('mui-modal'))
    }).not.toThrow()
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
      <Dialog open={true} onClose={jest.fn()}>
        <div>Body</div>
      </Dialog>
    )
    expect(screen.getByTestId('mui-modal')).toBeInTheDocument()
    if (originalHidden) {
      Object.defineProperty(Document.prototype, 'hidden', originalHidden)
    }
  })

  it('rapid open/close prop changes stay stable', () => {
    const { rerender } = render(
      <Dialog open={false} onClose={jest.fn()}>
        <div>Body</div>
      </Dialog>
    )
    rerender(
      <Dialog open={true} onClose={jest.fn()}>
        <div>Body</div>
      </Dialog>
    )
    expect(screen.getByTestId('mui-modal')).toBeInTheDocument()

    rerender(
      <Dialog open={false} onClose={jest.fn()}>
        <div>Body</div>
      </Dialog>
    )
    expect(screen.queryByTestId('mui-modal')).not.toBeInTheDocument()
  })

  it('slotProps.backdrop.sx is passed into the mocked Modal (assertable)', () => {
    const { container } = render(
      <Dialog open={true} onClose={jest.fn()}>
        <div>Body</div>
      </Dialog>
    )
    // Component sets slotProps.backdrop.sx - captured as JSON on the mock
    const modal = screen.getByTestId('mui-modal')
    const parsed = JSON.parse(modal.getAttribute('data-backdrop-sx') || '{}')
    expect(parsed).toMatchObject(
      expect.objectContaining({
        backgroundColor: 'rgba(255,255,255,0.08)',
      })
    )
    expect(container.firstChild).toBeInTheDocument()
  })
})

// ========== 4. GUARDS & CONDITIONAL RENDERING ==========
describe('Dialog — Guards & conditionals', () => {
  it('inner Box has role="dialog" and outer grid has tabIndex=-1', () => {
    render(
      <Dialog open={true} onClose={jest.fn()} labelledBy="l" describedBy="d">
        <div>Content</div>
      </Dialog>
    )
    // Inner Box has role="dialog" (from Dialog.jsx)
    const dialogRole = screen.getAllByRole('dialog')[0]
    expect(dialogRole).toBeInTheDocument()
    // Outer grid Box has tabIndex -1 (mock echoes it as attribute)
    const boxes = screen.getAllByTestId('mui-box')
    const outerGrid = boxes.find(
      (n) =>
        n.getAttribute('tabindex') === '-1' ||
        n.getAttribute('tabIndex') === '-1'
    )
    expect(outerGrid).toBeTruthy()
  })

  it('closeAfterTransition defaults to true - visible on mock attribute', () => {
    render(
      <Dialog open={true} onClose={jest.fn()}>
        <div>Body</div>
      </Dialog>
    )
    const modal = screen.getByTestId('mui-modal')
    expect(modal).toHaveAttribute('data-close-after-transition', 'true')
  })
})

// ========== 5. ADDITIONAL QUALITY CHECKS ==========
describe('Dialog — Quality checks', () => {
  it('multiple Dialog instances render independently', () => {
    render(
      <div>
        <Dialog
          open={true}
          onClose={jest.fn()}
          labelledBy="l1"
          describedBy="d1"
        >
          <div>First</div>
        </Dialog>
        <Dialog
          open={true}
          onClose={jest.fn()}
          labelledBy="l2"
          describedBy="d2"
        >
          <div>Second</div>
        </Dialog>
      </div>
    )
    const modals = screen.getAllByTestId('mui-modal')
    expect(modals.length).toBe(2)
    expect(screen.getByText('First')).toBeInTheDocument()
    expect(screen.getByText('Second')).toBeInTheDocument()
  })

  it('unmount does not throw', () => {
    const { unmount } = render(
      <Dialog open={true} onClose={jest.fn()}>
        <div>Body</div>
      </Dialog>
    )
    expect(() => unmount()).not.toThrow()
  })

  it('re-mount after unmount works correctly', () => {
    const { unmount } = render(
      <Dialog open={true} onClose={jest.fn()}>
        <div>One</div>
      </Dialog>
    )
    unmount()
    render(
      <Dialog open={true} onClose={jest.fn()}>
        <div>Two</div>
      </Dialog>
    )
    expect(screen.getByText('Two')).toBeInTheDocument()
    expect(screen.queryByText('One')).not.toBeInTheDocument()
  })
})
