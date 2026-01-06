import React, { useState, useEffect } from 'react'

import { render, screen, fireEvent, waitFor, act } from '@testing-library/react'
import '@testing-library/jest-dom'

// ---- Mock MUI components ----
jest.mock('@mui/material/Button', () => {
  const React = require('react')
  return function MockMuiButton({
    children,
    component,
    to,
    color,
    disabled,
    variant,
    onClick,
    ...rest
  }) {
    const Tag = component || 'button'
    const props = {
      'data-testid': 'mui-button',
      'data-color': color,
      'data-variant': variant,
      disabled,
      onClick,
      ...rest,
    }
    if (Tag !== 'button') {
      props.to = to
      props.href = to
    }
    return React.createElement(Tag, props, children)
  }
})

jest.mock('@mui/material/IconButton', () => {
  const React = require('react')
  return function MockMuiIconButton({
    children,
    color,
    disabled,
    onClick,
    ...rest
  }) {
    return React.createElement(
      'button',
      {
        'data-testid': 'mui-icon-button',
        'data-color': color,
        disabled,
        onClick,
        ...rest,
      },
      children
    )
  }
})

jest.mock('@redwoodjs/router', () => {
  const React = require('react')
  return {
    Link: ({ to, children, ...props }) =>
      React.createElement(
        'a',
        {
          'data-mock': 'Link',
          href: typeof to === 'string' ? to : '/',
          to: to,
          ...props,
        },
        children || 'Link'
      ),
  }
})

// ---- Component under test ----
import Button from './Button'

// ---- Test helpers ----
function AsyncButtonHarness({ fetchFn, onSuccess }) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const handleClick = () => {
    setLoading(true)
    setError(null)
    fetchFn()
      .then((data) => {
        setLoading(false)
        if (onSuccess) onSuccess(data)
      })
      .catch((err) => {
        setLoading(false)
        setError(err.message)
      })
  }

  return (
    <div>
      <Button onClick={handleClick} disabled={loading}>
        {loading ? 'Loading...' : 'Fetch'}
      </Button>
      {error && <div data-testid="error">{error}</div>}
    </div>
  )
}

function TimerButtonHarness({ delay = 1000, onTick }) {
  const [count, setCount] = useState(0)

  useEffect(() => {
    const id = setTimeout(() => {
      setCount((c) => c + 1)
      if (onTick) onTick(count + 1)
    }, delay)
    return () => clearTimeout(id)
  }, [count, delay, onTick])

  return <Button>Count: {count}</Button>
}

// --------------------------------- TESTS ---------------------------------
describe('Button - @testing-library/react', () => {
  afterEach(() => {
    jest.clearAllMocks()
    jest.useRealTimers()
  })

  // ========== 1. SNAPSHOT TESTS ==========
  describe('Snapshots', () => {
    it('snapshot: happy path - standard button with text', () => {
      const { container } = render(<Button color="primary">Click Me</Button>)
      expect(container.firstChild).toMatchSnapshot('happy-path-standard')
    })

    it('snapshot: icon button variant', () => {
      const { container } = render(
        <Button type="icon" aria-label="Settings">
          <svg>
            <path />
          </svg>
        </Button>
      )
      expect(container.firstChild).toMatchSnapshot('icon-button')
    })

    it('snapshot: button with Link (to prop)', () => {
      const { container } = render(
        <Button to="/dashboard" color="secondary">
          Go to Dashboard
        </Button>
      )
      expect(container.firstChild).toMatchSnapshot('button-with-link')
    })

    it('snapshot: disabled state', () => {
      const { container } = render(<Button disabled>Disabled</Button>)
      expect(container.firstChild).toMatchSnapshot('disabled')
    })

    it('snapshot: prop variants matrix', () => {
      const variants = [
        { color: 'primary', variant: 'contained', children: 'Primary' },
        { color: 'secondary', variant: 'outlined', children: 'Secondary' },
        { type: 'icon', 'aria-label': 'Delete', children: '🗑️' },
      ]

      variants.forEach((props, idx) => {
        const { container } = render(<Button {...props} />)
        expect(container.firstChild).toMatchSnapshot(`prop-variant-${idx}`)
      })
    })
  })

  // ========== 2. BEHAVIOR TESTS ==========
  describe('Behavior', () => {
    it('behavior: onClick fires when button clicked', () => {
      const handleClick = jest.fn()
      render(<Button onClick={handleClick}>Click</Button>)

      const button = screen.getByRole('button', { name: /click/i })
      fireEvent.click(button)

      expect(handleClick).toHaveBeenCalledTimes(1)
    })

    it('behavior: prop change updates rendering', () => {
      const { rerender, getByRole } = render(
        <Button color="primary">Initial</Button>
      )

      let button = getByRole('button')
      expect(button).toHaveAttribute('data-color', 'primary')
      expect(button).toHaveTextContent('Initial')

      rerender(<Button color="secondary">Updated</Button>)

      button = getByRole('button')
      expect(button).toHaveAttribute('data-color', 'secondary')
      expect(button).toHaveTextContent('Updated')
    })

    it('behavior: async - promise resolves successfully', async () => {
      const fetchFn = jest.fn(() => Promise.resolve({ data: 'success' }))
      const onSuccess = jest.fn()

      render(<AsyncButtonHarness fetchFn={fetchFn} onSuccess={onSuccess} />)

      const button = screen.getByRole('button', { name: /fetch/i })
      fireEvent.click(button)

      expect(screen.getByText(/loading/i)).toBeInTheDocument()

      await waitFor(() => {
        expect(onSuccess).toHaveBeenCalledWith({ data: 'success' })
      })

      expect(screen.getByText(/fetch/i)).toBeInTheDocument()
    })

    it('behavior: async - promise rejects with error', async () => {
      const fetchFn = jest.fn(() => Promise.reject(new Error('Network error')))

      render(<AsyncButtonHarness fetchFn={fetchFn} />)

      const button = screen.getByRole('button', { name: /fetch/i })
      fireEvent.click(button)

      await waitFor(() => {
        expect(screen.getByTestId('error')).toHaveTextContent('Network error')
      })
    })

    it('behavior: timers - jest.useFakeTimers + advanceTimersByTime', () => {
      jest.useFakeTimers()
      const onTick = jest.fn()

      render(<TimerButtonHarness delay={500} onTick={onTick} />)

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
  })

  // ========== 3. EDGE CASES ==========
  describe('Edge cases', () => {
    it('edge: missing children renders empty button', () => {
      render(<Button color="primary" />)
      const button = screen.getByRole('button')
      expect(button).toBeEmptyDOMElement()
    })

    it('edge: icon button without icon prop still renders', () => {
      render(<Button type="icon" aria-label="Icon" />)
      const button = screen.getByRole('button', { name: /icon/i })
      expect(button).toHaveAttribute('data-testid', 'mui-icon-button')
    })

    it('edge: both "to" and "onClick" - Link is rendered', () => {
      const handleClick = jest.fn()
      render(
        <Button to="/page" onClick={handleClick}>
          Nav
        </Button>
      )

      const link = screen.getByRole('link', { name: /nav/i })
      expect(link).toHaveAttribute('href', '/page')
      expect(link).toHaveAttribute('data-mock', 'Link')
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
        <AsyncButtonHarness fetchFn={fetchFn} onSuccess={onSuccess} />
      )

      // First click - error
      fireEvent.click(screen.getByRole('button'))

      await waitFor(() => {
        expect(screen.getByTestId('error')).toHaveTextContent('First fail')
      })
      expect(onSuccess).not.toHaveBeenCalled()

      // Update with new fetch function
      callIndex = 1
      rerender(<AsyncButtonHarness fetchFn={fetchFn} onSuccess={onSuccess} />)

      // Second click - success
      fireEvent.click(screen.getByRole('button'))

      await waitFor(() => {
        expect(onSuccess).toHaveBeenCalledWith({ data: 'Second success' })
      })

      expect(screen.queryByTestId('error')).not.toBeInTheDocument()
    })

    it('edge: rapid prop changes stabilize correctly', () => {
      const { rerender, getByRole } = render(
        <Button disabled={false}>Start</Button>
      )

      expect(getByRole('button')).toBeEnabled()
      expect(getByRole('button')).toHaveTextContent('Start')

      rerender(<Button disabled={true}>Loading</Button>)
      expect(getByRole('button')).toBeDisabled()
      expect(getByRole('button')).toHaveTextContent('Loading')

      rerender(<Button disabled={false}>Done</Button>)
      expect(getByRole('button')).toBeEnabled()
      expect(getByRole('button')).toHaveTextContent('Done')
    })
  })

  // ========== 4. GUARDS & CONDITIONAL RENDERING ==========
  describe('Guards & Conditional Rendering', () => {
    it('guard: type="icon" renders IconButton component', () => {
      render(
        <Button type="icon" aria-label="Close">
          X
        </Button>
      )
      const button = screen.getByRole('button', { name: /close/i })
      expect(button).toHaveAttribute('data-testid', 'mui-icon-button')
    })

    it('guard: no type prop renders standard Button component', () => {
      render(<Button>Standard</Button>)
      const button = screen.getByRole('button', { name: /standard/i })
      expect(button).toHaveAttribute('data-testid', 'mui-button')
    })

    it('guard: to prop adds Link as component', () => {
      render(<Button to="/route">Link Button</Button>)
      const link = screen.getByRole('link', { name: /link button/i })
      expect(link).toHaveAttribute('data-mock', 'Link')
      expect(link).toHaveAttribute('to', '/route')
      expect(link).toHaveAttribute('href', '/route')
    })

    it('guard: color defaults to primary when not specified', () => {
      render(<Button>Default Color</Button>)
      const button = screen.getByRole('button', { name: /default color/i })
      expect(button).toHaveAttribute('data-color', 'primary')
    })
  })

  // ========== 5. ADDITIONAL QUALITY CHECKS ==========
  describe('Quality checks', () => {
    it('quality: multiple buttons with different props render independently', () => {
      render(
        <div>
          <Button color="primary">First</Button>
          <Button color="secondary" disabled>
            Second
          </Button>
          <Button type="icon" aria-label="Third">
            3
          </Button>
        </div>
      )

      const buttons = screen.getAllByRole('button')
      expect(buttons).toHaveLength(3)

      expect(buttons[0]).toHaveAttribute('data-color', 'primary')
      expect(buttons[1]).toBeDisabled()
      expect(buttons[2]).toHaveAttribute('data-testid', 'mui-icon-button')
    })

    it('quality: unmount does not throw', () => {
      const { unmount } = render(<Button>Unmount Test</Button>)

      expect(() => {
        unmount()
      }).not.toThrow()
    })
  })
})
