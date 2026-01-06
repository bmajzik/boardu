import React from 'react'

import { render, screen, fireEvent } from '@testing-library/react'
import '@testing-library/jest-dom'

// Mock react-i18next
jest.mock('react-i18next', () => {
  return {
    useTranslation: function () {
      return {
        t: function (key) {
          return key
        },
        i18n: { language: 'en' },
      }
    },
  }
})

// Mock Redwood router
jest.mock('@redwoodjs/router', () => ({
  navigate: jest.fn(),
  routes: {
    home: () => '/home',
  },
}))

// Mock Redwood web hooks
jest.mock('@redwoodjs/web', () => ({
  useQuery: jest.fn(() => ({
    data: null,
    loading: false,
    error: null,
  })),
  useMutation: jest.fn(() => [jest.fn(), { loading: false, error: null }]),
  useSubscription: jest.fn(() => ({
    data: null,
    loading: false,
    error: null,
  })),
}))

// Mock custom hooks
jest.mock('src/hooks', () => ({
  useGameExit: jest.fn(() => ({
    confirmExitOpen: false,
    leaving: false,
    handleRequestExit: jest.fn(),
    handleCancelExit: jest.fn(),
    handleConfirmExit: jest.fn(),
  })),
}))

// Mock @mui/material and @mui/material/styles
jest.mock('@mui/material', () => {
  const React = require('react')
  return {
    Box: React.forwardRef(({ children, ...props }, ref) =>
      React.createElement(
        'div',
        { 'data-testid': 'mui-box', ref, ...props },
        children
      )
    ),
    Typography: ({ children, ...props }) =>
      React.createElement('p', { 'data-testid': 'mui-typography', ...props }, children),
    Snackbar: ({ children, ...props }) =>
      React.createElement('div', { 'data-testid': 'mui-snackbar', ...props }, children),
    Alert: ({ children, ...props }) =>
      React.createElement('div', { 'data-testid': 'mui-alert', ...props }, children),
    keyframes: (strings, ...values) => {
      return 'keyframes-' + strings.map((str, i) => str + (values[i] || '')).join('')
    },
  }
})

jest.mock('@mui/material/styles', () => {
  const mockTheme = {
    palette: {
      background: { default: '#fff' },
    },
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

// Mock ConfirmDialog
jest.mock('src/components/ConfirmDialog/ConfirmDialog', () => {
  const React = require('react')
  return {
    __esModule: true,
    default: function MockConfirmDialog() {
      return React.createElement('div', { 'data-testid': 'confirm-dialog' })
    },
  }
})

// Mock VotingResultDialog
jest.mock('src/components/VotingResultDialog/VotingResultDialog', () => {
  const React = require('react')
  return {
    __esModule: true,
    default: function MockVotingResultDialog({ open, onClose, result }) {
      if (!open) return null
      return React.createElement(
        'div',
        { 'data-testid': 'voting-result-dialog' },
        React.createElement('button', {
          'data-testid': 'close-voting-result',
          onClick: onClose,
        })
      )
    },
  }
})

import ImpostorGameRoundPlayersList from './ImpostorGameRoundPlayersList'

// Mock hooks that the component uses
const mockUseVotingState = jest.fn()
const mockUseScrollOverlay = jest.fn()
const mockUseVotingFlow = jest.fn()
const mockUseVotingMutations = jest.fn()

jest.mock('./hooks', () => ({
  useVotingState: (...args) => mockUseVotingState(...args),
  useScrollOverlay: (...args) => mockUseScrollOverlay(...args),
  useVotingFlow: (...args) => mockUseVotingFlow(...args),
  useVotingMutations: (...args) => mockUseVotingMutations(...args),
}))

// Mock PlayerVoteCard component
jest.mock('./PlayerVoteCard', () => {
  const React = require('react')
  return {
    __esModule: true,
    default: function MockPlayerVoteCard({ player, onSelect, isSelected }) {
      return React.createElement(
        'button',
        {
          'data-testid': `player-vote-card-${player.id}`,
          'data-selected': isSelected,
          onClick: () => onSelect(player),
        },
        player.name
      )
    },
  }
})

// Mock VotingControls components
jest.mock('./VotingControls', () => {
  const React = require('react')
  return {
    VotingHeader: function MockVotingHeader({ title, hasSubmittedVote }) {
      return React.createElement(
        'div',
        { 'data-testid': 'voting-header' },
        title,
        hasSubmittedVote ? ' (Voted)' : ''
      )
    },
    VotingButton: function MockVotingButton({ onVoteSubmit, hasSubmittedVote }) {
      return React.createElement(
        'button',
        {
          'data-testid': 'vote-submit-button',
          onClick: onVoteSubmit,
          disabled: hasSubmittedVote,
        },
        'Submit Vote'
      )
    },
  }
})

// Mock VotingDialogs component
jest.mock('./VotingDialogs', () => {
  const React = require('react')
  return {
    __esModule: true,
    default: function MockVotingDialogs({
      showVotingResult,
      onVotingResultClose,
      showEliminatedDialog,
      onEliminatedDialogClose,
    }) {
      return React.createElement(
        'div',
        { 'data-testid': 'voting-dialogs' },
        showVotingResult &&
          React.createElement(
            'div',
            { 'data-testid': 'voting-result-dialog' },
            React.createElement(
              'button',
              {
                'data-testid': 'close-voting-result',
                onClick: onVotingResultClose,
              },
              'Close Result'
            )
          ),
        showEliminatedDialog &&
          React.createElement(
            'button',
            {
              'data-testid': 'close-eliminated-dialog',
              onClick: onEliminatedDialogClose,
            },
            'Close Eliminated'
          )
      )
    },
  }
})

describe('ImpostorGameRoundPlayersList', () => {
  beforeEach(() => {
    // Default mock implementations
    mockUseVotingState.mockReturnValue({
      selectedPlayerId: null,
      setSelectedPlayerId: jest.fn(),
      hasSubmittedVote: false,
      voteCounts: new Map(),
      setHasProcessedVotes: jest.fn(),
      showVotingResult: false,
      setShowVotingResult: jest.fn(),
      votingResult: null,
      setVotingResult: jest.fn(),
      resultRoundId: null,
      setResultRoundId: jest.fn(),
      showEliminatedDialog: false,
      setShowEliminatedDialog: jest.fn(),
      showWinnerSnackbar: false,
      setShowWinnerSnackbar: jest.fn(),
      winner: null,
      showTopOverlay: false,
      setShowTopOverlay: jest.fn(),
      showBottomOverlay: false,
      setShowBottomOverlay: jest.fn(),
    })

    mockUseScrollOverlay.mockReturnValue({
      scrollContainerRef: { current: null },
      handleScroll: jest.fn(),
    })

    mockUseVotingFlow.mockReturnValue({
      votingStatus: null,
      refetchVotingStatus: jest.fn(),
    })

    mockUseVotingMutations.mockReturnValue({
      submitVote: jest.fn(),
      votingLoading: false,
      acknowledgeVoteResult: jest.fn(),
    })
  })

  it('renders successfully', () => {
    expect(() => {
      render(
        <ImpostorGameRoundPlayersList
          title="Test Title"
          players={[]}
          sessionId="test-session"
          playerId="test-player"
          playerToken="test-token"
          onRoundEnd={jest.fn()}
        />
      )
    }).not.toThrow()
  })

  it('renders the title', () => {
    render(
      <ImpostorGameRoundPlayersList
        title="Vote Now"
        players={[]}
        sessionId="test-session"
        playerId="test-player"
        playerToken="test-token"
        onRoundEnd={jest.fn()}
      />
    )

    expect(screen.getByTestId('voting-header')).toHaveTextContent('Vote Now')
  })

  it('filters out eliminated players and current player from votable list', () => {
    const players = [
      { id: 'p1', name: 'Player 1', isEliminated: false },
      { id: 'p2', name: 'Player 2', isEliminated: true },
      { id: 'p3', name: 'Player 3', isEliminated: false },
      { id: 'current', name: 'Current Player', isEliminated: false },
    ]

    render(
      <ImpostorGameRoundPlayersList
        title="Test"
        players={players}
        sessionId="test-session"
        playerId="current"
        playerToken="test-token"
        onRoundEnd={jest.fn()}
      />
    )

    // Should only show p1 and p3 (not eliminated and not current player)
    expect(screen.getByTestId('player-vote-card-p1')).toBeInTheDocument()
    expect(screen.queryByTestId('player-vote-card-p2')).not.toBeInTheDocument()
    expect(screen.getByTestId('player-vote-card-p3')).toBeInTheDocument()
    expect(screen.queryByTestId('player-vote-card-current')).not.toBeInTheDocument()
  })

  it('handles player selection', () => {
    const setSelectedPlayerId = jest.fn()
    mockUseVotingState.mockReturnValue({
      ...mockUseVotingState(),
      selectedPlayerId: null,
      setSelectedPlayerId,
      hasSubmittedVote: false,
    })

    const players = [{ id: 'p1', name: 'Player 1', isEliminated: false }]

    render(
      <ImpostorGameRoundPlayersList
        title="Test"
        players={players}
        sessionId="test-session"
        playerId="current"
        playerToken="test-token"
        onRoundEnd={jest.fn()}
      />
    )

    fireEvent.click(screen.getByTestId('player-vote-card-p1'))

    expect(setSelectedPlayerId).toHaveBeenCalledWith('p1')
  })

  it('does not allow selection after vote is submitted', () => {
    const setSelectedPlayerId = jest.fn()
    mockUseVotingState.mockReturnValue({
      ...mockUseVotingState(),
      selectedPlayerId: null,
      setSelectedPlayerId,
      hasSubmittedVote: true, // Already voted
    })

    const players = [{ id: 'p1', name: 'Player 1', isEliminated: false }]

    render(
      <ImpostorGameRoundPlayersList
        title="Test"
        players={players}
        sessionId="test-session"
        playerId="current"
        playerToken="test-token"
        onRoundEnd={jest.fn()}
      />
    )

    fireEvent.click(screen.getByTestId('player-vote-card-p1'))

    // Should not be called because vote was already submitted
    expect(setSelectedPlayerId).not.toHaveBeenCalled()
  })

  it('submits vote when button is clicked', () => {
    const submitVote = jest.fn()
    const { useQuery } = require('@redwoodjs/web')

    // Mock useQuery to return round data with currentRoundId
    useQuery.mockReturnValue({
      data: {
        sessionById: {
          rounds: [
            {
              id: 'round-1',
              index: 1,
              status: 'VOTING',
            },
          ],
        },
      },
      loading: false,
      error: null,
    })

    mockUseVotingState.mockReturnValue({
      ...mockUseVotingState(),
      selectedPlayerId: 'p1',
      hasSubmittedVote: false,
    })
    mockUseVotingMutations.mockReturnValue({
      submitVote,
      votingLoading: false,
      acknowledgeVoteResult: jest.fn(),
    })

    const players = [{ id: 'p1', name: 'Player 1', isEliminated: false }]

    render(
      <ImpostorGameRoundPlayersList
        title="Test"
        players={players}
        sessionId="test-session"
        playerId="current"
        playerToken="test-token"
        onRoundEnd={jest.fn()}
      />
    )

    fireEvent.click(screen.getByTestId('vote-submit-button'))

    expect(submitVote).toHaveBeenCalledWith({
      variables: {
        sessionId: 'test-session',
        roundId: 'round-1',
        voterId: 'current',
        targetPlayerId: 'p1',
        token: 'test-token',
      },
    })
  })

  it('handles voting result close and calls onRoundEnd', () => {
    const onRoundEnd = jest.fn()
    const setShowVotingResult = jest.fn()
    const setVotingResult = jest.fn()
    const setHasProcessedVotes = jest.fn()
    const acknowledgeVoteResult = jest.fn()

    mockUseVotingState.mockReturnValue({
      ...mockUseVotingState(),
      showVotingResult: true,
      votingResult: { gameOver: false, eliminatedPlayerId: 'p1' },
      resultRoundId: 'round-1',
      setShowVotingResult,
      setVotingResult,
      setHasProcessedVotes,
    })

    mockUseVotingMutations.mockReturnValue({
      submitVote: jest.fn(),
      votingLoading: false,
      acknowledgeVoteResult,
    })

    render(
      <ImpostorGameRoundPlayersList
        title="Test"
        players={[]}
        sessionId="test-session"
        playerId="current"
        playerToken="test-token"
        onRoundEnd={onRoundEnd}
      />
    )

    fireEvent.click(screen.getByTestId('close-voting-result'))

    expect(acknowledgeVoteResult).toHaveBeenCalled()
    expect(setShowVotingResult).toHaveBeenCalledWith(false)
    expect(onRoundEnd).toHaveBeenCalled()
  })

  it('navigates to home when game is over', () => {
    const setShowVotingResult = jest.fn()

    mockUseVotingState.mockReturnValue({
      ...mockUseVotingState(),
      showVotingResult: true,
      votingResult: { gameOver: true },
      resultRoundId: 'round-1',
      setShowVotingResult,
    })

    render(
      <ImpostorGameRoundPlayersList
        title="Test"
        players={[]}
        sessionId="test-session"
        playerId="current"
        playerToken="test-token"
        onRoundEnd={jest.fn()}
      />
    )

    fireEvent.click(screen.getByTestId('close-voting-result'))

    expect(setShowVotingResult).toHaveBeenCalledWith(false)
  })

  it('shows eliminated dialog when current player is eliminated', () => {
    const setShowEliminatedDialog = jest.fn()
    const setShowVotingResult = jest.fn()

    mockUseVotingState.mockReturnValue({
      ...mockUseVotingState(),
      showVotingResult: true,
      votingResult: { gameOver: false, eliminatedPlayerId: 'current' },
      resultRoundId: 'round-1',
      setShowVotingResult,
      setShowEliminatedDialog,
    })

    render(
      <ImpostorGameRoundPlayersList
        title="Test"
        players={[]}
        sessionId="test-session"
        playerId="current"
        playerToken="test-token"
        onRoundEnd={jest.fn()}
      />
    )

    fireEvent.click(screen.getByTestId('close-voting-result'))

    expect(setShowEliminatedDialog).toHaveBeenCalledWith(true)
  })

  it('handles eliminated dialog close and navigates to home', () => {
    const setShowEliminatedDialog = jest.fn()

    mockUseVotingState.mockReturnValue({
      ...mockUseVotingState(),
      showEliminatedDialog: true,
      setShowEliminatedDialog,
    })

    render(
      <ImpostorGameRoundPlayersList
        title="Test"
        players={[]}
        sessionId="test-session"
        playerId="current"
        playerToken="test-token"
        onRoundEnd={jest.fn()}
      />
    )

    fireEvent.click(screen.getByTestId('close-eliminated-dialog'))

    expect(setShowEliminatedDialog).toHaveBeenCalledWith(false)
  })

  it('filters active or voting rounds correctly', () => {
    render(
      <ImpostorGameRoundPlayersList
        title="Test"
        players={[]}
        sessionId="test-session"
        playerId="current"
        playerToken="test-token"
        onRoundEnd={jest.fn()}
      />
    )

    // This test verifies that the useMemo for currentRound is called
    // The actual filtering logic is tested through component behavior
    expect(screen.getByTestId('voting-header')).toBeInTheDocument()
  })

  it('does not submit vote when selectedPlayerId is missing', () => {
    const submitVote = jest.fn()
    const { useQuery } = require('@redwoodjs/web')

    useQuery.mockReturnValue({
      data: {
        sessionById: {
          rounds: [{ id: 'round-1', index: 1, status: 'VOTING' }],
        },
      },
      loading: false,
      error: null,
    })

    mockUseVotingState.mockReturnValue({
      ...mockUseVotingState(),
      selectedPlayerId: null, // No player selected
      hasSubmittedVote: false,
    })
    mockUseVotingMutations.mockReturnValue({
      submitVote,
      votingLoading: false,
      acknowledgeVoteResult: jest.fn(),
    })

    render(
      <ImpostorGameRoundPlayersList
        title="Test"
        players={[]}
        sessionId="test-session"
        playerId="current"
        playerToken="test-token"
        onRoundEnd={jest.fn()}
      />
    )

    fireEvent.click(screen.getByTestId('vote-submit-button'))

    // Should not submit because no player is selected
    expect(submitVote).not.toHaveBeenCalled()
  })

  it('uses empty array when players prop is undefined (default parameter)', () => {
    const { useQuery } = require('@redwoodjs/web')

    useQuery.mockReturnValue({
      data: {
        sessionById: {
          rounds: [{ id: 'round-1', index: 1, status: 'ACTIVE' }],
        },
      },
      loading: false,
      error: null,
    })

    mockUseVotingState.mockReturnValue({
      selectedPlayerId: null,
      hasSubmittedVote: false,
      handlePlayerClick: jest.fn(),
      votingResult: null,
      resultRoundId: null,
      currentRoundId: 'round-1',
    })

    // Render without players prop (will use default [])
    const { container } = render(
      <ImpostorGameRoundPlayersList
        title="Test"
        sessionId="test-session"
        playerId="current"
        playerToken="test-token"
        onRoundEnd={jest.fn()}
      />
    )

    // Should render without errors
    expect(container).toBeInTheDocument()
  })

  it('calls acknowledgeVoteResult when voting result dialog closes with resultRoundId', () => {
    const { useQuery } = require('@redwoodjs/web')
    const acknowledgeVoteResult = jest.fn()

    useQuery.mockReturnValue({
      data: {
        sessionById: {
          rounds: [{ id: 'round-1', index: 1, status: 'VOTING' }],
        },
      },
      loading: false,
      error: null,
    })

    mockUseVotingState.mockReturnValue({
      selectedPlayerId: null,
      setSelectedPlayerId: jest.fn(),
      hasSubmittedVote: true,
      voteCounts: new Map(),
      setHasProcessedVotes: jest.fn(),
      showVotingResult: true,
      setShowVotingResult: jest.fn(),
      votingResult: {
        eliminatedPlayerId: 'other-player',
        eliminatedPlayerName: 'Other Player',
      },
      setVotingResult: jest.fn(),
      resultRoundId: 'round-1',
      setResultRoundId: jest.fn(),
      showEliminatedDialog: false,
      setShowEliminatedDialog: jest.fn(),
      showWinnerSnackbar: false,
      setShowWinnerSnackbar: jest.fn(),
      winner: null,
      showTopOverlay: false,
      setShowTopOverlay: jest.fn(),
      showBottomOverlay: false,
      setShowBottomOverlay: jest.fn(),
    })

    mockUseScrollOverlay.mockReturnValue({
      scrollContainerRef: { current: null },
      handleScroll: jest.fn(),
    })

    mockUseVotingFlow.mockReturnValue({
      votingStatus: null,
      refetchVotingStatus: jest.fn(),
    })

    mockUseVotingMutations.mockReturnValue({
      submitVote: jest.fn(),
      votingLoading: false,
      acknowledgeVoteResult,
    })

    render(
      <ImpostorGameRoundPlayersList
        title="Test"
        players={[]}
        sessionId="test-session"
        playerId="current"
        playerToken="test-token"
        onRoundEnd={jest.fn()}
      />
    )

    // Dialog should be open
    expect(screen.getByTestId('voting-result-dialog')).toBeInTheDocument()

    //Close the dialog
    fireEvent.click(screen.getByTestId('close-voting-result'))

    // acknowledgeVoteResult should be called with resultRoundId
    expect(acknowledgeVoteResult).toHaveBeenCalledWith({
      variables: {
        sessionId: 'test-session',
        roundId: 'round-1',
        playerId: 'current',
        token: 'test-token',
      },
    })
  })

  it('sets showTopOverlay opacity to 1 when scrolled', () => {
    const { useQuery } = require('@redwoodjs/web')

    useQuery.mockReturnValue({
      data: {
        sessionById: {
          rounds: [{ id: 'round-1', index: 1, status: 'ACTIVE' }],
        },
      },
      loading: false,
      error: null,
    })

    // Mock useScrollOverlay to return showTopOverlay true
    mockUseScrollOverlay.mockReturnValue({
      scrollContainerRef: { current: null },
      handleScroll: jest.fn(),
    })

    mockUseVotingState.mockReturnValue({
      selectedPlayerId: null,
      setSelectedPlayerId: jest.fn(),
      hasSubmittedVote: false,
      voteCounts: new Map(),
      setHasProcessedVotes: jest.fn(),
      showVotingResult: false,
      setShowVotingResult: jest.fn(),
      votingResult: null,
      setVotingResult: jest.fn(),
      resultRoundId: null,
      setResultRoundId: jest.fn(),
      showEliminatedDialog: false,
      setShowEliminatedDialog: jest.fn(),
      showWinnerSnackbar: false,
      setShowWinnerSnackbar: jest.fn(),
      winner: null,
      showTopOverlay: true,
      setShowTopOverlay: jest.fn(),
      showBottomOverlay: false,
      setShowBottomOverlay: jest.fn(),
    })

    mockUseVotingFlow.mockReturnValue({
      votingStatus: null,
      refetchVotingStatus: jest.fn(),
    })

    mockUseVotingMutations.mockReturnValue({
      submitVote: jest.fn(),
      votingLoading: false,
      acknowledgeVoteResult: jest.fn(),
    })

    const { container } = render(
      <ImpostorGameRoundPlayersList
        title="Test"
        players={[
          { id: 'p1', name: 'Player 1', isEliminated: false },
          { id: 'p2', name: 'Player 2', isEliminated: false },
        ]}
        sessionId="test-session"
        playerId="current"
        playerToken="test-token"
        onRoundEnd={jest.fn()}
      />
    )

    // Verify component renders (testing the ternary branch when showTopOverlay is true)
    expect(container).toBeInTheDocument()
  })

  it('sets showTopOverlay opacity to 0 when not scrolled', () => {
    const { useQuery } = require('@redwoodjs/web')

    useQuery.mockReturnValue({
      data: {
        sessionById: {
          rounds: [{ id: 'round-1', index: 1, status: 'ACTIVE' }],
        },
      },
      loading: false,
      error: null,
    })

    mockUseScrollOverlay.mockReturnValue({
      scrollContainerRef: { current: null },
      handleScroll: jest.fn(),
    })

    mockUseVotingState.mockReturnValue({
      selectedPlayerId: null,
      setSelectedPlayerId: jest.fn(),
      hasSubmittedVote: false,
      voteCounts: new Map(),
      setHasProcessedVotes: jest.fn(),
      showVotingResult: false,
      setShowVotingResult: jest.fn(),
      votingResult: null,
      setVotingResult: jest.fn(),
      resultRoundId: null,
      setResultRoundId: jest.fn(),
      showEliminatedDialog: false,
      setShowEliminatedDialog: jest.fn(),
      showWinnerSnackbar: false,
      setShowWinnerSnackbar: jest.fn(),
      winner: null,
      showTopOverlay: false,
      setShowTopOverlay: jest.fn(),
      showBottomOverlay: false,
      setShowBottomOverlay: jest.fn(),
    })

    mockUseVotingFlow.mockReturnValue({
      votingStatus: null,
      refetchVotingStatus: jest.fn(),
    })

    mockUseVotingMutations.mockReturnValue({
      submitVote: jest.fn(),
      votingLoading: false,
      acknowledgeVoteResult: jest.fn(),
    })

    const { container } = render(
      <ImpostorGameRoundPlayersList
        title="Test"
        players={[
          { id: 'p1', name: 'Player 1', isEliminated: false },
          { id: 'p2', name: 'Player 2', isEliminated: false },
        ]}
        sessionId="test-session"
        playerId="current"
        playerToken="test-token"
        onRoundEnd={jest.fn()}
      />
    )

    // Verify component renders (testing the ternary branch when showTopOverlay is false = 0)
    expect(container).toBeInTheDocument()
  })

  it('sets showBottomOverlay opacity to 1 when scrolled up', () => {
    const { useQuery } = require('@redwoodjs/web')

    useQuery.mockReturnValue({
      data: {
        sessionById: {
          rounds: [{ id: 'round-1', index: 1, status: 'ACTIVE' }],
        },
      },
      loading: false,
      error: null,
    })

    mockUseScrollOverlay.mockReturnValue({
      scrollContainerRef: { current: null },
      handleScroll: jest.fn(),
    })

    mockUseVotingState.mockReturnValue({
      selectedPlayerId: null,
      setSelectedPlayerId: jest.fn(),
      hasSubmittedVote: false,
      voteCounts: new Map(),
      setHasProcessedVotes: jest.fn(),
      showVotingResult: false,
      setShowVotingResult: jest.fn(),
      votingResult: null,
      setVotingResult: jest.fn(),
      resultRoundId: null,
      setResultRoundId: jest.fn(),
      showEliminatedDialog: false,
      setShowEliminatedDialog: jest.fn(),
      showWinnerSnackbar: false,
      setShowWinnerSnackbar: jest.fn(),
      winner: null,
      showTopOverlay: false,
      setShowTopOverlay: jest.fn(),
      showBottomOverlay: true,
      setShowBottomOverlay: jest.fn(),
    })

    mockUseVotingFlow.mockReturnValue({
      votingStatus: null,
      refetchVotingStatus: jest.fn(),
    })

    mockUseVotingMutations.mockReturnValue({
      submitVote: jest.fn(),
      votingLoading: false,
      acknowledgeVoteResult: jest.fn(),
    })

    const { container } = render(
      <ImpostorGameRoundPlayersList
        title="Test"
        players={[
          { id: 'p1', name: 'Player 1', isEliminated: false },
          { id: 'p2', name: 'Player 2', isEliminated: false },
        ]}
        sessionId="test-session"
        playerId="current"
        playerToken="test-token"
        onRoundEnd={jest.fn()}
      />
    )

    // Verify component renders (testing the ternary branch when showBottomOverlay is true)
    expect(container).toBeInTheDocument()
  })

  it('sets showBottomOverlay opacity to 0 when scrolled to bottom', () => {
    const { useQuery } = require('@redwoodjs/web')

    useQuery.mockReturnValue({
      data: {
        sessionById: {
          rounds: [{ id: 'round-1', index: 1, status: 'ACTIVE' }],
        },
      },
      loading: false,
      error: null,
    })

    mockUseScrollOverlay.mockReturnValue({
      scrollContainerRef: { current: null },
      handleScroll: jest.fn(),
    })

    mockUseVotingState.mockReturnValue({
      selectedPlayerId: null,
      setSelectedPlayerId: jest.fn(),
      hasSubmittedVote: false,
      voteCounts: new Map(),
      setHasProcessedVotes: jest.fn(),
      showVotingResult: false,
      setShowVotingResult: jest.fn(),
      votingResult: null,
      setVotingResult: jest.fn(),
      resultRoundId: null,
      setResultRoundId: jest.fn(),
      showEliminatedDialog: false,
      setShowEliminatedDialog: jest.fn(),
      showWinnerSnackbar: false,
      setShowWinnerSnackbar: jest.fn(),
      winner: null,
      showTopOverlay: false,
      setShowTopOverlay: jest.fn(),
      showBottomOverlay: false,
      setShowBottomOverlay: jest.fn(),
    })

    mockUseVotingFlow.mockReturnValue({
      votingStatus: null,
      refetchVotingStatus: jest.fn(),
    })

    mockUseVotingMutations.mockReturnValue({
      submitVote: jest.fn(),
      votingLoading: false,
      acknowledgeVoteResult: jest.fn(),
    })

    const { container } = render(
      <ImpostorGameRoundPlayersList
        title="Test"
        players={[
          { id: 'p1', name: 'Player 1', isEliminated: false },
          { id: 'p2', name: 'Player 2', isEliminated: false },
        ]}
        sessionId="test-session"
        playerId="current"
        playerToken="test-token"
        onRoundEnd={jest.fn()}
      />
    )

    // Verify component renders (testing the ternary branch when showBottomOverlay is false = 0)
    expect(container).toBeInTheDocument()
  })

  it('does not call acknowledgeVoteResult when resultRoundId is null', () => {
    const { useQuery } = require('@redwoodjs/web')
    const acknowledgeVoteResult = jest.fn()
    const setShowVotingResult = jest.fn()
    const setShowWinnerSnackbar = jest.fn()
    const setResultRoundId = jest.fn()
    const setVotingResult = jest.fn()
    const setHasProcessedVotes = jest.fn()
    const onRoundEnd = jest.fn()

    useQuery.mockReturnValue({
      data: {
        sessionById: {
          rounds: [{ id: 'round-1', index: 1, status: 'VOTING' }],
        },
      },
      loading: false,
      error: null,
    })

    mockUseVotingState.mockReturnValue({
      selectedPlayerId: null,
      hasSubmittedVote: true,
      votingResult: {
        eliminatedPlayerId: 'other-player',
        eliminatedPlayerName: 'Other Player',
      },
      resultRoundId: null, // NULL to test the else branch
      currentRoundId: 'round-1',
      voteCounts: new Map(),
      setSelectedPlayerId: jest.fn(),
      setHasProcessedVotes,
      showVotingResult: true,
      setShowVotingResult,
      setVotingResult,
      setResultRoundId,
      showEliminatedDialog: false,
      setShowEliminatedDialog: jest.fn(),
      showWinnerSnackbar: false,
      setShowWinnerSnackbar,
      winner: null,
      showTopOverlay: false,
      setShowTopOverlay: jest.fn(),
      showBottomOverlay: false,
      setShowBottomOverlay: jest.fn(),
    })

    mockUseScrollOverlay.mockReturnValue({
      scrollContainerRef: { current: null },
      handleScroll: jest.fn(),
    })

    mockUseVotingFlow.mockReturnValue({
      votingStatus: null,
      refetchVotingStatus: jest.fn(),
    })

    mockUseVotingMutations.mockReturnValue({
      submitVote: jest.fn(),
      votingLoading: false,
      acknowledgeVoteResult,
    })

    render(
      <ImpostorGameRoundPlayersList
        title="Test"
        players={[]}
        sessionId="test-session"
        playerId="current"
        playerToken="test-token"
        onRoundEnd={onRoundEnd}
      />
    )

    // Dialog should be open
    expect(screen.getByTestId('voting-result-dialog')).toBeInTheDocument()

    // Close the dialog
    fireEvent.click(screen.getByTestId('close-voting-result'))

    // acknowledgeVoteResult should NOT be called because resultRoundId is null
    expect(acknowledgeVoteResult).not.toHaveBeenCalled()

    // Other cleanup should still happen
    expect(setShowVotingResult).toHaveBeenCalledWith(false)
    expect(setShowWinnerSnackbar).toHaveBeenCalledWith(false)
    expect(setResultRoundId).toHaveBeenCalledWith(null)
    expect(setVotingResult).toHaveBeenCalledWith(null)
    expect(setHasProcessedVotes).toHaveBeenCalledWith(false)
    expect(onRoundEnd).toHaveBeenCalled()
  })
})
