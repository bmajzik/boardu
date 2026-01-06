import React from 'react'

import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import '@testing-library/jest-dom'

// ---- i18n mock (react-i18next) ----
let mockLanguage = 'en'

jest.mock('react-i18next', () => {
  return {
    useTranslation: function () {
      return {
        i18n: {
          language: mockLanguage,
        },
      }
    },
  }
})

// ---- GraphQL doc mock ----
jest.mock('src/graphql', () => {
  return {
    IMPOSTOR_START_ROUND_MUTATION: 'IMPOSTOR_START_ROUND_MUTATIONDocument',
  }
})

// ---- useMutation mock ----
const mockUseMutation = jest.fn()

jest.mock('@redwoodjs/web', () => {
  return {
    useMutation: function () {
      // eslint-disable-next-line prefer-spread
      return mockUseMutation.apply(null, arguments)
    },
  }
})

// ---- GameSessionLobby mock ----
jest.mock(
  'src/components/GameSessionLobby',
  () => {
    const React = require('react')

    function GameSessionLobbyMock(props) {
      const {
        title,
        payload,
        sessionId,
        numberOfPlayers,
        isHost,
        onStartGame,
        startingGame,
      } = props

      return React.createElement(
        'div',
        {
          'data-testid': 'game-session-lobby',
          'data-title': title || '',
          'data-payload': JSON.stringify(payload || null),
          'data-session-id': sessionId || '',
          'data-number-of-players':
            typeof numberOfPlayers === 'number' ? String(numberOfPlayers) : '',
          'data-is-host': isHost ? 'true' : 'false',
          'data-starting-game': startingGame ? 'true' : 'false',
        },
        React.createElement(
          'button',
          {
            type: 'button',
            'data-testid': 'start-game-button',
            onClick: function () {
              if (onStartGame) {
                onStartGame()
              }
            },
          },
          'Start'
        )
      )
    }

    return {
      __esModule: true,
      default: GameSessionLobbyMock,
    }
  },
  { virtual: true }
)

jest.mock('src/components/GameSessionLobby/GameSessionLobby', () => {
  const React = require('react')

  function GameSessionLobbyMock(props) {
    const {
      title,
      payload,
      sessionId,
      numberOfPlayers,
      isHost,
      onStartGame,
      startingGame,
    } = props

    return React.createElement(
      'div',
      {
        'data-testid': 'game-session-lobby',
        'data-title': title || '',
        'data-payload': JSON.stringify(payload || null),
        'data-session-id': sessionId || '',
        'data-number-of-players':
          typeof numberOfPlayers === 'number' ? String(numberOfPlayers) : '',
        'data-is-host': isHost ? 'true' : 'false',
        'data-starting-game': startingGame ? 'true' : 'false',
      },
      React.createElement(
        'button',
        {
          type: 'button',
          'data-testid': 'start-game-button',
          onClick: function () {
            if (onStartGame) {
              onStartGame()
            }
          },
        },
        'Start'
      )
    )
  }

  return {
    __esModule: true,
    default: GameSessionLobbyMock,
  }
})

// ---- Component under test ----
import ImpostorGameLobby from './ImpostorGameLobby'

// --------------------------------- TESTS ---------------------------------
describe('ImpostorGameLobby - @testing-library/react', () => {
  let consoleErrorSpy

  beforeEach(() => {
    mockLanguage = 'en'

    mockUseMutation.mockReset()
    mockUseMutation.mockReturnValue([
      jest.fn().mockResolvedValue({}),
      { loading: false },
    ])

    consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    consoleErrorSpy.mockRestore()
  })

  // ========== 1. SNAPSHOT ==========
  it('snapshot: renders basic lobby view', () => {
    const { container } = render(
      <ImpostorGameLobby
        title="Lobby Title"
        payload={{ mode: 'standard' }}
        sessionId="S1"
        numberOfPlayers={4}
        isHost={true}
      />
    )

    expect(container.firstChild).toMatchSnapshot('basic-lobby-view')
  })

  // ========== 2. BEHAVIOR: prop pass-through ==========
  it('renders given props and passes them to GameSessionLobby', () => {
    const payload = { mode: 'fast', round: 1 }

    render(
      <ImpostorGameLobby
        title="T"
        payload={payload}
        sessionId="SESSION-1"
        numberOfPlayers={3}
        isHost={true}
      />
    )

    const lobby = screen.getByTestId('game-session-lobby')
    expect(lobby).toHaveAttribute('data-title', 'T')
    expect(JSON.parse(lobby.getAttribute('data-payload') || 'null')).toEqual(
      payload
    )
    expect(lobby).toHaveAttribute('data-session-id', 'SESSION-1')
    expect(lobby).toHaveAttribute('data-number-of-players', '3')
    expect(lobby).toHaveAttribute('data-is-host', 'true')
    expect(lobby).toHaveAttribute('data-starting-game', 'false')
  })

  // ========== 3. BEHAVIOR: start game happy path ==========
  it('calls startRound mutation when host and sessionId are present, with correct variables', () => {
    mockLanguage = 'de'

    const startRoundMock = jest.fn().mockResolvedValue({})
    mockUseMutation.mockReturnValue([startRoundMock, { loading: false }])

    render(
      <ImpostorGameLobby
        title="T"
        payload={{}}
        sessionId="SESSION-X"
        numberOfPlayers={2}
        isHost={true}
        playerId="PLAYER-1"
        playerToken="TOKEN-123"
      />
    )

    const startBtn = screen.getByTestId('start-game-button')
    fireEvent.click(startBtn)

    expect(startRoundMock).toHaveBeenCalledTimes(1)
    const callArg = startRoundMock.mock.calls[0][0]
    expect(callArg).toEqual({
      variables: {
        sessionId: 'SESSION-X',
        playerId: 'PLAYER-1',
        token: 'TOKEN-123',
        locale: 'de',
        fallback: 'en',
      },
    })
  })

  // ========== 4. GUARDS & CONDITIONAL RENDERING ==========
  it('does not call startRound when isHost=false', () => {
    const startRoundMock = jest.fn().mockResolvedValue({})
    mockUseMutation.mockReturnValue([startRoundMock, { loading: false }])

    render(
      <ImpostorGameLobby
        title="T"
        payload={{}}
        sessionId="SESSION-NO-HOST"
        numberOfPlayers={2}
        isHost={false}
      />
    )

    const startBtn = screen.getByTestId('start-game-button')
    fireEvent.click(startBtn)

    expect(startRoundMock).not.toHaveBeenCalled()
  })

  it('does not call startRound when sessionId is missing', () => {
    const startRoundMock = jest.fn().mockResolvedValue({})
    mockUseMutation.mockReturnValue([startRoundMock, { loading: false }])

    render(
      <ImpostorGameLobby
        title="T"
        payload={{}}
        sessionId=""
        numberOfPlayers={2}
        isHost={true}
      />
    )

    const startBtn = screen.getByTestId('start-game-button')
    fireEvent.click(startBtn)

    expect(startRoundMock).not.toHaveBeenCalled()
  })

  // ========== 5. BEHAVIOR ==========
  it('passes loading state from useMutation as startingGame prop', () => {
    const startRoundMock = jest.fn().mockResolvedValue({})
    mockUseMutation.mockReturnValue([startRoundMock, { loading: true }])

    render(
      <ImpostorGameLobby
        title="T"
        payload={{}}
        sessionId="S-LOADING"
        numberOfPlayers={5}
        isHost={true}
      />
    )

    const lobby = screen.getByTestId('game-session-lobby')
    expect(lobby).toHaveAttribute('data-starting-game', 'true')
  })

  // ========== 6. COVERAGE ==========
  it('logs error via console.error when startRound rejects (coverage for catch handler)', async () => {
    const error = new Error('Boom')
    const startRoundMock = jest.fn().mockRejectedValue(error)
    mockUseMutation.mockReturnValue([startRoundMock, { loading: false }])

    render(
      <ImpostorGameLobby
        title="T"
        payload={{}}
        sessionId="S-ERR"
        numberOfPlayers={3}
        isHost={true}
        playerId="PLAYER-ERR"
        playerToken="TOKEN-ERR"
      />
    )

    const startBtn = screen.getByTestId('start-game-button')
    fireEvent.click(startBtn)

    await waitFor(() => {
      expect(consoleErrorSpy).toHaveBeenCalled()
    })

    const [msg, errArg] = consoleErrorSpy.mock.calls[0]
    expect(msg).toBe('startRound error:')
    expect(errArg).toBe(error)
  })
})
