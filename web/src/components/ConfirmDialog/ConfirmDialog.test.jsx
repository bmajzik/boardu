import React, { useState, useEffect } from 'react'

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
    Typography: ({ children, id, variant, align, sx, color, ...props }) =>
      React.createElement(
        'div',
        {
          'data-testid': 'mui-typography',
          'data-variant': variant,
          'data-align': align,
          'data-color': color,
          id,
          'data-sx': JSON.stringify(sx),
          ...props,
        },
        children
      ),
  }
})

// ---- Mock Dialog component ----
jest.mock('src/components/Dialog/Dialog', () => {
  const React = require('react')
  return {
    __esModule: true,
    default: function MockDialog({
      open,
      onClose,
      labelledBy,
      describedBy,
      closeOnBackdropClick,
      disableEscapeKeyDown,
      children,
    }) {
      if (!open) return null
      return React.createElement(
        'div',
        {
          'data-testid': 'dialog',
          'data-open': open,
          'data-labelled-by': labelledBy,
          'data-described-by': describedBy,
          'data-close-on-backdrop': closeOnBackdropClick,
          'data-disable-escape': disableEscapeKeyDown,
          onClick: () => {
            if (closeOnBackdropClick !== false) {
              onClose && onClose({}, 'backdropClick')
            }
          },
        },
        children
      )
    },
  }
})

// ---- Mock Button component ----
jest.mock('src/ui/Button/Button', () => {
  const React = require('react')
  return {
    __esModule: true,
    default: function MockButton({ onClick, disabled, variant, children }) {
      return React.createElement(
        'button',
        {
          'data-testid': 'button',
          'data-variant': variant,
          onClick,
          disabled,
        },
        children
      )
    },
  }
})

// ---- Component under test ----
import ConfirmDialog from './ConfirmDialog'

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

function BrokenChild({ shouldThrow }) {
  if (shouldThrow) {
    throw new Error('Boom!')
  }
  return React.createElement('span', null, 'ok')
}

function AsyncDialogHarness({ fetchFn, onSuccess }) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const handleConfirm = () => {
    setLoading(true)
    setError(null)
    fetchFn()
      .then((data) => {
        setLoading(false)
        if (onSuccess) onSuccess(data)
        setOpen(false)
      })
      .catch((err) => {
        setLoading(false)
        setError(err.message)
      })
  }

  return (
    <>
      <button data-testid="open-dialog" onClick={() => setOpen(true)}>
        Open
      </button>
      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        title="Confirm Action"
        message="Are you sure?"
        primaryButton={{
          label: loading ? 'Loading...' : 'Confirm',
          onClick: handleConfirm,
          disabled: loading,
        }}
        secondaryButton={{
          label: 'Cancel',
          onClick: () => setOpen(false),
        }}
      />
      {error && <div data-testid="error">{error}</div>}
    </>
  )
}

function TimerDialogHarness({ delay = 1000, onTick }) {
  const [count, setCount] = useState(0)
  const [open, setOpen] = useState(true)

  useEffect(() => {
    const id = setTimeout(() => {
      setCount((c) => c + 1)
      if (onTick) onTick(count + 1)
    }, delay)
    return () => clearTimeout(id)
  }, [count, delay, onTick])

  return (
    <ConfirmDialog
      open={open}
      onClose={() => setOpen(false)}
      title="Timer Dialog"
      message={`Count: ${count}`}
      primaryButton={{
        label: 'OK',
        onClick: () => setOpen(false),
      }}
    />
  )
}

// --------------------------------- TESTS ---------------------------------
describe('ConfirmDialog - @testing-library/react', () => {
  const originalError = console.error
  beforeAll(() => {
    console.error = jest.fn((...args) => {
      const errorString = args[0] && args[0].toString ? args[0].toString() : ''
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
    it('snapshot: happy path - dialog with all props', () => {
      const { container } = render(
        <ConfirmDialog
          open={true}
          onClose={jest.fn()}
          title="Delete Item"
          message="Are you sure you want to delete this item?"
          primaryButton={{
            label: 'Delete',
            onClick: jest.fn(),
          }}
          secondaryButton={{
            label: 'Cancel',
            onClick: jest.fn(),
          }}
        />
      )
      expect(container.firstChild).toMatchSnapshot('happy-path-all-props')
    })

    it('snapshot: dialog without title', () => {
      const { container } = render(
        <ConfirmDialog
          open={true}
          onClose={jest.fn()}
          message="Confirmation message without title"
          primaryButton={{
            label: 'OK',
            onClick: jest.fn(),
          }}
        />
      )
      expect(container.firstChild).toMatchSnapshot('without-title')
    })

    it('snapshot: dialog without secondary button', () => {
      const { container } = render(
        <ConfirmDialog
          open={true}
          onClose={jest.fn()}
          title="Alert"
          message="This is an alert"
          primaryButton={{
            label: 'OK',
            onClick: jest.fn(),
          }}
        />
      )
      expect(container.firstChild).toMatchSnapshot('without-secondary-button')
    })

    it('snapshot: dialog closed (open=false)', () => {
      const { container } = render(
        <ConfirmDialog
          open={false}
          onClose={jest.fn()}
          title="Hidden Dialog"
          message="This should not be visible"
          primaryButton={{
            label: 'OK',
            onClick: jest.fn(),
          }}
        />
      )
      expect(container.firstChild).toMatchSnapshot('closed-dialog')
    })

    it('snapshot: prop variants matrix', () => {
      const variants = [
        {
          open: true,
          title: 'Variant 1',
          message: 'Message 1',
          primaryButton: { label: 'Primary', onClick: jest.fn() },
          closeOnBackdrop: true,
        },
        {
          open: true,
          title: 'Variant 2',
          message: 'Message 2',
          primaryButton: { label: 'Primary', onClick: jest.fn() },
          secondaryButton: { label: 'Secondary', onClick: jest.fn() },
          closeOnBackdrop: false,
        },
        {
          open: true,
          message: 'No title variant',
          primaryButton: {
            label: 'OK',
            onClick: jest.fn(),
            disabled: true,
          },
          disableEscape: true,
        },
      ]

      variants.forEach((props, idx) => {
        const { container } = render(
          <ConfirmDialog {...props} onClose={jest.fn()} />
        )
        expect(container.firstChild).toMatchSnapshot(`prop-variant-${idx}`)
      })
    })

    it('snapshot: error boundary fallback when child throws', () => {
      const { container } = render(
        <ErrorBoundary fallback="EB Fallback">
          <ConfirmDialog
            open={true}
            onClose={jest.fn()}
            title={<BrokenChild shouldThrow={true} />}
            message="Message"
            primaryButton={{ label: 'OK', onClick: jest.fn() }}
          />
        </ErrorBoundary>
      )
      expect(container.firstChild).toMatchSnapshot('error-boundary-fallback')
    })
  })

  // ========== 2. BEHAVIOR TESTS ==========
  describe('Behavior', () => {
    it('behavior: primary button click fires onClick', () => {
      const onPrimaryClick = jest.fn()
      render(
        <ConfirmDialog
          open={true}
          onClose={jest.fn()}
          title="Test"
          message="Message"
          primaryButton={{
            label: 'Primary',
            onClick: onPrimaryClick,
          }}
        />
      )

      const buttons = screen.getAllByTestId('button')
      fireEvent.click(buttons[0])

      expect(onPrimaryClick).toHaveBeenCalledTimes(1)
    })

    it('behavior: secondary button click fires onClick', () => {
      const onSecondaryClick = jest.fn()
      render(
        <ConfirmDialog
          open={true}
          onClose={jest.fn()}
          title="Test"
          message="Message"
          primaryButton={{
            label: 'Primary',
            onClick: jest.fn(),
          }}
          secondaryButton={{
            label: 'Secondary',
            onClick: onSecondaryClick,
          }}
        />
      )

      const buttons = screen.getAllByTestId('button')
      fireEvent.click(buttons[1])

      expect(onSecondaryClick).toHaveBeenCalledTimes(1)
    })

    it('behavior: dialog onClose fires on backdrop click when enabled', () => {
      const onClose = jest.fn()
      render(
        <ConfirmDialog
          open={true}
          onClose={onClose}
          title="Test"
          message="Message"
          primaryButton={{ label: 'OK', onClick: jest.fn() }}
          closeOnBackdrop={true}
        />
      )

      const dialog = screen.getByTestId('dialog')
      fireEvent.click(dialog)

      expect(onClose).toHaveBeenCalledWith({}, 'backdropClick')
    })

    it('behavior: dialog onClose does NOT fire on backdrop click when disabled', () => {
      const onClose = jest.fn()
      render(
        <ConfirmDialog
          open={true}
          onClose={onClose}
          title="Test"
          message="Message"
          primaryButton={{ label: 'OK', onClick: jest.fn() }}
          closeOnBackdrop={false}
        />
      )

      const dialog = screen.getByTestId('dialog')
      fireEvent.click(dialog)

      expect(onClose).not.toHaveBeenCalled()
    })

    it('behavior: prop change updates rendering', () => {
      const { rerender } = render(
        <ConfirmDialog
          open={true}
          onClose={jest.fn()}
          title="Initial Title"
          message="Initial Message"
          primaryButton={{ label: 'OK', onClick: jest.fn() }}
        />
      )

      expect(screen.getByText('Initial Title')).toBeInTheDocument()
      expect(screen.getByText('Initial Message')).toBeInTheDocument()

      rerender(
        <ConfirmDialog
          open={true}
          onClose={jest.fn()}
          title="Updated Title"
          message="Updated Message"
          primaryButton={{ label: 'OK', onClick: jest.fn() }}
        />
      )

      expect(screen.getByText('Updated Title')).toBeInTheDocument()
      expect(screen.getByText('Updated Message')).toBeInTheDocument()
    })

    it('behavior: async - promise resolves successfully', async () => {
      const fetchFn = jest.fn(() => Promise.resolve({ data: 'success' }))
      const onSuccess = jest.fn()

      render(<AsyncDialogHarness fetchFn={fetchFn} onSuccess={onSuccess} />)

      fireEvent.click(screen.getByTestId('open-dialog'))

      await waitFor(() => {
        expect(screen.getByText('Confirm Action')).toBeInTheDocument()
      })

      const buttons = screen.getAllByTestId('button')
      fireEvent.click(buttons[0])

      await waitFor(() => {
        expect(onSuccess).toHaveBeenCalledWith({ data: 'success' })
      })
    })

    it('behavior: async - promise rejects with error', async () => {
      const fetchFn = jest.fn(() => Promise.reject(new Error('Network error')))

      render(<AsyncDialogHarness fetchFn={fetchFn} />)

      fireEvent.click(screen.getByTestId('open-dialog'))

      await waitFor(() => {
        expect(screen.getByText('Confirm Action')).toBeInTheDocument()
      })

      const buttons = screen.getAllByTestId('button')
      fireEvent.click(buttons[0])

      await waitFor(() => {
        expect(screen.getByTestId('error')).toHaveTextContent('Network error')
      })
    })

    it('behavior: timers - jest.useFakeTimers + advanceTimersByTime', () => {
      jest.useFakeTimers()
      const onTick = jest.fn()

      render(<TimerDialogHarness delay={500} onTick={onTick} />)

      expect(screen.getByText(/count: 0/i)).toBeInTheDocument()

      act(() => {
        jest.advanceTimersByTime(499)
      })
      expect(onTick).not.toHaveBeenCalled()

      act(() => {
        jest.advanceTimersByTime(1)
      })

      expect(onTick).toHaveBeenCalledWith(1)
      expect(screen.getByText(/count: 1/i)).toBeInTheDocument()

      jest.useRealTimers()
    })

    it('behavior: disabled primary button cannot be clicked', () => {
      const onPrimaryClick = jest.fn()
      render(
        <ConfirmDialog
          open={true}
          onClose={jest.fn()}
          title="Test"
          message="Message"
          primaryButton={{
            label: 'Primary',
            onClick: onPrimaryClick,
            disabled: true,
          }}
        />
      )

      const buttons = screen.getAllByTestId('button')
      expect(buttons[0]).toBeDisabled()
    })
  })

  // ========== 3. EDGE CASES ==========
  describe('Edge cases', () => {
    it('edge: missing title renders without title section', () => {
      render(
        <ConfirmDialog
          open={true}
          onClose={jest.fn()}
          message="Message only"
          primaryButton={{ label: 'OK', onClick: jest.fn() }}
        />
      )

      expect(screen.queryByText('confirm-dialog-title')).not.toBeInTheDocument()
      expect(screen.getByText('Message only')).toBeInTheDocument()
    })

    it('edge: missing secondaryButton renders only primary button', () => {
      render(
        <ConfirmDialog
          open={true}
          onClose={jest.fn()}
          title="Test"
          message="Message"
          primaryButton={{ label: 'OK', onClick: jest.fn() }}
        />
      )

      const buttons = screen.getAllByTestId('button')
      expect(buttons.length).toBe(1)
    })

    it('edge: closeOnBackdrop defaults to true', () => {
      render(
        <ConfirmDialog
          open={true}
          onClose={jest.fn()}
          title="Test"
          message="Message"
          primaryButton={{ label: 'OK', onClick: jest.fn() }}
        />
      )

      const dialog = screen.getByTestId('dialog')
      expect(dialog).toHaveAttribute('data-close-on-backdrop', 'true')
    })

    it('edge: disableEscape defaults to false', () => {
      render(
        <ConfirmDialog
          open={true}
          onClose={jest.fn()}
          title="Test"
          message="Message"
          primaryButton={{ label: 'OK', onClick: jest.fn() }}
        />
      )

      const dialog = screen.getByTestId('dialog')
      expect(dialog).toHaveAttribute('data-disable-escape', 'false')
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
        <ConfirmDialog
          open={true}
          onClose={jest.fn()}
          title="Test"
          message="Message"
          primaryButton={{ label: 'OK', onClick: jest.fn() }}
        />
      )

      expect(screen.getByText('Test')).toBeInTheDocument()

      if (originalHidden) {
        Object.defineProperty(Document.prototype, 'hidden', originalHidden)
      }
    })

    it('edge: flapping network - first reject, then resolve', async () => {
      const calls = [
        () => Promise.reject(new Error('First fail')),
        () => Promise.resolve({ data: 'Second success' }),
      ]
      let callIndex = 0
      const fetchFn = jest.fn(() => calls[callIndex++]())
      const onSuccess = jest.fn()

      const { rerender } = render(
        <AsyncDialogHarness fetchFn={fetchFn} onSuccess={onSuccess} />
      )

      // First attempt
      fireEvent.click(screen.getByTestId('open-dialog'))

      await waitFor(() => {
        expect(screen.getByText('Confirm Action')).toBeInTheDocument()
      })

      const buttons1 = screen.getAllByTestId('button')
      fireEvent.click(buttons1[0])

      await waitFor(() => {
        expect(screen.getByTestId('error')).toHaveTextContent('First fail')
      })

      // Second attempt
      callIndex = 1
      rerender(<AsyncDialogHarness fetchFn={fetchFn} onSuccess={onSuccess} />)

      fireEvent.click(screen.getByTestId('open-dialog'))

      await waitFor(() => {
        expect(screen.getByText('Confirm Action')).toBeInTheDocument()
      })

      const buttons2 = screen.getAllByTestId('button')
      fireEvent.click(buttons2[0])

      await waitFor(() => {
        expect(onSuccess).toHaveBeenCalledWith({ data: 'Second success' })
      })
    })

    it('edge: rapid prop changes stabilize correctly', () => {
      const { rerender } = render(
        <ConfirmDialog
          open={false}
          onClose={jest.fn()}
          title="V1"
          message="M1"
          primaryButton={{ label: 'OK', onClick: jest.fn() }}
        />
      )

      rerender(
        <ConfirmDialog
          open={true}
          onClose={jest.fn()}
          title="V2"
          message="M2"
          primaryButton={{ label: 'OK', onClick: jest.fn() }}
        />
      )

      expect(screen.getByText('V2')).toBeInTheDocument()

      rerender(
        <ConfirmDialog
          open={true}
          onClose={jest.fn()}
          title="V3"
          message="M3"
          primaryButton={{ label: 'OK', onClick: jest.fn() }}
        />
      )

      expect(screen.getByText('V3')).toBeInTheDocument()

      rerender(
        <ConfirmDialog
          open={false}
          onClose={jest.fn()}
          title="Final"
          message="Final"
          primaryButton={{ label: 'OK', onClick: jest.fn() }}
        />
      )

      expect(screen.queryByText('Final')).not.toBeInTheDocument()
    })
  })

  // ========== 4. GUARDS & CONDITIONAL RENDERING ==========
  describe('Guards & Conditional Rendering', () => {
    it('guard: title conditionally renders when provided', () => {
      const { rerender } = render(
        <ConfirmDialog
          open={true}
          onClose={jest.fn()}
          title="Has Title"
          message="Message"
          primaryButton={{ label: 'OK', onClick: jest.fn() }}
        />
      )

      expect(screen.getByText('Has Title')).toBeInTheDocument()

      rerender(
        <ConfirmDialog
          open={true}
          onClose={jest.fn()}
          message="Message"
          primaryButton={{ label: 'OK', onClick: jest.fn() }}
        />
      )

      expect(screen.queryByText('Has Title')).not.toBeInTheDocument()
    })

    it('guard: secondaryButton conditionally renders when provided', () => {
      const { rerender } = render(
        <ConfirmDialog
          open={true}
          onClose={jest.fn()}
          title="Test"
          message="Message"
          primaryButton={{ label: 'Primary', onClick: jest.fn() }}
          secondaryButton={{ label: 'Secondary', onClick: jest.fn() }}
        />
      )

      expect(screen.getAllByTestId('button').length).toBe(2)

      rerender(
        <ConfirmDialog
          open={true}
          onClose={jest.fn()}
          title="Test"
          message="Message"
          primaryButton={{ label: 'Primary', onClick: jest.fn() }}
        />
      )

      expect(screen.getAllByTestId('button').length).toBe(1)
    })

    it('guard: closeOnBackdrop prop controls backdrop click behavior', () => {
      const onClose1 = jest.fn()
      const { rerender } = render(
        <ConfirmDialog
          open={true}
          onClose={onClose1}
          title="Test"
          message="Message"
          primaryButton={{ label: 'OK', onClick: jest.fn() }}
          closeOnBackdrop={true}
        />
      )

      fireEvent.click(screen.getByTestId('dialog'))
      expect(onClose1).toHaveBeenCalled()

      const onClose2 = jest.fn()
      rerender(
        <ConfirmDialog
          open={true}
          onClose={onClose2}
          title="Test"
          message="Message"
          primaryButton={{ label: 'OK', onClick: jest.fn() }}
          closeOnBackdrop={false}
        />
      )

      fireEvent.click(screen.getByTestId('dialog'))
      expect(onClose2).not.toHaveBeenCalled()
    })

    it('guard: disableEscapeKeyDown prop is passed to Dialog', () => {
      render(
        <ConfirmDialog
          open={true}
          onClose={jest.fn()}
          title="Test"
          message="Message"
          primaryButton={{ label: 'OK', onClick: jest.fn() }}
          disableEscape={true}
        />
      )

      const dialog = screen.getByTestId('dialog')
      expect(dialog).toHaveAttribute('data-disable-escape', 'true')
    })
  })

  // ========== 5. ADDITIONAL QUALITY CHECKS ==========
  describe('Quality checks', () => {
    it('quality: multiple ConfirmDialogs render independently', () => {
      render(
        <div>
          <ConfirmDialog
            open={true}
            onClose={jest.fn()}
            title="Dialog 1"
            message="Message 1"
            primaryButton={{ label: 'OK1', onClick: jest.fn() }}
          />
          <ConfirmDialog
            open={true}
            onClose={jest.fn()}
            title="Dialog 2"
            message="Message 2"
            primaryButton={{ label: 'OK2', onClick: jest.fn() }}
          />
        </div>
      )

      expect(screen.getByText('Dialog 1')).toBeInTheDocument()
      expect(screen.getByText('Dialog 2')).toBeInTheDocument()
      expect(screen.getByText('Message 1')).toBeInTheDocument()
      expect(screen.getByText('Message 2')).toBeInTheDocument()
    })

    it('quality: unmount does not throw', () => {
      const { unmount } = render(
        <ConfirmDialog
          open={true}
          onClose={jest.fn()}
          title="Test"
          message="Message"
          primaryButton={{ label: 'OK', onClick: jest.fn() }}
        />
      )

      expect(() => {
        unmount()
      }).not.toThrow()
    })

    it('quality: re-mounting after unmount works correctly', () => {
      const { unmount } = render(
        <ConfirmDialog
          open={true}
          onClose={jest.fn()}
          title="First"
          message="First Message"
          primaryButton={{ label: 'OK', onClick: jest.fn() }}
        />
      )

      unmount()

      render(
        <ConfirmDialog
          open={true}
          onClose={jest.fn()}
          title="Second"
          message="Second Message"
          primaryButton={{ label: 'OK', onClick: jest.fn() }}
        />
      )

      expect(screen.getByText('Second')).toBeInTheDocument()
      expect(screen.queryByText('First')).not.toBeInTheDocument()
    })

    it('quality: accessibility attributes are properly set', () => {
      render(
        <ConfirmDialog
          open={true}
          onClose={jest.fn()}
          title="Accessible Dialog"
          message="Accessible message"
          primaryButton={{ label: 'OK', onClick: jest.fn() }}
        />
      )

      const dialog = screen.getByTestId('dialog')
      expect(dialog).toHaveAttribute('data-labelled-by', 'confirm-dialog-title')
      expect(dialog).toHaveAttribute('data-described-by', 'confirm-dialog-desc')
    })
  })
})
