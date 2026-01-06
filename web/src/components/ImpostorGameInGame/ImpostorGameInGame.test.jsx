import React from 'react'

import {
  render,
  screen,
  fireEvent,
  waitFor,
  within,
} from '@testing-library/react'
import '@testing-library/jest-dom'

// ---- Shared mocks ----
const mockUseQuery = jest.fn()
const mockUseMutation = jest.fn()
const mockNavigate = jest.fn()

// ---- Mock CloseIcon ----
jest.mock('@mui/icons-material/Close', () => {
  const React = require('react')
  return {
    __esModule: true,
    default: function CloseIconMock() {
      return React.createElement('span', { 'data-testid': 'close-icon' }, 'X')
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

// ---- Mock router ----
jest.mock('@redwoodjs/router', () => {
  const navigateMock = (...args) => mockNavigate(...args)
  return {
    navigate: navigateMock,
    routes: {
      home: function () {
        return '/home'
      },
    },
  }
})

// ---- Mock GraphQL docs ----
jest.mock('src/graphql', () => {
  return {
    IMPOSTOR_SESSION_STATUS_QUERY: 'IMPOSTOR_SESSION_STATUS_QUERYDocument',
    IMPOSTOR_LEAVE_SESSION_MUTATION: 'IMPOSTOR_LEAVE_SESSION_MUTATIONDocument',
  }
})

// ---- Mock @redwoodjs/web (useQuery + useMutation) ----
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

// ---- Mock ButtonBar ----
jest.mock('src/components/ButtonBar/ButtonBar', () => {
  const React = require('react')
  function ButtonBarMock(props) {
    const { left, right, ...rest } = props
    return React.createElement(
      'div',
      { 'data-testid': 'button-bar', ...rest },
      React.createElement('div', { 'data-testid': 'button-bar-left' }, left),
      React.createElement('div', { 'data-testid': 'button-bar-right' }, right)
    )
  }
  return {
    __esModule: true,
    default: ButtonBarMock,
  }
})

// ---- Mock GameCard (both path variants) ----
jest.mock(
  'src/components/GameCard',
  () => {
    const React = require('react')
    function GameCardMock(props) {
      const { children, sx, ...rest } = props
      return React.createElement(
        'div',
        {
          'data-testid': 'game-card',
          'data-sx': JSON.stringify(sx || {}),
          ...rest,
        },
        children
      )
    }
    return {
      __esModule: true,
      default: GameCardMock,
    }
  },
  { virtual: true }
)

jest.mock('src/components/GameCard/GameCard', () => {
  const React = require('react')
  function GameCardMock(props) {
    const { children, sx, ...rest } = props
    return React.createElement(
      'div',
      {
        'data-testid': 'game-card',
        'data-sx': JSON.stringify(sx || {}),
        ...rest,
      },
      children
    )
  }
  return {
    __esModule: true,
    default: GameCardMock,
  }
})

// ---- Mock Button (ui) ----
jest.mock('src/ui/Button/Button', () => {
  const React = require('react')
  function ButtonMock(props) {
    const { children, ...rest } = props
    const testId =
      props['data-testid'] ||
      (props.type === 'icon' ? 'icon-button' : 'ui-button')
    return React.createElement(
      'button',
      {
        'data-testid': testId,
        type: 'button',
        onClick: props.onClick,
        disabled: props.disabled,
        'aria-label': props['aria-label'],
        ...rest,
      },
      children
    )
  }
  return {
    __esModule: true,
    default: ButtonMock,
  }
})

// ---- Mock ConfirmDialog (both path variants) ----
jest.mock(
  'src/components/ConfirmDialog',
  () => {
    const React = require('react')

    function ConfirmDialogMock(props) {
      if (!props.open) return null

      const dialogTestId =
        props.title === '[t]impostorLeftTitle'
          ? 'confirm-dialog-impostor-left'
          : 'confirm-dialog-exit'

      if (
        props.title === '[t]impostorLeftTitle' &&
        typeof props.onClose === 'function'
      ) {
        props.onClose()
      }

      return React.createElement(
        'div',
        { 'data-testid': dialogTestId },
        React.createElement(
          'div',
          { 'data-testid': 'confirm-title' },
          props.title
        ),
        React.createElement(
          'div',
          { 'data-testid': 'confirm-message' },
          props.message
        ),
        props.primaryButton &&
          React.createElement(
            'button',
            {
              'data-testid': 'confirm-primary',
              type: 'button',
              onClick: props.primaryButton.onClick,
              disabled: props.primaryButton.disabled,
            },
            props.primaryButton.label
          ),
        props.secondaryButton &&
          React.createElement(
            'button',
            {
              'data-testid': 'confirm-secondary',
              type: 'button',
              onClick: props.secondaryButton.onClick,
            },
            props.secondaryButton.label
          )
      )
    }

    return {
      __esModule: true,
      default: ConfirmDialogMock,
    }
  },
  { virtual: true }
)

jest.mock('src/components/ConfirmDialog/ConfirmDialog', () => {
  const React = require('react')

  function ConfirmDialogMock(props) {
    if (!props.open) return null

    const dialogTestId =
      props.title === '[t]impostorLeftTitle'
        ? 'confirm-dialog-impostor-left'
        : 'confirm-dialog-exit'

    if (
      props.title === '[t]impostorLeftTitle' &&
      typeof props.onClose === 'function'
    ) {
      props.onClose()
    }

    return React.createElement(
      'div',
      { 'data-testid': dialogTestId },
      React.createElement(
        'div',
        { 'data-testid': 'confirm-title' },
        props.title
      ),
      React.createElement(
        'div',
        { 'data-testid': 'confirm-message' },
        props.message
      ),
      props.primaryButton &&
        React.createElement(
          'button',
          {
            'data-testid': 'confirm-primary',
            type: 'button',
            onClick: props.primaryButton.onClick,
            disabled: props.primaryButton.disabled,
          },
          props.primaryButton.label
        ),
      props.secondaryButton &&
        React.createElement(
          'button',
          {
            'data-testid': 'confirm-secondary',
            type: 'button',
            onClick: props.secondaryButton.onClick,
          },
          props.secondaryButton.label
        )
    )
  }

  return {
    __esModule: true,
    default: ConfirmDialogMock,
  }
})

// ---- Component import (after mocks) ----
import ImpostorGameInGame from './ImpostorGameInGame'

// --------------------------------- TESTS ---------------------------------
describe('ImpostorGameInGame - @testing-library/react', () => {
  beforeEach(() => {
    jest.clearAllMocks()

    mockUseQuery.mockReset()
    mockUseMutation.mockReset()
    mockNavigate.mockReset()

    mockUseQuery.mockReturnValue({
      data: { sessionById: { status: 'RUNNING', winner: null } },
      loading: false,
      error: null,
    })

    if (typeof localStorage !== 'undefined') {
      localStorage.clear()
    }
  })

  function setupDefaultMutation() {
    const mutate = jest.fn().mockResolvedValue({})
    mockUseMutation.mockReturnValue([mutate, { loading: false, error: null }])
    return mutate
  }

  // ========== 1. SNAPSHOT TESTS ==========
  it('snapshot: renders basic in-game view', () => {
    setupDefaultMutation()

    const { container } = render(
      <ImpostorGameInGame
        sessionId="S1"
        playerId="P1"
        title="My Game Title"
        word="My Secret Word"
        onRoundEnd={jest.fn()}
      />
    )

    expect(container.firstChild).toMatchSnapshot('impostor-in-game-basic')
  })

  it('renders given title and word', () => {
    setupDefaultMutation()

    render(
      <ImpostorGameInGame
        sessionId="S1"
        playerId="P1"
        title="Title-123"
        word="Word-456"
        onRoundEnd={jest.fn()}
      />
    )

    expect(screen.getByText('Title-123')).toBeInTheDocument()
    expect(screen.getByText('Word-456')).toBeInTheDocument()
  })

  // ========== 2. BEHAVIOR TESTS ==========
  it('calls useQuery with correct variables and options when sessionId present', () => {
    setupDefaultMutation()

    render(
      <ImpostorGameInGame
        sessionId="SESSION-1"
        playerId="PLAYER-1"
        title="T"
        word="W"
        onRoundEnd={jest.fn()}
      />
    )

    // useGameStatus hook uses 3 useQuery calls
    expect(mockUseQuery).toHaveBeenCalled()
    const [doc, options] = mockUseQuery.mock.calls[0]

    expect(doc).toBe('IMPOSTOR_SESSION_STATUS_QUERYDocument')
    expect(options.variables).toEqual({ sessionId: 'SESSION-1' })
    expect(options.skip).toBe(false)
    expect(options.pollInterval).toBe(1500)
    expect(options.fetchPolicy).toBe('cache-and-network')
  })

  it('sets skip=true when sessionId is missing', () => {
    setupDefaultMutation()

    render(
      <ImpostorGameInGame
        sessionId=""
        playerId="P1"
        title="T"
        word="W"
        onRoundEnd={jest.fn()}
      />
    )

    // useGameStatus hook uses 3 useQuery calls, all should have skip=true
    expect(mockUseQuery).toHaveBeenCalled()
    const calls = mockUseQuery.mock.calls
    calls.forEach((call) => {
      const [, options] = call
      expect(options.skip).toBe(true)
    })
  })

  // ========== 3. EDGE CASES ==========
  it('clicking round end button calls onRoundEnd', () => {
    setupDefaultMutation()

    // Mock all 3 useQuery calls from useGameStatus hook
    mockUseQuery
      .mockReturnValueOnce({
        // IMPOSTOR_SESSION_STATUS_QUERY
        data: { sessionById: { status: 'ACTIVE', winner: null } },
        loading: false,
        error: null,
      })
      .mockReturnValueOnce({
        // IMPOSTOR_SESSION_PLAYERS_QUERY
        data: {
          sessionPlayers: [
            { id: 'P1', name: 'Player 1', playerStatus: 'IN_ROUND' },
          ],
        },
        loading: false,
        error: null,
      })
      .mockReturnValueOnce({
        // GET_CURRENT_ROUND_QUERY
        data: { roundsBySessionId: [] },
        loading: false,
        error: null,
      })

    const onRoundEnd = jest.fn()

    render(
      <ImpostorGameInGame
        sessionId="S1"
        playerId="P1"
        playerToken="TOKEN1"
        title="T"
        word="W"
        onRoundEnd={onRoundEnd}
      />
    )

    const roundEndButton = screen.getByRole('button', { name: '[t]roundEnd' })
    fireEvent.click(roundEndButton)

    expect(onRoundEnd).toHaveBeenCalledTimes(1)
  })

  // ========== 4. GUARDS & CONDITIONAL RENDERING ==========
  it('shows impostor-left dialog when status=FINISHED and winner=CREW', () => {
    setupDefaultMutation()

    mockUseQuery.mockReturnValueOnce({
      data: { sessionById: { status: 'FINISHED', winner: 'CREW' } },
      loading: false,
      error: null,
    })

    render(
      <ImpostorGameInGame
        sessionId="S1"
        playerId="P1"
        title="T"
        word="W"
        onRoundEnd={jest.fn()}
      />
    )

    const dialog = screen.getByTestId('confirm-dialog-impostor-left')
    const utils = within(dialog)

    expect(utils.getByTestId('confirm-title')).toHaveTextContent(
      '[t]impostorLeftTitle'
    )
    expect(utils.getByTestId('confirm-message')).toHaveTextContent(
      '[t]impostorLeftMessage'
    )
    expect(utils.getByTestId('confirm-primary')).toHaveTextContent(
      '[t]backToHome'
    )
  })

  it('clicking primary button on impostor-left banner navigates home', async () => {
    setupDefaultMutation()

    mockUseQuery.mockReturnValueOnce({
      data: { sessionById: { status: 'FINISHED', winner: 'CREW' } },
      loading: false,
      error: null,
    })

    render(
      <ImpostorGameInGame
        sessionId="S1"
        playerId="P1"
        title="T"
        word="W"
        onRoundEnd={jest.fn()}
      />
    )

    const dialog = screen.getByTestId('confirm-dialog-impostor-left')
    const primary = within(dialog).getByTestId('confirm-primary')
    fireEvent.click(primary)

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith('/home')
    })
  })

  it('does not render impostor-left dialog when not FINISHED/CREW', () => {
    setupDefaultMutation()

    // default RUNNING/null
    render(
      <ImpostorGameInGame
        sessionId="S1"
        playerId="P1"
        title="T"
        word="W"
        onRoundEnd={jest.fn()}
      />
    )

    expect(
      screen.queryByTestId('confirm-dialog-impostor-left')
    ).not.toBeInTheDocument()
  })

  it('handles missing statusData gracefully without showing impostor-left dialog', () => {
    setupDefaultMutation()

    mockUseQuery.mockReturnValueOnce({
      data: null,
      loading: false,
      error: null,
    })

    render(
      <ImpostorGameInGame
        sessionId="S-NO-DATA"
        playerId="P1"
        title="T"
        word="W"
        onRoundEnd={jest.fn()}
      />
    )

    expect(
      screen.queryByTestId('confirm-dialog-impostor-left')
    ).not.toBeInTheDocument()
  })

  // ========== 5. EXIT CONFIRM DIALOG BEHAVIOR ==========
  it('clicking top-right icon button opens exit ConfirmDialog', () => {
    setupDefaultMutation()

    render(
      <ImpostorGameInGame
        sessionId="S1"
        playerId="P1"
        title="T"
        word="W"
        onRoundEnd={jest.fn()}
      />
    )

    const iconButton = screen.getByTestId('icon-button')
    fireEvent.click(iconButton)

    const dialog = screen.getByTestId('confirm-dialog-exit')
    const utils = within(dialog)

    expect(utils.getByTestId('confirm-title')).toHaveTextContent('[t]exit')
    expect(utils.getByTestId('confirm-message')).toHaveTextContent(
      '[t]confirmExitQuestion'
    )
    expect(utils.getByTestId('confirm-primary')).toHaveTextContent('[t]exit')
    expect(utils.getByTestId('confirm-secondary')).toHaveTextContent(
      '[t]cancel'
    )
  })

  it('secondary button in exit dialog closes the dialog', () => {
    setupDefaultMutation()

    render(
      <ImpostorGameInGame
        sessionId="S1"
        playerId="P1"
        title="T"
        word="W"
        onRoundEnd={jest.fn()}
      />
    )

    const iconButton = screen.getByTestId('icon-button')
    fireEvent.click(iconButton)

    let dialog = screen.getByTestId('confirm-dialog-exit')
    const secondary = within(dialog).getByTestId('confirm-secondary')
    fireEvent.click(secondary)

    dialog = screen.queryByTestId('confirm-dialog-exit')
    expect(dialog).not.toBeInTheDocument()
  })

  it('primary exit: calls leaveSession when sessionId and playerId present, removes localStorage key, and navigates home', async () => {
    const leaveSessionMock = jest.fn().mockResolvedValue({})
    mockUseMutation.mockReturnValue([
      leaveSessionMock,
      { loading: false, error: null },
    ])

    localStorage.setItem('impostor:SESSION-X:playerId', 'TEST-VALUE')

    render(
      <ImpostorGameInGame
        sessionId="SESSION-X"
        playerId="PLAYER-Y"
        playerToken="TOKEN-Z"
        title="T"
        word="W"
        onRoundEnd={jest.fn()}
      />
    )

    const iconButton = screen.getByTestId('icon-button')
    fireEvent.click(iconButton)

    const dialog = screen.getByTestId('confirm-dialog-exit')
    const primary = within(dialog).getByTestId('confirm-primary')
    fireEvent.click(primary)

    await waitFor(() => {
      expect(leaveSessionMock).toHaveBeenCalledTimes(1)
    })

    expect(leaveSessionMock).toHaveBeenCalledWith({
      variables: { sessionId: 'SESSION-X', playerId: 'PLAYER-Y', token: 'TOKEN-Z' },
    })

    expect(localStorage.getItem('impostor:SESSION-X:playerId')).toBeNull()
    expect(mockNavigate).toHaveBeenCalledWith('/home')
  })

  it('primary exit: skips leaveSession when missing playerId but still removes localStorage and navigates', async () => {
    const leaveSessionMock = jest.fn().mockResolvedValue({})
    mockUseMutation.mockReturnValue([
      leaveSessionMock,
      { loading: false, error: null },
    ])

    localStorage.setItem('impostor:SESSION-ONLY:playerId', 'TEST-VALUE')

    render(
      <ImpostorGameInGame
        sessionId="SESSION-ONLY"
        playerId=""
        title="T"
        word="W"
        onRoundEnd={jest.fn()}
      />
    )

    const iconButton = screen.getByTestId('icon-button')
    fireEvent.click(iconButton)

    const dialog = screen.getByTestId('confirm-dialog-exit')
    const primary = within(dialog).getByTestId('confirm-primary')
    fireEvent.click(primary)

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith('/home')
    })

    expect(leaveSessionMock).not.toHaveBeenCalled()
    expect(localStorage.getItem('impostor:SESSION-ONLY:playerId')).toBeNull()
  })

  it('primary exit: localStorage.removeItem error is swallowed but navigation still happens', async () => {
    const leaveSessionMock = jest.fn().mockResolvedValue({})
    mockUseMutation.mockReturnValue([
      leaveSessionMock,
      { loading: false, error: null },
    ])

    const originalRemoveItem = localStorage.removeItem
    localStorage.removeItem = () => {
      throw new Error('LS fail')
    }

    render(
      <ImpostorGameInGame
        sessionId="S-ERR"
        playerId="P-ERR"
        playerToken="TOKEN-ERR"
        title="T"
        word="W"
        onRoundEnd={jest.fn()}
      />
    )

    const iconButton = screen.getByTestId('icon-button')
    fireEvent.click(iconButton)

    const dialog = screen.getByTestId('confirm-dialog-exit')
    const primary = within(dialog).getByTestId('confirm-primary')
    fireEvent.click(primary)

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith('/home')
    })
    expect(leaveSessionMock).toHaveBeenCalledTimes(1)

    localStorage.removeItem = originalRemoveItem
  })

  it('exit primary button is disabled while leaving=true', () => {
    const leaveSessionMock = jest.fn().mockResolvedValue({})
    mockUseMutation.mockReturnValue([
      leaveSessionMock,
      { loading: true, error: null },
    ])

    render(
      <ImpostorGameInGame
        sessionId="S1"
        playerId="P1"
        title="T"
        word="W"
        onRoundEnd={jest.fn()}
      />
    )

    const iconButton = screen.getByTestId('icon-button')
    fireEvent.click(iconButton)

    const dialog = screen.getByTestId('confirm-dialog-exit')
    const primary = within(dialog).getByTestId('confirm-primary')
    expect(primary).toBeDisabled()
  })

  // ========== 6. COVERAGE ==========
  it('coverage: calls onError handler passed to useMutation options', () => {
    const leaveSessionMock = jest.fn().mockResolvedValue({})
    mockUseMutation.mockReturnValue([
      leaveSessionMock,
      { loading: false, error: null },
    ])

    render(
      <ImpostorGameInGame
        sessionId="S-COVER"
        playerId="P-COVER"
        title="T"
        word="W"
        onRoundEnd={jest.fn()}
      />
    )

    expect(mockUseMutation).toHaveBeenCalledTimes(1)
    const [, options] = mockUseMutation.mock.calls[0]

    expect(typeof options.onError).toBe('function')
    expect(() => options.onError(new Error('boom'))).not.toThrow()
  })
})
