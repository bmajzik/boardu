import { renderHook, act, waitFor } from '@testing-library/react'

// ------- Mock @redwoodjs/web -------
const mockUseQuery = jest.fn()
const mockUseSubscription = jest.fn()

jest.mock('@redwoodjs/web', () => ({
  useQuery: (...args) => mockUseQuery(...args),
  useSubscription: (...args) => mockUseSubscription(...args),
}))

// ------- Mock GraphQL queries -------
jest.mock('src/graphql', () => ({
  VOTING_STATUS_QUERY: 'VOTING_STATUS_QUERY',
  VOTING_STATUS_SUBSCRIPTION: 'VOTING_STATUS_SUBSCRIPTION',
}))

// ------- Import hook under test -------
import { useVotingFlow } from './useVotingFlow'

describe('useVotingFlow', () => {
  let votingState

  beforeEach(() => {
    jest.clearAllMocks()
    jest.useFakeTimers()

    // Default voting state mock
    votingState = {
      setVoteCounts: jest.fn(),
      setHasSubmittedVote: jest.fn(),
      showVotingResult: false,
      votingResult: null,
      setVotingResult: jest.fn(),
      setResultRoundId: jest.fn(),
      setShowVotingResult: jest.fn(),
      seenResultIds: [],
      setSeenResultIds: jest.fn(),
      setWinner: jest.fn(),
      setShowWinnerSnackbar: jest.fn(),
    }

    // Default mocks
    mockUseSubscription.mockReturnValue({ data: null })
    mockUseQuery.mockReturnValue({
      data: null,
      refetch: jest.fn(),
      loading: false,
      error: null,
    })
  })

  afterEach(() => {
    jest.runOnlyPendingTimers()
    jest.useRealTimers()
  })

  // ========== 1. BASIC FUNCTIONALITY ==========
  describe('Basic Functionality', () => {
    it('should call useSubscription with correct params', () => {
      renderHook(() =>
        useVotingFlow('session1', 'round1', 0, 'player1', votingState)
      )

      const [query, options] = mockUseSubscription.mock.calls[0]
      expect(query).toBe('VOTING_STATUS_SUBSCRIPTION')
      expect(options.variables).toEqual({
        sessionId: 'session1',
        roundId: 'round1',
      })
      expect(options.skip).toBe(false)
    })

    it('should call useQuery with correct params', () => {
      renderHook(() =>
        useVotingFlow('session1', 'round1', 0, 'player1', votingState)
      )

      const [query, options] = mockUseQuery.mock.calls[0]
      expect(query).toBe('VOTING_STATUS_QUERY')
      expect(options.variables).toEqual({
        sessionId: 'session1',
        roundId: 'round1',
        playerId: 'player1',
      })
      expect(options.skip).toBe(false)
      expect(options.pollInterval).toBe(1000)
      expect(options.fetchPolicy).toBe('network-only')
    })

    it('should skip subscription when currentRoundId is null', () => {
      renderHook(() =>
        useVotingFlow('session1', null, 0, 'player1', votingState)
      )

      const [, options] = mockUseSubscription.mock.calls[0]
      expect(options.skip).toBe(true)
    })

    it('should skip subscription when sessionId is null', () => {
      renderHook(() =>
        useVotingFlow(null, 'round1', 0, 'player1', votingState)
      )

      const [, options] = mockUseSubscription.mock.calls[0]
      expect(options.skip).toBe(true)
    })

    it('should skip query when currentRoundId is null', () => {
      renderHook(() =>
        useVotingFlow('session1', null, 0, 'player1', votingState)
      )

      const [, options] = mockUseQuery.mock.calls[0]
      expect(options.skip).toBe(true)
    })

    it('should skip query when sessionId is null', () => {
      renderHook(() =>
        useVotingFlow(null, 'round1', 0, 'player1', votingState)
      )

      const [, options] = mockUseQuery.mock.calls[0]
      expect(options.skip).toBe(true)
    })

    it('should skip query when playerId is null', () => {
      renderHook(() =>
        useVotingFlow('session1', 'round1', 0, null, votingState)
      )

      const [, options] = mockUseQuery.mock.calls[0]
      expect(options.skip).toBe(true)
    })
  })

  // ========== 2. VOTING STATUS - HYBRID MODE ==========
  describe('Voting Status - Hybrid Mode', () => {
    it('should return subscription data when available (real-time mode)', () => {
      const subscriptionData = {
        votingStatusChanged: {
          roundId: 'round1',
          votingComplete: true,
          hasVoted: true,
        },
      }

      mockUseSubscription.mockReturnValue({ data: subscriptionData })

      const { result } = renderHook(() =>
        useVotingFlow('session1', 'round1', 0, 'player1', votingState)
      )

      expect(result.current.votingStatus).toEqual(
        subscriptionData.votingStatusChanged
      )
    })

    it('should fallback to polling data when subscription is not available', () => {
      const pollingData = {
        getVotingStatus: {
          roundId: 'round1',
          votingComplete: false,
          hasVoted: false,
        },
      }

      mockUseSubscription.mockReturnValue({ data: null })
      mockUseQuery.mockReturnValue({
        data: pollingData,
        refetch: jest.fn(),
        loading: false,
        error: null,
      })

      const { result } = renderHook(() =>
        useVotingFlow('session1', 'round1', 0, 'player1', votingState)
      )

      expect(result.current.votingStatus).toEqual(pollingData.getVotingStatus)
    })

    it('should prefer subscription over polling when both available', () => {
      const subscriptionData = {
        votingStatusChanged: {
          roundId: 'round1',
          votingComplete: true,
          hasVoted: true,
        },
      }

      const pollingData = {
        getVotingStatus: {
          roundId: 'round1',
          votingComplete: false,
          hasVoted: false,
        },
      }

      mockUseSubscription.mockReturnValue({ data: subscriptionData })
      mockUseQuery.mockReturnValue({
        data: pollingData,
        refetch: jest.fn(),
        loading: false,
        error: null,
      })

      const { result } = renderHook(() =>
        useVotingFlow('session1', 'round1', 0, 'player1', votingState)
      )

      expect(result.current.votingStatus).toEqual(
        subscriptionData.votingStatusChanged
      )
    })

    it('should return undefined when neither subscription nor polling have data', () => {
      mockUseSubscription.mockReturnValue({ data: null })
      mockUseQuery.mockReturnValue({
        data: null,
        refetch: jest.fn(),
        loading: false,
        error: null,
      })

      const { result } = renderHook(() =>
        useVotingFlow('session1', 'round1', 0, 'player1', votingState)
      )

      expect(result.current.votingStatus).toBeUndefined()
    })
  })

  // ========== 3. REFETCH FUNCTION ==========
  describe('Refetch Function', () => {
    it('should return refetchVotingStatus function', () => {
      const mockRefetch = jest.fn()
      mockUseQuery.mockReturnValue({
        data: null,
        refetch: mockRefetch,
        loading: false,
        error: null,
      })

      const { result } = renderHook(() =>
        useVotingFlow('session1', 'round1', 0, 'player1', votingState)
      )

      expect(result.current.refetchVotingStatus).toBe(mockRefetch)
    })

    it('should call refetch when invoked', () => {
      const mockRefetch = jest.fn()
      mockUseQuery.mockReturnValue({
        data: null,
        refetch: mockRefetch,
        loading: false,
        error: null,
      })

      const { result } = renderHook(() =>
        useVotingFlow('session1', 'round1', 0, 'player1', votingState)
      )

      act(() => {
        result.current.refetchVotingStatus()
      })

      expect(mockRefetch).toHaveBeenCalled()
    })
  })

  // ========== 4. VOTE COUNTS UPDATE ==========
  describe('Vote Counts Update', () => {
    it('should update vote counts from votingStatus', () => {
      const votingStatusData = {
        getVotingStatus: {
          roundId: 'round1',
          currentVotes: [
            { playerId: 'player1', votes: 3 },
            { playerId: 'player2', votes: 1 },
          ],
          hasVoted: false,
        },
      }

      mockUseQuery.mockReturnValue({
        data: votingStatusData,
        refetch: jest.fn(),
        loading: false,
        error: null,
      })

      renderHook(() =>
        useVotingFlow('session1', 'round1', 0, 'player1', votingState)
      )

      expect(votingState.setVoteCounts).toHaveBeenCalled()
      const newCounts = votingState.setVoteCounts.mock.calls[0][0]
      expect(newCounts.get('player1')).toBe(3)
      expect(newCounts.get('player2')).toBe(1)
    })

    it('should sync hasSubmittedVote from server', () => {
      const votingStatusData = {
        getVotingStatus: {
          roundId: 'round1',
          currentVotes: [],
          hasVoted: true,
        },
      }

      mockUseQuery.mockReturnValue({
        data: votingStatusData,
        refetch: jest.fn(),
        loading: false,
        error: null,
      })

      renderHook(() =>
        useVotingFlow('session1', 'round1', 0, 'player1', votingState)
      )

      expect(votingState.setHasSubmittedVote).toHaveBeenCalledWith(true)
    })

    it('should not update counts if roundId does not match', () => {
      const votingStatusData = {
        getVotingStatus: {
          roundId: 'round2', // Different round
          currentVotes: [{ playerId: 'player1', votes: 3 }],
          hasVoted: true,
        },
      }

      mockUseQuery.mockReturnValue({
        data: votingStatusData,
        refetch: jest.fn(),
        loading: false,
        error: null,
      })

      renderHook(() =>
        useVotingFlow('session1', 'round1', 0, 'player1', votingState)
      )

      expect(votingState.setVoteCounts).not.toHaveBeenCalled()
      expect(votingState.setHasSubmittedVote).not.toHaveBeenCalled()
    })

    it('should not update counts if votingStatus is null', () => {
      mockUseQuery.mockReturnValue({
        data: null,
        refetch: jest.fn(),
        loading: false,
        error: null,
      })

      renderHook(() =>
        useVotingFlow('session1', 'round1', 0, 'player1', votingState)
      )

      expect(votingState.setVoteCounts).not.toHaveBeenCalled()
    })

    it('should handle empty currentVotes array', () => {
      const votingStatusData = {
        getVotingStatus: {
          roundId: 'round1',
          currentVotes: [],
          hasVoted: false,
        },
      }

      mockUseQuery.mockReturnValue({
        data: votingStatusData,
        refetch: jest.fn(),
        loading: false,
        error: null,
      })

      renderHook(() =>
        useVotingFlow('session1', 'round1', 0, 'player1', votingState)
      )

      expect(votingState.setVoteCounts).toHaveBeenCalled()
      const newCounts = votingState.setVoteCounts.mock.calls[0][0]
      expect(newCounts.size).toBe(0)
    })
  })

  // ========== 5. VOTE RESULT DISPLAY ==========
  describe('Vote Result Display', () => {
    it('should show vote result when available and not already showing', () => {
      const votingStatusData = {
        getVotingStatus: {
          roundId: 'round1',
          voteResult: {
            eliminatedPlayerId: 'player3',
            isTie: false,
          },
        },
      }

      mockUseQuery.mockReturnValue({
        data: votingStatusData,
        refetch: jest.fn(),
        loading: false,
        error: null,
      })

      renderHook(() =>
        useVotingFlow('session1', 'round1', 0, 'player1', votingState)
      )

      expect(votingState.setVotingResult).toHaveBeenCalledWith(
        votingStatusData.getVotingStatus.voteResult
      )
      expect(votingState.setResultRoundId).toHaveBeenCalledWith('round1')
      expect(votingState.setShowVotingResult).toHaveBeenCalledWith(true)
      expect(votingState.setSeenResultIds).toHaveBeenCalled()
    })

    it('should not show result if already showing', () => {
      const votingStatusData = {
        getVotingStatus: {
          roundId: 'round1',
          voteResult: {
            eliminatedPlayerId: 'player3',
            isTie: false,
          },
        },
      }

      const votingStateWithResult = {
        ...votingState,
        showVotingResult: true, // Already showing
      }

      mockUseQuery.mockReturnValue({
        data: votingStatusData,
        refetch: jest.fn(),
        loading: false,
        error: null,
      })

      renderHook(() =>
        useVotingFlow('session1', 'round1', 0, 'player1', votingStateWithResult)
      )

      expect(votingState.setVotingResult).not.toHaveBeenCalled()
    })

    it('should not show result if roundId does not match', () => {
      const votingStatusData = {
        getVotingStatus: {
          roundId: 'round2', // Different round
          voteResult: {
            eliminatedPlayerId: 'player3',
            isTie: false,
          },
        },
      }

      mockUseQuery.mockReturnValue({
        data: votingStatusData,
        refetch: jest.fn(),
        loading: false,
        error: null,
      })

      renderHook(() =>
        useVotingFlow('session1', 'round1', 0, 'player1', votingState)
      )

      expect(votingState.setVotingResult).not.toHaveBeenCalled()
    })

    it('should generate correct resultId for elimination', () => {
      const votingStatusData = {
        getVotingStatus: {
          roundId: 'round1',
          voteResult: {
            eliminatedPlayerId: 'player3',
            isTie: false,
          },
        },
      }

      mockUseQuery.mockReturnValue({
        data: votingStatusData,
        refetch: jest.fn(),
        loading: false,
        error: null,
      })

      renderHook(() =>
        useVotingFlow('session1', 'round1', 5, 'player1', votingState)
      )

      expect(votingState.setSeenResultIds).toHaveBeenCalledWith(
        expect.any(Function)
      )

      // Call the updater function
      const updaterFn = votingState.setSeenResultIds.mock.calls[0][0]
      const newIds = updaterFn([])
      expect(newIds).toEqual(['5-round1-eliminated-player3'])
    })

    it('should generate correct resultId for tie', () => {
      const votingStatusData = {
        getVotingStatus: {
          roundId: 'round1',
          voteResult: {
            isTie: true,
          },
        },
      }

      mockUseQuery.mockReturnValue({
        data: votingStatusData,
        refetch: jest.fn(),
        loading: false,
        error: null,
      })

      renderHook(() =>
        useVotingFlow('session1', 'round1', 3, 'player1', votingState)
      )

      const updaterFn = votingState.setSeenResultIds.mock.calls[0][0]
      const newIds = updaterFn([])
      expect(newIds).toEqual(['3-round1-tie'])
    })

    it('should not show result if already seen', () => {
      const votingStatusData = {
        getVotingStatus: {
          roundId: 'round1',
          voteResult: {
            eliminatedPlayerId: 'player3',
            isTie: false,
          },
        },
      }

      const votingStateWithSeen = {
        ...votingState,
        seenResultIds: ['0-round1-eliminated-player3'], // Already seen
      }

      mockUseQuery.mockReturnValue({
        data: votingStatusData,
        refetch: jest.fn(),
        loading: false,
        error: null,
      })

      renderHook(() =>
        useVotingFlow('session1', 'round1', 0, 'player1', votingStateWithSeen)
      )

      expect(votingState.setVotingResult).not.toHaveBeenCalled()
    })
  })

  // ========== 6. WINNER SNACKBAR ==========
  describe('Winner Snackbar', () => {
    it('should show winner snackbar after 5 seconds when game is over', () => {
      const votingResult = {
        gameOver: true,
        winner: 'CREW',
      }

      const votingStateWithResult = {
        ...votingState,
        votingResult,
        showVotingResult: true,
      }

      renderHook(() =>
        useVotingFlow('session1', 'round1', 0, 'player1', votingStateWithResult)
      )

      // Should not be called immediately
      expect(votingState.setWinner).not.toHaveBeenCalled()
      expect(votingState.setShowWinnerSnackbar).not.toHaveBeenCalled()

      // Advance timers by 5 seconds
      act(() => {
        jest.advanceTimersByTime(5000)
      })

      expect(votingState.setWinner).toHaveBeenCalledWith('CREW')
      expect(votingState.setShowWinnerSnackbar).toHaveBeenCalledWith(true)
    })

    it('should not show winner snackbar if game is not over', () => {
      const votingResult = {
        gameOver: false,
        winner: null,
      }

      const votingStateWithResult = {
        ...votingState,
        votingResult,
        showVotingResult: true,
      }

      renderHook(() =>
        useVotingFlow('session1', 'round1', 0, 'player1', votingStateWithResult)
      )

      act(() => {
        jest.advanceTimersByTime(5000)
      })

      expect(votingState.setWinner).not.toHaveBeenCalled()
      expect(votingState.setShowWinnerSnackbar).not.toHaveBeenCalled()
    })

    it('should not show winner snackbar if result is not showing', () => {
      const votingResult = {
        gameOver: true,
        winner: 'IMPOSTOR',
      }

      const votingStateWithResult = {
        ...votingState,
        votingResult,
        showVotingResult: false, // Not showing
      }

      renderHook(() =>
        useVotingFlow('session1', 'round1', 0, 'player1', votingStateWithResult)
      )

      act(() => {
        jest.advanceTimersByTime(5000)
      })

      expect(votingState.setWinner).not.toHaveBeenCalled()
      expect(votingState.setShowWinnerSnackbar).not.toHaveBeenCalled()
    })

    it('should cleanup timeout on unmount', () => {
      const votingResult = {
        gameOver: true,
        winner: 'CREW',
      }

      const votingStateWithResult = {
        ...votingState,
        votingResult,
        showVotingResult: true,
      }

      const { unmount } = renderHook(() =>
        useVotingFlow('session1', 'round1', 0, 'player1', votingStateWithResult)
      )

      const clearTimeoutSpy = jest.spyOn(global, 'clearTimeout')

      act(() => {
        unmount()
      })

      expect(clearTimeoutSpy).toHaveBeenCalled()
      clearTimeoutSpy.mockRestore()
    })

    it('should cleanup timeout when dependencies change', () => {
      const votingResult = {
        gameOver: true,
        winner: 'CREW',
      }

      const votingStateWithResult = {
        ...votingState,
        votingResult,
        showVotingResult: true,
      }

      const { rerender } = renderHook(
        ({ state }) => useVotingFlow('session1', 'round1', 0, 'player1', state),
        { initialProps: { state: votingStateWithResult } }
      )

      const clearTimeoutSpy = jest.spyOn(global, 'clearTimeout')

      // Change result
      const newVotingState = {
        ...votingStateWithResult,
        votingResult: { gameOver: true, winner: 'IMPOSTOR' },
      }

      act(() => {
        rerender({ state: newVotingState })
      })

      expect(clearTimeoutSpy).toHaveBeenCalled()
      clearTimeoutSpy.mockRestore()
    })
  })

  // ========== 7. EDGE CASES ==========
  describe('Edge Cases', () => {
    it('should handle undefined votingStatus', () => {
      mockUseQuery.mockReturnValue({
        data: undefined,
        refetch: jest.fn(),
        loading: false,
        error: null,
      })

      const { result } = renderHook(() =>
        useVotingFlow('session1', 'round1', 0, 'player1', votingState)
      )

      expect(result.current.votingStatus).toBeUndefined()
      expect(votingState.setVoteCounts).not.toHaveBeenCalled()
    })

    it('should handle votingStatus without currentVotes', () => {
      const votingStatusData = {
        getVotingStatus: {
          roundId: 'round1',
          hasVoted: false,
          // No currentVotes
        },
      }

      mockUseQuery.mockReturnValue({
        data: votingStatusData,
        refetch: jest.fn(),
        loading: false,
        error: null,
      })

      renderHook(() =>
        useVotingFlow('session1', 'round1', 0, 'player1', votingState)
      )

      expect(votingState.setVoteCounts).not.toHaveBeenCalled()
    })

    it('should handle empty sessionId', () => {
      renderHook(() =>
        useVotingFlow('', 'round1', 0, 'player1', votingState)
      )

      const [, queryOptions] = mockUseQuery.mock.calls[0]
      const [, subOptions] = mockUseSubscription.mock.calls[0]

      expect(queryOptions.skip).toBe(true)
      expect(subOptions.skip).toBe(true)
    })

    it('should handle empty currentRoundId', () => {
      renderHook(() => useVotingFlow('session1', '', 0, 'player1', votingState))

      const [, queryOptions] = mockUseQuery.mock.calls[0]
      const [, subOptions] = mockUseSubscription.mock.calls[0]

      expect(queryOptions.skip).toBe(true)
      expect(subOptions.skip).toBe(true)
    })

    it('should handle null winner in votingResult', () => {
      const votingResult = {
        gameOver: true,
        winner: null,
      }

      const votingStateWithResult = {
        ...votingState,
        votingResult,
        showVotingResult: true,
      }

      renderHook(() =>
        useVotingFlow('session1', 'round1', 0, 'player1', votingStateWithResult)
      )

      act(() => {
        jest.advanceTimersByTime(5000)
      })

      // Should not set winner if it's null
      expect(votingState.setWinner).not.toHaveBeenCalled()
    })
  })

  // ========== 8. RETURN VALUE STRUCTURE ==========
  describe('Return Value Structure', () => {
    it('should return votingStatus and refetchVotingStatus', () => {
      const mockRefetch = jest.fn()
      mockUseQuery.mockReturnValue({
        data: null,
        refetch: mockRefetch,
        loading: false,
        error: null,
      })

      const { result } = renderHook(() =>
        useVotingFlow('session1', 'round1', 0, 'player1', votingState)
      )

      expect(result.current).toHaveProperty('votingStatus')
      expect(result.current).toHaveProperty('refetchVotingStatus')
      expect(Object.keys(result.current)).toHaveLength(2)
    })
  })
})
