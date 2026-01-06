import { renderHook, act } from '@testing-library/react'

// ------- Import hook under test -------
import { useVotingState } from './useVotingState'

describe('useVotingState', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  // ========== 1. BASIC FUNCTIONALITY ==========
  describe('Basic Functionality', () => {
    it('should initialize with default values', () => {
      const { result } = renderHook(() =>
        useVotingState('round1', 'player1', 0)
      )

      // Voting states
      expect(result.current.selectedPlayerId).toBeNull()
      expect(result.current.hasSubmittedVote).toBe(false)
      expect(result.current.voteCounts).toBeInstanceOf(Map)
      expect(result.current.voteCounts.size).toBe(0)
      expect(result.current.hasProcessedVotes).toBe(false)

      // Dialogs and results
      expect(result.current.showVotingResult).toBe(false)
      expect(result.current.votingResult).toBeNull()
      expect(result.current.resultRoundId).toBeNull()
      expect(result.current.showEliminatedDialog).toBe(false)
      expect(result.current.showWinnerSnackbar).toBe(false)
      expect(result.current.winner).toBeNull()

      // Scroll overlays
      expect(result.current.showTopOverlay).toBe(false)
      expect(result.current.showBottomOverlay).toBe(false)

      // Seen results
      expect(result.current.seenResultIds).toEqual([])
    })

    it('should return all setter functions', () => {
      const { result } = renderHook(() =>
        useVotingState('round1', 'player1', 0)
      )

      expect(typeof result.current.setSelectedPlayerId).toBe('function')
      expect(typeof result.current.setHasSubmittedVote).toBe('function')
      expect(typeof result.current.setVoteCounts).toBe('function')
      expect(typeof result.current.setHasProcessedVotes).toBe('function')
      expect(typeof result.current.setShowVotingResult).toBe('function')
      expect(typeof result.current.setVotingResult).toBe('function')
      expect(typeof result.current.setResultRoundId).toBe('function')
      expect(typeof result.current.setShowEliminatedDialog).toBe('function')
      expect(typeof result.current.setShowWinnerSnackbar).toBe('function')
      expect(typeof result.current.setWinner).toBe('function')
      expect(typeof result.current.setShowTopOverlay).toBe('function')
      expect(typeof result.current.setShowBottomOverlay).toBe('function')
      expect(typeof result.current.setSeenResultIds).toBe('function')
    })
  })

  // ========== 2. VOTING STATES ==========
  describe('Voting States', () => {
    it('should update selectedPlayerId', () => {
      const { result } = renderHook(() =>
        useVotingState('round1', 'player1', 0)
      )

      act(() => {
        result.current.setSelectedPlayerId('player2')
      })

      expect(result.current.selectedPlayerId).toBe('player2')
    })

    it('should update hasSubmittedVote', () => {
      const { result } = renderHook(() =>
        useVotingState('round1', 'player1', 0)
      )

      act(() => {
        result.current.setHasSubmittedVote(true)
      })

      expect(result.current.hasSubmittedVote).toBe(true)
    })

    it('should update voteCounts Map', () => {
      const { result } = renderHook(() =>
        useVotingState('round1', 'player1', 0)
      )

      const newCounts = new Map()
      newCounts.set('player1', 3)
      newCounts.set('player2', 1)

      act(() => {
        result.current.setVoteCounts(newCounts)
      })

      expect(result.current.voteCounts).toBe(newCounts)
      expect(result.current.voteCounts.get('player1')).toBe(3)
      expect(result.current.voteCounts.get('player2')).toBe(1)
    })

    it('should update hasProcessedVotes', () => {
      const { result } = renderHook(() =>
        useVotingState('round1', 'player1', 0)
      )

      act(() => {
        result.current.setHasProcessedVotes(true)
      })

      expect(result.current.hasProcessedVotes).toBe(true)
    })
  })

  // ========== 3. DIALOG STATES ==========
  describe('Dialog States', () => {
    it('should update showVotingResult', () => {
      const { result } = renderHook(() =>
        useVotingState('round1', 'player1', 0)
      )

      act(() => {
        result.current.setShowVotingResult(true)
      })

      expect(result.current.showVotingResult).toBe(true)
    })

    it('should update votingResult', () => {
      const { result } = renderHook(() =>
        useVotingState('round1', 'player1', 0)
      )

      const votingResult = {
        eliminatedPlayerId: 'player3',
        isTie: false,
        voteCounts: [{ playerId: 'player3', votes: 5 }],
      }

      act(() => {
        result.current.setVotingResult(votingResult)
      })

      expect(result.current.votingResult).toEqual(votingResult)
    })

    it('should update resultRoundId', () => {
      const { result } = renderHook(() =>
        useVotingState('round1', 'player1', 0)
      )

      act(() => {
        result.current.setResultRoundId('round2')
      })

      expect(result.current.resultRoundId).toBe('round2')
    })

    it('should update showEliminatedDialog', () => {
      const { result } = renderHook(() =>
        useVotingState('round1', 'player1', 0)
      )

      act(() => {
        result.current.setShowEliminatedDialog(true)
      })

      expect(result.current.showEliminatedDialog).toBe(true)
    })

    it('should update showWinnerSnackbar', () => {
      const { result } = renderHook(() =>
        useVotingState('round1', 'player1', 0)
      )

      act(() => {
        result.current.setShowWinnerSnackbar(true)
      })

      expect(result.current.showWinnerSnackbar).toBe(true)
    })

    it('should update winner', () => {
      const { result } = renderHook(() =>
        useVotingState('round1', 'player1', 0)
      )

      act(() => {
        result.current.setWinner('CREW')
      })

      expect(result.current.winner).toBe('CREW')
    })
  })

  // ========== 4. SCROLL OVERLAY STATES ==========
  describe('Scroll Overlay States', () => {
    it('should update showTopOverlay', () => {
      const { result } = renderHook(() =>
        useVotingState('round1', 'player1', 0)
      )

      act(() => {
        result.current.setShowTopOverlay(true)
      })

      expect(result.current.showTopOverlay).toBe(true)
    })

    it('should update showBottomOverlay', () => {
      const { result } = renderHook(() =>
        useVotingState('round1', 'player1', 0)
      )

      act(() => {
        result.current.setShowBottomOverlay(true)
      })

      expect(result.current.showBottomOverlay).toBe(true)
    })
  })

  // ========== 5. SEEN RESULT IDS ==========
  describe('Seen Result IDs', () => {
    it('should update seenResultIds', () => {
      const { result } = renderHook(() =>
        useVotingState('round1', 'player1', 0)
      )

      const resultIds = ['0-round1-tie', '1-round2-eliminated-player3']

      act(() => {
        result.current.setSeenResultIds(resultIds)
      })

      expect(result.current.seenResultIds).toEqual(resultIds)
    })

    it('should append to seenResultIds using function updater', () => {
      const { result } = renderHook(() =>
        useVotingState('round1', 'player1', 0)
      )

      act(() => {
        result.current.setSeenResultIds(['0-round1-tie'])
      })

      act(() => {
        result.current.setSeenResultIds((prev) => [
          ...prev,
          '1-round2-eliminated-player3',
        ])
      })

      expect(result.current.seenResultIds).toEqual([
        '0-round1-tie',
        '1-round2-eliminated-player3',
      ])
    })
  })

  // ========== 6. AUTOMATIC RESET ON ROUND CHANGE ==========
  describe('Automatic Reset on Round Change', () => {
    it('should reset all states when currentRoundId changes', () => {
      const { result, rerender } = renderHook(
        ({ roundId, playerId, roundIndex }) =>
          useVotingState(roundId, playerId, roundIndex),
        {
          initialProps: {
            roundId: 'round1',
            playerId: 'player1',
            roundIndex: 0,
          },
        }
      )

      // Set some values
      act(() => {
        result.current.setSelectedPlayerId('player2')
        result.current.setHasSubmittedVote(true)
        result.current.setVoteCounts(new Map([['player1', 3]]))
        result.current.setHasProcessedVotes(true)
        result.current.setShowVotingResult(true)
        result.current.setVotingResult({ eliminatedPlayerId: 'player3' })
        result.current.setSeenResultIds(['0-round1-tie'])
      })

      // Change round
      rerender({ roundId: 'round2', playerId: 'player1', roundIndex: 1 })

      // All states should be reset
      expect(result.current.selectedPlayerId).toBeNull()
      expect(result.current.hasSubmittedVote).toBe(false)
      expect(result.current.voteCounts).toBeInstanceOf(Map)
      expect(result.current.voteCounts.size).toBe(0)
      expect(result.current.hasProcessedVotes).toBe(false)
      expect(result.current.showVotingResult).toBe(false)
      expect(result.current.votingResult).toBeNull()
      expect(result.current.seenResultIds).toEqual([])
    })

    it('should reset when currentRoundIndex changes', () => {
      const { result, rerender } = renderHook(
        ({ roundId, playerId, roundIndex }) =>
          useVotingState(roundId, playerId, roundIndex),
        {
          initialProps: {
            roundId: 'round1',
            playerId: 'player1',
            roundIndex: 0,
          },
        }
      )

      // Set some values
      act(() => {
        result.current.setSelectedPlayerId('player2')
        result.current.setHasSubmittedVote(true)
      })

      // Change round index (same roundId)
      rerender({ roundId: 'round1', playerId: 'player1', roundIndex: 1 })

      // States should be reset
      expect(result.current.selectedPlayerId).toBeNull()
      expect(result.current.hasSubmittedVote).toBe(false)
    })

    it('should reset when playerId changes', () => {
      const { result, rerender } = renderHook(
        ({ roundId, playerId, roundIndex }) =>
          useVotingState(roundId, playerId, roundIndex),
        {
          initialProps: {
            roundId: 'round1',
            playerId: 'player1',
            roundIndex: 0,
          },
        }
      )

      // Set some values
      act(() => {
        result.current.setSelectedPlayerId('player2')
        result.current.setHasSubmittedVote(true)
      })

      // Change playerId (same round)
      rerender({ roundId: 'round1', playerId: 'player2', roundIndex: 0 })

      // States should be reset
      expect(result.current.selectedPlayerId).toBeNull()
      expect(result.current.hasSubmittedVote).toBe(false)
    })

    it('should not reset dialogs and overlay states on round change', () => {
      const { result, rerender } = renderHook(
        ({ roundId, playerId, roundIndex }) =>
          useVotingState(roundId, playerId, roundIndex),
        {
          initialProps: {
            roundId: 'round1',
            playerId: 'player1',
            roundIndex: 0,
          },
        }
      )

      // Set dialog and overlay states
      act(() => {
        result.current.setShowEliminatedDialog(true)
        result.current.setShowWinnerSnackbar(true)
        result.current.setWinner('CREW')
        result.current.setShowTopOverlay(true)
        result.current.setShowBottomOverlay(true)
        result.current.setResultRoundId('round1')
      })

      // Change round
      rerender({ roundId: 'round2', playerId: 'player1', roundIndex: 1 })

      // These states should NOT be reset
      expect(result.current.showEliminatedDialog).toBe(true)
      expect(result.current.showWinnerSnackbar).toBe(true)
      expect(result.current.winner).toBe('CREW')
      expect(result.current.showTopOverlay).toBe(true)
      expect(result.current.showBottomOverlay).toBe(true)
      expect(result.current.resultRoundId).toBe('round1') // Not reset
    })

    it('should not reset when unrelated props change', () => {
      const { result, rerender } = renderHook(
        ({ roundId, playerId, roundIndex }) =>
          useVotingState(roundId, playerId, roundIndex),
        {
          initialProps: {
            roundId: 'round1',
            playerId: 'player1',
            roundIndex: 0,
          },
        }
      )

      // Set some values
      act(() => {
        result.current.setSelectedPlayerId('player2')
        result.current.setHasSubmittedVote(true)
      })

      const selectedPlayerBefore = result.current.selectedPlayerId
      const hasSubmittedBefore = result.current.hasSubmittedVote

      // Rerender with same props
      rerender({ roundId: 'round1', playerId: 'player1', roundIndex: 0 })

      // States should NOT be reset
      expect(result.current.selectedPlayerId).toBe(selectedPlayerBefore)
      expect(result.current.hasSubmittedVote).toBe(hasSubmittedBefore)
    })

    it('should handle null currentRoundId gracefully', () => {
      const { result } = renderHook(() => useVotingState(null, 'player1', 0))

      // Should initialize with default values
      expect(result.current.selectedPlayerId).toBeNull()
      expect(result.current.hasSubmittedVote).toBe(false)
    })

    it('should reset when currentRoundId changes from null to value', () => {
      const { result, rerender } = renderHook(
        ({ roundId, playerId, roundIndex }) =>
          useVotingState(roundId, playerId, roundIndex),
        {
          initialProps: {
            roundId: null,
            playerId: 'player1',
            roundIndex: 0,
          },
        }
      )

      // Set some values
      act(() => {
        result.current.setSelectedPlayerId('player2')
      })

      // Change from null to value
      rerender({ roundId: 'round1', playerId: 'player1', roundIndex: 0 })

      // States should be reset
      expect(result.current.selectedPlayerId).toBeNull()
    })
  })

  // ========== 7. EDGE CASES ==========
  describe('Edge Cases', () => {
    it('should handle undefined parameters', () => {
      const { result } = renderHook(() =>
        useVotingState(undefined, undefined, undefined)
      )

      expect(result.current.selectedPlayerId).toBeNull()
      expect(result.current.hasSubmittedVote).toBe(false)
    })

    it('should handle empty string roundId', () => {
      const { result } = renderHook(() => useVotingState('', 'player1', 0))

      expect(result.current.selectedPlayerId).toBeNull()
    })

    it('should handle negative round index', () => {
      const { result } = renderHook(() => useVotingState('round1', 'player1', -1))

      expect(result.current.selectedPlayerId).toBeNull()
    })

    it('should handle very large round index', () => {
      const { result } = renderHook(() =>
        useVotingState('round1', 'player1', 999999)
      )

      expect(result.current.selectedPlayerId).toBeNull()
    })

    it('should allow setting selectedPlayerId to null', () => {
      const { result } = renderHook(() =>
        useVotingState('round1', 'player1', 0)
      )

      act(() => {
        result.current.setSelectedPlayerId('player2')
      })

      expect(result.current.selectedPlayerId).toBe('player2')

      act(() => {
        result.current.setSelectedPlayerId(null)
      })

      expect(result.current.selectedPlayerId).toBeNull()
    })

    it('should allow clearing voteCounts Map', () => {
      const { result } = renderHook(() =>
        useVotingState('round1', 'player1', 0)
      )

      const counts = new Map([['player1', 3]])

      act(() => {
        result.current.setVoteCounts(counts)
      })

      expect(result.current.voteCounts.size).toBe(1)

      act(() => {
        result.current.setVoteCounts(new Map())
      })

      expect(result.current.voteCounts.size).toBe(0)
    })
  })

  // ========== 8. RETURN VALUE STRUCTURE ==========
  describe('Return Value Structure', () => {
    it('should return all expected properties', () => {
      const { result } = renderHook(() =>
        useVotingState('round1', 'player1', 0)
      )

      const expectedProps = [
        'selectedPlayerId',
        'setSelectedPlayerId',
        'hasSubmittedVote',
        'setHasSubmittedVote',
        'voteCounts',
        'setVoteCounts',
        'hasProcessedVotes',
        'setHasProcessedVotes',
        'showVotingResult',
        'setShowVotingResult',
        'votingResult',
        'setVotingResult',
        'resultRoundId',
        'setResultRoundId',
        'showEliminatedDialog',
        'setShowEliminatedDialog',
        'showWinnerSnackbar',
        'setShowWinnerSnackbar',
        'winner',
        'setWinner',
        'showTopOverlay',
        'setShowTopOverlay',
        'showBottomOverlay',
        'setShowBottomOverlay',
        'seenResultIds',
        'setSeenResultIds',
      ]

      expectedProps.forEach((prop) => {
        expect(result.current).toHaveProperty(prop)
      })
    })

    it('should have correct types for state values', () => {
      const { result } = renderHook(() =>
        useVotingState('round1', 'player1', 0)
      )

      // Null or string
      expect(
        result.current.selectedPlayerId === null ||
          typeof result.current.selectedPlayerId === 'string'
      ).toBe(true)

      // Boolean
      expect(typeof result.current.hasSubmittedVote).toBe('boolean')
      expect(typeof result.current.hasProcessedVotes).toBe('boolean')
      expect(typeof result.current.showVotingResult).toBe('boolean')
      expect(typeof result.current.showEliminatedDialog).toBe('boolean')
      expect(typeof result.current.showWinnerSnackbar).toBe('boolean')
      expect(typeof result.current.showTopOverlay).toBe('boolean')
      expect(typeof result.current.showBottomOverlay).toBe('boolean')

      // Map
      expect(result.current.voteCounts).toBeInstanceOf(Map)

      // Array
      expect(Array.isArray(result.current.seenResultIds)).toBe(true)
    })

    it('should have correct types for setter functions', () => {
      const { result } = renderHook(() =>
        useVotingState('round1', 'player1', 0)
      )

      expect(typeof result.current.setSelectedPlayerId).toBe('function')
      expect(typeof result.current.setHasSubmittedVote).toBe('function')
      expect(typeof result.current.setVoteCounts).toBe('function')
      expect(typeof result.current.setHasProcessedVotes).toBe('function')
      expect(typeof result.current.setShowVotingResult).toBe('function')
      expect(typeof result.current.setVotingResult).toBe('function')
      expect(typeof result.current.setResultRoundId).toBe('function')
      expect(typeof result.current.setShowEliminatedDialog).toBe('function')
      expect(typeof result.current.setShowWinnerSnackbar).toBe('function')
      expect(typeof result.current.setWinner).toBe('function')
      expect(typeof result.current.setShowTopOverlay).toBe('function')
      expect(typeof result.current.setShowBottomOverlay).toBe('function')
      expect(typeof result.current.setSeenResultIds).toBe('function')
    })
  })
})
