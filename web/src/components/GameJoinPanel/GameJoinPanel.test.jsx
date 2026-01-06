import React, { useState, useEffect } from 'react'

import { render, screen, fireEvent, waitFor, act } from '@testing-library/react'
import '@testing-library/jest-dom'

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
      variant,
      align,
      color,
      sx,
      ...props
    }) {
      return React.createElement(
        'div',
        {
          'data-testid': 'mui-typography',
          'data-variant': variant,
          'data-align': align,
          'data-color': color,
          'data-sx': JSON.stringify(sx),
          ...props,
        },
        children
      )
    },
    TextField: function TextFieldMock({
      label,
      value,
      onChange,
      onFocus,
      disabled,
      error,
      fullWidth,
      helperText,
      sx,
      ...props
    }) {
      const { helperText: _helperText, ...restProps } = props
      return React.createElement('input', {
        'data-testid': 'mui-textfield',
        'data-label': label,
        'data-disabled': disabled ? 'true' : 'false',
        'data-error': error ? 'true' : 'false',
        'data-fullwidth': fullWidth ? 'true' : 'false',
        'data-sx': JSON.stringify(sx),
        helpertext: helperText || '',
        value: value,
        onChange: onChange,
        onFocus: onFocus,
        disabled: disabled,
        ...restProps,
      })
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
          return 'T:' + key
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

// ---- Mock GameBottomSection ----
jest.mock('src/components/GameBottomSection/GameBottomSection', () => {
  const React = require('react')
  return {
    __esModule: true,
    default: function MockGameBottomSection({
      onStart,
      startLabel,
      infoText,
      disabled,
    }) {
      return React.createElement(
        'div',
        {
          'data-testid': 'game-bottom-section',
          'data-disabled': disabled ? 'true' : 'false',
        },
        React.createElement(
          'button',
          {
            'data-testid': 'bottom-start',
            onClick: function () {
              if (onStart) {
                onStart()
              }
            },
            disabled: disabled,
          },
          startLabel
        ),
        React.createElement('span', { 'data-testid': 'bottom-info' }, infoText)
      )
    },
  }
})

// ---- Component under test ----
import GameJoinPanel from './GameJoinPanel'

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

function BrokenGameJoinPanel(props) {
  if (props.shouldThrow) {
    throw new Error('Boom')
  }
  return React.createElement(GameJoinPanel, props)
}

function AsyncJoinHarness({ submitFn }) {
  const [name, setName] = useState('AsyncPlayer')
  const [joining, setJoining] = useState(false)
  const [state, setState] = useState('idle')

  const handleSubmit = function () {
    setJoining(true)
    setState('loading')
    submitFn()
      .then(function () {
        setState('done')
        setJoining(false)
      })
      .catch(function (err) {
        setState('error:' + err.message)
        setJoining(false)
      })
  }

  return (
    <>
      <GameJoinPanel
        title="AsyncTitle"
        name={name}
        setName={setName}
        onSubmit={handleSubmit}
        joining={joining}
      />
      <div data-testid="async-state">{state}</div>
    </>
  )
}

function TimerJoinHarness({ delay }) {
  const [name, setName] = useState('')
  const [joining, setJoining] = useState(true)

  useEffect(
    function () {
      const id = setTimeout(function () {
        setName('TimerUser')
        setJoining(false)
      }, delay)

      return function () {
        clearTimeout(id)
      }
    },
    [delay]
  )

  return (
    <GameJoinPanel
      title="TimerTitle"
      name={name}
      setName={setName}
      joining={joining}
      onSubmit={function () {}}
    />
  )
}

// --------------------------------- TESTS ---------------------------------
describe('GameJoinPanel - @testing-library/react', () => {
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
    it('snapshot: happy path - no joining, no error', () => {
      const { container } = render(
        <GameJoinPanel
          title="Join Game"
          name="Alice"
          setName={function () {}}
          onSubmit={function () {}}
          joining={false}
        />
      )

      expect(container.firstChild).toMatchSnapshot('happy-path-no-error')
    })

    it('snapshot: joining=true disables input and bottom section', () => {
      const { container } = render(
        <GameJoinPanel
          title="Join Game"
          name="Bob"
          setName={function () {}}
          onSubmit={function () {}}
          joining={true}
        />
      )

      expect(container.firstChild).toMatchSnapshot('joining-true')
    })

    it('snapshot: with errorText visible', () => {
      const { container } = render(
        <GameJoinPanel
          title="Join Game"
          name="Charlie"
          setName={function () {}}
          onSubmit={function () {}}
          joining={false}
          errorText="Name is invalid"
          resetError={function () {}}
        />
      )

      expect(container.firstChild).toMatchSnapshot('with-error-text')
    })

    it('snapshot: empty name → bottom section disabled due to !name.trim()', () => {
      const { container } = render(
        <GameJoinPanel
          title="Join Game"
          name="   "
          setName={function () {}}
          onSubmit={function () {}}
          joining={false}
        />
      )

      expect(container.firstChild).toMatchSnapshot('empty-name-bottom-disabled')
    })

    it('snapshot: prop variants matrix', () => {
      const variants = [
        {
          title: 'T1',
          name: '',
          joining: false,
          errorText: null,
        },
        {
          title: 'T2',
          name: 'User',
          joining: true,
          errorText: 'Error!',
        },
        {
          title: 'T3',
          name: 'Trim Me   ',
          joining: false,
          errorText: '',
        },
      ]

      variants.forEach(function (props, idx) {
        const { container } = render(
          <GameJoinPanel
            title={props.title}
            name={props.name}
            joining={props.joining}
            errorText={props.errorText}
            setName={function () {}}
            onSubmit={function () {}}
            resetError={function () {}}
          />
        )

        expect(container.firstChild).toMatchSnapshot(
          'prop-variant-' + idx.toString()
        )
      })
    })

    it('snapshot: error boundary fallback when wrapped component throws', () => {
      const { container } = render(
        <ErrorBoundary fallback="EB Fallback">
          <BrokenGameJoinPanel
            shouldThrow={true}
            title="Join"
            name="User"
            setName={function () {}}
            onSubmit={function () {}}
            joining={false}
          />
        </ErrorBoundary>
      )

      expect(container.firstChild).toMatchSnapshot('error-boundary-fallback')
    })
  })

  // ========== 2. BEHAVIOR TESTS ==========
  describe('Behavior', () => {
    it('behavior: renders title and translation texts correctly', () => {
      render(
        <GameJoinPanel
          title="Join Room"
          name=""
          setName={function () {}}
          onSubmit={function () {}}
          joining={false}
        />
      )

      // title
      expect(screen.getByText('Join Room')).toBeInTheDocument()
      // question + label
      expect(screen.getByText('T:inGameNameQuestion')).toBeInTheDocument()
      expect(screen.getByTestId('mui-textfield')).toHaveAttribute(
        'data-label',
        'T:inGameName'
      )
    })

    it('behavior: changing input calls setName and clears error when errorText present', () => {
      const setName = jest.fn()
      const resetError = jest.fn()

      render(
        <GameJoinPanel
          title="Join"
          name="Old"
          setName={setName}
          onSubmit={function () {}}
          joining={false}
          errorText="Some error"
          resetError={resetError}
        />
      )

      const input = screen.getByTestId('mui-textfield')

      fireEvent.change(input, { target: { value: 'NewName' } })

      expect(setName).toHaveBeenCalledTimes(1)
      expect(setName).toHaveBeenCalledWith('NewName')
      expect(resetError).toHaveBeenCalledTimes(1)
    })

    it('behavior: changing input does not clear error when errorText is falsy', () => {
      const setName = jest.fn()
      const resetError = jest.fn()

      render(
        <GameJoinPanel
          title="Join"
          name="Old"
          setName={setName}
          onSubmit={function () {}}
          joining={false}
          errorText=""
          resetError={resetError}
        />
      )

      const input = screen.getByTestId('mui-textfield')

      fireEvent.change(input, { target: { value: 'NewName' } })

      expect(setName).toHaveBeenCalledWith('NewName')
      expect(resetError).not.toHaveBeenCalled()
    })

    it('behavior: focusing input calls resetError if provided', () => {
      const resetError = jest.fn()

      render(
        <GameJoinPanel
          title="Join"
          name="User"
          setName={function () {}}
          onSubmit={function () {}}
          joining={false}
          resetError={resetError}
        />
      )

      const input = screen.getByTestId('mui-textfield')

      fireEvent.focus(input)

      expect(resetError).toHaveBeenCalledTimes(1)
    })

    it('behavior: form submit triggers onSubmit with preventDefault handled', () => {
      const onSubmit = jest.fn()

      render(
        <GameJoinPanel
          title="Join"
          name="User"
          setName={function () {}}
          onSubmit={onSubmit}
          joining={false}
        />
      )

      const input = screen.getByTestId('mui-textfield')

      // fireEvent.submit automatically targets the parent <form> of the input
      fireEvent.submit(input)

      expect(onSubmit).toHaveBeenCalledTimes(1)
    })

    it('behavior: GameBottomSection onStart calls handleSubmit without event object', () => {
      const onSubmit = jest.fn()

      render(
        <GameJoinPanel
          title="Join"
          name="User"
          setName={function () {}}
          onSubmit={onSubmit}
          joining={false}
        />
      )

      const startButton = screen.getByTestId('bottom-start')
      fireEvent.click(startButton)

      expect(onSubmit).toHaveBeenCalledTimes(1)
    })

    it('behavior: TextField disabled when joining=true', () => {
      render(
        <GameJoinPanel
          title="Join"
          name="User"
          setName={function () {}}
          onSubmit={function () {}}
          joining={true}
        />
      )

      const input = screen.getByTestId('mui-textfield')
      expect(input).toBeDisabled()
      expect(input).toHaveAttribute('data-disabled', 'true')
    })

    it('behavior: GameBottomSection disabled when joining=true', () => {
      render(
        <GameJoinPanel
          title="Join"
          name="User"
          setName={function () {}}
          onSubmit={function () {}}
          joining={true}
        />
      )

      const bottom = screen.getByTestId('game-bottom-section')
      expect(bottom).toHaveAttribute('data-disabled', 'true')
    })

    it('behavior: GameBottomSection disabled when name.trim() is empty', () => {
      render(
        <GameJoinPanel
          title="Join"
          name="   "
          setName={function () {}}
          onSubmit={function () {}}
          joining={false}
        />
      )

      const bottom = screen.getByTestId('game-bottom-section')
      expect(bottom).toHaveAttribute('data-disabled', 'true')
    })

    it('behavior: GameBottomSection enabled when joining=false and name non-empty', () => {
      render(
        <GameJoinPanel
          title="Join"
          name="Player"
          setName={function () {}}
          onSubmit={function () {}}
          joining={false}
        />
      )

      const bottom = screen.getByTestId('game-bottom-section')
      expect(bottom).toHaveAttribute('data-disabled', 'false')
    })

    it('behavior: errorText is rendered when truthy', () => {
      render(
        <GameJoinPanel
          title="Join"
          name="User"
          setName={function () {}}
          onSubmit={function () {}}
          joining={false}
          errorText="Bad name"
        />
      )

      const input = screen.getByTestId('mui-textfield')
      expect(input).toHaveAttribute('helpertext', 'Bad name')
    })

    it('behavior: errorText is not rendered when falsy', () => {
      render(
        <GameJoinPanel
          title="Join"
          name="User"
          setName={function () {}}
          onSubmit={function () {}}
          joining={false}
          errorText=""
        />
      )

      expect(screen.queryByText('Bad name')).not.toBeInTheDocument()
    })

    it('behavior: async - submitFn resolves and joining state resets', async () => {
      const submitFn = jest.fn(function () {
        return Promise.resolve()
      })

      render(<AsyncJoinHarness submitFn={submitFn} />)

      expect(screen.getByTestId('async-state')).toHaveTextContent('idle')

      const startButton = screen.getByTestId('bottom-start')
      fireEvent.click(startButton)

      expect(screen.getByTestId('async-state')).toHaveTextContent('loading')

      await waitFor(function () {
        expect(screen.getByTestId('async-state')).toHaveTextContent('done')
      })
    })

    it('behavior: async - submitFn rejects and error state is set', async () => {
      const submitFn = jest.fn(function () {
        return Promise.reject(new Error('Network fail'))
      })

      render(<AsyncJoinHarness submitFn={submitFn} />)

      const startButton = screen.getByTestId('bottom-start')
      fireEvent.click(startButton)

      await waitFor(function () {
        expect(screen.getByTestId('async-state')).toHaveTextContent(
          'error:Network fail'
        )
      })
    })

    it('behavior: timers - jest.useFakeTimers + advanceTimersByTime updates name/joining', () => {
      jest.useFakeTimers()

      render(<TimerJoinHarness delay={300} />)

      const input = screen.getByTestId('mui-textfield')
      // initially joining=true → input is disabled
      expect(input).toBeDisabled()

      act(function () {
        jest.advanceTimersByTime(299)
      })
      expect(input).toBeDisabled()

      act(function () {
        jest.advanceTimersByTime(1)
      })

      // After timer: joining=false, name='TimerUser'
      expect(input).toBeEnabled()
      expect(input.value).toBe('TimerUser')

      jest.useRealTimers()
    })

    it('behavior: error boundary catches wrapped component error', () => {
      render(
        <ErrorBoundary fallback="Caught!">
          <BrokenGameJoinPanel
            shouldThrow={true}
            title="Join"
            name="User"
            setName={function () {}}
            onSubmit={function () {}}
            joining={false}
          />
        </ErrorBoundary>
      )

      expect(screen.getByText('Caught!')).toBeInTheDocument()
    })
  })

  // ========== 3. EDGE CASES ==========
  describe('Edge cases', () => {
    it('edge: onSubmit is undefined - handleSubmit does not crash', () => {
      render(
        <GameJoinPanel
          title="Join"
          name="User"
          setName={function () {}}
          joining={false}
        />
      )

      const startButton = screen.getByTestId('bottom-start')
      // GameBottomSection -> onStart → handleSubmit(undefined)
      expect(function () {
        fireEvent.click(startButton)
      }).not.toThrow()
    })

    it('edge: resetError undefined - focus and change do not crash', () => {
      const setName = jest.fn()

      render(
        <GameJoinPanel
          title="Join"
          name="User"
          setName={setName}
          onSubmit={function () {}}
          joining={false}
          errorText="Some error"
          resetError={undefined}
        />
      )

      const input = screen.getByTestId('mui-textfield')

      expect(function () {
        fireEvent.focus(input)
        fireEvent.change(input, { target: { value: 'NewName' } })
      }).not.toThrow()

      expect(setName).toHaveBeenCalledWith('NewName')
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
        <GameJoinPanel
          title="Join"
          name="User"
          setName={function () {}}
          onSubmit={function () {}}
          joining={false}
        />
      )

      expect(screen.getByText('Join')).toBeInTheDocument()

      if (originalHidden) {
        Object.defineProperty(Document.prototype, 'hidden', originalHidden)
      }
    })

    it('edge: rapid prop changes stabilize correctly', () => {
      const setName = jest.fn()
      const { rerender } = render(
        <GameJoinPanel
          title="T1"
          name=""
          setName={setName}
          onSubmit={function () {}}
          joining={false}
          errorText=""
        />
      )

      expect(screen.getByText('T1')).toBeInTheDocument()

      rerender(
        <GameJoinPanel
          title="T2"
          name="User2"
          setName={setName}
          onSubmit={function () {}}
          joining={true}
          errorText="Err"
        />
      )

      expect(screen.getByText('T2')).toBeInTheDocument()
      const input = screen.getByTestId('mui-textfield')
      expect(input).toHaveAttribute('helpertext', 'Err')

      rerender(
        <GameJoinPanel
          title="Final"
          name="FinalUser"
          setName={setName}
          onSubmit={function () {}}
          joining={false}
          errorText=""
        />
      )

      expect(screen.getByText('Final')).toBeInTheDocument()
    })
  })

  // ========== 4. GUARDS & STYLING ==========
  describe('Guards & Styling', () => {
    it('guard: root Box has expected flex layout sx', () => {
      render(
        <GameJoinPanel
          title="Join"
          name="User"
          setName={function () {}}
          onSubmit={function () {}}
          joining={false}
        />
      )

      const boxes = screen.getAllByTestId('mui-box')
      const rootBox = boxes[0]
      const sx = JSON.parse(rootBox.getAttribute('data-sx'))

      expect(sx.minHeight).toBe('calc(var(--vh, 1vh) * 100)')
      expect(sx.display).toBe('flex')
      expect(sx.flexDirection).toBe('column')
      expect(sx.gap).toBe(2)
    })

    it('guard: bottom Box has mt="auto"', () => {
      render(
        <GameJoinPanel
          title="Join"
          name="User"
          setName={function () {}}
          onSubmit={function () {}}
          joining={false}
        />
      )

      const boxes = screen.getAllByTestId('mui-box')
      const bottomBox = boxes[boxes.length - 1]
      const sx = JSON.parse(bottomBox.getAttribute('data-sx'))

      expect(sx.mt).toBe('auto')
    })

    it('guard: title Typography uses variant "h1" and align=center', () => {
      render(
        <GameJoinPanel
          title="Join"
          name="User"
          setName={function () {}}
          onSubmit={function () {}}
          joining={false}
        />
      )

      const typos = screen.getAllByTestId('mui-typography')
      const titleTypo = typos[0]

      expect(titleTypo).toHaveAttribute('data-variant', 'h1')
      expect(titleTypo).toHaveAttribute('data-align', 'center')

      const sx = JSON.parse(titleTypo.getAttribute('data-sx'))
      expect(sx.mb).toBe(4)
    })

    it('guard: question Typography uses variant "h4"', () => {
      render(
        <GameJoinPanel
          title="Join"
          name="User"
          setName={function () {}}
          onSubmit={function () {}}
          joining={false}
        />
      )

      const typos = screen.getAllByTestId('mui-typography')
      const questionTypo = typos[1]

      expect(questionTypo).toHaveAttribute('data-variant', 'h4')

      const sx = JSON.parse(questionTypo.getAttribute('data-sx'))
      expect(sx.mb).toBe(4)
    })

    it('guard: error is shown in TextField helperText', () => {
      render(
        <GameJoinPanel
          title="Join"
          name="User"
          setName={function () {}}
          onSubmit={function () {}}
          joining={false}
          errorText="Some error"
        />
      )

      const input = screen.getByTestId('mui-textfield')
      expect(input).toHaveAttribute('helpertext', 'Some error')
      expect(input).toHaveAttribute('data-error', 'true')
    })

    it('guard: TextField has fullWidth and error prop set when errorText exists', () => {
      render(
        <GameJoinPanel
          title="Join"
          name="User"
          setName={function () {}}
          onSubmit={function () {}}
          joining={false}
          errorText="Error!"
        />
      )

      const input = screen.getByTestId('mui-textfield')
      expect(input).toHaveAttribute('data-fullwidth', 'true')
      expect(input).toHaveAttribute('data-error', 'true')
    })
  })

  // ========== 5. QUALITY CHECKS ==========
  describe('Quality checks', () => {
    it('quality: multiple GameJoinPanel instances render independently', () => {
      render(
        <div>
          <GameJoinPanel
            title="First"
            name="User1"
            setName={function () {}}
            onSubmit={function () {}}
            joining={false}
          />
          <GameJoinPanel
            title="Second"
            name="User2"
            setName={function () {}}
            onSubmit={function () {}}
            joining={true}
          />
        </div>
      )

      expect(screen.getByText('First')).toBeInTheDocument()
      expect(screen.getByText('Second')).toBeInTheDocument()
    })

    it('quality: unmount does not throw', () => {
      const { unmount } = render(
        <GameJoinPanel
          title="Join"
          name="User"
          setName={function () {}}
          onSubmit={function () {}}
          joining={false}
        />
      )

      expect(function () {
        unmount()
      }).not.toThrow()
    })

    it('quality: re-mounting after unmount works correctly', () => {
      const { unmount } = render(
        <GameJoinPanel
          title="First"
          name="User1"
          setName={function () {}}
          onSubmit={function () {}}
          joining={false}
        />
      )

      unmount()

      render(
        <GameJoinPanel
          title="Second"
          name="User2"
          setName={function () {}}
          onSubmit={function () {}}
          joining={false}
        />
      )

      expect(screen.getByText('Second')).toBeInTheDocument()
      expect(screen.queryByText('First')).not.toBeInTheDocument()
    })
  })
})
