import { renderHook, act, waitFor } from '@testing-library/react'

// ------- Mock @redwoodjs/web -------
const mockUseMutation = jest.fn()

jest.mock('@redwoodjs/web', () => ({
  useMutation: (...args) => mockUseMutation(...args),
}))

// ------- Mock GraphQL mutations -------
jest.mock('src/graphql', () => ({
  SUBMIT_VOTE_MUTATION: 'SUBMIT_VOTE_MUTATION',
  PROCESS_VOTES_MUTATION: 'PROCESS_VOTES_MUTATION',
  ACKNOWLEDGE_VOTE_RESULT_MUTATION: 'ACKNOWLEDGE_VOTE_RESULT_MUTATION',
}))

// ------- Import hook under test -------
import { useVotingMutations } from './useVotingMutations'

describe('useVotingMutations', () => {
  let votingState
  let votingStatus
  let mockRefetchVotingStatus
  let mockSubmitVote
  let mockProcessVotes
  let mockAcknowledgeVoteResult

  beforeEach(() => {
    jest.clearAllMocks()

    // Default voting state mock
    votingState = {
      hasSubmittedVote: false,
      setHasSubmittedVote: jest.fn(),
      hasProcessedVotes: false,
      setHasProcessedVotes: jest.fn(),
      setVotingResult: jest.fn(),
      setResultRoundId: jest.fn(),
      setShowVotingResult: jest.fn(),
      setSeenResultIds: jest.fn(),
    }

    // Default voting status mock
    votingStatus = null

    // Refetch mock
    mockRefetchVotingStatus = jest.fn()

    // Mutation mocks
    mockSubmitVote = jest.fn()
    mockProcessVotes = jest.fn()
    mockAcknowledgeVoteResult = jest.fn()

    // Default useMutation implementation
    mockUseMutation.mockImplementation((mutation, options) => {
      if (mutation === 'SUBMIT_VOTE_MUTATION') {
        return [mockSubmitVote, { loading: false }]
      }
      if (mutation === 'PROCESS_VOTES_MUTATION') {
        return [mockProcessVotes, { loading: false }]
      }
      if (mutation === 'ACKNOWLEDGE_VOTE_RESULT_MUTATION') {
        return [mockAcknowledgeVoteResult, { loading: false }]
      }
      return [jest.fn(), { loading: false }]
    })
  })

  // ========== 1. BASIC FUNCTIONALITY ==========
  describe('Basic Functionality', () => {
    it('should call useMutation 3 times for all mutations', () => {
      renderHook(() =>
        useVotingMutations(
          'session1',
          'round1',
          0,
          'player1',
          'token123',
          votingState,
          votingStatus,
          mockRefetchVotingStatus
        )
      )

      expect(mockUseMutation).toHaveBeenCalledTimes(3)
    })

    it('should call useMutation with SUBMIT_VOTE_MUTATION', () => {
      renderHook(() =>
        useVotingMutations(
          'session1',
          'round1',
          0,
          'player1',
          'token123',
          votingState,
          votingStatus,
          mockRefetchVotingStatus
        )
      )

      const [mutation] = mockUseMutation.mock.calls[0]
      expect(mutation).toBe('SUBMIT_VOTE_MUTATION')
    })

    it('should call useMutation with ACKNOWLEDGE_VOTE_RESULT_MUTATION', () => {
      renderHook(() =>
        useVotingMutations(
          'session1',
          'round1',
          0,
          'player1',
          'token123',
          votingState,
          votingStatus,
          mockRefetchVotingStatus
        )
      )

      const [mutation] = mockUseMutation.mock.calls[1]
      expect(mutation).toBe('ACKNOWLEDGE_VOTE_RESULT_MUTATION')
    })

    it('should call useMutation with PROCESS_VOTES_MUTATION', () => {
      renderHook(() =>
        useVotingMutations(
          'session1',
          'round1',
          0,
          'player1',
          'token123',
          votingState,
          votingStatus,
          mockRefetchVotingStatus
        )
      )

      const [mutation] = mockUseMutation.mock.calls[2]
      expect(mutation).toBe('PROCESS_VOTES_MUTATION')
    })
  })

  // ========== 2. SUBMIT VOTE MUTATION ==========
  describe('Submit Vote Mutation', () => {
    it('should return submitVote function', () => {
      const { result } = renderHook(() =>
        useVotingMutations(
          'session1',
          'round1',
          0,
          'player1',
          'token123',
          votingState,
          votingStatus,
          mockRefetchVotingStatus
        )
      )

      expect(typeof result.current.submitVote).toBe('function')
    })

    it('should return votingLoading state', () => {
      mockUseMutation.mockImplementation((mutation) => {
        if (mutation === 'SUBMIT_VOTE_MUTATION') {
          return [mockSubmitVote, { loading: true }]
        }
        return [jest.fn(), { loading: false }]
      })

      const { result } = renderHook(() =>
        useVotingMutations(
          'session1',
          'round1',
          0,
          'player1',
          'token123',
          votingState,
          votingStatus,
          mockRefetchVotingStatus
        )
      )

      expect(result.current.votingLoading).toBe(true)
    })

    it('should call setHasSubmittedVote and refetch on successful vote', async () => {
      let onCompletedCallback

      mockUseMutation.mockImplementation((mutation, options) => {
        if (mutation === 'SUBMIT_VOTE_MUTATION') {
          onCompletedCallback = options.onCompleted
          return [mockSubmitVote, { loading: false }]
        }
        return [jest.fn(), { loading: false }]
      })

      renderHook(() =>
        useVotingMutations(
          'session1',
          'round1',
          0,
          'player1',
          'token123',
          votingState,
          votingStatus,
          mockRefetchVotingStatus
        )
      )

      // Simulate successful mutation
      act(() => {
        onCompletedCallback()
      })

      expect(votingState.setHasSubmittedVote).toHaveBeenCalledWith(true)
      expect(mockRefetchVotingStatus).toHaveBeenCalled()
    })

    it('should log error on vote submission error', () => {
      let onErrorCallback
      const consoleErrorSpy = jest
        .spyOn(console, 'error')
        .mockImplementation(() => {})

      mockUseMutation.mockImplementation((mutation, options) => {
        if (mutation === 'SUBMIT_VOTE_MUTATION') {
          onErrorCallback = options.onError
          return [mockSubmitVote, { loading: false }]
        }
        return [jest.fn(), { loading: false }]
      })

      renderHook(() =>
        useVotingMutations(
          'session1',
          'round1',
          0,
          'player1',
          'token123',
          votingState,
          votingStatus,
          mockRefetchVotingStatus
        )
      )

      const error = new Error('Vote failed')

      act(() => {
        onErrorCallback(error)
      })

      expect(consoleErrorSpy).toHaveBeenCalledWith(
        'Vote submission error:',
        error
      )

      consoleErrorSpy.mockRestore()
    })
  })

  // ========== 3. ACKNOWLEDGE VOTE RESULT MUTATION ==========
  describe('Acknowledge Vote Result Mutation', () => {
    it('should return acknowledgeVoteResult function', () => {
      const { result } = renderHook(() =>
        useVotingMutations(
          'session1',
          'round1',
          0,
          'player1',
          'token123',
          votingState,
          votingStatus,
          mockRefetchVotingStatus
        )
      )

      expect(typeof result.current.acknowledgeVoteResult).toBe('function')
    })

    it('should refetch when votesCleared is true', () => {
      let onCompletedCallback

      mockUseMutation.mockImplementation((mutation, options) => {
        if (mutation === 'ACKNOWLEDGE_VOTE_RESULT_MUTATION') {
          onCompletedCallback = options.onCompleted
          return [mockAcknowledgeVoteResult, { loading: false }]
        }
        return [jest.fn(), { loading: false }]
      })

      renderHook(() =>
        useVotingMutations(
          'session1',
          'round1',
          0,
          'player1',
          'token123',
          votingState,
          votingStatus,
          mockRefetchVotingStatus
        )
      )

      const data = {
        acknowledgeVoteResult: {
          votesCleared: true,
        },
      }

      act(() => {
        onCompletedCallback(data)
      })

      expect(mockRefetchVotingStatus).toHaveBeenCalled()
    })

    it('should not refetch when votesCleared is false', () => {
      let onCompletedCallback

      mockUseMutation.mockImplementation((mutation, options) => {
        if (mutation === 'ACKNOWLEDGE_VOTE_RESULT_MUTATION') {
          onCompletedCallback = options.onCompleted
          return [mockAcknowledgeVoteResult, { loading: false }]
        }
        return [jest.fn(), { loading: false }]
      })

      renderHook(() =>
        useVotingMutations(
          'session1',
          'round1',
          0,
          'player1',
          'token123',
          votingState,
          votingStatus,
          mockRefetchVotingStatus
        )
      )

      const data = {
        acknowledgeVoteResult: {
          votesCleared: false,
        },
      }

      act(() => {
        onCompletedCallback(data)
      })

      expect(mockRefetchVotingStatus).not.toHaveBeenCalled()
    })

    it('should log error on acknowledge error', () => {
      let onErrorCallback
      const consoleErrorSpy = jest
        .spyOn(console, 'error')
        .mockImplementation(() => {})

      mockUseMutation.mockImplementation((mutation, options) => {
        if (mutation === 'ACKNOWLEDGE_VOTE_RESULT_MUTATION') {
          onErrorCallback = options.onError
          return [mockAcknowledgeVoteResult, { loading: false }]
        }
        return [jest.fn(), { loading: false }]
      })

      renderHook(() =>
        useVotingMutations(
          'session1',
          'round1',
          0,
          'player1',
          'token123',
          votingState,
          votingStatus,
          mockRefetchVotingStatus
        )
      )

      const error = new Error('Acknowledge failed')

      act(() => {
        onErrorCallback(error)
      })

      expect(consoleErrorSpy).toHaveBeenCalledWith(
        '[AcknowledgeVoteResult] Error:',
        error
      )

      consoleErrorSpy.mockRestore()
    })
  })

  // ========== 4. PROCESS VOTES MUTATION ==========
  describe('Process Votes Mutation', () => {
    it('should return processVotes function', () => {
      const { result } = renderHook(() =>
        useVotingMutations(
          'session1',
          'round1',
          0,
          'player1',
          'token123',
          votingState,
          votingStatus,
          mockRefetchVotingStatus
        )
      )

      expect(typeof result.current.processVotes).toBe('function')
    })

    it('should only refetch when no eliminated player and empty voteCounts', () => {
      let onCompletedCallback

      mockUseMutation.mockImplementation((mutation, options) => {
        if (mutation === 'PROCESS_VOTES_MUTATION') {
          onCompletedCallback = options.onCompleted
          return [mockProcessVotes, { loading: false }]
        }
        return [jest.fn(), { loading: false }]
      })

      renderHook(() =>
        useVotingMutations(
          'session1',
          'round1',
          0,
          'player1',
          'token123',
          votingState,
          votingStatus,
          mockRefetchVotingStatus
        )
      )

      const data = {
        processVoteResults: {
          success: true,
          eliminatedPlayerId: null,
          voteCounts: [],
        },
      }

      act(() => {
        onCompletedCallback(data)
      })

      expect(mockRefetchVotingStatus).toHaveBeenCalled()
      expect(votingState.setVotingResult).not.toHaveBeenCalled()
    })

    it('should show result dialog for elimination', () => {
      let onCompletedCallback

      mockUseMutation.mockImplementation((mutation, options) => {
        if (mutation === 'PROCESS_VOTES_MUTATION') {
          onCompletedCallback = options.onCompleted
          return [mockProcessVotes, { loading: false }]
        }
        return [jest.fn(), { loading: false }]
      })

      renderHook(() =>
        useVotingMutations(
          'session1',
          'round1',
          0,
          'player1',
          'token123',
          votingState,
          votingStatus,
          mockRefetchVotingStatus
        )
      )

      const data = {
        processVoteResults: {
          success: true,
          eliminatedPlayerId: 'player3',
          isTie: false,
          voteCounts: [{ playerId: 'player3', votes: 5 }],
        },
      }

      act(() => {
        onCompletedCallback(data)
      })

      expect(votingState.setVotingResult).toHaveBeenCalledWith(
        data.processVoteResults
      )
      expect(votingState.setResultRoundId).toHaveBeenCalledWith('round1')
      expect(votingState.setShowVotingResult).toHaveBeenCalledWith(true)
      expect(votingState.setSeenResultIds).toHaveBeenCalled()
      expect(mockRefetchVotingStatus).toHaveBeenCalled()
    })

    it('should show result dialog for tie', () => {
      let onCompletedCallback

      mockUseMutation.mockImplementation((mutation, options) => {
        if (mutation === 'PROCESS_VOTES_MUTATION') {
          onCompletedCallback = options.onCompleted
          return [mockProcessVotes, { loading: false }]
        }
        return [jest.fn(), { loading: false }]
      })

      renderHook(() =>
        useVotingMutations(
          'session1',
          'round1',
          5,
          'player1',
          'token123',
          votingState,
          votingStatus,
          mockRefetchVotingStatus
        )
      )

      const data = {
        processVoteResults: {
          success: true,
          isTie: true,
          voteCounts: [
            { playerId: 'player1', votes: 2 },
            { playerId: 'player2', votes: 2 },
          ],
        },
      }

      act(() => {
        onCompletedCallback(data)
      })

      expect(votingState.setSeenResultIds).toHaveBeenCalled()
      const updaterFn = votingState.setSeenResultIds.mock.calls[0][0]
      const newIds = updaterFn([])
      expect(newIds).toEqual(['5-round1-tie'])
    })

    it('should generate correct resultId for elimination', () => {
      let onCompletedCallback

      mockUseMutation.mockImplementation((mutation, options) => {
        if (mutation === 'PROCESS_VOTES_MUTATION') {
          onCompletedCallback = options.onCompleted
          return [mockProcessVotes, { loading: false }]
        }
        return [jest.fn(), { loading: false }]
      })

      renderHook(() =>
        useVotingMutations(
          'session1',
          'round1',
          3,
          'player1',
          'token123',
          votingState,
          votingStatus,
          mockRefetchVotingStatus
        )
      )

      const data = {
        processVoteResults: {
          success: true,
          eliminatedPlayerId: 'player5',
          isTie: false,
        },
      }

      act(() => {
        onCompletedCallback(data)
      })

      const updaterFn = votingState.setSeenResultIds.mock.calls[0][0]
      const newIds = updaterFn([])
      expect(newIds).toEqual(['3-round1-eliminated-player5'])
    })

    it('should refetch on process votes error', () => {
      let onErrorCallback

      mockUseMutation.mockImplementation((mutation, options) => {
        if (mutation === 'PROCESS_VOTES_MUTATION') {
          onErrorCallback = options.onError
          return [mockProcessVotes, { loading: false }]
        }
        return [jest.fn(), { loading: false }]
      })

      renderHook(() =>
        useVotingMutations(
          'session1',
          'round1',
          0,
          'player1',
          'token123',
          votingState,
          votingStatus,
          mockRefetchVotingStatus
        )
      )

      act(() => {
        onErrorCallback()
      })

      expect(mockRefetchVotingStatus).toHaveBeenCalled()
    })

    it('should not show dialog when success is false', () => {
      let onCompletedCallback

      mockUseMutation.mockImplementation((mutation, options) => {
        if (mutation === 'PROCESS_VOTES_MUTATION') {
          onCompletedCallback = options.onCompleted
          return [mockProcessVotes, { loading: false }]
        }
        return [jest.fn(), { loading: false }]
      })

      renderHook(() =>
        useVotingMutations(
          'session1',
          'round1',
          0,
          'player1',
          'token123',
          votingState,
          votingStatus,
          mockRefetchVotingStatus
        )
      )

      const data = {
        processVoteResults: {
          success: false,
        },
      }

      act(() => {
        onCompletedCallback(data)
      })

      expect(votingState.setVotingResult).not.toHaveBeenCalled()
    })
  })

  // ========== 5. AUTO-PROCESS EFFECT ==========
  describe('Auto-Process Effect', () => {
    it('should auto-process when voting is complete and user has voted', () => {
      const votingStatusComplete = {
        roundId: 'round1',
        votingComplete: true,
      }

      const votingStateWithVote = {
        ...votingState,
        hasSubmittedVote: true,
        hasProcessedVotes: false,
      }

      renderHook(() =>
        useVotingMutations(
          'session1',
          'round1',
          0,
          'player1',
          'token123',
          votingStateWithVote,
          votingStatusComplete,
          mockRefetchVotingStatus
        )
      )

      expect(votingStateWithVote.setHasProcessedVotes).toHaveBeenCalledWith(
        true
      )
      expect(mockProcessVotes).toHaveBeenCalledWith({
        variables: {
          sessionId: 'session1',
          roundId: 'round1',
          playerId: 'player1',
          token: 'token123',
        },
      })
    })

    it('should not auto-process when voting is not complete', () => {
      const votingStatusIncomplete = {
        roundId: 'round1',
        votingComplete: false,
      }

      const votingStateWithVote = {
        ...votingState,
        hasSubmittedVote: true,
        hasProcessedVotes: false,
      }

      renderHook(() =>
        useVotingMutations(
          'session1',
          'round1',
          0,
          'player1',
          'token123',
          votingStateWithVote,
          votingStatusIncomplete,
          mockRefetchVotingStatus
        )
      )

      expect(mockProcessVotes).not.toHaveBeenCalled()
    })

    it('should not auto-process when user has not voted', () => {
      const votingStatusComplete = {
        roundId: 'round1',
        votingComplete: true,
      }

      const votingStateNoVote = {
        ...votingState,
        hasSubmittedVote: false,
        hasProcessedVotes: false,
      }

      renderHook(() =>
        useVotingMutations(
          'session1',
          'round1',
          0,
          'player1',
          'token123',
          votingStateNoVote,
          votingStatusComplete,
          mockRefetchVotingStatus
        )
      )

      expect(mockProcessVotes).not.toHaveBeenCalled()
    })

    it('should not auto-process when already processed', () => {
      const votingStatusComplete = {
        roundId: 'round1',
        votingComplete: true,
      }

      const votingStateProcessed = {
        ...votingState,
        hasSubmittedVote: true,
        hasProcessedVotes: true,
      }

      renderHook(() =>
        useVotingMutations(
          'session1',
          'round1',
          0,
          'player1',
          'token123',
          votingStateProcessed,
          votingStatusComplete,
          mockRefetchVotingStatus
        )
      )

      expect(mockProcessVotes).not.toHaveBeenCalled()
    })

    it('should not auto-process when votingStatus is null', () => {
      const votingStateWithVote = {
        ...votingState,
        hasSubmittedVote: true,
        hasProcessedVotes: false,
      }

      renderHook(() =>
        useVotingMutations(
          'session1',
          'round1',
          0,
          'player1',
          'token123',
          votingStateWithVote,
          null,
          mockRefetchVotingStatus
        )
      )

      expect(mockProcessVotes).not.toHaveBeenCalled()
    })

    it('should not auto-process when currentRoundId is null', () => {
      const votingStatusComplete = {
        roundId: 'round1',
        votingComplete: true,
      }

      const votingStateWithVote = {
        ...votingState,
        hasSubmittedVote: true,
        hasProcessedVotes: false,
      }

      renderHook(() =>
        useVotingMutations(
          'session1',
          null,
          0,
          'player1',
          'token123',
          votingStateWithVote,
          votingStatusComplete,
          mockRefetchVotingStatus
        )
      )

      expect(mockProcessVotes).not.toHaveBeenCalled()
    })

    it('should not auto-process when roundIds do not match', () => {
      const votingStatusWrongRound = {
        roundId: 'round2', // Different round
        votingComplete: true,
      }

      const votingStateWithVote = {
        ...votingState,
        hasSubmittedVote: true,
        hasProcessedVotes: false,
      }

      renderHook(() =>
        useVotingMutations(
          'session1',
          'round1',
          0,
          'player1',
          'token123',
          votingStateWithVote,
          votingStatusWrongRound,
          mockRefetchVotingStatus
        )
      )

      expect(mockProcessVotes).not.toHaveBeenCalled()
    })

    it('should re-run effect when votingStatus changes to complete', () => {
      const votingStatusIncomplete = {
        roundId: 'round1',
        votingComplete: false,
      }

      const votingStateWithVote = {
        ...votingState,
        hasSubmittedVote: true,
        hasProcessedVotes: false,
      }

      const { rerender } = renderHook(
        ({ status }) =>
          useVotingMutations(
            'session1',
            'round1',
            0,
            'player1',
            'token123',
            votingStateWithVote,
            status,
            mockRefetchVotingStatus
          ),
        { initialProps: { status: votingStatusIncomplete } }
      )

      expect(mockProcessVotes).not.toHaveBeenCalled()

      // Change status to complete
      const votingStatusComplete = {
        roundId: 'round1',
        votingComplete: true,
      }

      rerender({ status: votingStatusComplete })

      expect(mockProcessVotes).toHaveBeenCalled()
    })
  })

  // ========== 6. EDGE CASES ==========
  describe('Edge Cases', () => {
    it('should handle undefined sessionId', () => {
      const votingStatusComplete = {
        roundId: 'round1',
        votingComplete: true,
      }

      const votingStateWithVote = {
        ...votingState,
        hasSubmittedVote: true,
        hasProcessedVotes: false,
      }

      renderHook(() =>
        useVotingMutations(
          undefined,
          'round1',
          0,
          'player1',
          'token123',
          votingStateWithVote,
          votingStatusComplete,
          mockRefetchVotingStatus
        )
      )

      // Hook still processes with undefined sessionId (backend will handle validation)
      expect(mockProcessVotes).toHaveBeenCalledWith({
        variables: {
          sessionId: undefined,
          roundId: 'round1',
          playerId: 'player1',
          token: 'token123',
        },
      })
    })

    it('should handle undefined playerId', () => {
      const votingStatusComplete = {
        roundId: 'round1',
        votingComplete: true,
      }

      const votingStateWithVote = {
        ...votingState,
        hasSubmittedVote: true,
        hasProcessedVotes: false,
      }

      renderHook(() =>
        useVotingMutations(
          'session1',
          'round1',
          0,
          undefined,
          'token123',
          votingStateWithVote,
          votingStatusComplete,
          mockRefetchVotingStatus
        )
      )

      // Hook still processes with undefined playerId (backend will handle validation)
      expect(mockProcessVotes).toHaveBeenCalledWith({
        variables: {
          sessionId: 'session1',
          roundId: 'round1',
          playerId: undefined,
          token: 'token123',
        },
      })
    })

    it('should handle null voteCounts in processVotes result', () => {
      let onCompletedCallback

      mockUseMutation.mockImplementation((mutation, options) => {
        if (mutation === 'PROCESS_VOTES_MUTATION') {
          onCompletedCallback = options.onCompleted
          return [mockProcessVotes, { loading: false }]
        }
        return [jest.fn(), { loading: false }]
      })

      renderHook(() =>
        useVotingMutations(
          'session1',
          'round1',
          0,
          'player1',
          'token123',
          votingState,
          votingStatus,
          mockRefetchVotingStatus
        )
      )

      const data = {
        processVoteResults: {
          success: true,
          eliminatedPlayerId: null,
          voteCounts: null,
        },
      }

      act(() => {
        onCompletedCallback(data)
      })

      expect(mockRefetchVotingStatus).toHaveBeenCalled()
      expect(votingState.setVotingResult).not.toHaveBeenCalled()
    })
  })

  // ========== 7. RETURN VALUE STRUCTURE ==========
  describe('Return Value Structure', () => {
    it('should return all expected properties', () => {
      const { result } = renderHook(() =>
        useVotingMutations(
          'session1',
          'round1',
          0,
          'player1',
          'token123',
          votingState,
          votingStatus,
          mockRefetchVotingStatus
        )
      )

      expect(result.current).toHaveProperty('submitVote')
      expect(result.current).toHaveProperty('votingLoading')
      expect(result.current).toHaveProperty('acknowledgeVoteResult')
      expect(result.current).toHaveProperty('processVotes')
      expect(Object.keys(result.current)).toHaveLength(4)
    })

    it('should have correct types for return values', () => {
      const { result } = renderHook(() =>
        useVotingMutations(
          'session1',
          'round1',
          0,
          'player1',
          'token123',
          votingState,
          votingStatus,
          mockRefetchVotingStatus
        )
      )

      expect(typeof result.current.submitVote).toBe('function')
      expect(typeof result.current.votingLoading).toBe('boolean')
      expect(typeof result.current.acknowledgeVoteResult).toBe('function')
      expect(typeof result.current.processVotes).toBe('function')
    })
  })
})
