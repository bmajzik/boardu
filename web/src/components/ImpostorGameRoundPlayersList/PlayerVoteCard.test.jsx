import React, { useState, useEffect } from 'react'

import { render, screen, fireEvent, act } from '@testing-library/react'
import '@testing-library/jest-dom'

// ------- MUI mock -------
jest.mock('@mui/material', () => {
  const React = require('react')
  return {
    Badge: ({
      children,
      badgeContent,
      invisible,
      color,
      anchorOrigin,
      index,
    }) =>
      React.createElement(
        'div',
        {
          'data-testid': 'mui-badge',
          'data-badge-content': badgeContent,
          'data-invisible': String(invisible),
          'data-color': color,
          'data-anchor-vertical': anchorOrigin?.vertical,
          'data-anchor-horizontal': anchorOrigin?.horizontal,
          'data-index': index,
        },
        children
      ),
    Typography: ({ children, variant, sx, ...props }) =>
      React.createElement(
        'div',
        {
          'data-testid': 'mui-typography',
          'data-variant': variant,
          'data-sx': JSON.stringify(sx),
          ...props,
        },
        children
      ),
  }
})

// ------- Mock @mui/material/styles -------
jest.mock('@mui/material/styles', () => {
  const React = require('react')
  const mockTheme = {
    palette: {
      primary: { main: '#1976d2' },
      action: { selected: 'rgba(25, 118, 210, 0.08)' },
      card: { primary: '#fff' },
      border: { primary: '#000' },
    },
  }
  return {
    styled: (component) => (styles) => {
      // Return a component that applies the styled component logic
      return function StyledComponent(props) {
        const computedStyles =
          typeof styles === 'function'
            ? styles({ ...props, theme: mockTheme })
            : styles
        return React.createElement(component, {
          ...props,
          'data-styled': JSON.stringify(computedStyles),
        })
      }
    },
  }
})

// ------- Mock GameCard -------
jest.mock('src/components/GameCard/GameCard', () => {
  const React = require('react')
  return {
    __esModule: true,
    default: function MockGameCard({
      children,
      onClick,
      compact,
      role,
      tabIndex,
      ...props
    }) {
      return React.createElement(
        'div',
        {
          'data-testid': 'game-card',
          'data-compact': String(compact),
          role,
          tabIndex,
          onClick,
          ...props,
        },
        children
      )
    },
  }
})

// ------- Component under test -------
import PlayerVoteCard from './PlayerVoteCard'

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

function TimerCardHarness({ delay, onTick }) {
  const [count, setCount] = useState(0)
  useEffect(() => {
    const id = setTimeout(() => {
      const next = count + 1
      setCount(next)
      if (onTick) onTick(next)
    }, delay)
    return () => clearTimeout(id)
  }, [count, delay, onTick])

  return (
    <PlayerVoteCard
      player={{ id: 'p1', name: `Player ${count}` }}
      isSelected={false}
      voteCount={count}
      hasSubmittedVote={false}
      onSelect={jest.fn()}
      index={0}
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
      s.includes('React will try to recreate') ||
      s.includes('React does not recognize the') // Suppress styled-components prop warnings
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
describe('PlayerVoteCard — Snapshots', () => {
  it('snapshot: happy path (not selected, no votes, not submitted)', () => {
    const { container } = render(
      <PlayerVoteCard
        player={{ id: 'p1', name: 'Alice' }}
        isSelected={false}
        voteCount={0}
        hasSubmittedVote={false}
        onSelect={jest.fn()}
        index={0}
      />
    )
    expect(container.firstChild).toMatchSnapshot('happy-path')
  })

  it('snapshot: selected state', () => {
    const { container } = render(
      <PlayerVoteCard
        player={{ id: 'p1', name: 'Bob' }}
        isSelected={true}
        voteCount={2}
        hasSubmittedVote={false}
        onSelect={jest.fn()}
        index={0}
      />
    )
    expect(container.firstChild).toMatchSnapshot('selected-state')
  })

  it('snapshot: has submitted vote (not selected)', () => {
    const { container } = render(
      <PlayerVoteCard
        player={{ id: 'p1', name: 'Charlie' }}
        isSelected={false}
        voteCount={1}
        hasSubmittedVote={true}
        onSelect={jest.fn()}
        index={0}
      />
    )
    expect(container.firstChild).toMatchSnapshot('submitted-not-selected')
  })

  it('snapshot: has submitted vote (selected)', () => {
    const { container } = render(
      <PlayerVoteCard
        player={{ id: 'p1', name: 'Dave' }}
        isSelected={true}
        voteCount={3}
        hasSubmittedVote={true}
        onSelect={jest.fn()}
        index={0}
      />
    )
    expect(container.firstChild).toMatchSnapshot('submitted-selected')
  })

  it('snapshot: with vote count', () => {
    const { container } = render(
      <PlayerVoteCard
        player={{ id: 'p1', name: 'Eve' }}
        isSelected={false}
        voteCount={5}
        hasSubmittedVote={false}
        onSelect={jest.fn()}
        index={0}
      />
    )
    expect(container.firstChild).toMatchSnapshot('with-vote-count')
  })

  it('snapshot: different index values', () => {
    const indices = [0, 1, 5, 10]
    indices.forEach((idx) => {
      const { container } = render(
        <PlayerVoteCard
          player={{ id: 'p1', name: 'Player' }}
          isSelected={false}
          voteCount={0}
          hasSubmittedVote={false}
          onSelect={jest.fn()}
          index={idx}
        />
      )
      expect(container.firstChild).toMatchSnapshot(`index-${idx}`)
    })
  })

  it('snapshot: error boundary fallback when child throws', () => {
    const { container } = render(
      <ErrorBoundary fallback="EB-Fallback">
        <PlayerVoteCard
          player={{ id: 'p1', name: <BrokenChild shouldThrow={true} /> }}
          isSelected={false}
          voteCount={0}
          hasSubmittedVote={false}
          onSelect={jest.fn()}
          index={0}
        />
      </ErrorBoundary>
    )
    expect(container.firstChild).toMatchSnapshot('error-boundary-fallback')
  })
})

// ========== 2. BEHAVIOR TESTS ==========
describe('PlayerVoteCard — Behavior', () => {
  it('renders player name', () => {
    render(
      <PlayerVoteCard
        player={{ id: 'p1', name: 'Test Player' }}
        isSelected={false}
        voteCount={0}
        hasSubmittedVote={false}
        onSelect={jest.fn()}
        index={0}
      />
    )
    expect(screen.getByText('Test Player')).toBeInTheDocument()
  })

  it('calls onSelect with player object when clicked', () => {
    const onSelect = jest.fn()
    const player = { id: 'p123', name: 'Alice' }

    render(
      <PlayerVoteCard
        player={player}
        isSelected={false}
        voteCount={0}
        hasSubmittedVote={false}
        onSelect={onSelect}
        index={0}
      />
    )

    const card = screen.getByTestId('game-card')
    fireEvent.click(card)

    expect(onSelect).toHaveBeenCalledTimes(1)
    expect(onSelect).toHaveBeenCalledWith(player)
  })

  it('shows badge content when voteCount > 0', () => {
    render(
      <PlayerVoteCard
        player={{ id: 'p1', name: 'Bob' }}
        isSelected={false}
        voteCount={3}
        hasSubmittedVote={false}
        onSelect={jest.fn()}
        index={0}
      />
    )

    const badge = screen.getByTestId('mui-badge')
    expect(badge).toHaveAttribute('data-badge-content', '3')
  })

  it('does not show badge content when voteCount is 0', () => {
    render(
      <PlayerVoteCard
        player={{ id: 'p1', name: 'Charlie' }}
        isSelected={false}
        voteCount={0}
        hasSubmittedVote={false}
        onSelect={jest.fn()}
        index={0}
      />
    )

    const badge = screen.getByTestId('mui-badge')
    // When badgeContent is null, the attribute is not set
    expect(badge).not.toHaveAttribute('data-badge-content')
  })

  it('badge color is primary when voteCount > 0', () => {
    render(
      <PlayerVoteCard
        player={{ id: 'p1', name: 'Dave' }}
        isSelected={false}
        voteCount={2}
        hasSubmittedVote={false}
        onSelect={jest.fn()}
        index={0}
      />
    )

    const badge = screen.getByTestId('mui-badge')
    expect(badge).toHaveAttribute('data-color', 'primary')
  })

  it('badge color is default when voteCount is 0', () => {
    render(
      <PlayerVoteCard
        player={{ id: 'p1', name: 'Eve' }}
        isSelected={false}
        voteCount={0}
        hasSubmittedVote={false}
        onSelect={jest.fn()}
        index={0}
      />
    )

    const badge = screen.getByTestId('mui-badge')
    expect(badge).toHaveAttribute('data-color', 'default')
  })

  it('badge is always invisible (custom positioning)', () => {
    render(
      <PlayerVoteCard
        player={{ id: 'p1', name: 'Frank' }}
        isSelected={false}
        voteCount={5}
        hasSubmittedVote={false}
        onSelect={jest.fn()}
        index={0}
      />
    )

    const badge = screen.getByTestId('mui-badge')
    expect(badge).toHaveAttribute('data-invisible', 'true')
  })

  it('badge anchor origin is middle/right', () => {
    render(
      <PlayerVoteCard
        player={{ id: 'p1', name: 'Grace' }}
        isSelected={false}
        voteCount={1}
        hasSubmittedVote={false}
        onSelect={jest.fn()}
        index={0}
      />
    )

    const badge = screen.getByTestId('mui-badge')
    expect(badge).toHaveAttribute('data-anchor-vertical', 'middle')
    expect(badge).toHaveAttribute('data-anchor-horizontal', 'right')
  })

  it('GameCard has compact prop', () => {
    render(
      <PlayerVoteCard
        player={{ id: 'p1', name: 'Hank' }}
        isSelected={false}
        voteCount={0}
        hasSubmittedVote={false}
        onSelect={jest.fn()}
        index={0}
      />
    )

    const card = screen.getByTestId('game-card')
    expect(card).toHaveAttribute('data-compact', 'true')
  })

  it('GameCard has role="button"', () => {
    render(
      <PlayerVoteCard
        player={{ id: 'p1', name: 'Ivy' }}
        isSelected={false}
        voteCount={0}
        hasSubmittedVote={false}
        onSelect={jest.fn()}
        index={0}
      />
    )

    const card = screen.getByTestId('game-card')
    expect(card).toHaveAttribute('role', 'button')
  })

  it('GameCard has tabIndex={0}', () => {
    render(
      <PlayerVoteCard
        player={{ id: 'p1', name: 'Jack' }}
        isSelected={false}
        voteCount={0}
        hasSubmittedVote={false}
        onSelect={jest.fn()}
        index={0}
      />
    )

    const card = screen.getByTestId('game-card')
    expect(card).toHaveAttribute('tabIndex', '0')
  })

  it('timers: updates player name via TimerCardHarness', () => {
    jest.useFakeTimers()
    const onTick = jest.fn()

    render(<TimerCardHarness delay={300} onTick={onTick} />)

    expect(screen.getByText('Player 0')).toBeInTheDocument()

    act(() => {
      jest.advanceTimersByTime(299)
    })
    expect(onTick).not.toHaveBeenCalled()

    act(() => {
      jest.advanceTimersByTime(1)
    })
    expect(onTick).toHaveBeenCalledWith(1)
    expect(screen.getByText('Player 1')).toBeInTheDocument()
  })
})

// ========== 3. EDGE CASES ==========
describe('PlayerVoteCard — Edge cases', () => {
  it('renders with empty player name', () => {
    render(
      <PlayerVoteCard
        player={{ id: 'p1', name: '' }}
        isSelected={false}
        voteCount={0}
        hasSubmittedVote={false}
        onSelect={jest.fn()}
        index={0}
      />
    )
    expect(screen.getByTestId('mui-typography')).toBeInTheDocument()
  })

  it('renders with very long player name', () => {
    const longName = 'A'.repeat(200)
    render(
      <PlayerVoteCard
        player={{ id: 'p1', name: longName }}
        isSelected={false}
        voteCount={0}
        hasSubmittedVote={false}
        onSelect={jest.fn()}
        index={0}
      />
    )
    expect(screen.getByText(longName)).toBeInTheDocument()
  })

  it('renders with special characters in name', () => {
    const specialName = '<script>alert("xss")</script>'
    render(
      <PlayerVoteCard
        player={{ id: 'p1', name: specialName }}
        isSelected={false}
        voteCount={0}
        hasSubmittedVote={false}
        onSelect={jest.fn()}
        index={0}
      />
    )
    expect(screen.getByText(specialName)).toBeInTheDocument()
  })

  it('renders with unicode characters in name', () => {
    const unicodeName = '🎮 Player 一'
    render(
      <PlayerVoteCard
        player={{ id: 'p1', name: unicodeName }}
        isSelected={false}
        voteCount={0}
        hasSubmittedVote={false}
        onSelect={jest.fn()}
        index={0}
      />
    )
    expect(screen.getByText(unicodeName)).toBeInTheDocument()
  })

  it('renders with very large voteCount', () => {
    render(
      <PlayerVoteCard
        player={{ id: 'p1', name: 'Popular' }}
        isSelected={false}
        voteCount={999999}
        hasSubmittedVote={false}
        onSelect={jest.fn()}
        index={0}
      />
    )
    const badge = screen.getByTestId('mui-badge')
    expect(badge).toHaveAttribute('data-badge-content', '999999')
  })

  it('renders with negative voteCount (should not show badge)', () => {
    render(
      <PlayerVoteCard
        player={{ id: 'p1', name: 'Negative' }}
        isSelected={false}
        voteCount={-5}
        hasSubmittedVote={false}
        onSelect={jest.fn()}
        index={0}
      />
    )
    const badge = screen.getByTestId('mui-badge')
    // When badgeContent is null (from negative voteCount), the attribute is not set
    expect(badge).not.toHaveAttribute('data-badge-content')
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
      <PlayerVoteCard
        player={{ id: 'p1', name: 'HiddenDoc' }}
        isSelected={false}
        voteCount={0}
        hasSubmittedVote={false}
        onSelect={jest.fn()}
        index={0}
      />
    )

    expect(screen.getByText('HiddenDoc')).toBeInTheDocument()

    if (originalHidden)
      Object.defineProperty(Document.prototype, 'hidden', originalHidden)
  })

  it('rapid prop changes remain stable', () => {
    const { rerender } = render(
      <PlayerVoteCard
        player={{ id: 'p1', name: 'V1' }}
        isSelected={false}
        voteCount={1}
        hasSubmittedVote={false}
        onSelect={jest.fn()}
        index={0}
      />
    )
    expect(screen.getByText('V1')).toBeInTheDocument()

    rerender(
      <PlayerVoteCard
        player={{ id: 'p2', name: 'V2' }}
        isSelected={true}
        voteCount={2}
        hasSubmittedVote={false}
        onSelect={jest.fn()}
        index={1}
      />
    )
    expect(screen.getByText('V2')).toBeInTheDocument()

    rerender(
      <PlayerVoteCard
        player={{ id: 'p3', name: 'V3' }}
        isSelected={false}
        voteCount={3}
        hasSubmittedVote={true}
        onSelect={jest.fn()}
        index={2}
      />
    )
    expect(screen.getByText('V3')).toBeInTheDocument()
  })
})

// ========== 4. GUARDS & CONDITIONAL RENDERING ==========
describe('PlayerVoteCard — Guards & conditionals', () => {
  it('isClickable is true when hasSubmittedVote is false', () => {
    const onSelect = jest.fn()
    render(
      <PlayerVoteCard
        player={{ id: 'p1', name: 'Clickable' }}
        isSelected={false}
        voteCount={0}
        hasSubmittedVote={false}
        onSelect={onSelect}
        index={0}
      />
    )

    const card = screen.getByTestId('game-card')
    fireEvent.click(card)
    expect(onSelect).toHaveBeenCalledTimes(1)
  })

  it('isClickable is false when hasSubmittedVote is true (but still calls onSelect)', () => {
    const onSelect = jest.fn()
    render(
      <PlayerVoteCard
        player={{ id: 'p1', name: 'NotClickable' }}
        isSelected={false}
        voteCount={0}
        hasSubmittedVote={true}
        onSelect={onSelect}
        index={0}
      />
    )

    // Note: The component still calls onSelect when clicked,
    // but the cursor and opacity change to indicate it's not clickable
    const card = screen.getByTestId('game-card')
    fireEvent.click(card)
    expect(onSelect).toHaveBeenCalledTimes(1)
  })

  it('badge shows null when voteCount is 0', () => {
    render(
      <PlayerVoteCard
        player={{ id: 'p1', name: 'Zero' }}
        isSelected={false}
        voteCount={0}
        hasSubmittedVote={false}
        onSelect={jest.fn()}
        index={0}
      />
    )
    const badge = screen.getByTestId('mui-badge')
    // When badgeContent is null, the attribute is not set
    expect(badge).not.toHaveAttribute('data-badge-content')
  })

  it('badge shows content when voteCount > 0', () => {
    render(
      <PlayerVoteCard
        player={{ id: 'p1', name: 'Positive' }}
        isSelected={false}
        voteCount={1}
        hasSubmittedVote={false}
        onSelect={jest.fn()}
        index={0}
      />
    )
    const badge = screen.getByTestId('mui-badge')
    expect(badge).toHaveAttribute('data-badge-content', '1')
  })

  it('Typography has word-break styling', () => {
    render(
      <PlayerVoteCard
        player={{ id: 'p1', name: 'LongNameWithoutSpaces' }}
        isSelected={false}
        voteCount={0}
        hasSubmittedVote={false}
        onSelect={jest.fn()}
        index={0}
      />
    )
    const typo = screen.getByTestId('mui-typography')
    const sx = JSON.parse(typo.getAttribute('data-sx'))
    expect(sx.wordBreak).toBe('break-word')
  })

  it('Typography has correct margins and padding', () => {
    render(
      <PlayerVoteCard
        player={{ id: 'p1', name: 'Margins' }}
        isSelected={false}
        voteCount={0}
        hasSubmittedVote={false}
        onSelect={jest.fn()}
        index={0}
      />
    )
    const typo = screen.getByTestId('mui-typography')
    const sx = JSON.parse(typo.getAttribute('data-sx'))
    expect(sx.ml).toBe('27px')
    expect(sx.mr).toBe('27px')
    expect(sx.pr).toBe('12px')
  })
})

// ========== 5. ADDITIONAL QUALITY CHECKS ==========
describe('PlayerVoteCard — Quality checks', () => {
  it('multiple instances render independently', () => {
    render(
      <div>
        <PlayerVoteCard
          player={{ id: 'p1', name: 'A' }}
          isSelected={false}
          voteCount={1}
          hasSubmittedVote={false}
          onSelect={jest.fn()}
          index={0}
        />
        <PlayerVoteCard
          player={{ id: 'p2', name: 'B' }}
          isSelected={true}
          voteCount={2}
          hasSubmittedVote={false}
          onSelect={jest.fn()}
          index={1}
        />
      </div>
    )
    expect(screen.getByText('A')).toBeInTheDocument()
    expect(screen.getByText('B')).toBeInTheDocument()
  })

  it('unmount does not throw', () => {
    const { unmount } = render(
      <PlayerVoteCard
        player={{ id: 'p1', name: 'Unmount' }}
        isSelected={false}
        voteCount={0}
        hasSubmittedVote={false}
        onSelect={jest.fn()}
        index={0}
      />
    )
    expect(() => unmount()).not.toThrow()
  })

  it('re-mount after unmount works correctly', () => {
    const { unmount } = render(
      <PlayerVoteCard
        player={{ id: 'p1', name: 'First' }}
        isSelected={false}
        voteCount={0}
        hasSubmittedVote={false}
        onSelect={jest.fn()}
        index={0}
      />
    )
    unmount()
    render(
      <PlayerVoteCard
        player={{ id: 'p2', name: 'Second' }}
        isSelected={false}
        voteCount={0}
        hasSubmittedVote={false}
        onSelect={jest.fn()}
        index={0}
      />
    )
    expect(screen.getByText('Second')).toBeInTheDocument()
    expect(screen.queryByText('First')).not.toBeInTheDocument()
  })

  it('clicking multiple times calls onSelect multiple times', () => {
    const onSelect = jest.fn()
    render(
      <PlayerVoteCard
        player={{ id: 'p1', name: 'MultiClick' }}
        isSelected={false}
        voteCount={0}
        hasSubmittedVote={false}
        onSelect={onSelect}
        index={0}
      />
    )

    const card = screen.getByTestId('game-card')
    fireEvent.click(card)
    fireEvent.click(card)
    fireEvent.click(card)

    expect(onSelect).toHaveBeenCalledTimes(3)
  })

  it('index prop is passed to badge for animation delay', () => {
    const testIndex = 5
    render(
      <PlayerVoteCard
        player={{ id: 'p1', name: 'Animated' }}
        isSelected={false}
        voteCount={0}
        hasSubmittedVote={false}
        onSelect={jest.fn()}
        index={testIndex}
      />
    )

    const badge = screen.getByTestId('mui-badge')
    expect(badge).toHaveAttribute('data-index', String(testIndex))
  })
})
