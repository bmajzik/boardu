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
    Typography: ({ children, variant, sx, align, ...props }) =>
      React.createElement(
        'div',
        {
          'data-testid': 'mui-typography',
          'data-variant': variant,
          'data-align': align,
          'data-sx': JSON.stringify(sx),
          ...props,
        },
        children
      ),
    Chip: ({ icon, label, color, sx }) =>
      React.createElement(
        'div',
        {
          'data-testid': 'mui-chip',
          'data-color': color,
          'data-sx': JSON.stringify(sx),
        },
        icon,
        React.createElement('span', null, label)
      ),
    CircularProgress: ({ size }) =>
      React.createElement('div', {
        'data-testid': 'circular-progress',
        'data-size': size,
      }),
  }
})

// ------- Mock @mui/icons-material/CheckCircle -------
jest.mock('@mui/icons-material/CheckCircle', () => {
  const React = require('react')
  return {
    __esModule: true,
    default: function CheckCircleIconMock() {
      return React.createElement('span', { 'data-testid': 'check-circle-icon' }, '✓')
    },
  }
})

// ------- Mock react-i18next -------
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

// ------- Mock Button -------
jest.mock('src/ui/Button/Button', () => {
  const React = require('react')
  return {
    __esModule: true,
    default: function MockButton({ children, onClick, disabled, ...props }) {
      return React.createElement(
        'button',
        {
          'data-testid': 'ui-button',
          onClick,
          disabled,
          ...props,
        },
        children
      )
    },
  }
})

// ------- Components under test -------
import { VotingHeader, VotingButton } from './VotingControls'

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

function TimerVotingButtonHarness({ delay, onTick }) {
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
    <VotingButton
      hasSubmittedVote={count % 2 !== 0}
      votingLoading={false}
      selectedPlayerId="p1"
      currentRoundId="r1"
      onVoteSubmit={jest.fn()}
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

// ========================================
// VOTING HEADER COMPONENT TESTS
// ========================================

describe('VotingHeader — Snapshots', () => {
  it('snapshot: not submitted vote', () => {
    const { container } = render(<VotingHeader title="Voting" hasSubmittedVote={false} />)
    expect(container.firstChild).toMatchSnapshot('not-submitted')
  })

  it('snapshot: submitted vote', () => {
    const { container } = render(<VotingHeader title="Voting" hasSubmittedVote={true} />)
    expect(container.firstChild).toMatchSnapshot('submitted')
  })

  it('snapshot: custom title', () => {
    const { container } = render(<VotingHeader title="Custom Title" hasSubmittedVote={false} />)
    expect(container.firstChild).toMatchSnapshot('custom-title')
  })

  it('snapshot: error boundary fallback', () => {
    const { container } = render(
      <ErrorBoundary fallback="EB-Fallback">
        <VotingHeader title={<BrokenChild shouldThrow={true} />} hasSubmittedVote={false} />
      </ErrorBoundary>
    )
    expect(container.firstChild).toMatchSnapshot('error-boundary-fallback')
  })
})

describe('VotingHeader — Behavior', () => {
  it('renders title text', () => {
    render(<VotingHeader title="My Voting Screen" hasSubmittedVote={false} />)
    expect(screen.getByText('My Voting Screen')).toBeInTheDocument()
  })

  it('shows instruction text when not submitted', () => {
    render(<VotingHeader title="Voting" hasSubmittedVote={false} />)
    expect(screen.getByText('[t]selectPlayerToVote')).toBeInTheDocument()
  })

  it('shows success chip when submitted', () => {
    render(<VotingHeader title="Voting" hasSubmittedVote={true} />)
    expect(screen.getByTestId('mui-chip')).toBeInTheDocument()
    expect(screen.getByText('[t]voteSubmitted')).toBeInTheDocument()
  })

  it('chip has success color when submitted', () => {
    render(<VotingHeader title="Voting" hasSubmittedVote={true} />)
    const chip = screen.getByTestId('mui-chip')
    expect(chip).toHaveAttribute('data-color', 'success')
  })

  it('chip has check circle icon when submitted', () => {
    render(<VotingHeader title="Voting" hasSubmittedVote={true} />)
    expect(screen.getByTestId('check-circle-icon')).toBeInTheDocument()
  })

  it('does not show chip when not submitted', () => {
    render(<VotingHeader title="Voting" hasSubmittedVote={false} />)
    expect(screen.queryByTestId('mui-chip')).not.toBeInTheDocument()
  })

  it('does not show instruction when submitted', () => {
    render(<VotingHeader title="Voting" hasSubmittedVote={true} />)
    expect(screen.queryByText('[t]selectPlayerToVote')).not.toBeInTheDocument()
  })

  it('title has h1 variant', () => {
    render(<VotingHeader title="Title" hasSubmittedVote={false} />)
    const titles = screen.getAllByTestId('mui-typography')
    const h1 = titles.find((t) => t.getAttribute('data-variant') === 'h1')
    expect(h1).toBeInTheDocument()
    expect(h1).toHaveTextContent('Title')
  })

  it('instruction has h4 variant', () => {
    render(<VotingHeader title="Voting" hasSubmittedVote={false} />)
    const typographies = screen.getAllByTestId('mui-typography')
    const h4 = typographies.find((t) => t.getAttribute('data-variant') === 'h4')
    expect(h4).toBeInTheDocument()
    expect(h4).toHaveTextContent('[t]selectPlayerToVote')
  })

  it('title has center alignment', () => {
    render(<VotingHeader title="Center" hasSubmittedVote={false} />)
    const typographies = screen.getAllByTestId('mui-typography')
    const title = typographies.find((t) => t.getAttribute('data-variant') === 'h1')
    expect(title).toHaveAttribute('data-align', 'center')
  })
})

describe('VotingHeader — Edge cases', () => {
  it('renders with empty title', () => {
    render(<VotingHeader title="" hasSubmittedVote={false} />)
    expect(screen.getAllByTestId('mui-typography')).toHaveLength(2)
  })

  it('renders with very long title', () => {
    const longTitle = 'A'.repeat(500)
    render(<VotingHeader title={longTitle} hasSubmittedVote={false} />)
    expect(screen.getByText(longTitle)).toBeInTheDocument()
  })

  it('renders with special characters in title', () => {
    const specialTitle = '<script>alert("xss")</script>'
    render(<VotingHeader title={specialTitle} hasSubmittedVote={false} />)
    expect(screen.getByText(specialTitle)).toBeInTheDocument()
  })

  it('rapid prop changes remain stable', () => {
    const { rerender } = render(<VotingHeader title="T1" hasSubmittedVote={false} />)
    expect(screen.getByText('[t]selectPlayerToVote')).toBeInTheDocument()

    rerender(<VotingHeader title="T2" hasSubmittedVote={true} />)
    expect(screen.getByText('[t]voteSubmitted')).toBeInTheDocument()

    rerender(<VotingHeader title="T3" hasSubmittedVote={false} />)
    expect(screen.getByText('[t]selectPlayerToVote')).toBeInTheDocument()
  })
})

describe('VotingHeader — Quality checks', () => {
  it('unmount does not throw', () => {
    const { unmount } = render(<VotingHeader title="Test" hasSubmittedVote={false} />)
    expect(() => unmount()).not.toThrow()
  })

  it('multiple instances render independently', () => {
    render(
      <div>
        <VotingHeader title="Header 1" hasSubmittedVote={false} />
        <VotingHeader title="Header 2" hasSubmittedVote={true} />
      </div>
    )
    expect(screen.getByText('Header 1')).toBeInTheDocument()
    expect(screen.getByText('Header 2')).toBeInTheDocument()
  })
})

// ========================================
// VOTING BUTTON COMPONENT TESTS
// ========================================

describe('VotingButton — Snapshots', () => {
  it('snapshot: not submitted, button enabled', () => {
    const { container } = render(
      <VotingButton
        hasSubmittedVote={false}
        votingLoading={false}
        selectedPlayerId="p1"
        currentRoundId="r1"
        onVoteSubmit={jest.fn()}
      />
    )
    expect(container.firstChild).toMatchSnapshot('button-enabled')
  })

  it('snapshot: not submitted, loading', () => {
    const { container } = render(
      <VotingButton
        hasSubmittedVote={false}
        votingLoading={true}
        selectedPlayerId="p1"
        currentRoundId="r1"
        onVoteSubmit={jest.fn()}
      />
    )
    expect(container.firstChild).toMatchSnapshot('loading')
  })

  it('snapshot: submitted, waiting text', () => {
    const { container } = render(
      <VotingButton
        hasSubmittedVote={true}
        votingLoading={false}
        selectedPlayerId="p1"
        currentRoundId="r1"
        onVoteSubmit={jest.fn()}
      />
    )
    expect(container.firstChild).toMatchSnapshot('waiting')
  })

  it('snapshot: button disabled (no selection)', () => {
    const { container } = render(
      <VotingButton
        hasSubmittedVote={false}
        votingLoading={false}
        selectedPlayerId={null}
        currentRoundId="r1"
        onVoteSubmit={jest.fn()}
      />
    )
    expect(container.firstChild).toMatchSnapshot('disabled-no-selection')
  })

  it('snapshot: error boundary fallback', () => {
    const { container } = render(
      <ErrorBoundary fallback="EB-Fallback">
        <VotingButton
          hasSubmittedVote={false}
          votingLoading={false}
          selectedPlayerId="p1"
          currentRoundId="r1"
          onVoteSubmit={() => {
            throw new Error('Boom')
          }}
        />
      </ErrorBoundary>
    )
    expect(container.firstChild).toMatchSnapshot('error-boundary-fallback')
  })
})

describe('VotingButton — Behavior', () => {
  it('shows vote button when not submitted', () => {
    render(
      <VotingButton
        hasSubmittedVote={false}
        votingLoading={false}
        selectedPlayerId="p1"
        currentRoundId="r1"
        onVoteSubmit={jest.fn()}
      />
    )
    expect(screen.getByTestId('ui-button')).toBeInTheDocument()
  })

  it('shows waiting text when submitted', () => {
    render(
      <VotingButton
        hasSubmittedVote={true}
        votingLoading={false}
        selectedPlayerId="p1"
        currentRoundId="r1"
        onVoteSubmit={jest.fn()}
      />
    )
    expect(screen.getByText('[t]waitingForOthersToVote')).toBeInTheDocument()
  })

  it('does not show button when submitted', () => {
    render(
      <VotingButton
        hasSubmittedVote={true}
        votingLoading={false}
        selectedPlayerId="p1"
        currentRoundId="r1"
        onVoteSubmit={jest.fn()}
      />
    )
    expect(screen.queryByTestId('ui-button')).not.toBeInTheDocument()
  })

  it('button shows vote text when not loading', () => {
    render(
      <VotingButton
        hasSubmittedVote={false}
        votingLoading={false}
        selectedPlayerId="p1"
        currentRoundId="r1"
        onVoteSubmit={jest.fn()}
      />
    )
    expect(screen.getByText('[t]vote')).toBeInTheDocument()
  })

  it('button shows loading spinner when loading', () => {
    render(
      <VotingButton
        hasSubmittedVote={false}
        votingLoading={true}
        selectedPlayerId="p1"
        currentRoundId="r1"
        onVoteSubmit={jest.fn()}
      />
    )
    expect(screen.getByTestId('circular-progress')).toBeInTheDocument()
  })

  it('spinner has size 20', () => {
    render(
      <VotingButton
        hasSubmittedVote={false}
        votingLoading={true}
        selectedPlayerId="p1"
        currentRoundId="r1"
        onVoteSubmit={jest.fn()}
      />
    )
    const spinner = screen.getByTestId('circular-progress')
    expect(spinner).toHaveAttribute('data-size', '20')
  })

  it('calls onVoteSubmit when button clicked', () => {
    const onVoteSubmit = jest.fn()
    render(
      <VotingButton
        hasSubmittedVote={false}
        votingLoading={false}
        selectedPlayerId="p1"
        currentRoundId="r1"
        onVoteSubmit={onVoteSubmit}
      />
    )
    const button = screen.getByTestId('ui-button')
    fireEvent.click(button)
    expect(onVoteSubmit).toHaveBeenCalledTimes(1)
  })

  it('button is disabled when no selected player', () => {
    render(
      <VotingButton
        hasSubmittedVote={false}
        votingLoading={false}
        selectedPlayerId={null}
        currentRoundId="r1"
        onVoteSubmit={jest.fn()}
      />
    )
    const button = screen.getByTestId('ui-button')
    expect(button).toBeDisabled()
  })

  it('button is disabled when loading', () => {
    render(
      <VotingButton
        hasSubmittedVote={false}
        votingLoading={true}
        selectedPlayerId="p1"
        currentRoundId="r1"
        onVoteSubmit={jest.fn()}
      />
    )
    const button = screen.getByTestId('ui-button')
    expect(button).toBeDisabled()
  })

  it('button is disabled when no current round', () => {
    render(
      <VotingButton
        hasSubmittedVote={false}
        votingLoading={false}
        selectedPlayerId="p1"
        currentRoundId={null}
        onVoteSubmit={jest.fn()}
      />
    )
    const button = screen.getByTestId('ui-button')
    expect(button).toBeDisabled()
  })

  it('button is enabled when all conditions met', () => {
    render(
      <VotingButton
        hasSubmittedVote={false}
        votingLoading={false}
        selectedPlayerId="p1"
        currentRoundId="r1"
        onVoteSubmit={jest.fn()}
      />
    )
    const button = screen.getByTestId('ui-button')
    expect(button).not.toBeDisabled()
  })

  it('waiting text has body1 variant', () => {
    render(
      <VotingButton
        hasSubmittedVote={true}
        votingLoading={false}
        selectedPlayerId="p1"
        currentRoundId="r1"
        onVoteSubmit={jest.fn()}
      />
    )
    const typo = screen.getByTestId('mui-typography')
    expect(typo).toHaveAttribute('data-variant', 'body1')
  })

  it('timers: toggles between button and waiting text', () => {
    jest.useFakeTimers()
    const onTick = jest.fn()

    render(<TimerVotingButtonHarness delay={200} onTick={onTick} />)

    // Initially hasSubmittedVote is false (count = 0)
    expect(screen.getByTestId('ui-button')).toBeInTheDocument()

    act(() => {
      jest.advanceTimersByTime(200)
    })
    expect(onTick).toHaveBeenCalledWith(1)
    // count = 1, hasSubmittedVote = true (1 % 2 !== 0)
    expect(screen.getByText('[t]waitingForOthersToVote')).toBeInTheDocument()
  })
})

describe('VotingButton — Edge cases', () => {
  it('button disabled with empty selectedPlayerId', () => {
    render(
      <VotingButton
        hasSubmittedVote={false}
        votingLoading={false}
        selectedPlayerId=""
        currentRoundId="r1"
        onVoteSubmit={jest.fn()}
      />
    )
    const button = screen.getByTestId('ui-button')
    expect(button).toBeDisabled()
  })

  it('button disabled with empty currentRoundId', () => {
    render(
      <VotingButton
        hasSubmittedVote={false}
        votingLoading={false}
        selectedPlayerId="p1"
        currentRoundId=""
        onVoteSubmit={jest.fn()}
      />
    )
    const button = screen.getByTestId('ui-button')
    expect(button).toBeDisabled()
  })

  it('button disabled when all disabling conditions true', () => {
    render(
      <VotingButton
        hasSubmittedVote={false}
        votingLoading={true}
        selectedPlayerId={null}
        currentRoundId={null}
        onVoteSubmit={jest.fn()}
      />
    )
    const button = screen.getByTestId('ui-button')
    expect(button).toBeDisabled()
  })

  it('rapid prop changes remain stable', () => {
    const { rerender } = render(
      <VotingButton
        hasSubmittedVote={false}
        votingLoading={false}
        selectedPlayerId="p1"
        currentRoundId="r1"
        onVoteSubmit={jest.fn()}
      />
    )
    expect(screen.getByTestId('ui-button')).toBeInTheDocument()

    rerender(
      <VotingButton
        hasSubmittedVote={true}
        votingLoading={false}
        selectedPlayerId="p1"
        currentRoundId="r1"
        onVoteSubmit={jest.fn()}
      />
    )
    expect(screen.getByText('[t]waitingForOthersToVote')).toBeInTheDocument()

    rerender(
      <VotingButton
        hasSubmittedVote={false}
        votingLoading={true}
        selectedPlayerId="p1"
        currentRoundId="r1"
        onVoteSubmit={jest.fn()}
      />
    )
    expect(screen.getByTestId('circular-progress')).toBeInTheDocument()
  })

  it('document.hidden === true does not break render', () => {
    const originalHidden = Object.getOwnPropertyDescriptor(Document.prototype, 'hidden')
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      get: function () {
        return true
      },
    })

    render(
      <VotingButton
        hasSubmittedVote={false}
        votingLoading={false}
        selectedPlayerId="p1"
        currentRoundId="r1"
        onVoteSubmit={jest.fn()}
      />
    )

    expect(screen.getByTestId('ui-button')).toBeInTheDocument()

    if (originalHidden) Object.defineProperty(Document.prototype, 'hidden', originalHidden)
  })
})

describe('VotingButton — Quality checks', () => {
  it('unmount does not throw', () => {
    const { unmount } = render(
      <VotingButton
        hasSubmittedVote={false}
        votingLoading={false}
        selectedPlayerId="p1"
        currentRoundId="r1"
        onVoteSubmit={jest.fn()}
      />
    )
    expect(() => unmount()).not.toThrow()
  })

  it('multiple instances render independently', () => {
    render(
      <div>
        <VotingButton
          hasSubmittedVote={false}
          votingLoading={false}
          selectedPlayerId="p1"
          currentRoundId="r1"
          onVoteSubmit={jest.fn()}
        />
        <VotingButton
          hasSubmittedVote={true}
          votingLoading={false}
          selectedPlayerId="p2"
          currentRoundId="r2"
          onVoteSubmit={jest.fn()}
        />
      </div>
    )
    expect(screen.getByTestId('ui-button')).toBeInTheDocument()
    expect(screen.getByText('[t]waitingForOthersToVote')).toBeInTheDocument()
  })

  it('clicking disabled button does not call onVoteSubmit', () => {
    const onVoteSubmit = jest.fn()
    render(
      <VotingButton
        hasSubmittedVote={false}
        votingLoading={false}
        selectedPlayerId={null}
        currentRoundId="r1"
        onVoteSubmit={onVoteSubmit}
      />
    )
    const button = screen.getByTestId('ui-button')
    fireEvent.click(button)
    expect(onVoteSubmit).not.toHaveBeenCalled()
  })

  it('Box has correct responsive bottom margin', () => {
    render(
      <VotingButton
        hasSubmittedVote={false}
        votingLoading={false}
        selectedPlayerId="p1"
        currentRoundId="r1"
        onVoteSubmit={jest.fn()}
      />
    )
    const box = screen.getByTestId('mui-box')
    const sx = JSON.parse(box.getAttribute('data-sx'))
    expect(sx.mb).toBe('clamp(56px, 25vh, 130px)')
  })

  it('Box has correct top margin', () => {
    render(
      <VotingButton
        hasSubmittedVote={false}
        votingLoading={false}
        selectedPlayerId="p1"
        currentRoundId="r1"
        onVoteSubmit={jest.fn()}
      />
    )
    const box = screen.getByTestId('mui-box')
    const sx = JSON.parse(box.getAttribute('data-sx'))
    expect(sx.mt).toBe('36px')
  })
})
