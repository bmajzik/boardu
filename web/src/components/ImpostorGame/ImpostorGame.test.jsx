import React, { useState, useEffect } from 'react'

import { render, screen, fireEvent, waitFor, act } from '@testing-library/react'

import '@testing-library/jest-dom'

// ---- Mock MUI Box ----
jest.mock('@mui/material', () => {
  const React = require('react')
  return {
    Box: function BoxMock(props) {
      const children = props.children
      const sx = props.sx
      const rest = {}
      Object.keys(props).forEach(function (k) {
        if (k !== 'children' && k !== 'sx') {
          rest[k] = props[k]
        }
      })
      return React.createElement(
        'div',
        {
          'data-testid': 'mui-box',
          'data-sx': JSON.stringify(sx || {}),
          ...rest,
        },
        children
      )
    },
  }
})

// ---- Mock react-i18next ----
jest.mock('react-i18next', () => {
  return {
    useTranslation: function () {
      return {
        t: function (key) {
          return '[t]' + key
        },
        i18n: { language: 'en' },
      }
    },
  }
})

// ---- Mock games registry ----
jest.mock('src/games', () => {
  return {
    GAMES: {
      impostor: {
        title: 'impostor.title',
      },
    },
  }
})

// ---- Mock GraphQL document ----
jest.mock('src/graphql', () => {
  return {
    IMPOSTOR_MY_ASSIGNMENT_QUERY: 'IMPOSTOR_MY_ASSIGNMENT_QUERYDocument',
  }
})

// ---- Mock useQuery + useMutation ----
const mockUseQuery = jest.fn()
const mockUseMutation = jest.fn(function () {
  // [mutateFn, { loading, error }]
  return [
    jest.fn(),
    {
      loading: false,
      error: null,
    },
  ]
})

jest.mock('@redwoodjs/web', () => {
  return {
    useQuery: function () {
      // eslint-disable-next-line prefer-spread
      return mockUseQuery.apply(null, arguments)
    },
    useMutation: function () {
      // eslint-disable-next-line prefer-spread
      return mockUseMutation.apply(null, arguments)
    },
  }
})

// ---- Global flag for InGame error boundary test ----
global.__impostorGameInGameShouldThrow = false

// ---- Mock ImpostorGameInGame (virtual + real path) ----
jest.mock(
  'src/components/ImpostorGameInGame',
  () => {
    const React = require('react')
    return {
      __esModule: true,
      default: function MockImpostorGameInGame(props) {
        if (global.__impostorGameInGameShouldThrow) {
          throw new Error('Boom from InGame')
        }
        return React.createElement(
          'div',
          {
            'data-testid': 'in-game',
            'data-title': props.title,
            'data-word': props.word,
            'data-session-id': props.sessionId,
            'data-player-id': props.playerId,
            onClick: function () {
              if (props.onRoundEnd) {
                props.onRoundEnd()
              }
            },
          },
          'ImpostorGameInGame'
        )
      },
    }
  },
  { virtual: true }
)

jest.mock('src/components/ImpostorGameInGame/ImpostorGameInGame', () => {
  const React = require('react')
  return {
    __esModule: true,
    default: function MockImpostorGameInGame(props) {
      if (global.__impostorGameInGameShouldThrow) {
        throw new Error('Boom from InGame')
      }
      return React.createElement(
        'div',
        {
          'data-testid': 'in-game',
          'data-title': props.title,
          'data-word': props.word,
          'data-session-id': props.sessionId,
          'data-player-id': props.playerId,
          onClick: function () {
            if (props.onRoundEnd) {
              props.onRoundEnd()
            }
          },
        },
        'ImpostorGameInGame'
      )
    },
  }
})

// ---- Mock ImpostorGameRoundPlayersList (virtual + real path) ----
jest.mock(
  'src/components/ImpostorGameRoundPlayersList',
  () => {
    const React = require('react')
    return {
      __esModule: true,
      default: function MockImpostorGameRoundPlayersList(props) {
        return React.createElement(
          'div',
          {
            'data-testid': 'round-players',
            'data-title': props.title,
            'data-players': JSON.stringify(props.players || []),
            'data-session-id': props.sessionId,
            'data-player-id': props.playerId,
            onClick: function () {
              if (props.onRoundEnd) {
                props.onRoundEnd()
              }
            },
          },
          'ImpostorGameRoundPlayersList'
        )
      },
    }
  },
  { virtual: true }
)

jest.mock(
  'src/components/ImpostorGameRoundPlayersList/ImpostorGameRoundPlayersList',
  () => {
    const React = require('react')
    return {
      __esModule: true,
      default: function MockImpostorGameRoundPlayersList(props) {
        return React.createElement(
          'div',
          {
            'data-testid': 'round-players',
            'data-title': props.title,
            'data-players': JSON.stringify(props.players || []),
            'data-session-id': props.sessionId,
            'data-player-id': props.playerId,
            onClick: function () {
              if (props.onRoundEnd) {
                props.onRoundEnd()
              }
            },
          },
          'ImpostorGameRoundPlayersList'
        )
      },
    }
  }
)

// ---- Component import ----
import ImpostorGame from './ImpostorGame'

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

function AsyncGameHarness({ fetchFn, onSuccess }) {
  const [sessionId, setSessionId] = useState('')
  const [playerId, setPlayerId] = useState('')
  const [status, setStatus] = useState('idle')
  const [error, setError] = useState(null)

  const handleStart = function () {
    setStatus('loading')
    setError(null)
    fetchFn()
      .then(function (res) {
        setStatus('success')
        setSessionId(res.sessionId)
        setPlayerId(res.playerId)
        if (onSuccess) {
          onSuccess(res)
        }
      })
      .catch(function (err) {
        setStatus('error')
        setError(err.message)
      })
  }

  return (
    <>
      <button data-testid="async-start" onClick={handleStart}>
        Start Async
      </button>
      <div data-testid="async-status">{status}</div>
      {error && <div data-testid="async-error">{error}</div>}
      <ImpostorGame
        sessionId={sessionId}
        playerId={playerId}
        players={[
          { id: 'p1', name: 'Alice' },
          { id: 'p2', name: 'Bob' },
        ]}
      />
    </>
  )
}

function TimerGameHarness({ delay, onTick }) {
  const [sessionId, setSessionId] = useState('S1')
  const [playerId, setPlayerId] = useState('P1')

  useEffect(() => {
    const id = setTimeout(() => {
      setSessionId('S2')
      setPlayerId('P2')
      if (onTick) {
        onTick('S2', 'P2')
      }
    }, delay)
    return () => clearTimeout(id)
  }, [delay, onTick])

  return <ImpostorGame sessionId={sessionId} playerId={playerId} players={[]} />
}

// --------------------------------- TESTS ---------------------------------
describe('ImpostorGame - @testing-library/react', () => {
  const originalError = console.error

  beforeAll(() => {
    console.error = jest.fn(function () {
      const msg =
        arguments[0] && arguments[0].toString ? arguments[0].toString() : ''
      if (
        msg.indexOf('Error: Uncaught') !== -1 ||
        msg.indexOf('The above error occurred') !== -1 ||
        msg.indexOf('React will try to recreate') !== -1
      ) {
        return
      }
      originalError.apply(console, arguments)
    })
  })

  afterAll(() => {
    console.error = originalError
  })

  beforeEach(() => {
    mockUseQuery.mockReset()
    mockUseQuery.mockReturnValue({
      data: null,
      loading: false,
      error: null,
    })
    mockUseMutation.mockClear()
    global.__impostorGameInGameShouldThrow = false
  })

  afterEach(() => {
    jest.clearAllMocks()
    jest.useRealTimers()
    global.__impostorGameInGameShouldThrow = false
  })

  // ========== 1. SNAPSHOT TESTS ==========
  describe('Snapshots', () => {
    it('snapshot: happy path - assignment present, in-game view', () => {
      mockUseQuery.mockReturnValue({
        data: { myAssignment: { word: 'SecretWord' } },
        loading: false,
        error: null,
      })

      const { container } = render(
        <ImpostorGame
          sessionId="S1"
          playerId="P1"
          players={[{ id: 'p1', name: 'Alice' }]}
        />
      )

      expect(container.firstChild).toMatchSnapshot('happy-in-game-view')
    })

    it('snapshot: loading state when assignment missing', () => {
      mockUseQuery.mockReturnValue({
        data: { myAssignment: null },
        loading: true,
        error: null,
      })

      const { container } = render(
        <ImpostorGame
          sessionId="S1"
          playerId="P1"
          players={[{ id: 'p1', name: 'Alice' }]}
        />
      )

      expect(container.firstChild).toMatchSnapshot('loading-state')
    })

    it('snapshot: round players list view after round end', () => {
      mockUseQuery.mockReturnValue({
        data: { myAssignment: { word: 'RoundWord' } },
        loading: false,
        error: null,
      })

      const { container } = render(
        <ImpostorGame
          sessionId="S1"
          playerId="P1"
          players={[
            { id: 'p1', name: 'Alice' },
            { id: 'p2', name: 'Bob' },
          ]}
        />
      )

      const inGame = screen.getByTestId('in-game')
      fireEvent.click(inGame)

      const roundPlayers = screen.getByTestId('round-players')
      expect(roundPlayers).toBeInTheDocument()

      expect(container.firstChild).toMatchSnapshot('round-players-view')
    })

    it('snapshot: query skipped when sessionId or playerId missing', () => {
      const { container } = render(
        <ImpostorGame sessionId="" playerId="" players={[]} />
      )

      expect(container.firstChild).toMatchSnapshot('no-session-or-player')
    })

    it('snapshot: prop variants matrix', () => {
      const variants = [
        {
          sessionId: 'S1',
          playerId: 'P1',
          players: [{ id: 'p1', name: 'Alice' }],
        },
        {
          sessionId: 'S2',
          playerId: 'P2',
          players: [
            { id: 'p1', name: 'Alice' },
            { id: 'p2', name: 'Bob' },
          ],
        },
        {
          sessionId: 'S3',
          playerId: 'P3',
          players: [],
        },
      ]

      mockUseQuery.mockReturnValue({
        data: { myAssignment: { word: 'MatrixWord' } },
        loading: false,
        error: null,
      })

      variants.forEach((props, idx) => {
        const { container } = render(<ImpostorGame {...props} />)
        expect(container.firstChild).toMatchSnapshot(`prop-variant-${idx}`)
      })
    })

    it('snapshot: error boundary fallback when InGame child throws', () => {
      global.__impostorGameInGameShouldThrow = true
      mockUseQuery.mockReturnValue({
        data: { myAssignment: { word: 'CrashWord' } },
        loading: false,
        error: null,
      })

      const { container } = render(
        <ErrorBoundary fallback="EB-Fallback">
          <ImpostorGame
            sessionId="S1"
            playerId="P1"
            players={[{ id: 'p1', name: 'Alice' }]}
          />
        </ErrorBoundary>
      )

      expect(container.firstChild).toMatchSnapshot('error-boundary-fallback')
    })
  })

  // ========== 2. BEHAVIOR TESTS ==========
  describe('Behavior', () => {
    it('behavior: renders InGame with word from assignment', () => {
      mockUseQuery.mockReturnValue({
        data: { myAssignment: { word: 'SecretWord' } },
        loading: false,
        error: null,
      })

      render(
        <ImpostorGame
          sessionId="S1"
          playerId="P1"
          players={[{ id: 'p1', name: 'Alice' }]}
        />
      )

      const inGame = screen.getByTestId('in-game')
      expect(inGame).toBeInTheDocument()
      expect(inGame).toHaveAttribute('data-word', 'SecretWord')
    })

    it('behavior: falls back to loading label when assignment is missing', () => {
      mockUseQuery.mockReturnValue({
        data: { myAssignment: null },
        loading: false,
        error: null,
      })

      render(
        <ImpostorGame
          sessionId="S1"
          playerId="P1"
          players={[{ id: 'p1', name: 'Alice' }]}
        />
      )

      const inGame = screen.getByTestId('in-game')
      expect(inGame).toHaveAttribute('data-word', '[t]loading')
    })

    it('behavior: clicking InGame toggles to RoundPlayersList with players from props', () => {
      mockUseQuery.mockReturnValue({
        data: { myAssignment: { word: 'ToggleWord' } },
        loading: false,
        error: null,
      })

      const players = [
        { id: 'p1', name: 'Alice' },
        { id: 'p2', name: 'Bob' },
      ]

      render(<ImpostorGame sessionId="S1" playerId="P1" players={players} />)

      const inGame = screen.getByTestId('in-game')
      fireEvent.click(inGame)

      const roundPlayers = screen.getByTestId('round-players')
      const parsed = JSON.parse(
        roundPlayers.getAttribute('data-players') || '[]'
      )
      expect(parsed.length).toBe(2)
      expect(parsed[0].name).toBe('Alice')
      expect(screen.queryByTestId('in-game')).not.toBeInTheDocument()
    })

    it('behavior: clicking RoundPlayersList toggles back to InGame', () => {
      mockUseQuery.mockReturnValue({
        data: { myAssignment: { word: 'ToggleBackWord' } },
        loading: false,
        error: null,
      })

      render(
        <ImpostorGame
          sessionId="S1"
          playerId="P1"
          players={[{ id: 'p1', name: 'Alice' }]}
        />
      )

      const inGame = screen.getByTestId('in-game')
      fireEvent.click(inGame)

      const roundPlayers = screen.getByTestId('round-players')
      fireEvent.click(roundPlayers)

      const inGameAgain = screen.getByTestId('in-game')
      expect(inGameAgain).toBeInTheDocument()
      expect(screen.queryByTestId('round-players')).not.toBeInTheDocument()
    })

    it('behavior: useQuery called with correct variables and options', () => {
      mockUseQuery.mockReturnValue({
        data: { myAssignment: { word: 'VarsWord' } },
        loading: false,
        error: null,
      })

      render(
        <ImpostorGame
          sessionId="S-VARS"
          playerId="P-VARS"
          playerToken="TOKEN-VARS"
          players={[]}
        />
      )

      const call = mockUseQuery.mock.calls[0]
      const options = call[1]

      expect(options.variables.sessionId).toBe('S-VARS')
      expect(options.variables.playerId).toBe('P-VARS')
      expect(options.variables.locale).toBe('en')
      expect(options.variables.fallbackLocale).toBe('en')
      expect(options.pollInterval).toBe(1500)
      expect(options.fetchPolicy).toBe('cache-and-network')
      expect(options.skip).toBe(false)
    })

    it('behavior: updating playerId triggers a new useQuery call', () => {
      mockUseQuery.mockReturnValue({
        data: { myAssignment: { word: 'UpdateWord' } },
        loading: false,
        error: null,
      })

      const { rerender } = render(
        <ImpostorGame sessionId="S1" playerId="P1" players={[]} />
      )

      expect(mockUseQuery.mock.calls.length).toBe(1)
      let options = mockUseQuery.mock.calls[0][1]
      expect(options.variables.playerId).toBe('P1')

      rerender(<ImpostorGame sessionId="S1" playerId="P2" players={[]} />)

      expect(mockUseQuery.mock.calls.length).toBe(2)
      options = mockUseQuery.mock.calls[1][1]
      expect(options.variables.playerId).toBe('P2')
    })

    it('behavior: async harness - promise resolves successfully', async () => {
      mockUseQuery.mockReturnValue({
        data: { myAssignment: { word: 'AsyncWord' } },
        loading: false,
        error: null,
      })

      const fetchFn = jest.fn().mockResolvedValue({
        sessionId: 'ASYNC-S',
        playerId: 'ASYNC-P',
      })
      const onSuccess = jest.fn()

      render(<AsyncGameHarness fetchFn={fetchFn} onSuccess={onSuccess} />)

      fireEvent.click(screen.getByTestId('async-start'))

      await waitFor(() => {
        expect(screen.getByTestId('async-status')).toHaveTextContent('success')
      })

      expect(onSuccess).toHaveBeenCalledWith({
        sessionId: 'ASYNC-S',
        playerId: 'ASYNC-P',
      })
      const inGame = screen.getByTestId('in-game')
      expect(inGame).toHaveAttribute('data-session-id', 'ASYNC-S')
      expect(inGame).toHaveAttribute('data-player-id', 'ASYNC-P')
    })

    it('behavior: async harness - promise rejects with error', async () => {
      mockUseQuery.mockReturnValue({
        data: { myAssignment: { word: 'AsyncErrorWord' } },
        loading: false,
        error: null,
      })

      const fetchFn = jest.fn().mockRejectedValue(new Error('Network error'))

      render(<AsyncGameHarness fetchFn={fetchFn} />)

      fireEvent.click(screen.getByTestId('async-start'))

      await waitFor(() => {
        expect(screen.getByTestId('async-status')).toHaveTextContent('error')
      })
      expect(screen.getByTestId('async-error')).toHaveTextContent(
        'Network error'
      )
    })

    it('behavior: timers - TimerGameHarness updates props after delay', () => {
      jest.useFakeTimers()

      mockUseQuery.mockReturnValue({
        data: { myAssignment: { word: 'TimerWord' } },
        loading: false,
        error: null,
      })

      const onTick = jest.fn()

      render(<TimerGameHarness delay={500} onTick={onTick} />)

      expect(mockUseQuery.mock.calls.length).toBe(1)
      let options = mockUseQuery.mock.calls[0][1]
      expect(options.variables.sessionId).toBe('S1')
      expect(options.variables.playerId).toBe('P1')

      act(() => {
        jest.advanceTimersByTime(499)
      })
      expect(onTick).not.toHaveBeenCalled()

      act(() => {
        jest.advanceTimersByTime(1)
      })

      expect(onTick).toHaveBeenCalledWith('S2', 'P2')
      expect(mockUseQuery.mock.calls.length).toBe(2)
      options = mockUseQuery.mock.calls[1][1]
      expect(options.variables.sessionId).toBe('S2')
      expect(options.variables.playerId).toBe('P2')
    })

    it('behavior: error boundary catches error from InGame child', () => {
      global.__impostorGameInGameShouldThrow = true
      mockUseQuery.mockReturnValue({
        data: { myAssignment: { word: 'CrashWord' } },
        loading: false,
        error: null,
      })

      render(
        <ErrorBoundary fallback="Caught!">
          <ImpostorGame
            sessionId="S1"
            playerId="P1"
            players={[{ id: 'p1', name: 'Alice' }]}
          />
        </ErrorBoundary>
      )

      expect(screen.getByText('Caught!')).toBeInTheDocument()
    })
  })

  // ========== 3. EDGE CASES ==========
  describe('Edge cases', () => {
    it('edge: empty players list keeps in-game view and does not render round list', () => {
      mockUseQuery.mockReturnValue({
        data: { myAssignment: { word: 'EmptyPlayersWord' } },
        loading: false,
        error: null,
      })

      render(<ImpostorGame sessionId="S1" playerId="P1" players={[]} />)

      const inGame = screen.getByTestId('in-game')
      fireEvent.click(inGame)

      expect(screen.getByTestId('in-game')).toBeInTheDocument()
      expect(screen.queryByTestId('round-players')).not.toBeInTheDocument()
    })

    it('edge: missing sessionId causes query skip = true', () => {
      mockUseQuery.mockReturnValue({
        data: null,
        loading: false,
        error: null,
      })

      render(<ImpostorGame sessionId="" playerId="P1" players={[]} />)

      const call = mockUseQuery.mock.calls[0]
      const options = call[1]
      expect(options.skip).toBe(true)

      const inGame = screen.getByTestId('in-game')
      expect(inGame).toHaveAttribute('data-word', '[t]loading')
    })

    it('edge: missing playerId causes query skip = true', () => {
      mockUseQuery.mockReturnValue({
        data: null,
        loading: false,
        error: null,
      })

      render(<ImpostorGame sessionId="S1" playerId="" players={[]} />)

      const call = mockUseQuery.mock.calls[0]
      const options = call[1]
      expect(options.skip).toBe(true)

      const inGame = screen.getByTestId('in-game')
      expect(inGame).toHaveAttribute('data-word', '[t]loading')
    })

    it('edge: document.hidden = true does not crash render', () => {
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

      mockUseQuery.mockReturnValue({
        data: { myAssignment: { word: 'HiddenWord' } },
        loading: false,
        error: null,
      })

      render(
        <ImpostorGame
          sessionId="S1"
          playerId="P1"
          players={[{ id: 'p1', name: 'Alice' }]}
        />
      )

      const inGame = screen.getByTestId('in-game')
      expect(inGame).toHaveAttribute('data-word', 'HiddenWord')

      if (originalHidden) {
        Object.defineProperty(Document.prototype, 'hidden', originalHidden)
      }
    })

    it('edge: flapping network - first no assignment, second success', () => {
      mockUseQuery
        .mockReturnValueOnce({
          data: { myAssignment: null },
          loading: false,
          error: new Error('First cycle fails'),
        })
        .mockReturnValueOnce({
          data: { myAssignment: { word: 'RecoveredWord' } },
          loading: false,
          error: null,
        })

      const { rerender } = render(
        <ImpostorGame sessionId="S1" playerId="P1" players={[]} />
      )

      let inGame = screen.getByTestId('in-game')
      expect(inGame).toHaveAttribute('data-word', '[t]loading')

      rerender(<ImpostorGame sessionId="S1" playerId="P1" players={[]} />)

      inGame = screen.getByTestId('in-game')
      expect(inGame).toHaveAttribute('data-word', 'RecoveredWord')
    })

    it('edge: rapid prop changes stabilize correctly', () => {
      mockUseQuery.mockReturnValue({
        data: { myAssignment: { word: 'StableWord' } },
        loading: false,
        error: null,
      })

      const { rerender } = render(
        <ImpostorGame
          sessionId="S1"
          playerId="P1"
          players={[{ id: 'p1', name: 'A' }]}
        />
      )

      rerender(
        <ImpostorGame
          sessionId="S2"
          playerId="P2"
          players={[{ id: 'p2', name: 'B' }]}
        />
      )

      rerender(
        <ImpostorGame
          sessionId="S3"
          playerId="P3"
          players={[{ id: 'p3', name: 'C' }]}
        />
      )

      const inGame = screen.getByTestId('in-game')
      expect(inGame).toHaveAttribute('data-session-id', 'S3')
      expect(inGame).toHaveAttribute('data-player-id', 'P3')
    })
  })

  // ========== 4. GUARDS & CONDITIONAL RENDERING ==========
  describe('Guards & Conditional Rendering', () => {
    it('guard: showRoundPlayers=false renders InGame and not RoundPlayersList', () => {
      mockUseQuery.mockReturnValue({
        data: { myAssignment: { word: 'GuardWord' } },
        loading: false,
        error: null,
      })

      render(
        <ImpostorGame
          sessionId="S1"
          playerId="P1"
          players={[{ id: 'p1', name: 'Alice' }]}
        />
      )

      expect(screen.getByTestId('in-game')).toBeInTheDocument()
      expect(screen.queryByTestId('round-players')).not.toBeInTheDocument()
    })

    it('guard: showRoundPlayers=true renders RoundPlayersList only', () => {
      mockUseQuery.mockReturnValue({
        data: { myAssignment: { word: 'GuardRoundWord' } },
        loading: false,
        error: null,
      })

      render(
        <ImpostorGame
          sessionId="S1"
          playerId="P1"
          players={[{ id: 'p1', name: 'Alice' }]}
        />
      )

      const inGame = screen.getByTestId('in-game')
      fireEvent.click(inGame)

      expect(screen.getByTestId('round-players')).toBeInTheDocument()
      expect(screen.queryByTestId('in-game')).not.toBeInTheDocument()
    })

    it('guard: hasAssignment=true uses real word, hasAssignment=false uses loading label', () => {
      mockUseQuery.mockReturnValueOnce({
        data: { myAssignment: { word: 'RealWord' } },
        loading: false,
        error: null,
      })

      const { rerender } = render(
        <ImpostorGame sessionId="S1" playerId="P1" players={[]} />
      )

      let inGame = screen.getByTestId('in-game')
      expect(inGame).toHaveAttribute('data-word', 'RealWord')

      mockUseQuery.mockReturnValueOnce({
        data: { myAssignment: null },
        loading: false,
        error: null,
      })

      rerender(<ImpostorGame sessionId="S1" playerId="P1" players={[]} />)

      inGame = screen.getByTestId('in-game')
      expect(inGame).toHaveAttribute('data-word', '[t]loading')
    })
  })

  // ========== 5. ADDITIONAL QUALITY CHECKS ==========
  describe('Quality checks', () => {
    it('quality: multiple ImpostorGame instances render independently', () => {
      mockUseQuery.mockImplementation(function (query, options) {
        if (options.variables.playerId === 'P1') {
          return {
            data: { myAssignment: { word: 'Word-1' } },
            loading: false,
            error: null,
          }
        }
        return {
          data: { myAssignment: { word: 'Word-2' } },
          loading: false,
          error: null,
        }
      })

      render(
        <div>
          <ImpostorGame
            sessionId="S1"
            playerId="P1"
            players={[{ id: 'p1', name: 'Alice' }]}
          />
          <ImpostorGame
            sessionId="S2"
            playerId="P2"
            players={[{ id: 'p2', name: 'Bob' }]}
          />
        </div>
      )

      const inGames = screen.getAllByTestId('in-game')
      expect(inGames.length).toBe(2)
      expect(inGames[0]).toHaveAttribute('data-word', 'Word-1')
      expect(inGames[1]).toHaveAttribute('data-word', 'Word-2')
    })

    it('quality: unmount does not throw', () => {
      mockUseQuery.mockReturnValue({
        data: { myAssignment: { word: 'UnmountWord' } },
        loading: false,
        error: null,
      })

      const { unmount } = render(
        <ImpostorGame sessionId="S1" playerId="P1" players={[]} />
      )

      expect(() => {
        unmount()
      }).not.toThrow()
    })

    it('quality: re-mounting after unmount works correctly', () => {
      mockUseQuery.mockReturnValue({
        data: { myAssignment: { word: 'FirstWord' } },
        loading: false,
        error: null,
      })

      const { unmount } = render(
        <ImpostorGame sessionId="S1" playerId="P1" players={[]} />
      )

      unmount()

      mockUseQuery.mockReturnValue({
        data: { myAssignment: { word: 'SecondWord' } },
        loading: false,
        error: null,
      })

      render(<ImpostorGame sessionId="S2" playerId="P2" players={[]} />)

      const inGame = screen.getByTestId('in-game')
      expect(inGame).toHaveAttribute('data-word', 'SecondWord')
      expect(inGame).toHaveAttribute('data-session-id', 'S2')
    })
  })
})
