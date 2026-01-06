import React, { useState, useEffect } from 'react'

import { render, screen, fireEvent, act } from '@testing-library/react'
import '@testing-library/jest-dom'

// ------- MUI mock -------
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
    Typography: ({ children, variant, sx, align, id, ...props }) =>
      React.createElement(
        'div',
        {
          'data-testid': 'mui-typography',
          'data-variant': variant,
          'data-sx': JSON.stringify(sx),
          'data-align': align,
          id,
          ...props,
        },
        children
      ),
    List: ({ children, sx, ...props }) =>
      React.createElement(
        'ul',
        {
          'data-testid': 'mui-list',
          'data-sx': JSON.stringify(sx),
          ...props,
        },
        children
      ),
  }
})

// ------- Mock react-i18next -------
jest.mock('react-i18next', () => {
  return {
    useTranslation: function () {
      return {
        t: function (key, params) {
          if (params) {
            return `[t]${key}:${JSON.stringify(params)}`
          }
          return '[t]' + key
        },
        i18n: { language: 'en' },
      }
    },
  }
})

// ------- Mock @mui/material/styles -------
jest.mock('@mui/material/styles', () => {
  const mockTheme = {
    spacing: (n) => `${n * 8}px`,
  }
  return {
    styled: (component) => (styleFunc) => {
      // Call the style function to get coverage
      if (typeof styleFunc === 'function') {
        try {
          styleFunc(mockTheme)
        } catch (e) {
          // Ignore errors from style function calls
        }
      }
      return component
    },
    createTheme: jest.fn(() => mockTheme),
  }
})

// ------- Mock Dialog -------
jest.mock('src/components/Dialog/Dialog', () => {
  const React = require('react')
  return {
    __esModule: true,
    default: function MockDialog({
      children,
      open,
      onClose,
      closeOnBackdropClick,
      disableEscapeKeyDown,
      labelledBy,
      describedBy,
      ...props
    }) {
      if (!open) return null
      return React.createElement(
        'div',
        {
          'data-testid': 'dialog',
          'data-open': String(open),
          'data-close-on-backdrop': String(closeOnBackdropClick),
          'data-disable-escape': String(disableEscapeKeyDown),
          'data-labelled-by': labelledBy,
          'data-described-by': describedBy,
          onClick: function (e) {
            if (e.target.getAttribute('data-testid') === 'dialog') {
              if (closeOnBackdropClick !== false && onClose) {
                onClose()
              }
            }
          },
          ...props,
        },
        children
      )
    },
  }
})

// ------- Mock CountdownDisplay -------
jest.mock('src/components/CountdownDisplay/CountdownDisplay', () => {
  const React = require('react')
  return {
    __esModule: true,
    default: function MockCountdownDisplay({
      countdown,
      showMessage,
      message,
    }) {
      return React.createElement(
        'div',
        {
          'data-testid': 'countdown-display',
          'data-countdown': String(countdown),
          'data-show-message': String(showMessage),
          'data-message': message,
        },
        showMessage ? message : countdown
      )
    },
  }
})

// ------- Mock VoteListItem -------
jest.mock('src/components/VoteListItem/VoteListItem', () => {
  const React = require('react')
  return {
    __esModule: true,
    default: function MockVoteListItem({ voteCount, index, isLast }) {
      return React.createElement(
        'li',
        {
          'data-testid': 'vote-list-item',
          'data-player-id': voteCount.playerId,
          'data-player-name': voteCount.playerName,
          'data-votes': String(voteCount.votes),
          'data-index': String(index),
          'data-is-last': String(isLast),
        },
        `${voteCount.playerName}: ${voteCount.votes}`
      )
    },
  }
})

// ------- Mock Button -------
jest.mock('src/ui/Button/Button', () => {
  const React = require('react')
  return {
    __esModule: true,
    default: function MockButton({ children, onClick, ...props }) {
      return React.createElement(
        'button',
        {
          'data-testid': 'button',
          onClick,
          ...props,
        },
        children
      )
    },
  }
})

// ------- Component under test -------
import VotingResultDialog from './VotingResultDialog'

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

function TimerResultHarness({ delay, onTimeout }) {
  const [open, setOpen] = useState(true)
  const [result, setResult] = useState({
    eliminatedPlayerName: 'Alice',
    wasImpostor: true,
    voteCounts: [
      { playerId: 'p1', playerName: 'Alice', votes: 3 },
      { playerId: 'p2', playerName: 'Bob', votes: 2 },
    ],
  })

  useEffect(() => {
    const id = setTimeout(() => {
      setResult({
        ...result,
        eliminatedPlayerName: 'Bob',
        wasImpostor: false,
      })
      if (onTimeout) onTimeout()
    }, delay)
    return () => clearTimeout(id)
  }, [delay, onTimeout])

  return (
    <VotingResultDialog
      open={open}
      onClose={() => setOpen(false)}
      result={result}
    />
  )
}

// ------- Silence console.error for expected ErrorBoundary logs -------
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
describe('VotingResultDialog — Snapshots', () => {
  it('snapshot: happy path (impostor eliminated)', () => {
    const { container } = render(
      <VotingResultDialog
        open={true}
        onClose={jest.fn()}
        result={{
          eliminatedPlayerName: 'Alice',
          wasImpostor: true,
          voteCounts: [
            { playerId: 'p1', playerName: 'Alice', votes: 3 },
            { playerId: 'p2', playerName: 'Bob', votes: 2 },
          ],
        }}
      />
    )
    expect(container.firstChild).toMatchSnapshot('impostor-eliminated')
  })

  it('snapshot: crew member eliminated', () => {
    const { container } = render(
      <VotingResultDialog
        open={true}
        onClose={jest.fn()}
        result={{
          eliminatedPlayerName: 'Bob',
          wasImpostor: false,
          voteCounts: [
            { playerId: 'p2', playerName: 'Bob', votes: 4 },
            { playerId: 'p1', playerName: 'Alice', votes: 2 },
          ],
        }}
      />
    )
    expect(container.firstChild).toMatchSnapshot('crew-eliminated')
  })

  it('snapshot: no elimination (tie)', () => {
    const { container } = render(
      <VotingResultDialog
        open={true}
        onClose={jest.fn()}
        result={{
          eliminatedPlayerName: null,
          wasImpostor: false,
          voteCounts: [
            { playerId: 'p1', playerName: 'Alice', votes: 2 },
            { playerId: 'p2', playerName: 'Bob', votes: 2 },
          ],
        }}
      />
    )
    expect(container.firstChild).toMatchSnapshot('no-elimination-tie')
  })

  it('snapshot: game over', () => {
    const { container } = render(
      <VotingResultDialog
        open={true}
        onClose={jest.fn()}
        result={{
          eliminatedPlayerName: 'Alice',
          wasImpostor: true,
          gameOver: true,
          voteCounts: [{ playerId: 'p1', playerName: 'Alice', votes: 5 }],
        }}
      />
    )
    expect(container.firstChild).toMatchSnapshot('game-over')
  })

  it('snapshot: closed dialog (open=false)', () => {
    const { container } = render(
      <VotingResultDialog
        open={false}
        onClose={jest.fn()}
        result={{
          eliminatedPlayerName: 'Alice',
          wasImpostor: true,
          voteCounts: [],
        }}
      />
    )
    expect(container.firstChild).toMatchSnapshot('closed-dialog')
  })

  it('snapshot: prop matrix variants', () => {
    const variants = [
      {
        result: {
          eliminatedPlayerName: 'A',
          wasImpostor: true,
          voteCounts: [{ playerId: 'p1', playerName: 'A', votes: 1 }],
        },
      },
      {
        result: {
          eliminatedPlayerName: 'B',
          wasImpostor: false,
          voteCounts: [{ playerId: 'p2', playerName: 'B', votes: 2 }],
        },
      },
      {
        result: {
          eliminatedPlayerName: null,
          voteCounts: [
            { playerId: 'p1', playerName: 'C', votes: 1 },
            { playerId: 'p2', playerName: 'D', votes: 1 },
          ],
        },
      },
      {
        result: {
          eliminatedPlayerName: 'E',
          wasImpostor: true,
          gameOver: true,
          voteCounts: [{ playerId: 'p3', playerName: 'E', votes: 3 }],
        },
      },
    ]
    variants.forEach((props, i) => {
      const { container } = render(
        <VotingResultDialog open={true} onClose={jest.fn()} {...props} />
      )
      expect(container.firstChild).toMatchSnapshot('variant-' + i)
    })
  })

  it('snapshot: error boundary fallback when child throws', () => {
    const { container } = render(
      <ErrorBoundary fallback="EB-Fallback">
        <VotingResultDialog
          open={true}
          onClose={jest.fn()}
          result={{
            eliminatedPlayerName: 'Alice',
            wasImpostor: true,
            voteCounts: [],
          }}
        >
          <BrokenChild shouldThrow={true} />
        </VotingResultDialog>
      </ErrorBoundary>
    )
    expect(container.firstChild).toMatchSnapshot('error-boundary-fallback')
  })
})

// ========== 2. BEHAVIOR TESTS ==========
describe('VotingResultDialog — Behavior', () => {
  it('renders dialog when open=true', () => {
    render(
      <VotingResultDialog
        open={true}
        onClose={jest.fn()}
        result={{
          eliminatedPlayerName: 'Alice',
          wasImpostor: true,
          voteCounts: [],
        }}
      />
    )
    expect(screen.getByTestId('dialog')).toBeInTheDocument()
  })

  it('does not render dialog when open=false', () => {
    render(
      <VotingResultDialog
        open={false}
        onClose={jest.fn()}
        result={{
          eliminatedPlayerName: 'Alice',
          wasImpostor: true,
          voteCounts: [],
        }}
      />
    )
    expect(screen.queryByTestId('dialog')).not.toBeInTheDocument()
  })

  it('renders voting results title', () => {
    render(
      <VotingResultDialog
        open={true}
        onClose={jest.fn()}
        result={{
          eliminatedPlayerName: 'Alice',
          wasImpostor: true,
          voteCounts: [],
        }}
      />
    )
    expect(screen.getByText('[t]votingResults')).toBeInTheDocument()
  })

  it('renders VoteListItem for each vote count', () => {
    render(
      <VotingResultDialog
        open={true}
        onClose={jest.fn()}
        result={{
          eliminatedPlayerName: 'Alice',
          wasImpostor: true,
          voteCounts: [
            { playerId: 'p1', playerName: 'Alice', votes: 3 },
            { playerId: 'p2', playerName: 'Bob', votes: 2 },
            { playerId: 'p3', playerName: 'Charlie', votes: 1 },
          ],
        }}
      />
    )
    const items = screen.getAllByTestId('vote-list-item')
    expect(items.length).toBe(3)
    expect(items[0]).toHaveAttribute('data-player-name', 'Alice')
    expect(items[1]).toHaveAttribute('data-player-name', 'Bob')
    expect(items[2]).toHaveAttribute('data-player-name', 'Charlie')
  })

  it('sorts vote counts by votes (descending)', () => {
    render(
      <VotingResultDialog
        open={true}
        onClose={jest.fn()}
        result={{
          eliminatedPlayerName: 'Alice',
          wasImpostor: true,
          voteCounts: [
            { playerId: 'p1', playerName: 'Alice', votes: 1 },
            { playerId: 'p2', playerName: 'Bob', votes: 5 },
            { playerId: 'p3', playerName: 'Charlie', votes: 3 },
          ],
        }}
      />
    )
    const items = screen.getAllByTestId('vote-list-item')
    expect(items[0]).toHaveAttribute('data-votes', '5')
    expect(items[1]).toHaveAttribute('data-votes', '3')
    expect(items[2]).toHaveAttribute('data-votes', '1')
  })

  it('marks last VoteListItem with isLast=true', () => {
    render(
      <VotingResultDialog
        open={true}
        onClose={jest.fn()}
        result={{
          eliminatedPlayerName: 'Alice',
          wasImpostor: true,
          voteCounts: [
            { playerId: 'p1', playerName: 'Alice', votes: 3 },
            { playerId: 'p2', playerName: 'Bob', votes: 2 },
          ],
        }}
      />
    )
    const items = screen.getAllByTestId('vote-list-item')
    expect(items[0]).toHaveAttribute('data-is-last', 'false')
    expect(items[1]).toHaveAttribute('data-is-last', 'true')
  })

  it('shows CountdownDisplay when gameOver=true', () => {
    render(
      <VotingResultDialog
        open={true}
        onClose={jest.fn()}
        result={{
          eliminatedPlayerName: 'Alice',
          wasImpostor: true,
          gameOver: true,
          voteCounts: [],
        }}
      />
    )
    expect(screen.getByTestId('countdown-display')).toBeInTheDocument()
  })

  it('shows CountdownDisplay when eliminatedPlayerName is present', () => {
    render(
      <VotingResultDialog
        open={true}
        onClose={jest.fn()}
        result={{
          eliminatedPlayerName: 'Bob',
          wasImpostor: false,
          voteCounts: [],
        }}
      />
    )
    expect(screen.getByTestId('countdown-display')).toBeInTheDocument()
  })

  it('does not show CountdownDisplay when no elimination and no gameOver', () => {
    render(
      <VotingResultDialog
        open={true}
        onClose={jest.fn()}
        result={{
          eliminatedPlayerName: null,
          wasImpostor: false,
          voteCounts: [],
        }}
      />
    )
    expect(screen.queryByTestId('countdown-display')).not.toBeInTheDocument()
  })

  it('calls onClose when button is clicked', () => {
    const onClose = jest.fn()
    render(
      <VotingResultDialog
        open={true}
        onClose={onClose}
        result={{
          eliminatedPlayerName: 'Alice',
          wasImpostor: true,
          voteCounts: [],
        }}
      />
    )
    fireEvent.click(screen.getByTestId('button'))
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('button shows "backToHome" when gameOver=true', () => {
    render(
      <VotingResultDialog
        open={true}
        onClose={jest.fn()}
        result={{
          eliminatedPlayerName: 'Alice',
          wasImpostor: true,
          gameOver: true,
          voteCounts: [],
        }}
      />
    )
    expect(screen.getByText('[t]backToHome')).toBeInTheDocument()
  })

  it('button shows "continue" when gameOver=false', () => {
    render(
      <VotingResultDialog
        open={true}
        onClose={jest.fn()}
        result={{
          eliminatedPlayerName: 'Alice',
          wasImpostor: true,
          gameOver: false,
          voteCounts: [],
        }}
      />
    )
    expect(screen.getByText('[t]continue')).toBeInTheDocument()
  })

  it('dialog has closeOnBackdropClick=false', () => {
    render(
      <VotingResultDialog
        open={true}
        onClose={jest.fn()}
        result={{
          eliminatedPlayerName: 'Alice',
          wasImpostor: true,
          voteCounts: [],
        }}
      />
    )
    const dialog = screen.getByTestId('dialog')
    expect(dialog).toHaveAttribute('data-close-on-backdrop', 'false')
  })

  it('dialog has disableEscapeKeyDown=true', () => {
    render(
      <VotingResultDialog
        open={true}
        onClose={jest.fn()}
        result={{
          eliminatedPlayerName: 'Alice',
          wasImpostor: true,
          voteCounts: [],
        }}
      />
    )
    const dialog = screen.getByTestId('dialog')
    expect(dialog).toHaveAttribute('data-disable-escape', 'true')
  })
})

// ========== 3. EDGE CASES ==========
describe('VotingResultDialog — Edge cases', () => {
  it('renders with null result', () => {
    render(<VotingResultDialog open={true} onClose={jest.fn()} result={null} />)
    expect(screen.queryByTestId('dialog')).not.toBeInTheDocument()
  })

  it('renders with undefined result', () => {
    render(
      <VotingResultDialog open={true} onClose={jest.fn()} result={undefined} />
    )
    expect(screen.queryByTestId('dialog')).not.toBeInTheDocument()
  })

  it('renders with empty voteCounts array', () => {
    render(
      <VotingResultDialog
        open={true}
        onClose={jest.fn()}
        result={{
          eliminatedPlayerName: 'Alice',
          wasImpostor: true,
          voteCounts: [],
        }}
      />
    )
    expect(screen.queryAllByTestId('vote-list-item').length).toBe(0)
  })

  it('renders with undefined voteCounts', () => {
    render(
      <VotingResultDialog
        open={true}
        onClose={jest.fn()}
        result={{
          eliminatedPlayerName: 'Alice',
          wasImpostor: true,
        }}
      />
    )
    expect(screen.queryAllByTestId('vote-list-item').length).toBe(0)
  })

  it('renders with very long player name', () => {
    const longName = 'A'.repeat(100)
    render(
      <VotingResultDialog
        open={true}
        onClose={jest.fn()}
        result={{
          eliminatedPlayerName: longName,
          wasImpostor: true,
          voteCounts: [],
        }}
      />
    )
    expect(screen.getByTestId('countdown-display')).toHaveAttribute(
      'data-message',
      expect.stringContaining(longName)
    )
  })

  it('renders with special characters in player name', () => {
    render(
      <VotingResultDialog
        open={true}
        onClose={jest.fn()}
        result={{
          eliminatedPlayerName: '<script>alert("xss")</script>',
          wasImpostor: true,
          voteCounts: [],
        }}
      />
    )
    expect(screen.getByTestId('countdown-display')).toBeInTheDocument()
  })

  it('renders with unicode characters in player name', () => {
    render(
      <VotingResultDialog
        open={true}
        onClose={jest.fn()}
        result={{
          eliminatedPlayerName: '🎮 Player 一',
          wasImpostor: true,
          voteCounts: [],
        }}
      />
    )
    expect(screen.getByTestId('countdown-display')).toBeInTheDocument()
  })

  it('document.hidden === true does not break render', () => {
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
      <VotingResultDialog
        open={true}
        onClose={jest.fn()}
        result={{
          eliminatedPlayerName: 'HiddenDoc',
          wasImpostor: true,
          voteCounts: [],
        }}
      />
    )
    expect(screen.getByTestId('dialog')).toBeInTheDocument()
    if (originalHidden)
      Object.defineProperty(Document.prototype, 'hidden', originalHidden)
  })

  it('rapid prop changes remain stable', () => {
    const { rerender } = render(
      <VotingResultDialog
        open={true}
        onClose={jest.fn()}
        result={{
          eliminatedPlayerName: 'V1',
          wasImpostor: true,
          voteCounts: [],
        }}
      />
    )
    expect(screen.getByTestId('dialog')).toBeInTheDocument()

    rerender(
      <VotingResultDialog
        open={true}
        onClose={jest.fn()}
        result={{
          eliminatedPlayerName: 'V2',
          wasImpostor: false,
          voteCounts: [],
        }}
      />
    )
    expect(screen.getByTestId('dialog')).toBeInTheDocument()

    rerender(
      <VotingResultDialog
        open={false}
        onClose={jest.fn()}
        result={{
          eliminatedPlayerName: 'V3',
          wasImpostor: true,
          voteCounts: [],
        }}
      />
    )
    expect(screen.queryByTestId('dialog')).not.toBeInTheDocument()
  })

  it('timers - result updates via TimerResultHarness', () => {
    jest.useFakeTimers()
    const onTimeout = jest.fn()

    render(<TimerResultHarness delay={500} onTimeout={onTimeout} />)

    expect(screen.getByTestId('dialog')).toBeInTheDocument()

    act(() => {
      jest.advanceTimersByTime(499)
    })
    expect(onTimeout).not.toHaveBeenCalled()

    act(() => {
      jest.advanceTimersByTime(1)
    })
    expect(onTimeout).toHaveBeenCalledTimes(1)
  })
})

// ========== 4. GUARDS & CONDITIONAL RENDERING ==========
describe('VotingResultDialog — Guards & conditionals', () => {
  it('open prop controls dialog visibility', () => {
    const { rerender } = render(
      <VotingResultDialog
        open={true}
        onClose={jest.fn()}
        result={{
          eliminatedPlayerName: 'Alice',
          wasImpostor: true,
          voteCounts: [],
        }}
      />
    )
    expect(screen.getByTestId('dialog')).toBeInTheDocument()

    rerender(
      <VotingResultDialog
        open={false}
        onClose={jest.fn()}
        result={{
          eliminatedPlayerName: 'Alice',
          wasImpostor: true,
          voteCounts: [],
        }}
      />
    )
    expect(screen.queryByTestId('dialog')).not.toBeInTheDocument()
  })

  it('result=null prevents dialog render', () => {
    render(<VotingResultDialog open={true} onClose={jest.fn()} result={null} />)
    expect(screen.queryByTestId('dialog')).not.toBeInTheDocument()
  })

  it('shouldShowCountdown=true when gameOver=true', () => {
    render(
      <VotingResultDialog
        open={true}
        onClose={jest.fn()}
        result={{
          eliminatedPlayerName: null,
          gameOver: true,
          voteCounts: [],
        }}
      />
    )
    expect(screen.getByTestId('countdown-display')).toBeInTheDocument()
  })

  it('shouldShowCountdown=true when eliminatedPlayerName exists', () => {
    render(
      <VotingResultDialog
        open={true}
        onClose={jest.fn()}
        result={{
          eliminatedPlayerName: 'Alice',
          wasImpostor: true,
          voteCounts: [],
        }}
      />
    )
    expect(screen.getByTestId('countdown-display')).toBeInTheDocument()
  })

  it('shouldShowCountdown=false when no elimination and no gameOver', () => {
    render(
      <VotingResultDialog
        open={true}
        onClose={jest.fn()}
        result={{
          eliminatedPlayerName: null,
          gameOver: false,
          voteCounts: [],
        }}
      />
    )
    expect(screen.queryByTestId('countdown-display')).not.toBeInTheDocument()
  })

  it('getResultMessage returns tie message when no eliminatedPlayerName', () => {
    render(
      <VotingResultDialog
        open={true}
        onClose={jest.fn()}
        result={{
          eliminatedPlayerName: null,
          wasImpostor: false,
          gameOver: true,
          isTie: true,
          voteCounts: [],
        }}
      />
    )
    const countdown = screen.getByTestId('countdown-display')
    expect(countdown).toHaveAttribute('data-message', '[t]votingTie')
  })

  it('getResultMessage returns impostorEliminated when wasImpostor=true', () => {
    render(
      <VotingResultDialog
        open={true}
        onClose={jest.fn()}
        result={{
          eliminatedPlayerName: 'Alice',
          wasImpostor: true,
          voteCounts: [],
        }}
      />
    )
    const countdown = screen.getByTestId('countdown-display')
    expect(countdown).toHaveAttribute(
      'data-message',
      '[t]impostorEliminated:{"name":"Alice"}'
    )
  })

  it('getResultMessage returns crewMemberEliminated when wasImpostor=false', () => {
    render(
      <VotingResultDialog
        open={true}
        onClose={jest.fn()}
        result={{
          eliminatedPlayerName: 'Bob',
          wasImpostor: false,
          voteCounts: [],
        }}
      />
    )
    const countdown = screen.getByTestId('countdown-display')
    expect(countdown).toHaveAttribute(
      'data-message',
      '[t]crewMemberEliminated:{"name":"Bob"}'
    )
  })

  it('button text changes based on gameOver', () => {
    const { rerender } = render(
      <VotingResultDialog
        open={true}
        onClose={jest.fn()}
        result={{
          eliminatedPlayerName: 'Alice',
          wasImpostor: true,
          gameOver: false,
          voteCounts: [],
        }}
      />
    )
    expect(screen.getByText('[t]continue')).toBeInTheDocument()

    rerender(
      <VotingResultDialog
        open={true}
        onClose={jest.fn()}
        result={{
          eliminatedPlayerName: 'Alice',
          wasImpostor: true,
          gameOver: true,
          voteCounts: [],
        }}
      />
    )
    expect(screen.getByText('[t]backToHome')).toBeInTheDocument()
  })
})

// ========== 5. ADDITIONAL QUALITY CHECKS ==========
describe('VotingResultDialog — Quality checks', () => {
  it('multiple instances render independently', () => {
    render(
      <div>
        <VotingResultDialog
          open={true}
          onClose={jest.fn()}
          result={{
            eliminatedPlayerName: 'Alice',
            wasImpostor: true,
            voteCounts: [],
          }}
        />
        <VotingResultDialog
          open={true}
          onClose={jest.fn()}
          result={{
            eliminatedPlayerName: 'Bob',
            wasImpostor: false,
            voteCounts: [],
          }}
        />
      </div>
    )
    const dialogs = screen.getAllByTestId('dialog')
    expect(dialogs.length).toBe(2)
  })

  it('unmount does not throw', () => {
    const { unmount } = render(
      <VotingResultDialog
        open={true}
        onClose={jest.fn()}
        result={{
          eliminatedPlayerName: 'Alice',
          wasImpostor: true,
          voteCounts: [],
        }}
      />
    )
    expect(() => unmount()).not.toThrow()
  })

  it('re-mount after unmount works correctly', () => {
    const { unmount } = render(
      <VotingResultDialog
        open={true}
        onClose={jest.fn()}
        result={{
          eliminatedPlayerName: 'First',
          wasImpostor: true,
          voteCounts: [],
        }}
      />
    )
    unmount()
    render(
      <VotingResultDialog
        open={true}
        onClose={jest.fn()}
        result={{
          eliminatedPlayerName: 'Second',
          wasImpostor: false,
          voteCounts: [],
        }}
      />
    )
    expect(screen.getByTestId('dialog')).toBeInTheDocument()
  })

  it('countdown starts at 3 and counts down to 0', () => {
    jest.useFakeTimers()

    render(
      <VotingResultDialog
        open={true}
        onClose={jest.fn()}
        result={{
          eliminatedPlayerName: 'Alice',
          wasImpostor: true,
          voteCounts: [],
        }}
      />
    )

    // Initially at 3
    let countdown = screen.getByTestId('countdown-display')
    expect(countdown).toHaveAttribute('data-countdown', '3')

    // After 1 second -> 2
    act(() => {
      jest.advanceTimersByTime(1000)
    })
    countdown = screen.getByTestId('countdown-display')
    expect(countdown).toHaveAttribute('data-countdown', '2')

    // After 2 seconds total -> 1
    act(() => {
      jest.advanceTimersByTime(1000)
    })
    countdown = screen.getByTestId('countdown-display')
    expect(countdown).toHaveAttribute('data-countdown', '1')

    // After 3 seconds total -> 0
    act(() => {
      jest.advanceTimersByTime(1000)
    })
    countdown = screen.getByTestId('countdown-display')
    expect(countdown).toHaveAttribute('data-countdown', '0')

    // After 1 more second, message should appear
    act(() => {
      jest.advanceTimersByTime(1000)
    })
    expect(countdown).toHaveAttribute('data-show-message', 'true')

    jest.useRealTimers()
  })

  it('renders Box with correct min/max width styling', () => {
    render(
      <VotingResultDialog
        open={true}
        onClose={jest.fn()}
        result={{
          eliminatedPlayerName: 'Alice',
          wasImpostor: true,
          voteCounts: [],
        }}
      />
    )
    const boxes = screen.getAllByTestId('mui-box')
    const mainBox = boxes[0]
    const sx = JSON.parse(mainBox.getAttribute('data-sx'))
    expect(sx.minWidth).toBe(320)
    expect(sx.maxWidth).toBe(400)
  })

  it('title Typography has correct variant and styling', () => {
    render(
      <VotingResultDialog
        open={true}
        onClose={jest.fn()}
        result={{
          eliminatedPlayerName: 'Alice',
          wasImpostor: true,
          voteCounts: [],
        }}
      />
    )
    const title = screen.getByText('[t]votingResults')
    expect(title).toHaveAttribute('data-variant', 'h2')
    expect(title).toHaveAttribute('data-align', 'center')
    expect(title).toHaveAttribute('id', 'voting-result-title')
  })

  it('List has correct margin bottom', () => {
    render(
      <VotingResultDialog
        open={true}
        onClose={jest.fn()}
        result={{
          eliminatedPlayerName: 'Alice',
          wasImpostor: true,
          voteCounts: [{ playerId: 'p1', playerName: 'Alice', votes: 3 }],
        }}
      />
    )
    const list = screen.getByTestId('mui-list')
    const sx = JSON.parse(list.getAttribute('data-sx'))
    expect(sx.mb).toBe(2)
  })
})
