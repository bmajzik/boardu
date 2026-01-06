import React from 'react'

import { render, screen } from '@testing-library/react'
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
    ListItem: ({ children, ...props }) =>
      React.createElement(
        'li',
        {
          'data-testid': 'mui-list-item',
          ...props,
        },
        children
      ),
    ListItemText: ({ primary, secondary, ...props }) =>
      React.createElement(
        'div',
        {
          'data-testid': 'mui-list-item-text',
          ...props,
        },
        primary,
        secondary
      ),
    Divider: ({ ...props }) =>
      React.createElement('hr', {
        'data-testid': 'mui-divider',
        ...props,
      }),
    Chip: ({ label, size, color, sx, ...props }) =>
      React.createElement(
        'span',
        {
          'data-testid': 'mui-chip',
          'data-label': label,
          'data-size': size,
          'data-color': color,
          'data-sx': JSON.stringify(sx),
          ...props,
        },
        label
      ),
  }
})

// ------- Component under test -------
import VoteListItem from './VoteListItem'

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
})

// ========== 1. SNAPSHOT TESTS ==========
describe('VoteListItem — Snapshots', () => {
  it('snapshot: happy path (not last item)', () => {
    const { container } = render(
      <VoteListItem
        voteCount={{ playerId: 'p1', playerName: 'Alice', votes: 3 }}
        isLast={false}
      />
    )
    expect(container.firstChild).toMatchSnapshot('happy-not-last')
  })

  it('snapshot: last item (no divider)', () => {
    const { container } = render(
      <VoteListItem
        voteCount={{ playerId: 'p2', playerName: 'Bob', votes: 5 }}
        isLast={true}
      />
    )
    expect(container.firstChild).toMatchSnapshot('last-item')
  })

  it('snapshot: zero votes', () => {
    const { container } = render(
      <VoteListItem
        voteCount={{ playerId: 'p3', playerName: 'Charlie', votes: 0 }}
        isLast={false}
      />
    )
    expect(container.firstChild).toMatchSnapshot('zero-votes')
  })

  it('snapshot: large vote count', () => {
    const { container } = render(
      <VoteListItem
        voteCount={{ playerId: 'p4', playerName: 'Dave', votes: 99 }}
        isLast={false}
      />
    )
    expect(container.firstChild).toMatchSnapshot('large-vote-count')
  })

  it('snapshot: prop matrix variants', () => {
    const variants = [
      {
        voteCount: { playerId: 'p1', playerName: 'A', votes: 1 },
        isLast: false,
      },
      {
        voteCount: { playerId: 'p2', playerName: 'B', votes: 2 },
        isLast: true,
      },
      {
        voteCount: { playerId: 'p3', playerName: 'Very Long Name', votes: 10 },
        isLast: false,
      },
      {
        voteCount: { playerId: 'p4', playerName: 'X', votes: 0 },
        isLast: true,
      },
    ]
    variants.forEach((p, i) => {
      const { container } = render(<VoteListItem {...p} />)
      expect(container.firstChild).toMatchSnapshot('variant-' + i)
    })
  })

  it('snapshot: error boundary fallback when child throws', () => {
    const { container } = render(
      <ErrorBoundary fallback="EB-Fallback">
        <VoteListItem
          voteCount={{ playerId: 'p1', playerName: 'Alice', votes: 3 }}
          isLast={false}
        >
          <BrokenChild shouldThrow={true} />
        </VoteListItem>
      </ErrorBoundary>
    )
    expect(container.firstChild).toMatchSnapshot('error-boundary-fallback')
  })
})

// ========== 2. BEHAVIOR TESTS ==========
describe('VoteListItem — Behavior', () => {
  it('renders player name in Typography', () => {
    render(
      <VoteListItem
        voteCount={{ playerId: 'p1', playerName: 'Alice', votes: 3 }}
        isLast={false}
      />
    )
    expect(screen.getByText('Alice')).toBeInTheDocument()
  })

  it('renders vote count in Chip', () => {
    render(
      <VoteListItem
        voteCount={{ playerId: 'p1', playerName: 'Alice', votes: 3 }}
        isLast={false}
      />
    )
    const chip = screen.getByTestId('mui-chip')
    expect(chip).toHaveAttribute('data-label', '3')
  })

  it('shows Divider when isLast=false', () => {
    render(
      <VoteListItem
        voteCount={{ playerId: 'p1', playerName: 'Alice', votes: 3 }}
        isLast={false}
      />
    )
    expect(screen.getByTestId('mui-divider')).toBeInTheDocument()
  })

  it('hides Divider when isLast=true', () => {
    render(
      <VoteListItem
        voteCount={{ playerId: 'p1', playerName: 'Alice', votes: 3 }}
        isLast={true}
      />
    )
    expect(screen.queryByTestId('mui-divider')).not.toBeInTheDocument()
  })

  it('Chip has primary color and small size', () => {
    render(
      <VoteListItem
        voteCount={{ playerId: 'p1', playerName: 'Alice', votes: 7 }}
        isLast={false}
      />
    )
    const chip = screen.getByTestId('mui-chip')
    expect(chip).toHaveAttribute('data-color', 'primary')
    expect(chip).toHaveAttribute('data-size', 'small')
  })

  it('Box uses correct layout sx', () => {
    render(
      <VoteListItem
        voteCount={{ playerId: 'p1', playerName: 'Alice', votes: 3 }}
        isLast={false}
      />
    )
    const box = screen.getByTestId('mui-box')
    const sx = JSON.parse(box.getAttribute('data-sx'))
    expect(sx.display).toBe('flex')
    expect(sx.justifyContent).toBe('space-between')
    expect(sx.alignItems).toBe('center')
    expect(sx.wordBreak).toBe('break-word')
  })

  it('Typography uses variant body1', () => {
    render(
      <VoteListItem
        voteCount={{ playerId: 'p1', playerName: 'Alice', votes: 3 }}
        isLast={false}
      />
    )
    const typography = screen.getByTestId('mui-typography')
    expect(typography).toHaveAttribute('data-variant', 'body1')
  })
})

// ========== 3. EDGE CASES ==========
describe('VoteListItem — Edge cases', () => {
  it('renders with zero votes', () => {
    render(
      <VoteListItem
        voteCount={{ playerId: 'p1', playerName: 'Alice', votes: 0 }}
        isLast={false}
      />
    )
    const chip = screen.getByTestId('mui-chip')
    expect(chip).toHaveAttribute('data-label', '0')
  })

  it('renders with negative votes (edge case)', () => {
    render(
      <VoteListItem
        voteCount={{ playerId: 'p1', playerName: 'Alice', votes: -1 }}
        isLast={false}
      />
    )
    const chip = screen.getByTestId('mui-chip')
    expect(chip).toHaveAttribute('data-label', '-1')
  })

  it('renders with very long player name', () => {
    const longName = 'A'.repeat(100)
    render(
      <VoteListItem
        voteCount={{ playerId: 'p1', playerName: longName, votes: 3 }}
        isLast={false}
      />
    )
    expect(screen.getByText(longName)).toBeInTheDocument()
  })

  it('renders with empty player name', () => {
    render(
      <VoteListItem
        voteCount={{ playerId: 'p1', playerName: '', votes: 3 }}
        isLast={false}
      />
    )
    const typography = screen.getByTestId('mui-typography')
    expect(typography).toBeInTheDocument()
  })

  it('renders with special characters in player name', () => {
    render(
      <VoteListItem
        voteCount={{
          playerId: 'p1',
          playerName: '<script>alert("xss")</script>',
          votes: 3,
        }}
        isLast={false}
      />
    )
    expect(
      screen.getByText('<script>alert("xss")</script>')
    ).toBeInTheDocument()
  })

  it('renders with unicode characters in player name', () => {
    render(
      <VoteListItem
        voteCount={{ playerId: 'p1', playerName: '🎮 Player 一', votes: 3 }}
        isLast={false}
      />
    )
    expect(screen.getByText('🎮 Player 一')).toBeInTheDocument()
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
      <VoteListItem
        voteCount={{ playerId: 'p1', playerName: 'HiddenDoc', votes: 3 }}
        isLast={false}
      />
    )
    expect(screen.getByText('HiddenDoc')).toBeInTheDocument()
    if (originalHidden)
      Object.defineProperty(Document.prototype, 'hidden', originalHidden)
  })

  it('rapid prop changes remain stable', () => {
    const { rerender } = render(
      <VoteListItem
        voteCount={{ playerId: 'p1', playerName: 'V1', votes: 1 }}
        isLast={false}
      />
    )
    expect(screen.getByText('V1')).toBeInTheDocument()

    rerender(
      <VoteListItem
        voteCount={{ playerId: 'p2', playerName: 'V2', votes: 2 }}
        isLast={true}
      />
    )
    expect(screen.getByText('V2')).toBeInTheDocument()
    expect(screen.queryByText('V1')).not.toBeInTheDocument()

    rerender(
      <VoteListItem
        voteCount={{ playerId: 'p3', playerName: 'V3', votes: 3 }}
        isLast={false}
      />
    )
    expect(screen.getByText('V3')).toBeInTheDocument()
  })
})

// ========== 4. GUARDS & CONDITIONAL RENDERING ==========
describe('VoteListItem — Guards & conditionals', () => {
  it('isLast controls Divider visibility', () => {
    const { rerender } = render(
      <VoteListItem
        voteCount={{ playerId: 'p1', playerName: 'Alice', votes: 3 }}
        isLast={false}
      />
    )
    expect(screen.getByTestId('mui-divider')).toBeInTheDocument()

    rerender(
      <VoteListItem
        voteCount={{ playerId: 'p1', playerName: 'Alice', votes: 3 }}
        isLast={true}
      />
    )
    expect(screen.queryByTestId('mui-divider')).not.toBeInTheDocument()
  })

  it('Chip ml:2 sx is applied', () => {
    render(
      <VoteListItem
        voteCount={{ playerId: 'p1', playerName: 'Alice', votes: 3 }}
        isLast={false}
      />
    )
    const chip = screen.getByTestId('mui-chip')
    const sx = JSON.parse(chip.getAttribute('data-sx'))
    expect(sx.ml).toBe(2)
  })

  it('voteCount updates correctly on rerender', () => {
    const { rerender } = render(
      <VoteListItem
        voteCount={{ playerId: 'p1', playerName: 'Alice', votes: 3 }}
        isLast={false}
      />
    )
    let chip = screen.getByTestId('mui-chip')
    expect(chip).toHaveAttribute('data-label', '3')

    rerender(
      <VoteListItem
        voteCount={{ playerId: 'p1', playerName: 'Alice', votes: 7 }}
        isLast={false}
      />
    )
    chip = screen.getByTestId('mui-chip')
    expect(chip).toHaveAttribute('data-label', '7')
  })
})

// ========== 5. ADDITIONAL QUALITY CHECKS ==========
describe('VoteListItem — Quality checks', () => {
  it('multiple instances render independently', () => {
    render(
      <div>
        <VoteListItem
          voteCount={{ playerId: 'p1', playerName: 'Alice', votes: 3 }}
          isLast={false}
        />
        <VoteListItem
          voteCount={{ playerId: 'p2', playerName: 'Bob', votes: 5 }}
          isLast={true}
        />
      </div>
    )
    expect(screen.getByText('Alice')).toBeInTheDocument()
    expect(screen.getByText('Bob')).toBeInTheDocument()
  })

  it('unmount does not throw', () => {
    const { unmount } = render(
      <VoteListItem
        voteCount={{ playerId: 'p1', playerName: 'Alice', votes: 3 }}
        isLast={false}
      />
    )
    expect(() => unmount()).not.toThrow()
  })

  it('re-mount after unmount works correctly', () => {
    const { unmount } = render(
      <VoteListItem
        voteCount={{ playerId: 'p1', playerName: 'First', votes: 1 }}
        isLast={false}
      />
    )
    unmount()
    render(
      <VoteListItem
        voteCount={{ playerId: 'p2', playerName: 'Second', votes: 2 }}
        isLast={false}
      />
    )
    expect(screen.getByText('Second')).toBeInTheDocument()
    expect(screen.queryByText('First')).not.toBeInTheDocument()
  })

  it('renders ListItem with correct structure', () => {
    render(
      <VoteListItem
        voteCount={{ playerId: 'p1', playerName: 'Alice', votes: 3 }}
        isLast={false}
      />
    )
    const listItem = screen.getByTestId('mui-list-item')
    expect(listItem).toBeInTheDocument()
    const listItemText = screen.getByTestId('mui-list-item-text')
    expect(listItemText).toBeInTheDocument()
  })
})
