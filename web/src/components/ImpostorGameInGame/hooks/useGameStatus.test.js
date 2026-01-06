import { renderHook, act, waitFor } from '@testing-library/react'

// ------- Mock @redwoodjs/web -------
const mockUseQuery = jest.fn()

// Default return value for when no mock is specified
mockUseQuery.mockReturnValue({ data: null, loading: false, error: null })

jest.mock('@redwoodjs/web', () => ({
  useQuery: (...args) => mockUseQuery(...args),
}))

// ------- Mock GraphQL queries -------
jest.mock('src/graphql', () => ({
  IMPOSTOR_SESSION_STATUS_QUERY: 'IMPOSTOR_SESSION_STATUS_QUERY',
  IMPOSTOR_SESSION_PLAYERS_QUERY: 'IMPOSTOR_SESSION_PLAYERS_QUERY',
  GET_CURRENT_ROUND_QUERY: 'GET_CURRENT_ROUND_QUERY',
  VOTING_STATUS_QUERY: 'VOTING_STATUS_QUERY',
}))

// ------- Import hook under test -------
import { useGameStatus } from './useGameStatus'

describe('useGameStatus', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockUseQuery.mockReset()
  })

  // ========== 1. BASIC FUNCTIONALITY ==========
  describe('Basic Functionality', () => {
    it('should call useQuery 4 times initially (status, players, rounds, voting)', () => {
      mockUseQuery
        .mockReturnValueOnce({ data: null, loading: true, error: null })
        .mockReturnValueOnce({ data: null, loading: true, error: null })
        .mockReturnValueOnce({ data: null, loading: true, error: null })
        .mockReturnValueOnce({ data: null, loading: false, error: null })

      renderHook(() => useGameStatus('session1', 'player1'))

      // Should have 4 calls: status, players, rounds, voting
      expect(mockUseQuery).toHaveBeenCalledTimes(4)
    })

    it('should call IMPOSTOR_SESSION_STATUS_QUERY with correct params', () => {
      mockUseQuery
        .mockReturnValueOnce({ data: null, loading: true, error: null })
        .mockReturnValueOnce({ data: null, loading: true, error: null })
        .mockReturnValueOnce({ data: null, loading: true, error: null })
        .mockReturnValueOnce({ data: null, loading: false, error: null })

      renderHook(() => useGameStatus('session123', 'player456'))

      const [query, options] = mockUseQuery.mock.calls[0]
      expect(query).toBe('IMPOSTOR_SESSION_STATUS_QUERY')
      expect(options.variables).toEqual({ sessionId: 'session123' })
      expect(options.skip).toBe(false)
      expect(options.pollInterval).toBe(1500)
      expect(options.fetchPolicy).toBe('cache-and-network')
    })

    it('should call IMPOSTOR_SESSION_PLAYERS_QUERY with correct params', () => {
      mockUseQuery
        .mockReturnValueOnce({ data: null, loading: true, error: null })
        .mockReturnValueOnce({ data: null, loading: true, error: null })
        .mockReturnValueOnce({ data: null, loading: true, error: null })
        .mockReturnValueOnce({ data: null, loading: false, error: null })

      renderHook(() => useGameStatus('session789', 'player999'))

      const [query, options] = mockUseQuery.mock.calls[1]
      expect(query).toBe('IMPOSTOR_SESSION_PLAYERS_QUERY')
      expect(options.variables).toEqual({ sessionId: 'session789' })
      expect(options.skip).toBe(false)
      expect(options.pollInterval).toBe(1500)
      expect(options.fetchPolicy).toBe('cache-and-network')
    })

    it('should call GET_CURRENT_ROUND_QUERY with correct params', () => {
      mockUseQuery
        .mockReturnValueOnce({ data: null, loading: true, error: null })
        .mockReturnValueOnce({ data: null, loading: true, error: null })
        .mockReturnValueOnce({ data: null, loading: true, error: null })
        .mockReturnValueOnce({ data: null, loading: false, error: null })

      renderHook(() => useGameStatus('sessionABC', 'playerDEF'))

      const [query, options] = mockUseQuery.mock.calls[2]
      expect(query).toBe('GET_CURRENT_ROUND_QUERY')
      expect(options.variables).toEqual({ sessionId: 'sessionABC' })
      expect(options.skip).toBe(false)
      expect(options.pollInterval).toBe(1500)
      expect(options.fetchPolicy).toBe('cache-and-network')
    })

    it('should skip queries when sessionId is falsy', () => {
      mockUseQuery
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({ data: null, loading: false, error: null })

      renderHook(() => useGameStatus('', 'player1'))

      mockUseQuery.mock.calls.forEach((call) => {
        const [, options] = call
        expect(options.skip).toBe(true)
      })
    })

    it('should skip queries when sessionId is null', () => {
      mockUseQuery
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({ data: null, loading: false, error: null })

      renderHook(() => useGameStatus(null, 'player1'))

      mockUseQuery.mock.calls.forEach((call) => {
        const [, options] = call
        expect(options.skip).toBe(true)
      })
    })
  })

  // ========== 2. SESSION STATUS ==========
  describe('Session Status', () => {
    it('should return empty string for sessionStatus when data is null', () => {
      mockUseQuery
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({ data: null, loading: false, error: null })

      const { result } = renderHook(() => useGameStatus('session1', 'player1'))

      expect(result.current.sessionStatus).toBe('')
    })

    it('should return sessionStatus from data', () => {
      mockUseQuery
        .mockReturnValueOnce({
          data: { sessionById: { status: 'ACTIVE', winner: null } },
          loading: false,
          error: null,
        })
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({ data: null, loading: false, error: null })

      const { result } = renderHook(() => useGameStatus('session1', 'player1'))

      expect(result.current.sessionStatus).toBe('ACTIVE')
    })

    it('should return FINISHED sessionStatus', () => {
      mockUseQuery
        .mockReturnValueOnce({
          data: { sessionById: { status: 'FINISHED', winner: 'CREW' } },
          loading: false,
          error: null,
        })
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({ data: null, loading: false, error: null })

      const { result } = renderHook(() => useGameStatus('session1', 'player1'))

      expect(result.current.sessionStatus).toBe('FINISHED')
    })
  })

  // ========== 3. WINNER ==========
  describe('Winner', () => {
    it('should return null for winner when data is null', () => {
      mockUseQuery
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({ data: null, loading: false, error: null })

      const { result } = renderHook(() => useGameStatus('session1', 'player1'))

      expect(result.current.winner).toBe(null)
    })

    it('should return CREW winner', () => {
      mockUseQuery
        .mockReturnValueOnce({
          data: { sessionById: { status: 'FINISHED', winner: 'CREW' } },
          loading: false,
          error: null,
        })
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({ data: null, loading: false, error: null })

      const { result } = renderHook(() => useGameStatus('session1', 'player1'))

      expect(result.current.winner).toBe('CREW')
    })

    it('should return IMPOSTOR winner', () => {
      mockUseQuery
        .mockReturnValueOnce({
          data: { sessionById: { status: 'FINISHED', winner: 'IMPOSTOR' } },
          loading: false,
          error: null,
        })
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({ data: null, loading: false, error: null })

      const { result } = renderHook(() => useGameStatus('session1', 'player1'))

      expect(result.current.winner).toBe('IMPOSTOR')
    })
  })

  // ========== 4. PLAYERS ==========
  describe('Players', () => {
    it('should return empty array for players when data is null', () => {
      mockUseQuery
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({ data: null, loading: false, error: null })

      const { result } = renderHook(() => useGameStatus('session1', 'player1'))

      expect(result.current.players).toEqual([])
    })

    it('should return players from data', () => {
      const players = [
        { id: 'p1', name: 'Alice', playerStatus: 'IN_ROUND' },
        { id: 'p2', name: 'Bob', playerStatus: 'VOTING' },
      ]

      mockUseQuery
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({
          data: { sessionPlayers: players },
          loading: false,
          error: null,
        })
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({ data: null, loading: false, error: null })

      const { result } = renderHook(() => useGameStatus('session1', 'player1'))

      expect(result.current.players).toEqual(players)
    })

    it('should memoize players array (reference equality)', () => {
      const players = [{ id: 'p1', name: 'Alice', playerStatus: 'IN_ROUND' }]

      mockUseQuery
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({
          data: { sessionPlayers: players },
          loading: false,
          error: null,
        })
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({ data: null, loading: false, error: null })

      const { result, rerender } = renderHook(() => useGameStatus('session1', 'player1'))

      const firstPlayers = result.current.players

      // Mock same data on rerender
      mockUseQuery
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({
          data: { sessionPlayers: players },
          loading: false,
          error: null,
        })
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({ data: null, loading: false, error: null })

      rerender()

      expect(result.current.players).toBe(firstPlayers) // Same reference
    })
  })

  // ========== 5. CURRENT ROUND ==========
  describe('Current Round', () => {
    it('should return undefined for currentRound when no rounds', () => {
      mockUseQuery
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({
          data: { sessionById: { rounds: [] } },
          loading: false,
          error: null,
        })
        .mockReturnValueOnce({ data: null, loading: false, error: null })

      const { result } = renderHook(() => useGameStatus('session1', 'player1'))

      expect(result.current.currentRound).toBeUndefined()
    })

    it('should return ACTIVE round', () => {
      const activeRound = { id: 'r1', status: 'ACTIVE' }

      mockUseQuery
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({
          data: { sessionById: { rounds: [activeRound] } },
          loading: false,
          error: null,
        })
        .mockReturnValueOnce({ data: null, loading: false, error: null })

      const { result } = renderHook(() => useGameStatus('session1', 'player1'))

      expect(result.current.currentRound).toEqual(activeRound)
    })

    it('should return VOTING round', () => {
      const votingRound = { id: 'r2', status: 'VOTING' }

      mockUseQuery
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({
          data: { sessionById: { rounds: [votingRound] } },
          loading: false,
          error: null,
        })
        .mockReturnValueOnce({ data: null, loading: false, error: null })

      const { result } = renderHook(() => useGameStatus('session1', 'player1'))

      expect(result.current.currentRound).toEqual(votingRound)
    })

    it('should skip ENDED round and return most recent ACTIVE/VOTING', () => {
      const rounds = [
        { id: 'r1', status: 'ENDED' },
        { id: 'r2', status: 'ACTIVE' },
        { id: 'r3', status: 'ENDED' },
      ]

      mockUseQuery
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({
          data: { sessionById: { rounds } },
          loading: false,
          error: null,
        })
        .mockReturnValueOnce({ data: null, loading: false, error: null })

      const { result } = renderHook(() => useGameStatus('session1', 'player1'))

      expect(result.current.currentRound).toEqual({ id: 'r2', status: 'ACTIVE' })
    })

    it('should return most recent ACTIVE/VOTING round (from end of array)', () => {
      const rounds = [
        { id: 'r1', status: 'ENDED' },
        { id: 'r2', status: 'VOTING' },
        { id: 'r3', status: 'ACTIVE' },
      ]

      mockUseQuery
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({
          data: { sessionById: { rounds } },
          loading: false,
          error: null,
        })
        .mockReturnValueOnce({ data: null, loading: false, error: null })

      const { result } = renderHook(() => useGameStatus('session1', 'player1'))

      // Should return r3 (most recent from end)
      expect(result.current.currentRound).toEqual({ id: 'r3', status: 'ACTIVE' })
    })

    it('should return undefined currentRoundId when no current round', () => {
      mockUseQuery
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({
          data: { sessionById: { rounds: [] } },
          loading: false,
          error: null,
        })
        .mockReturnValueOnce({ data: null, loading: false, error: null })

      const { result } = renderHook(() => useGameStatus('session1', 'player1'))

      expect(result.current.currentRoundId).toBeUndefined()
    })

    it('should return currentRoundId from currentRound', () => {
      const activeRound = { id: 'round123', status: 'ACTIVE' }

      mockUseQuery
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({
          data: { sessionById: { rounds: [activeRound] } },
          loading: false,
          error: null,
        })
        .mockReturnValueOnce({ data: null, loading: false, error: null })

      const { result } = renderHook(() => useGameStatus('session1', 'player1'))

      expect(result.current.currentRoundId).toBe('round123')
    })
  })

  // ========== 6. VOTING STATUS ==========
  describe('Voting Status', () => {
    it('should call VOTING_STATUS_QUERY when currentRoundId exists', () => {
      mockUseQuery
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({
          data: { sessionById: { rounds: [{ id: 'r1', status: 'VOTING' }] } },
          loading: false,
          error: null,
        })
        .mockReturnValueOnce({
          data: { getVotingStatus: { votingComplete: true } },
          loading: false,
          error: null,
        })

      renderHook(() => useGameStatus('session1', 'player1'))

      expect(mockUseQuery).toHaveBeenCalledTimes(4)
      const [query, options] = mockUseQuery.mock.calls[3]
      expect(query).toBe('VOTING_STATUS_QUERY')
      expect(options.variables).toEqual({
        sessionId: 'session1',
        roundId: 'r1',
        playerId: 'player1',
      })
      expect(options.skip).toBe(false)
      expect(options.pollInterval).toBe(1500)
      expect(options.fetchPolicy).toBe('network-only')
    })

    it('should skip VOTING_STATUS_QUERY when no currentRoundId', () => {
      mockUseQuery
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({
          data: { sessionById: { rounds: [] } },
          loading: false,
          error: null,
        })
        .mockReturnValueOnce({ data: null, loading: false, error: null })

      renderHook(() => useGameStatus('session1', 'player1'))

      const [, options] = mockUseQuery.mock.calls[3]
      expect(options.skip).toBe(true)
    })

    it('should skip VOTING_STATUS_QUERY when sessionId is falsy', () => {
      mockUseQuery
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({ data: null, loading: false, error: null })

      renderHook(() => useGameStatus('', 'player1'))

      const [, options] = mockUseQuery.mock.calls[3]
      expect(options.skip).toBe(true)
    })

    it('should skip VOTING_STATUS_QUERY when playerId is falsy', () => {
      mockUseQuery
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({
          data: { sessionById: { rounds: [{ id: 'r1', status: 'ACTIVE' }] } },
          loading: false,
          error: null,
        })
        .mockReturnValueOnce({ data: null, loading: false, error: null })

      renderHook(() => useGameStatus('session1', ''))

      const [, options] = mockUseQuery.mock.calls[3]
      expect(options.skip).toBe(true)
    })

    it('should return votingStatus from data', () => {
      const votingStatus = { votingComplete: true, hasVoted: true }

      mockUseQuery
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({
          data: { sessionById: { rounds: [{ id: 'r1', status: 'VOTING' }] } },
          loading: false,
          error: null,
        })
        .mockReturnValueOnce({
          data: { getVotingStatus: votingStatus },
          loading: false,
          error: null,
        })

      const { result } = renderHook(() => useGameStatus('session1', 'player1'))

      expect(result.current.votingStatus).toEqual(votingStatus)
    })
  })

  // ========== 7. IMPOSTOR LEFT BANNER ==========
  describe('Impostor Left Banner', () => {
    it('should be false when sessionStatus is not FINISHED', () => {
      mockUseQuery
        .mockReturnValueOnce({
          data: { sessionById: { status: 'ACTIVE', winner: 'CREW' } },
          loading: false,
          error: null,
        })
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({ data: null, loading: false, error: null })

      const { result } = renderHook(() => useGameStatus('session1', 'player1'))

      expect(result.current.impostorLeftBanner).toBe(false)
    })

    it('should be false when winner is not CREW', () => {
      mockUseQuery
        .mockReturnValueOnce({
          data: { sessionById: { status: 'FINISHED', winner: 'IMPOSTOR' } },
          loading: false,
          error: null,
        })
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({ data: null, loading: false, error: null })

      const { result } = renderHook(() => useGameStatus('session1', 'player1'))

      expect(result.current.impostorLeftBanner).toBe(false)
    })

    it('should be true when sessionStatus is FINISHED and winner is CREW', () => {
      mockUseQuery
        .mockReturnValueOnce({
          data: { sessionById: { status: 'FINISHED', winner: 'CREW' } },
          loading: false,
          error: null,
        })
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({ data: null, loading: false, error: null })

      const { result } = renderHook(() => useGameStatus('session1', 'player1'))

      expect(result.current.impostorLeftBanner).toBe(true)
    })

    it('should memoize impostorLeftBanner (reference equality)', () => {
      mockUseQuery
        .mockReturnValueOnce({
          data: { sessionById: { status: 'FINISHED', winner: 'CREW' } },
          loading: false,
          error: null,
        })
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({ data: null, loading: false, error: null })

      const { result, rerender } = renderHook(() => useGameStatus('session1', 'player1'))

      const firstValue = result.current.impostorLeftBanner

      // Same data on rerender
      mockUseQuery
        .mockReturnValueOnce({
          data: { sessionById: { status: 'FINISHED', winner: 'CREW' } },
          loading: false,
          error: null,
        })
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({ data: null, loading: false, error: null })

      rerender()

      expect(result.current.impostorLeftBanner).toBe(firstValue)
    })
  })

  // ========== 8. SHOULD DISABLE ROUND END (Lines 124 and 200) ==========
  describe('Should Disable Round End', () => {
    it('should be true when current player not found', () => {
      mockUseQuery
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({
          data: {
            sessionPlayers: [{ id: 'p2', name: 'Bob', playerStatus: 'IN_ROUND' }],
          },
          loading: false,
          error: null,
        })
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({ data: null, loading: false, error: null })

      const { result } = renderHook(() => useGameStatus('session1', 'p1'))

      expect(result.current.shouldDisableRoundEnd).toBe(true)
    })

    it('should be true when current player is not IN_ROUND', () => {
      mockUseQuery
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({
          data: {
            sessionPlayers: [{ id: 'p1', name: 'Alice', playerStatus: 'VOTING' }],
          },
          loading: false,
          error: null,
        })
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({ data: null, loading: false, error: null })

      const { result } = renderHook(() => useGameStatus('session1', 'p1'))

      expect(result.current.shouldDisableRoundEnd).toBe(true)
    })

    it('should be true when player is VOTING and votingComplete is true (line 200)', () => {
      mockUseQuery
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({
          data: {
            sessionPlayers: [
              { id: 'p1', name: 'Alice', playerStatus: 'IN_ROUND' },
              { id: 'p2', name: 'Bob', playerStatus: 'VOTING' },
            ],
          },
          loading: false,
          error: null,
        })
        .mockReturnValueOnce({
          data: { sessionById: { rounds: [{ id: 'r1', status: 'VOTING' }] } },
          loading: false,
          error: null,
        })
        .mockReturnValueOnce({
          data: { getVotingStatus: { votingComplete: true } },
          loading: false,
          error: null,
        })

      const { result } = renderHook(() => useGameStatus('session1', 'p1'))

      expect(result.current.shouldDisableRoundEnd).toBe(true)
    })

    it('should be false when player is IN_ROUND and no voting players', () => {
      mockUseQuery
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({
          data: {
            sessionPlayers: [
              { id: 'p1', name: 'Alice', playerStatus: 'IN_ROUND' },
              { id: 'p2', name: 'Bob', playerStatus: 'IN_ROUND' },
            ],
          },
          loading: false,
          error: null,
        })
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({ data: null, loading: false, error: null })

      const { result } = renderHook(() => useGameStatus('session1', 'p1'))

      expect(result.current.shouldDisableRoundEnd).toBe(false)
    })

    it('should be false when player is IN_ROUND and voting not complete', () => {
      mockUseQuery
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({
          data: {
            sessionPlayers: [
              { id: 'p1', name: 'Alice', playerStatus: 'IN_ROUND' },
              { id: 'p2', name: 'Bob', playerStatus: 'VOTING' },
            ],
          },
          loading: false,
          error: null,
        })
        .mockReturnValueOnce({
          data: { sessionById: { rounds: [{ id: 'r1', status: 'VOTING' }] } },
          loading: false,
          error: null,
        })
        .mockReturnValueOnce({
          data: { getVotingStatus: { votingComplete: false } },
          loading: false,
          error: null,
        })

      const { result } = renderHook(() => useGameStatus('session1', 'p1'))

      expect(result.current.shouldDisableRoundEnd).toBe(false)
    })

    it('should be false when player is IN_ROUND and votingStatus is null', () => {
      mockUseQuery
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({
          data: {
            sessionPlayers: [
              { id: 'p1', name: 'Alice', playerStatus: 'IN_ROUND' },
              { id: 'p2', name: 'Bob', playerStatus: 'VOTING' },
            ],
          },
          loading: false,
          error: null,
        })
        .mockReturnValueOnce({
          data: { sessionById: { rounds: [{ id: 'r1', status: 'VOTING' }] } },
          loading: false,
          error: null,
        })
        .mockReturnValueOnce({ data: null, loading: false, error: null })

      const { result } = renderHook(() => useGameStatus('session1', 'p1'))

      expect(result.current.shouldDisableRoundEnd).toBe(false)
    })

    it('should memoize shouldDisableRoundEnd based on dependencies', () => {
      const players = [{ id: 'p1', name: 'Alice', playerStatus: 'IN_ROUND' }]

      mockUseQuery
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({
          data: { sessionPlayers: players },
          loading: false,
          error: null,
        })
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({ data: null, loading: false, error: null })

      const { result, rerender } = renderHook(() => useGameStatus('session1', 'p1'))

      const firstValue = result.current.shouldDisableRoundEnd

      // Same data on rerender
      mockUseQuery
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({
          data: { sessionPlayers: players },
          loading: false,
          error: null,
        })
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({ data: null, loading: false, error: null })

      rerender()

      expect(result.current.shouldDisableRoundEnd).toBe(firstValue)
    })
  })

  // ========== 9. EDGE CASES ==========
  describe('Edge Cases', () => {
    it('should handle missing sessionById gracefully', () => {
      mockUseQuery
        .mockReturnValueOnce({
          data: { sessionById: null },
          loading: false,
          error: null,
        })
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({ data: null, loading: false, error: null })

      const { result } = renderHook(() => useGameStatus('session1', 'player1'))

      expect(result.current.sessionStatus).toBe('')
      expect(result.current.winner).toBe(null)
    })

    it('should handle empty rounds array', () => {
      mockUseQuery
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({
          data: { sessionById: { rounds: [] } },
          loading: false,
          error: null,
        })
        .mockReturnValueOnce({ data: null, loading: false, error: null })

      const { result } = renderHook(() => useGameStatus('session1', 'player1'))

      expect(result.current.currentRound).toBeUndefined()
      expect(result.current.currentRoundId).toBeUndefined()
    })

    it('should handle null rounds', () => {
      mockUseQuery
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({
          data: { sessionById: { rounds: null } },
          loading: false,
          error: null,
        })
        .mockReturnValueOnce({ data: null, loading: false, error: null })

      const { result } = renderHook(() => useGameStatus('session1', 'player1'))

      expect(result.current.currentRound).toBeUndefined()
    })

    it('should handle undefined playerId', () => {
      mockUseQuery
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({
          data: {
            sessionPlayers: [{ id: 'p1', name: 'Alice', playerStatus: 'IN_ROUND' }],
          },
          loading: false,
          error: null,
        })
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({ data: null, loading: false, error: null })

      const { result } = renderHook(() => useGameStatus('session1', undefined))

      expect(result.current.shouldDisableRoundEnd).toBe(true)
    })

    it('should handle empty sessionPlayers', () => {
      mockUseQuery
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({
          data: { sessionPlayers: [] },
          loading: false,
          error: null,
        })
        .mockReturnValueOnce({ data: null, loading: false, error: null })
        .mockReturnValueOnce({ data: null, loading: false, error: null })

      const { result } = renderHook(() => useGameStatus('session1', 'player1'))

      expect(result.current.players).toEqual([])
      expect(result.current.shouldDisableRoundEnd).toBe(true)
    })
  })

  // ========== 10. RETURN VALUE STRUCTURE ==========
  describe('Return Value Structure', () => {
    it('should return all expected properties', () => {
      mockUseQuery
        .mockReturnValueOnce({
          data: { sessionById: { status: 'ACTIVE', winner: null } },
          loading: false,
          error: null,
        })
        .mockReturnValueOnce({
          data: { sessionPlayers: [{ id: 'p1', name: 'Alice', playerStatus: 'IN_ROUND' }] },
          loading: false,
          error: null,
        })
        .mockReturnValueOnce({
          data: { sessionById: { rounds: [{ id: 'r1', status: 'ACTIVE' }] } },
          loading: false,
          error: null,
        })
        .mockReturnValueOnce({
          data: { getVotingStatus: { votingComplete: false } },
          loading: false,
          error: null,
        })

      const { result } = renderHook(() => useGameStatus('session1', 'p1'))

      expect(result.current).toHaveProperty('sessionStatus')
      expect(result.current).toHaveProperty('winner')
      expect(result.current).toHaveProperty('players')
      expect(result.current).toHaveProperty('currentRound')
      expect(result.current).toHaveProperty('currentRoundId')
      expect(result.current).toHaveProperty('votingStatus')
      expect(result.current).toHaveProperty('impostorLeftBanner')
      expect(result.current).toHaveProperty('shouldDisableRoundEnd')
    })

    it('should have correct types for all return values', () => {
      mockUseQuery
        .mockReturnValueOnce({
          data: { sessionById: { status: 'ACTIVE', winner: null } },
          loading: false,
          error: null,
        })
        .mockReturnValueOnce({
          data: { sessionPlayers: [{ id: 'p1', name: 'Alice', playerStatus: 'IN_ROUND' }] },
          loading: false,
          error: null,
        })
        .mockReturnValueOnce({
          data: { sessionById: { rounds: [{ id: 'r1', status: 'ACTIVE' }] } },
          loading: false,
          error: null,
        })
        .mockReturnValueOnce({
          data: { getVotingStatus: { votingComplete: false } },
          loading: false,
          error: null,
        })

      const { result } = renderHook(() => useGameStatus('session1', 'p1'))

      expect(typeof result.current.sessionStatus).toBe('string')
      expect(Array.isArray(result.current.players)).toBe(true)
      expect(typeof result.current.currentRoundId).toBe('string')
      expect(typeof result.current.impostorLeftBanner).toBe('boolean')
      expect(typeof result.current.shouldDisableRoundEnd).toBe('boolean')
    })
  })
})
