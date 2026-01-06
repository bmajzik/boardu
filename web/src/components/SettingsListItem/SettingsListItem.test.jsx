// SettingsListItem.test.jsx
import React, { useState, useEffect } from 'react'

import { render, screen, fireEvent, waitFor, act } from '@testing-library/react'
import '@testing-library/jest-dom'

// ---- Mock MUI icon ----
jest.mock('@mui/icons-material/ChevronRight', () => {
  const React = require('react')
  return {
    __esModule: true,
    default: function MockChevronRightIcon(props) {
      return React.createElement(
        'span',
        {
          'data-testid': 'icon-chevron-right',
          ...props,
        },
        'ChevronRight'
      )
    },
  }
})

// ---- Mock MUI components ----
jest.mock('@mui/material', () => {
  const React = require('react')
  return {
    Box: function BoxMock({ children, sx, className, ...props }) {
      return React.createElement(
        'div',
        {
          'data-testid': 'mui-box',
          'data-sx': JSON.stringify(sx),
          className: className,
          ...props,
        },
        children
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
    ListItemButton: function ListItemButtonMock({
      children,
      sx,
      onClick,
      ...props
    }) {
      return React.createElement(
        'button',
        {
          'data-testid': 'mui-listitembutton',
          'data-sx': JSON.stringify(sx),
          type: 'button',
          onClick: onClick,
          ...props,
        },
        children
      )
    },
    Divider: function DividerMock({ children, sx, ...props }) {
      return React.createElement(
        'div',
        {
          'data-testid': 'mui-divider',
          'data-sx': JSON.stringify(sx),
          ...props,
        },
        children
      )
    },
  }
})

// ---- Component under test ----
import SettingsListItem from './SettingsListItem'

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

function BrokenSettingsListItem(props) {
  if (props.shouldThrow) {
    throw new Error('Boom')
  }
  return React.createElement(SettingsListItem, props)
}

function AsyncLabelHarness({ fetchFn }) {
  const [label, setLabel] = useState('Initial')
  const [state, setState] = useState('idle')

  const handleClick = function () {
    setState('loading')
    fetchFn()
      .then(function (value) {
        setLabel(value)
        setState('loaded')
      })
      .catch(function (err) {
        setState('error:' + err.message)
      })
  }

  return (
    <>
      <button data-testid="trigger-async" onClick={handleClick}>
        Trigger
      </button>
      <div data-testid="async-state">{state}</div>
      <SettingsListItem label={label} onClick={function () {}} />
    </>
  )
}

function TimerListItemHarness({ delay }) {
  const [label, setLabel] = useState('Timer 0')
  const [count, setCount] = useState(0)
  const [enabled, setEnabled] = useState(false)

  useEffect(
    function () {
      const id = setTimeout(function () {
        const next = count + 1
        setCount(next)
        setLabel('Timer ' + next.toString())
        setEnabled(next % 2 === 1)
      }, delay)

      return function () {
        clearTimeout(id)
      }
    },
    [count, delay]
  )

  return (
    <SettingsListItem
      label={label}
      onClick={
        enabled
          ? function () {
              // no-op
            }
          : undefined
      }
    />
  )
}

// --------------------------------- TESTS ---------------------------------
describe('SettingsListItem - @testing-library/react', () => {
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
    it('snapshot: happy path with label and click handler', () => {
      const { container } = render(
        <SettingsListItem label="Settings item" onClick={jest.fn()} />
      )
      expect(container.firstChild).toMatchSnapshot('happy-path')
    })

    it('snapshot: without onClick handler', () => {
      const { container } = render(<SettingsListItem label="No handler" />)
      expect(container.firstChild).toMatchSnapshot('no-onclick')
    })

    it('snapshot: long label text', () => {
      const { container } = render(
        <SettingsListItem
          label="Very long label text used for snapshot testing purpose"
          onClick={jest.fn()}
        />
      )
      expect(container.firstChild).toMatchSnapshot('long-label')
    })

    it('snapshot: prop variants matrix', () => {
      const variants = [
        { label: 'Variant 1', onClick: jest.fn() },
        { label: 'Variant 2', onClick: undefined },
        { label: '', onClick: jest.fn() },
      ]

      variants.forEach(function (props, idx) {
        const { container } = render(<SettingsListItem {...props} />)
        expect(container.firstChild).toMatchSnapshot(
          'prop-variant-' + idx.toString()
        )
      })
    })

    it('snapshot: error boundary fallback when wrapped component throws', () => {
      const { container } = render(
        <ErrorBoundary fallback="EB Fallback">
          <BrokenSettingsListItem
            shouldThrow={true}
            label="Boom"
            onClick={jest.fn()}
          />
        </ErrorBoundary>
      )
      expect(container.firstChild).toMatchSnapshot('error-boundary-fallback')
    })
  })

  // ========== 2. BEHAVIOR TESTS ==========
  describe('Behavior', () => {
    it('behavior: renders label text in Typography', () => {
      render(<SettingsListItem label="My Label" onClick={jest.fn()} />)

      const typo = screen.getByTestId('mui-typography')
      expect(typo).toHaveTextContent('My Label')
      expect(typo).toHaveAttribute('data-variant', 'subtitle1')
    })

    it('behavior: renders ChevronRight icon', () => {
      render(<SettingsListItem label="Item" onClick={jest.fn()} />)

      const icon = screen.getByTestId('icon-chevron-right')
      expect(icon).toBeInTheDocument()
      // style in sx: color: 'text.primary' → nem style, de az elem létezik
    })

    it('behavior: clicking ListItemButton triggers onClick handler', () => {
      const handleClick = jest.fn()

      render(<SettingsListItem label="Clickable" onClick={handleClick} />)

      const button = screen.getByTestId('mui-listitembutton')
      fireEvent.click(button)

      expect(handleClick).toHaveBeenCalledTimes(1)
    })

    it('behavior: clicking inner Box/label still triggers onClick via bubbling', () => {
      const handleClick = jest.fn()

      render(<SettingsListItem label="Inner Click" onClick={handleClick} />)

      const labelNode = screen.getByText('Inner Click')
      fireEvent.click(labelNode)

      expect(handleClick).toHaveBeenCalledTimes(1)
    })

    it('behavior: clicking without onClick handler does not throw', () => {
      render(<SettingsListItem label="No handler" />)

      const button = screen.getByTestId('mui-listitembutton')

      expect(function () {
        fireEvent.click(button)
      }).not.toThrow()
    })

    it('behavior: async - label changed after Promise resolves', async () => {
      const fetchFn = jest.fn(function () {
        return Promise.resolve('Loaded label')
      })

      render(<AsyncLabelHarness fetchFn={fetchFn} />)

      expect(screen.getByTestId('async-state')).toHaveTextContent('idle')
      expect(screen.getByText('Initial')).toBeInTheDocument()

      fireEvent.click(screen.getByTestId('trigger-async'))
      expect(screen.getByTestId('async-state')).toHaveTextContent('loading')

      await waitFor(function () {
        expect(screen.getByTestId('async-state')).toHaveTextContent('loaded')
      })

      expect(screen.getByText('Loaded label')).toBeInTheDocument()
    })

    it('behavior: async - Promise rejects and error state is set', async () => {
      const fetchFn = jest.fn(function () {
        return Promise.reject(new Error('Network fail'))
      })

      render(<AsyncLabelHarness fetchFn={fetchFn} />)

      fireEvent.click(screen.getByTestId('trigger-async'))

      await waitFor(function () {
        expect(screen.getByTestId('async-state')).toHaveTextContent(
          'error:Network fail'
        )
      })
    })

    it('behavior: timers - jest.useFakeTimers + advanceTimersByTime updates label and enabled state', () => {
      jest.useFakeTimers()

      render(<TimerListItemHarness delay={300} />)

      // Initial state
      expect(screen.getByText('Timer 0')).toBeInTheDocument()

      act(() => {
        jest.advanceTimersByTime(299)
      })
      expect(screen.getByText('Timer 0')).toBeInTheDocument()

      act(() => {
        jest.advanceTimersByTime(1)
      })

      // After first tick label changes
      expect(screen.getByText('Timer 1')).toBeInTheDocument()

      jest.useRealTimers()
    })

    it('behavior: error boundary catches wrapped component error', () => {
      render(
        <ErrorBoundary fallback="Caught!">
          <BrokenSettingsListItem
            shouldThrow={true}
            label="Boom"
            onClick={jest.fn()}
          />
        </ErrorBoundary>
      )

      expect(screen.getByText('Caught!')).toBeInTheDocument()
    })
  })

  // ========== 3. EDGE CASES ==========
  describe('Edge cases', () => {
    it('edge: empty string label renders empty Typography text', () => {
      render(<SettingsListItem label="" onClick={jest.fn()} />)

      const typo = screen.getByTestId('mui-typography')
      expect(typo).toHaveTextContent('')
    })

    it('edge: label undefined still renders Typography component', () => {
      render(<SettingsListItem onClick={jest.fn()} />)

      const typo = screen.getByTestId('mui-typography')
      expect(typo).toBeInTheDocument()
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

      render(<SettingsListItem label="Hidden doc" onClick={jest.fn()} />)

      expect(screen.getByText('Hidden doc')).toBeInTheDocument()

      if (originalHidden) {
        Object.defineProperty(Document.prototype, 'hidden', originalHidden)
      }
    })

    it('edge: rapid prop changes stabilize correctly', () => {
      const { rerender } = render(
        <SettingsListItem label="V1" onClick={jest.fn()} />
      )

      expect(screen.getByText('V1')).toBeInTheDocument()

      rerender(<SettingsListItem label="V2" onClick={jest.fn()} />)
      expect(screen.getByText('V2')).toBeInTheDocument()

      rerender(<SettingsListItem label="V3" />)
      expect(screen.getByText('V3')).toBeInTheDocument()

      rerender(<SettingsListItem label="Final" onClick={jest.fn()} />)
      expect(screen.getByText('Final')).toBeInTheDocument()
    })
  })

  // ========== 4. GUARDS & CONDITIONAL RENDERING ==========
  describe('Guards & Styling', () => {
    it('guard: ListItemButton has correct sx layout props', () => {
      render(<SettingsListItem label="Layout" onClick={jest.fn()} />)

      const button = screen.getByTestId('mui-listitembutton')
      const sx = JSON.parse(button.getAttribute('data-sx'))

      expect(sx.px).toBe(0)
      expect(sx.minHeight).toBe(56)
      expect(sx['& .row']).toEqual(
        expect.objectContaining({
          display: 'flex',
          alignItems: 'center',
          width: '100%',
        })
      )
    })

    it('guard: Box row has className "row"', () => {
      render(<SettingsListItem label="Row" onClick={jest.fn()} />)

      const boxes = screen.getAllByTestId('mui-box')
      const rowBox = boxes[0]
      expect(rowBox.className).toContain('row')
    })

    it('guard: Typography has correct sx for label', () => {
      render(<SettingsListItem label="Typography" onClick={jest.fn()} />)

      const typo = screen.getByTestId('mui-typography')
      const sx = JSON.parse(typo.getAttribute('data-sx'))

      expect(sx.fontWeight).toBe(600)
      expect(sx.textAlign).toBe('left')
      expect(sx.flex).toBe(1)
    })

    it('guard: Divider has expected sx props', () => {
      render(<SettingsListItem label="With divider" onClick={jest.fn()} />)

      const divider = screen.getByTestId('mui-divider')
      const sx = JSON.parse(divider.getAttribute('data-sx'))

      expect(sx.my).toBe(1)
      expect(sx.borderColor).toBe('divider')
    })
  })

  // ========== 5. QUALITY CHECKS ==========
  describe('Quality checks', () => {
    it('quality: multiple SettingsListItem instances render independently', () => {
      render(
        <div>
          <SettingsListItem label="First" onClick={jest.fn()} />
          <SettingsListItem label="Second" onClick={jest.fn()} />
          <SettingsListItem label="Third" />
        </div>
      )

      expect(screen.getByText('First')).toBeInTheDocument()
      expect(screen.getByText('Second')).toBeInTheDocument()
      expect(screen.getByText('Third')).toBeInTheDocument()

      const buttons = screen.getAllByTestId('mui-listitembutton')
      expect(buttons.length).toBe(3)
    })

    it('quality: unmount does not throw', () => {
      const { unmount } = render(
        <SettingsListItem label="Unmount" onClick={jest.fn()} />
      )

      expect(function () {
        unmount()
      }).not.toThrow()
    })

    it('quality: re-mounting after unmount works correctly', () => {
      const { unmount } = render(
        <SettingsListItem label="First mount" onClick={jest.fn()} />
      )

      unmount()

      render(<SettingsListItem label="Second mount" onClick={jest.fn()} />)

      expect(screen.getByText('Second mount')).toBeInTheDocument()
      expect(screen.queryByText('First mount')).not.toBeInTheDocument()
    })
  })
})
