import React, { useState, useEffect } from 'react'

import { render, screen, fireEvent } from '@testing-library/react'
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
      sx,
      ...props
    }) {
      return React.createElement(
        'div',
        {
          'data-testid': 'mui-typography',
          'data-variant': variant,
          'data-align': align,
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

// ---- Mock QRCode ----
jest.mock('react-qr-code', () => {
  const React = require('react')
  return {
    __esModule: true,
    default: function MockQRCode({ value, level, bgColor, style }) {
      return React.createElement('div', {
        'data-testid': 'qr-code',
        'data-value': value,
        'data-level': level,
        'data-bgcolor': bgColor,
        'data-style': JSON.stringify(style),
      })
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
      loading = false,
    }) {
      return React.createElement(
        'div',
        {
          'data-testid': 'game-bottom-section',
          'data-startlabel': startLabel,
          'data-disabled': disabled || loading ? 'true' : 'false',
        },
        React.createElement(
          'button',
          {
            'data-testid': 'bottom-start',
            onClick: function () {
              if (onStart) onStart()
            },
          },
          startLabel
        ),
        React.createElement('span', { 'data-testid': 'bottom-info' }, infoText)
      )
    },
  }
})

// ---- Component under test ----
import GameSessionLobby from './GameSessionLobby'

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

function BrokenGameSessionLobby(props) {
  if (props.shouldThrow) {
    throw new Error('Boom')
  }
  return React.createElement(GameSessionLobby, props)
}

function ChangingPropsHarness() {
  const [isHost, setIsHost] = useState(true)
  const [players, setPlayers] = useState(2)
  const [startingGame, setStartingGame] = useState(false)

  useEffect(() => {
    setPlayers(4)
    setStartingGame(true)
    setIsHost(false)
  }, [])

  return (
    <GameSessionLobby
      title="Changing"
      payload="payload"
      sessionId="ID"
      numberOfPlayers={players}
      isHost={isHost}
      startingGame={startingGame}
      onStartGame={function () {}}
    />
  )
}

// --------------------------------- TESTS ---------------------------------
describe('GameSessionLobby - @testing-library/react', () => {
  const originalError = console.error

  beforeAll(() => {
    console.error = jest.fn(function (...args) {
      const msg = args[0] && args[0].toString ? args[0].toString() : ''

      // Ignore React noisy boundary / uncaught error logs from our ErrorBoundary tests
      if (
        msg.includes('Error: Uncaught') ||
        msg.includes('The above error occurred') ||
        msg.includes('React will try to recreate')
      ) {
        return
      }

      originalError.apply(console, args)
    })
  })

  afterAll(() => {
    console.error = originalError
  })

  afterEach(() => {
    jest.clearAllMocks()
  })

  // ========== 1. SNAPSHOT TESTS ==========
  describe('Snapshots', () => {
    it('snapshot: host view, enough players, start enabled, default startLabel (t("startGame"))', () => {
      const { container } = render(
        <GameSessionLobby
          title="Lobby Title"
          payload="qr-value-123"
          sessionId="SESSION123"
          numberOfPlayers={5}
          isHost={true}
          startingGame={false}
          onStartGame={function () {}}
        />
      )

      expect(container.firstChild).toMatchSnapshot(
        'host-enough-players-default-label'
      )
    })

    it('snapshot: non-host view (no GameBottomSection)', () => {
      const { container } = render(
        <GameSessionLobby
          title="Non-host Lobby"
          payload="qr-value-456"
          sessionId="SESSION456"
          numberOfPlayers={5}
          isHost={false}
          startingGame={false}
          onStartGame={function () {}}
        />
      )

      expect(container.firstChild).toMatchSnapshot('non-host-view')
    })

    it('snapshot: host with custom startButtonLabel and startingGame=true (disabled)', () => {
      const { container } = render(
        <GameSessionLobby
          title="Custom Host"
          payload="qr-value-789"
          sessionId="SESSION789"
          numberOfPlayers={6}
          isHost={true}
          startingGame={true}
          startButtonLabel="Custom Start"
          onStartGame={function () {}}
        />
      )

      expect(container.firstChild).toMatchSnapshot(
        'host-custom-label-startingGame-true'
      )
    })

    it('snapshot: host with insufficient players (<3) disables bottom section', () => {
      const { container } = render(
        <GameSessionLobby
          title="Few Players"
          payload="qr-value-000"
          sessionId="SESSION000"
          numberOfPlayers={2}
          isHost={true}
          startingGame={false}
          onStartGame={function () {}}
        />
      )

      expect(container.firstChild).toMatchSnapshot(
        'host-insufficient-players-disabled'
      )
    })

    it('snapshot: prop variants matrix', () => {
      const variants = [
        {
          title: 'Lobby1',
          payload: 'p1',
          sessionId: 'S1',
          numberOfPlayers: 1,
          isHost: true,
          startingGame: false,
          startButtonLabel: undefined,
        },
        {
          title: 'Lobby2',
          payload: 'p2',
          sessionId: 'S2',
          numberOfPlayers: 3,
          isHost: true,
          startingGame: true,
          startButtonLabel: 'Launch',
        },
        {
          title: 'Lobby3',
          payload: 'p3',
          sessionId: 'S3',
          numberOfPlayers: 4,
          isHost: false,
          startingGame: false,
          startButtonLabel: undefined,
        },
      ]

      variants.forEach((props, idx) => {
        const { container } = render(
          <GameSessionLobby
            title={props.title}
            payload={props.payload}
            sessionId={props.sessionId}
            numberOfPlayers={props.numberOfPlayers}
            isHost={props.isHost}
            startingGame={props.startingGame}
            startButtonLabel={props.startButtonLabel}
            onStartGame={function () {}}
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
          <BrokenGameSessionLobby
            shouldThrow={true}
            title="Error"
            payload="p"
            sessionId="S"
            numberOfPlayers={3}
            isHost={true}
            startingGame={false}
            onStartGame={function () {}}
          />
        </ErrorBoundary>
      )

      expect(container.firstChild).toMatchSnapshot('error-boundary-fallback')
    })
  })

  // ========== 2. BEHAVIOR TESTS ==========
  describe('Behavior', () => {
    it('behavior: renders title, QRCode value and translated labels with sessionId and numberOfPlayers', () => {
      render(
        <GameSessionLobby
          title="Lobby Title"
          payload="qr-value-123"
          sessionId="SESSION123"
          numberOfPlayers={7}
          isHost={true}
          startingGame={false}
          onStartGame={function () {}}
        />
      )

      // title
      expect(screen.getByText('Lobby Title')).toBeInTheDocument()

      // QR code mock
      const qr = screen.getByTestId('qr-code')
      expect(qr).toHaveAttribute('data-value', 'qr-value-123')
      expect(qr).toHaveAttribute('data-level', 'H')
      expect(qr).toHaveAttribute('data-bgcolor', 'transparent')

      // translations + values
      expect(screen.getByText('T:gameId')).toBeInTheDocument()

      // numberOfPlayers translation is rendered together with the number,
      // so we search with a custom matcher that checks substring
      expect(
        screen.getByText((content) => content.includes('T:numberOfPlayers'))
      ).toBeInTheDocument()

      expect(screen.getByText('T:minPlayers')).toBeInTheDocument()

      // sessionId is inside <code>
      expect(screen.getByText('SESSION123')).toBeInTheDocument()
      // numberOfPlayers appears as text
      expect(screen.getByText(/7/)).toBeInTheDocument()
    })

    it('behavior: uses provided startButtonLabel when given', () => {
      render(
        <GameSessionLobby
          title="Lobby"
          payload="p"
          sessionId="SID"
          numberOfPlayers={5}
          isHost={true}
          startingGame={false}
          startButtonLabel="Launch Game"
          onStartGame={function () {}}
        />
      )

      const bottom = screen.getByTestId('game-bottom-section')
      expect(bottom).toHaveAttribute('data-startlabel', 'Launch Game')

      const button = screen.getByTestId('bottom-start')
      expect(button).toHaveTextContent('Launch Game')
    })

    it('behavior: falls back to t("startGame") when startButtonLabel is not provided', () => {
      render(
        <GameSessionLobby
          title="Lobby"
          payload="p"
          sessionId="SID"
          numberOfPlayers={5}
          isHost={true}
          startingGame={false}
          onStartGame={function () {}}
        />
      )

      const bottom = screen.getByTestId('game-bottom-section')
      expect(bottom).toHaveAttribute('data-startlabel', 'T:startGame')

      const button = screen.getByTestId('bottom-start')
      expect(button).toHaveTextContent('T:startGame')
    })

    it('behavior: GameBottomSection onStart calls onStartGame', () => {
      const onStartGame = jest.fn()

      render(
        <GameSessionLobby
          title="Lobby"
          payload="p"
          sessionId="SID"
          numberOfPlayers={5}
          isHost={true}
          startingGame={false}
          onStartGame={onStartGame}
        />
      )

      const startBtn = screen.getByTestId('bottom-start')
      fireEvent.click(startBtn)

      expect(onStartGame).toHaveBeenCalledTimes(1)
    })

    it('behavior: host - button disabled when startingGame=true', () => {
      render(
        <GameSessionLobby
          title="Lobby"
          payload="p"
          sessionId="SID"
          numberOfPlayers={5}
          isHost={true}
          startingGame={true}
          onStartGame={function () {}}
        />
      )

      const bottom = screen.getByTestId('game-bottom-section')
      expect(bottom).toHaveAttribute('data-disabled', 'true')
    })

    it('behavior: host - button disabled when numberOfPlayers < 3', () => {
      render(
        <GameSessionLobby
          title="Lobby"
          payload="p"
          sessionId="SID"
          numberOfPlayers={2}
          isHost={true}
          startingGame={false}
          onStartGame={function () {}}
        />
      )

      const bottom = screen.getByTestId('game-bottom-section')
      expect(bottom).toHaveAttribute('data-disabled', 'true')
    })

    it('behavior: host - button enabled when not startingGame and players >= 3 (also covers default startingGame=false)', () => {
      render(
        <GameSessionLobby
          title="Lobby"
          payload="p"
          sessionId="SID"
          numberOfPlayers={3}
          isHost={true}
          onStartGame={function () {}}
        />
      )

      const bottom = screen.getByTestId('game-bottom-section')
      expect(bottom).toHaveAttribute('data-disabled', 'false')
    })

    it('behavior: non-host - GameBottomSection is not rendered even with enough players', () => {
      render(
        <GameSessionLobby
          title="Lobby"
          payload="p"
          sessionId="SID"
          numberOfPlayers={10}
          isHost={false}
          startingGame={false}
          onStartGame={function () {}}
        />
      )

      expect(
        screen.queryByTestId('game-bottom-section')
      ).not.toBeInTheDocument()
    })

    it('behavior: error boundary catches wrapped component error', () => {
      render(
        <ErrorBoundary fallback="Caught!">
          <BrokenGameSessionLobby
            shouldThrow={true}
            title="Lobby"
            payload="p"
            sessionId="SID"
            numberOfPlayers={3}
            isHost={true}
            startingGame={false}
            onStartGame={function () {}}
          />
        </ErrorBoundary>
      )

      expect(screen.getByText('Caught!')).toBeInTheDocument()
    })
  })

  // ========== 3. EDGE CASES ==========
  describe('Edge cases', () => {
    it('edge: handles empty payload and sessionId gracefully', () => {
      render(
        <GameSessionLobby
          title="EmptyPayload"
          payload=""
          sessionId=""
          numberOfPlayers={0}
          isHost={false}
          startingGame={false}
          onStartGame={function () {}}
        />
      )

      const qr = screen.getByTestId('qr-code')
      expect(qr).toHaveAttribute('data-value', '')

      // No explosion, title present
      expect(screen.getByText('EmptyPayload')).toBeInTheDocument()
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
        <GameSessionLobby
          title="HiddenDoc"
          payload="p"
          sessionId="SID"
          numberOfPlayers={3}
          isHost={true}
          startingGame={false}
          onStartGame={function () {}}
        />
      )

      expect(screen.getByText('HiddenDoc')).toBeInTheDocument()

      if (originalHidden) {
        Object.defineProperty(Document.prototype, 'hidden', originalHidden)
      }
    })

    it('edge: rapid prop changes (host flag, numberOfPlayers, startingGame) stabilize correctly', () => {
      const { rerender } = render(
        <GameSessionLobby
          title="Step1"
          payload="p1"
          sessionId="SID1"
          numberOfPlayers={1}
          isHost={true}
          startingGame={false}
          onStartGame={function () {}}
        />
      )

      expect(screen.getByText('Step1')).toBeInTheDocument()

      rerender(
        <GameSessionLobby
          title="Step2"
          payload="p2"
          sessionId="SID2"
          numberOfPlayers={4}
          isHost={true}
          startingGame={true}
          onStartGame={function () {}}
        />
      )

      expect(screen.getByText('Step2')).toBeInTheDocument()
      const bottom2 = screen.getByTestId('game-bottom-section')
      expect(bottom2).toHaveAttribute('data-disabled', 'true')

      rerender(
        <GameSessionLobby
          title="Final"
          payload="p3"
          sessionId="SID3"
          numberOfPlayers={4}
          isHost={false}
          startingGame={false}
          onStartGame={function () {}}
        />
      )

      expect(screen.getByText('Final')).toBeInTheDocument()
      expect(
        screen.queryByTestId('game-bottom-section')
      ).not.toBeInTheDocument()
    })

    it('edge: ChangingPropsHarness - useEffect-driven prop changes render without crashing', () => {
      render(<ChangingPropsHarness />)

      // At least the initial render title should exist and not crash
      expect(screen.getByText('Changing')).toBeInTheDocument()
    })
  })

  // ========== 4. GUARDS & STYLING ==========
  describe('Guards & Styling', () => {
    it('guard: root Box has expected flex layout sx', () => {
      render(
        <GameSessionLobby
          title="Styled"
          payload="p"
          sessionId="SID"
          numberOfPlayers={3}
          isHost={true}
          startingGame={false}
          onStartGame={function () {}}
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

    it('guard: inner grid Box centers content (display="grid", placeItems="center") and textAlign="center"', () => {
      render(
        <GameSessionLobby
          title="Styled"
          payload="p"
          sessionId="SID"
          numberOfPlayers={3}
          isHost={true}
          startingGame={false}
          onStartGame={function () {}}
        />
      )

      const boxes = screen.getAllByTestId('mui-box')
      const gridBox = boxes[1]
      const sx = JSON.parse(gridBox.getAttribute('data-sx'))

      expect(sx.display).toBe('grid')
      expect(sx.placeItems).toBe('center')
      expect(sx.textAlign).toBe('center')
      expect(sx.gap).toBe(2)
    })

    it('guard: QR wrapper Box has white background, padding, borderRadius and boxShadow', () => {
      render(
        <GameSessionLobby
          title="Styled"
          payload="p"
          sessionId="SID"
          numberOfPlayers={3}
          isHost={true}
          startingGame={false}
          onStartGame={function () {}}
        />
      )

      const boxes = screen.getAllByTestId('mui-box')
      // root =0, grid=1, qrWrapper=2, infoBox=3, bottomBox=4 (when host)
      const qrWrapper = boxes[2]
      const sx = JSON.parse(qrWrapper.getAttribute('data-sx'))

      expect(sx.p).toBe(2)
      expect(sx.borderRadius).toBe(2)
      expect(sx.bgcolor).toBe('white')
      expect(sx.boxShadow).toBe('0 6px 24px rgba(0,0,0,0.12)')
    })

    it('guard: info Box and Typography variants / margins are correct', () => {
      render(
        <GameSessionLobby
          title="Info"
          payload="p"
          sessionId="SID"
          numberOfPlayers={5}
          isHost={true}
          startingGame={false}
          onStartGame={function () {}}
        />
      )

      const boxes = screen.getAllByTestId('mui-box')
      const infoBox = boxes[3]
      const infoSx = JSON.parse(infoBox.getAttribute('data-sx'))
      expect(infoSx.mt).toBe(2)

      const typos = screen.getAllByTestId('mui-typography')
      // order: title(h1), gameId(body1), numberOfPlayers(h3)
      const gameIdTypo = typos[1]
      const gameIdVariant = gameIdTypo.getAttribute('data-variant')
      const gameIdSx = JSON.parse(gameIdTypo.getAttribute('data-sx'))
      expect(gameIdVariant).toBe('body1')
      expect(gameIdSx.mt).toBe(1.5)

      const playersTypo = typos[2]
      const playersVariant = playersTypo.getAttribute('data-variant')
      const playersSx = JSON.parse(playersTypo.getAttribute('data-sx'))
      expect(playersVariant).toBe('h3')
      expect(playersSx.mt).toBe(3)
    })

    it('guard: host bottom Box uses mt="auto"', () => {
      render(
        <GameSessionLobby
          title="Bottom"
          payload="p"
          sessionId="SID"
          numberOfPlayers={5}
          isHost={true}
          startingGame={false}
          onStartGame={function () {}}
        />
      )

      const boxes = screen.getAllByTestId('mui-box')
      const bottomBox = boxes[boxes.length - 1]
      const sx = JSON.parse(bottomBox.getAttribute('data-sx'))

      expect(sx.mt).toBe('auto')
    })
  })

  // ========== 5. QUALITY CHECKS ==========
  describe('Quality checks', () => {
    it('quality: multiple GameSessionLobby instances render independently', () => {
      render(
        <div>
          <GameSessionLobby
            title="First"
            payload="p1"
            sessionId="SID1"
            numberOfPlayers={3}
            isHost={true}
            startingGame={false}
            onStartGame={function () {}}
          />
          <GameSessionLobby
            title="Second"
            payload="p2"
            sessionId="SID2"
            numberOfPlayers={4}
            isHost={false}
            startingGame={false}
            onStartGame={function () {}}
          />
        </div>
      )

      expect(screen.getByText('First')).toBeInTheDocument()
      expect(screen.getByText('Second')).toBeInTheDocument()
    })

    it('quality: unmount does not throw', () => {
      const { unmount } = render(
        <GameSessionLobby
          title="Unmount"
          payload="p"
          sessionId="SID"
          numberOfPlayers={3}
          isHost={true}
          startingGame={false}
          onStartGame={function () {}}
        />
      )

      expect(() => unmount()).not.toThrow()
    })

    it('quality: re-mounting after unmount works correctly', () => {
      const { unmount } = render(
        <GameSessionLobby
          title="FirstMount"
          payload="p1"
          sessionId="SID1"
          numberOfPlayers={3}
          isHost={true}
          startingGame={false}
          onStartGame={function () {}}
        />
      )

      unmount()

      render(
        <GameSessionLobby
          title="SecondMount"
          payload="p2"
          sessionId="SID2"
          numberOfPlayers={3}
          isHost={false}
          startingGame={false}
          onStartGame={function () {}}
        />
      )

      expect(screen.getByText('SecondMount')).toBeInTheDocument()
      expect(screen.queryByText('FirstMount')).not.toBeInTheDocument()
    })
  })
})
