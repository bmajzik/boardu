import React, { useState, useEffect } from 'react'

import { render, screen, fireEvent, waitFor, act } from '@testing-library/react'
import '@testing-library/jest-dom'

// ---- Mock MUI icon ----
jest.mock('@mui/icons-material/ArrowBackIosNew', () => {
  const React = require('react')
  return {
    __esModule: true,
    default: function MockArrowBackIcon() {
      return React.createElement(
        'span',
        { 'data-testid': 'icon-back' },
        'ArrowBack'
      )
    },
  }
})

// ---- Mock MUI components ----
jest.mock('@mui/material', () => {
  const React = require('react')
  return {
    Box: function BoxMock({ children, sx, ...props }) {
      return React.createElement(
        'div',
        {
          'data-testid': 'mui-box',
          'data-sx': JSON.stringify(sx),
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
          return 't:' + key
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

// ---- Mock Button ----
jest.mock('src/ui/Button/Button', () => {
  const React = require('react')
  return {
    __esModule: true,
    default: function MockButton({
      onClick,
      type,
      icon,
      'aria-label': ariaLabel,
      ...rest
    }) {
      return React.createElement(
        'button',
        {
          'data-testid': 'button',
          'data-type': type,
          'aria-label': ariaLabel,
          onClick: onClick,
          ...rest,
        },
        icon
      )
    },
  }
})

// ---- Component under test ----
import SettingsCardTitle from './SettingsCardTitle'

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

function BrokenSettingsCardTitle(props) {
  if (props.shouldThrow) {
    throw new Error('Boom')
  }
  return React.createElement(SettingsCardTitle, props)
}

function AsyncTitleHarness({ fetchFn }) {
  const [title, setTitle] = useState('Initial')
  const [state, setState] = useState('idle')

  const handleLoad = function () {
    setState('loading')
    fetchFn()
      .then(function (value) {
        setTitle(value)
        setState('loaded')
      })
      .catch(function (err) {
        setState('error:' + err.message)
      })
  }

  return (
    <>
      <button data-testid="load-title" onClick={handleLoad}>
        Load
      </button>
      <SettingsCardTitle
        title={title}
        showBack={true}
        goBack={function () {}}
      />
      <div data-testid="async-state">{state}</div>
    </>
  )
}

function TimerSettingsCardTitleHarness({ delay }) {
  const [showBack, setShowBack] = useState(false)
  const [count, setCount] = useState(0)

  useEffect(
    function () {
      const id = setTimeout(function () {
        const next = count + 1
        setCount(next)
        setShowBack(next % 2 === 1)
      }, delay)

      return function () {
        clearTimeout(id)
      }
    },
    [count, delay]
  )

  return (
    <SettingsCardTitle
      title={'Timer ' + count.toString()}
      showBack={showBack}
      goBack={function () {}}
    />
  )
}

// --------------------------------- TESTS ---------------------------------
describe('SettingsCardTitle - @testing-library/react', () => {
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
    it('snapshot: happy path with title and back button', () => {
      const { container } = render(
        <SettingsCardTitle
          title="Settings Title"
          showBack={true}
          goBack={jest.fn()}
        />
      )
      expect(container.firstChild).toMatchSnapshot('happy-with-back')
    })

    it('snapshot: without back button (showBack=false)', () => {
      const { container } = render(
        <SettingsCardTitle
          title="No Back"
          showBack={false}
          goBack={jest.fn()}
        />
      )
      expect(container.firstChild).toMatchSnapshot('no-back-button')
    })

    it('snapshot: long title text', () => {
      const { container } = render(
        <SettingsCardTitle
          title="Very long settings title for snapshot testing"
          showBack={true}
          goBack={jest.fn()}
        />
      )
      expect(container.firstChild).toMatchSnapshot('long-title')
    })

    it('snapshot: prop variants matrix', () => {
      const variants = [
        { title: 'Variant 1', showBack: true },
        { title: 'Variant 2', showBack: false },
        { title: '', showBack: true },
      ]

      variants.forEach(function (props, idx) {
        const { container } = render(
          <SettingsCardTitle {...props} goBack={jest.fn()} />
        )
        expect(container.firstChild).toMatchSnapshot(
          'prop-variant-' + idx.toString()
        )
      })
    })

    it('snapshot: error boundary fallback when wrapped component throws', () => {
      const { container } = render(
        <ErrorBoundary fallback="EB Fallback">
          <BrokenSettingsCardTitle
            shouldThrow={true}
            title="Boom"
            showBack={true}
            goBack={jest.fn()}
          />
        </ErrorBoundary>
      )
      expect(container.firstChild).toMatchSnapshot('error-boundary-fallback')
    })
  })

  // ========== 2. BEHAVIOR TESTS ==========
  describe('Behavior', () => {
    it('behavior: renders title text inside Typography with correct id and variant', () => {
      render(
        <SettingsCardTitle
          title="My Settings"
          showBack={false}
          goBack={jest.fn()}
        />
      )

      const typo = screen.getByTestId('mui-typography')
      expect(typo).toHaveAttribute('id', 'settings-title')
      expect(typo).toHaveAttribute('data-variant', 'h2')
      expect(typo).toHaveTextContent('My Settings')
    })

    it('behavior: back button is rendered when showBack=true', () => {
      render(
        <SettingsCardTitle
          title="With Back"
          showBack={true}
          goBack={jest.fn()}
        />
      )

      const backButton = screen.getByLabelText('t:back')
      expect(backButton).toBeInTheDocument()
      expect(screen.getByTestId('icon-back')).toBeInTheDocument()
    })

    it('behavior: back button is not rendered when showBack=false', () => {
      render(
        <SettingsCardTitle
          title="No Back"
          showBack={false}
          goBack={jest.fn()}
        />
      )

      expect(screen.queryByLabelText('t:back')).not.toBeInTheDocument()
      expect(screen.queryByTestId('icon-back')).not.toBeInTheDocument()
    })

    it('behavior: clicking back button calls goBack handler', () => {
      const goBack = jest.fn()

      render(
        <SettingsCardTitle title="Title" showBack={true} goBack={goBack} />
      )

      const backButton = screen.getByLabelText('t:back')
      fireEvent.click(backButton)

      expect(goBack).toHaveBeenCalledTimes(1)
    })

    it('behavior: clicking back button without goBack does not throw', () => {
      render(<SettingsCardTitle title="Title" showBack={true} />)

      const backButton = screen.getByLabelText('t:back')
      expect(function () {
        fireEvent.click(backButton)
      }).not.toThrow()
    })

    it('behavior: async - title is loaded via Promise and updates header', async () => {
      const fetchFn = jest.fn(function () {
        return Promise.resolve('Async Loaded Title')
      })

      render(<AsyncTitleHarness fetchFn={fetchFn} />)

      expect(screen.getByTestId('async-state')).toHaveTextContent('idle')
      expect(screen.getByText('Initial')).toBeInTheDocument()

      fireEvent.click(screen.getByTestId('load-title'))

      expect(screen.getByTestId('async-state')).toHaveTextContent('loading')

      await waitFor(function () {
        expect(screen.getByTestId('async-state')).toHaveTextContent('loaded')
      })

      expect(screen.getByText('Async Loaded Title')).toBeInTheDocument()
    })

    it('behavior: async - promise rejects and error state is set', async () => {
      const fetchFn = jest.fn(function () {
        return Promise.reject(new Error('Network fail'))
      })

      render(<AsyncTitleHarness fetchFn={fetchFn} />)

      fireEvent.click(screen.getByTestId('load-title'))

      await waitFor(function () {
        expect(screen.getByTestId('async-state')).toHaveTextContent(
          'error:Network fail'
        )
      })
    })

    it('behavior: timers - jest.useFakeTimers + advanceTimersByTime toggles showBack', () => {
      jest.useFakeTimers()

      render(<TimerSettingsCardTitleHarness delay={300} />)

      // Initially showBack=false
      expect(screen.queryByLabelText('t:back')).not.toBeInTheDocument()
      expect(screen.getByText('Timer 0')).toBeInTheDocument()

      act(() => {
        jest.advanceTimersByTime(299)
      })

      expect(screen.queryByLabelText('t:back')).not.toBeInTheDocument()

      act(() => {
        jest.advanceTimersByTime(1)
      })

      // After first tick showBack=true, title "Timer 1"
      expect(screen.getByText('Timer 1')).toBeInTheDocument()
      expect(screen.getByLabelText('t:back')).toBeInTheDocument()

      jest.useRealTimers()
    })

    it('behavior: error boundary catches wrapped component error', () => {
      render(
        <ErrorBoundary fallback="Caught!">
          <BrokenSettingsCardTitle
            shouldThrow={true}
            title="Boom"
            showBack={true}
            goBack={jest.fn()}
          />
        </ErrorBoundary>
      )

      expect(screen.getByText('Caught!')).toBeInTheDocument()
    })
  })

  // ========== 3. EDGE CASES ==========
  describe('Edge cases', () => {
    it('edge: title is empty string renders empty Typography text', () => {
      render(<SettingsCardTitle title="" showBack={false} goBack={jest.fn()} />)

      const typo = screen.getByTestId('mui-typography')
      expect(typo).toHaveTextContent('')
    })

    it('edge: title is undefined still renders Typography', () => {
      render(<SettingsCardTitle showBack={false} goBack={jest.fn()} />)

      const typo = screen.getByTestId('mui-typography')
      expect(typo).toBeInTheDocument()
    })

    it('edge: showBack=true but goBack is undefined - click safe', () => {
      render(<SettingsCardTitle title="Test" showBack={true} />)

      const backButton = screen.getByLabelText('t:back')
      expect(function () {
        fireEvent.click(backButton)
      }).not.toThrow()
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
        <SettingsCardTitle
          title="Hidden Doc"
          showBack={true}
          goBack={jest.fn()}
        />
      )

      expect(screen.getByText('Hidden Doc')).toBeInTheDocument()

      if (originalHidden) {
        Object.defineProperty(Document.prototype, 'hidden', originalHidden)
      }
    })

    it('edge: rapid prop changes stabilize correctly', () => {
      const { rerender } = render(
        <SettingsCardTitle title="V1" showBack={true} goBack={jest.fn()} />
      )

      expect(screen.getByText('V1')).toBeInTheDocument()

      rerender(
        <SettingsCardTitle title="V2" showBack={false} goBack={jest.fn()} />
      )

      expect(screen.getByText('V2')).toBeInTheDocument()
      expect(screen.queryByLabelText('t:back')).not.toBeInTheDocument()

      rerender(
        <SettingsCardTitle title="Final" showBack={true} goBack={jest.fn()} />
      )

      expect(screen.getByText('Final')).toBeInTheDocument()
      expect(screen.getByLabelText('t:back')).toBeInTheDocument()
    })
  })

  // ========== 4. GUARDS & CONDITIONAL RENDERING ==========
  describe('Guards & Conditional Rendering', () => {
    it('guard: showBack controls presence of back button', () => {
      const { rerender } = render(
        <SettingsCardTitle title="Test" showBack={false} goBack={jest.fn()} />
      )

      expect(screen.queryByLabelText('t:back')).not.toBeInTheDocument()

      rerender(
        <SettingsCardTitle title="Test" showBack={true} goBack={jest.fn()} />
      )

      expect(screen.getByLabelText('t:back')).toBeInTheDocument()
    })

    it('guard: outer Box has correct grid layout sx', () => {
      render(
        <SettingsCardTitle title="Layout" showBack={true} goBack={jest.fn()} />
      )

      const boxes = screen.getAllByTestId('mui-box')
      const outer = boxes[0]
      const sx = JSON.parse(outer.getAttribute('data-sx'))

      expect(sx.width).toBe('100%')
      expect(sx.display).toBe('grid')
      expect(sx.gridTemplateColumns).toBe('40px 1fr 40px')
      expect(sx.alignItems).toBe('center')
      expect(sx.mb).toBe(1)
    })

    it('guard: Typography has correct sx (fontWeight, textAlign)', () => {
      render(
        <SettingsCardTitle
          title="Typography"
          showBack={true}
          goBack={jest.fn()}
        />
      )

      const typo = screen.getByTestId('mui-typography')
      const sx = JSON.parse(typo.getAttribute('data-sx'))

      expect(sx.fontWeight).toBe(700)
      expect(sx.textAlign).toBe('center')
    })

    it('guard: back button uses icon Button type', () => {
      render(
        <SettingsCardTitle
          title="Icon Type"
          showBack={true}
          goBack={jest.fn()}
        />
      )

      const backButton = screen.getByLabelText('t:back')
      expect(backButton).toHaveAttribute('data-type', 'icon')
    })
  })

  // ========== 5. QUALITY CHECKS ==========
  describe('Quality checks', () => {
    it('quality: multiple SettingsCardTitle instances render independently', () => {
      render(
        <div>
          <SettingsCardTitle title="First" showBack={true} goBack={jest.fn()} />
          <SettingsCardTitle
            title="Second"
            showBack={false}
            goBack={jest.fn()}
          />
        </div>
      )

      expect(screen.getByText('First')).toBeInTheDocument()
      expect(screen.getByText('Second')).toBeInTheDocument()
      // First has back button, second does not
      expect(screen.getAllByLabelText('t:back').length).toBe(1)
    })

    it('quality: unmount does not throw', () => {
      const { unmount } = render(
        <SettingsCardTitle
          title="Unmount Test"
          showBack={true}
          goBack={jest.fn()}
        />
      )

      expect(function () {
        unmount()
      }).not.toThrow()
    })

    it('quality: re-mounting after unmount works correctly', () => {
      const { unmount } = render(
        <SettingsCardTitle
          title="First Mount"
          showBack={true}
          goBack={jest.fn()}
        />
      )

      unmount()

      render(
        <SettingsCardTitle
          title="Second Mount"
          showBack={false}
          goBack={jest.fn()}
        />
      )

      expect(screen.getByText('Second Mount')).toBeInTheDocument()
      expect(screen.queryByText('First Mount')).not.toBeInTheDocument()
    })
  })
})
