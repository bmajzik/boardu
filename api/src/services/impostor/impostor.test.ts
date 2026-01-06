import { GraphQLError } from 'graphql'

import { db } from 'src/lib/db'

import {
  startSession,
  joinSession,
  startRound,
  leaveSession,
  cancelEmptySession,
  submitVote,
  processVoteResults,
  getVotingStatus,
  sessionById,
  sessionPlayers,
  wordPairs,
  myAssignment,
} from './impostor'

// Mock database
jest.mock('src/lib/db', () => ({
  db: {
    gameSession: {
      findUnique: jest.fn(),
      upsert: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    sessionPlayer: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      deleteMany: jest.fn(),
      count: jest.fn(),
    },
    round: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
    },
    wordPair: {
      findMany: jest.fn(),
    },
    wordPairTranslation: {
      findMany: jest.fn(),
    },
    roundAssignment: {
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
    },
    vote: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      deleteMany: jest.fn(),
    },
    $transaction: jest.fn(),
  },
}))

// Mock logger to suppress logs during tests
jest.mock('src/lib/logger', () => ({
  logger: {
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  },
}))

// Mock PubSub for GraphQL subscriptions
jest.mock('@redwoodjs/realtime', () => ({
  pubSub: {
    publish: jest.fn(),
  },
}))

// Mock rate limiting to prevent test interference
jest.mock('src/lib/rateLimit', () => ({
  checkRateLimit: jest.fn().mockResolvedValue(undefined),
  getRateLimitStatus: jest.fn().mockReturnValue({
    allowed: true,
    remaining: 10,
    resetAt: Date.now() + 10000,
  }),
  clearRateLimit: jest.fn(),
  clearAllRateLimits: jest.fn(),
}))

describe('impostor service', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    jest.clearAllTimers()
    jest.useFakeTimers()
  })

  afterEach(() => {
    jest.clearAllTimers()
    jest.useRealTimers()
  })

  // =========================
  // QUERY TESTS
  // =========================

  describe('sessionById', () => {
    it('returns session with rounds', async () => {
      const mockSession = {
        sessionId: 'test-session',
        gameKey: 'impostor',
        status: 'LOBBY',
        rounds: [
          { id: 'round1', status: 'ACTIVE', index: 0 },
          { id: 'round2', status: 'ENDED', index: 1 },
        ],
      }

      ;(db.gameSession.findUnique as jest.Mock).mockResolvedValue(mockSession)

      const result = await sessionById({ sessionId: 'test-session' })

      expect(result).toEqual(mockSession)
      expect(db.gameSession.findUnique).toHaveBeenCalledWith({
        where: { sessionId: 'test-session' },
        include: {
          rounds: {
            orderBy: { index: 'desc' },
            select: {
              id: true,
              status: true,
              index: true,
            },
          },
        },
      })
    })
  })

  describe('sessionPlayers', () => {
    it('returns players ordered by joinedAt', async () => {
      const mockPlayers = [
        { id: 'p1', name: 'Alice', joinedAt: new Date('2024-01-01') },
        { id: 'p2', name: 'Bob', joinedAt: new Date('2024-01-02') },
      ]

      ;(db.sessionPlayer.findMany as jest.Mock).mockResolvedValue(mockPlayers)

      const result = await sessionPlayers({ sessionId: 'test-session' })

      expect(result).toEqual(mockPlayers)
      expect(db.sessionPlayer.findMany).toHaveBeenCalledWith({
        where: { sessionId: 'test-session' },
        orderBy: { joinedAt: 'asc' },
      })
    })
  })

  describe('wordPairs', () => {
    it('returns active word pairs with translations', async () => {
      const mockPairs = [
        {
          id: 'wp1',
          translations: [{ locale: 'en', first: 'dog', second: 'cat' }],
        },
      ]

      ;(db.wordPair.findMany as jest.Mock).mockResolvedValue(mockPairs)

      const result = await wordPairs({ locale: 'en' })

      expect(result).toEqual(mockPairs)
      expect(db.wordPair.findMany).toHaveBeenCalledWith({
        where: { isActive: true },
        orderBy: { createdAt: 'asc' },
        include: { translations: { where: { locale: 'en' } } },
      })
    })

    it('returns all translations when no locale specified', async () => {
      const mockPairs = [{ id: 'wp1', translations: [] }]

      ;(db.wordPair.findMany as jest.Mock).mockResolvedValue(mockPairs)

      const result = await wordPairs({ locale: null })

      expect(result).toEqual(mockPairs)
      expect(db.wordPair.findMany).toHaveBeenCalledWith({
        where: { isActive: true },
        orderBy: { createdAt: 'asc' },
        include: { translations: true },
      })
    })
  })

  describe('myAssignment', () => {
    it('returns crew member word', async () => {
      const mockPlayer = {
        id: 'p1',
        token: 'token123',
        sessionId: 'test-session',
      }
      const mockRound = { id: 'round1', wordPairId: 'wp1' }
      const mockAssignment = { isImpostor: false }
      const mockTranslation = { first: 'dog', second: 'cat' }

      ;(db.sessionPlayer.findUnique as jest.Mock).mockResolvedValue(mockPlayer)
      ;(db.round.findFirst as jest.Mock).mockResolvedValue(mockRound)
      ;(db.roundAssignment.findUnique as jest.Mock).mockResolvedValue(
        mockAssignment
      )
      ;(db.wordPairTranslation.findMany as jest.Mock).mockResolvedValue([
        { locale: 'en', ...mockTranslation },
      ])

      const result = await myAssignment({
        sessionId: 'test-session',
        playerId: 'p1',
        token: 'token123',
        locale: 'en',
        fallbackLocale: 'en',
      })

      expect(result).toEqual({
        roundId: 'round1',
        word: 'dog', // crew gets first word
      })
    })

    it('returns impostor word', async () => {
      const mockPlayer = {
        id: 'p1',
        token: 'token456',
        sessionId: 'test-session',
      }
      const mockRound = { id: 'round1', wordPairId: 'wp1' }
      const mockAssignment = { isImpostor: true }
      const mockTranslation = { first: 'dog', second: 'cat' }

      ;(db.sessionPlayer.findUnique as jest.Mock).mockResolvedValue(mockPlayer)
      ;(db.round.findFirst as jest.Mock).mockResolvedValue(mockRound)
      ;(db.roundAssignment.findUnique as jest.Mock).mockResolvedValue(
        mockAssignment
      )
      ;(db.wordPairTranslation.findMany as jest.Mock).mockResolvedValue([
        { locale: 'en', ...mockTranslation },
      ])

      const result = await myAssignment({
        sessionId: 'test-session',
        playerId: 'p1',
        token: 'token456',
        locale: 'en',
        fallbackLocale: 'en',
      })

      expect(result).toEqual({
        roundId: 'round1',
        word: 'cat', // impostor gets second word
      })
    })

    it('returns null when no round exists', async () => {
      const mockPlayer = {
        id: 'p1',
        token: 'token789',
        sessionId: 'test-session',
      }

      ;(db.sessionPlayer.findUnique as jest.Mock).mockResolvedValue(mockPlayer)
      ;(db.round.findFirst as jest.Mock).mockResolvedValue(null)

      const result = await myAssignment({
        sessionId: 'test-session',
        playerId: 'p1',
        token: 'token789',
        locale: 'en',
      })

      expect(result).toBeNull()
    })
  })

  // =========================
  // MUTATION TESTS
  // =========================

  describe('startSession', () => {
    it('creates a new session', async () => {
      const mockSession = {
        sessionId: 'test-session',
        gameKey: 'impostor',
        status: 'LOBBY',
        currentRoundIndex: 0,
      }

      ;(db.gameSession.upsert as jest.Mock).mockResolvedValue(mockSession)

      const result = await startSession({
        gameKey: 'impostor',
        sessionId: 'test-session',
      })

      expect(result).toEqual(mockSession)
      expect(db.gameSession.upsert).toHaveBeenCalledWith({
        where: { sessionId: 'test-session' },
        update: {},
        create: {
          gameKey: 'impostor',
          sessionId: 'test-session',
          status: 'LOBBY',
          currentRoundIndex: 0,
        },
      })
    })
  })

  describe('joinSession', () => {
    it('allows first player to join as host', async () => {
      const mockSession = { sessionId: 'test-session' }
      const mockPlayer = {
        id: 'p1',
        sessionId: 'test-session',
        name: 'Alice',
        isHost: true,
        isEliminated: false,
        eliminatedAt: null,
        eliminationReason: null,
        joinedAt: new Date(),
        token: 'token123',
      }

      ;(db.gameSession.findUnique as jest.Mock).mockResolvedValue(mockSession)
      ;(db.sessionPlayer.findFirst as jest.Mock).mockResolvedValue(null) // no host yet
      ;(db.sessionPlayer.create as jest.Mock).mockResolvedValue(mockPlayer)

      const result = await joinSession({
        sessionId: 'test-session',
        name: 'Alice',
      })

      expect(result.player.isHost).toBe(true)
      expect(result.token).toBe('token123')
      expect(db.sessionPlayer.create).toHaveBeenCalledWith({
        data: {
          sessionId: 'test-session',
          name: 'Alice',
          isHost: true,
        },
        select: expect.any(Object),
      })
    })

    it('allows subsequent players to join as non-host', async () => {
      const mockSession = { sessionId: 'test-session' }
      const mockHost = { id: 'host1' }
      const mockPlayer = {
        id: 'p2',
        sessionId: 'test-session',
        name: 'Bob',
        isHost: false,
        isEliminated: false,
        eliminatedAt: null,
        eliminationReason: null,
        joinedAt: new Date(),
        token: 'token456',
      }

      ;(db.gameSession.findUnique as jest.Mock).mockResolvedValue(mockSession)
      ;(db.sessionPlayer.findFirst as jest.Mock).mockResolvedValue(mockHost) // host exists
      ;(db.sessionPlayer.create as jest.Mock).mockResolvedValue(mockPlayer)

      const result = await joinSession({
        sessionId: 'test-session',
        name: 'Bob',
      })

      expect(result.player.isHost).toBe(false)
      expect(result.token).toBe('token456')
    })

    it('throws error when session not found', async () => {
      ;(db.gameSession.findUnique as jest.Mock).mockResolvedValue(null)

      await expect(
        joinSession({ sessionId: 'invalid-session', name: 'Alice' })
      ).rejects.toThrow('Session not found')
    })

    it('throws GraphQLError for empty name', async () => {
      const mockSession = { sessionId: 'test-session' }
      ;(db.gameSession.findUnique as jest.Mock).mockResolvedValue(mockSession)

      await expect(
        joinSession({ sessionId: 'test-session', name: '   ' })
      ).rejects.toThrow(GraphQLError)

      await expect(
        joinSession({ sessionId: 'test-session', name: '   ' })
      ).rejects.toMatchObject({
        extensions: { code: 'BAD_USER_INPUT', field: 'name' },
      })
    })

    it('throws GraphQLError when name is taken', async () => {
      const mockSession = { sessionId: 'test-session' }
      ;(db.gameSession.findUnique as jest.Mock).mockResolvedValue(mockSession)
      ;(db.sessionPlayer.findFirst as jest.Mock).mockResolvedValue(null)
      ;(db.sessionPlayer.create as jest.Mock).mockRejectedValue({
        code: 'P2002', // Prisma unique constraint violation
      })

      await expect(
        joinSession({ sessionId: 'test-session', name: 'Alice' })
      ).rejects.toThrow(GraphQLError)

      await expect(
        joinSession({ sessionId: 'test-session', name: 'Alice' })
      ).rejects.toMatchObject({
        extensions: { code: 'NAME_TAKEN', field: 'name' },
      })
    })

    it('normalizes whitespace in player names', async () => {
      const mockSession = { sessionId: 'test-session' }
      const mockPlayer = {
        id: 'p1',
        sessionId: 'test-session',
        name: 'Alice Bob',
        isHost: true,
        isEliminated: false,
        eliminatedAt: null,
        eliminationReason: null,
        joinedAt: new Date(),
        token: 'token123',
      }

      ;(db.gameSession.findUnique as jest.Mock).mockResolvedValue(mockSession)
      ;(db.sessionPlayer.findFirst as jest.Mock).mockResolvedValue(null)
      ;(db.sessionPlayer.create as jest.Mock).mockResolvedValue(mockPlayer)

      await joinSession({
        sessionId: 'test-session',
        name: '  Alice   Bob  ',
      })

      expect(db.sessionPlayer.create).toHaveBeenCalledWith({
        data: {
          sessionId: 'test-session',
          name: 'Alice Bob', // normalized
          isHost: true,
        },
        select: expect.any(Object),
      })
    })
  })

  describe('startRound', () => {
    it('creates a new round with random impostor', async () => {
      const mockSession = { sessionId: 'test-session', currentRoundIndex: 0 }
      const mockHost = {
        id: 'p1',
        token: 'token123',
        sessionId: 'test-session',
        isHost: true,
        name: 'Host',
      }
      const mockPlayers = [
        { id: 'p1', joinedAt: new Date() },
        { id: 'p2', joinedAt: new Date() },
        { id: 'p3', joinedAt: new Date() },
      ]
      const mockWordPair = { id: 'wp1' }
      const mockRound = {
        id: 'round1',
        sessionId: 'test-session',
        index: 0,
        status: 'ACTIVE',
      }

      ;(db.sessionPlayer.findUnique as jest.Mock).mockResolvedValue(mockHost)
      ;(db.gameSession.findUnique as jest.Mock).mockResolvedValue(mockSession)
      ;(db.sessionPlayer.findMany as jest.Mock).mockResolvedValue(mockPlayers)
      ;(db.wordPair.findMany as jest.Mock).mockResolvedValue([mockWordPair])
      ;(db.$transaction as jest.Mock).mockImplementation(async (callback) => {
        const tx = {
          round: {
            updateMany: jest.fn(),
            create: jest.fn().mockResolvedValue(mockRound),
          },
          roundAssignment: {
            create: jest.fn(),
          },
          gameSession: {
            update: jest.fn(),
          },
          sessionPlayer: {
            updateMany: jest.fn(),
          },
        }
        return await callback(tx)
      })

      const result = await startRound({
        sessionId: 'test-session',
        playerId: 'p1',
        token: 'token123',
      })

      expect(result).toEqual(mockRound)
    })

    it('throws error when session not found', async () => {
      const mockHost = {
        id: 'p1',
        token: 'token123',
        sessionId: 'invalid-session',
        isHost: true,
        name: 'Host',
      }

      ;(db.sessionPlayer.findUnique as jest.Mock).mockResolvedValue(mockHost)
      ;(db.gameSession.findUnique as jest.Mock).mockResolvedValue(null)

      await expect(
        startRound({
          sessionId: 'invalid-session',
          playerId: 'p1',
          token: 'token123',
        })
      ).rejects.toThrow('Session not found')
    })

    it('throws error when less than 3 players', async () => {
      const mockSession = { sessionId: 'test-session', currentRoundIndex: 0 }
      const mockHost = {
        id: 'p1',
        token: 'token123',
        sessionId: 'test-session',
        isHost: true,
        name: 'Host',
      }
      const mockPlayers = [
        { id: 'p1', joinedAt: new Date() },
        { id: 'p2', joinedAt: new Date() },
      ]

      ;(db.sessionPlayer.findUnique as jest.Mock).mockResolvedValue(mockHost)
      ;(db.gameSession.findUnique as jest.Mock).mockResolvedValue(mockSession)
      ;(db.sessionPlayer.findMany as jest.Mock).mockResolvedValue(mockPlayers)

      await expect(
        startRound({
          sessionId: 'test-session',
          playerId: 'p1',
          token: 'token123',
        })
      ).rejects.toThrow('Need at least 3 players')
    })

    it('throws error when no active word pairs', async () => {
      const mockSession = { sessionId: 'test-session', currentRoundIndex: 0 }
      const mockHost = {
        id: 'p1',
        token: 'token123',
        sessionId: 'test-session',
        isHost: true,
        name: 'Host',
      }
      const mockPlayers = [
        { id: 'p1', joinedAt: new Date() },
        { id: 'p2', joinedAt: new Date() },
        { id: 'p3', joinedAt: new Date() },
      ]

      ;(db.sessionPlayer.findUnique as jest.Mock).mockResolvedValue(mockHost)
      ;(db.gameSession.findUnique as jest.Mock).mockResolvedValue(mockSession)
      ;(db.sessionPlayer.findMany as jest.Mock).mockResolvedValue(mockPlayers)
      ;(db.wordPair.findMany as jest.Mock).mockResolvedValue([])

      await expect(
        startRound({
          sessionId: 'test-session',
          playerId: 'p1',
          token: 'token123',
        })
      ).rejects.toThrow('No active word pairs')
    })

    it('closes previous rounds when starting new round', async () => {
      const mockSession = { sessionId: 'test-session', currentRoundIndex: 1 }
      const mockHost = {
        id: 'p1',
        token: 'token123',
        sessionId: 'test-session',
        isHost: true,
        name: 'Host',
      }
      const mockPlayers = [
        { id: 'p1', joinedAt: new Date() },
        { id: 'p2', joinedAt: new Date() },
        { id: 'p3', joinedAt: new Date() },
      ]
      const mockWordPair = { id: 'wp1' }
      const mockRound = { id: 'round2', sessionId: 'test-session', index: 1 }

      ;(db.sessionPlayer.findUnique as jest.Mock).mockResolvedValue(mockHost)
      ;(db.gameSession.findUnique as jest.Mock).mockResolvedValue(mockSession)
      ;(db.sessionPlayer.findMany as jest.Mock).mockResolvedValue(mockPlayers)
      ;(db.wordPair.findMany as jest.Mock).mockResolvedValue([mockWordPair])

      const mockTx = {
        round: {
          updateMany: jest.fn(),
          create: jest.fn().mockResolvedValue(mockRound),
        },
        roundAssignment: {
          create: jest.fn(),
        },
        gameSession: {
          update: jest.fn(),
        },
        sessionPlayer: {
          updateMany: jest.fn(),
        },
      }

      ;(db.$transaction as jest.Mock).mockImplementation(async (callback) => {
        return await callback(mockTx)
      })

      await startRound({
        sessionId: 'test-session',
        playerId: 'p1',
        token: 'token123',
      })

      // Verify previous rounds are closed
      expect(mockTx.round.updateMany).toHaveBeenCalledWith({
        where: {
          sessionId: 'test-session',
          status: { in: ['ACTIVE', 'VOTING'] },
        },
        data: {
          status: 'ENDED',
          endedAt: expect.any(Date),
        },
      })
    })
  })

  describe('leaveSession', () => {
    it('sets status to CANCELLED when last player leaves from LOBBY', async () => {
      const mockPlayer = {
        id: 'p1',
        token: 'token123',
        sessionId: 'test-session',
      }
      const mockSession = { status: 'LOBBY' }

      ;(db.sessionPlayer.findUnique as jest.Mock).mockResolvedValue(mockPlayer)
      ;(db.gameSession.findUnique as jest.Mock).mockResolvedValue(mockSession)
      ;(db.round.findFirst as jest.Mock).mockResolvedValue(null)
      ;(db.sessionPlayer.delete as jest.Mock).mockResolvedValue({ id: 'p1' })
      ;(db.sessionPlayer.count as jest.Mock).mockResolvedValue(0)
      ;(db.gameSession.update as jest.Mock).mockResolvedValue({})

      const result = await leaveSession({
        sessionId: 'test-session',
        playerId: 'p1',
        token: 'token123',
      })

      expect(result).toEqual({
        success: true,
        impostorLeft: false,
        sessionEmpty: true,
      })

      expect(db.gameSession.update).toHaveBeenCalledWith({
        where: { sessionId: 'test-session' },
        data: {
          status: 'CANCELLED',
          finishedAt: expect.any(Date),
        },
      })
    })

    it('sets status to FINISHED with winner=CANCELLED when last player leaves from IN_ROUND', async () => {
      const mockPlayer = {
        id: 'p1',
        token: 'token123',
        sessionId: 'test-session',
      }
      const mockSession = { status: 'IN_ROUND' }
      const mockRound = {
        id: 'round1',
        impostorPlayerId: 'p2',
        status: 'ACTIVE',
      }

      ;(db.sessionPlayer.findUnique as jest.Mock).mockResolvedValue(mockPlayer)
      ;(db.gameSession.findUnique as jest.Mock).mockResolvedValue(mockSession)
      ;(db.round.findFirst as jest.Mock).mockResolvedValue(mockRound)
      ;(db.sessionPlayer.delete as jest.Mock).mockResolvedValue({ id: 'p1' })
      ;(db.sessionPlayer.count as jest.Mock).mockResolvedValue(0)
      ;(db.gameSession.update as jest.Mock).mockResolvedValue({})
      ;(db.round.updateMany as jest.Mock).mockResolvedValue({})

      const result = await leaveSession({
        sessionId: 'test-session',
        playerId: 'p1',
        token: 'token123',
      })

      expect(result).toEqual({
        success: true,
        impostorLeft: false,
        sessionEmpty: true,
      })

      expect(db.gameSession.update).toHaveBeenCalledWith({
        where: { sessionId: 'test-session' },
        data: {
          status: 'FINISHED',
          winner: 'CANCELLED',
          finishedAt: expect.any(Date),
        },
      })

      expect(db.round.updateMany).toHaveBeenCalledWith({
        where: { sessionId: 'test-session', NOT: { status: 'ENDED' } },
        data: { status: 'ENDED', endedAt: expect.any(Date) },
      })
    })

    it('ends game with crew win when impostor leaves', async () => {
      const mockPlayer = {
        id: 'p1',
        token: 'token123',
        sessionId: 'test-session',
      }
      const mockSession = { status: 'IN_ROUND' }
      const mockRound = {
        id: 'round1',
        impostorPlayerId: 'p1',
        status: 'ACTIVE',
      }

      ;(db.sessionPlayer.findUnique as jest.Mock).mockResolvedValue(mockPlayer)
      ;(db.gameSession.findUnique as jest.Mock).mockResolvedValue(mockSession)
      ;(db.round.findFirst as jest.Mock).mockResolvedValue(mockRound)
      ;(db.sessionPlayer.delete as jest.Mock).mockResolvedValue({ id: 'p1' })
      ;(db.sessionPlayer.count as jest.Mock).mockResolvedValue(2)
      ;(db.$transaction as jest.Mock).mockImplementation(async (callback) => {
        const tx = {
          gameSession: {
            update: jest.fn(),
          },
          round: {
            updateMany: jest.fn(),
          },
        }
        return await callback(tx)
      })

      const result = await leaveSession({
        sessionId: 'test-session',
        playerId: 'p1',
        token: 'token123',
      })

      expect(result).toEqual({
        success: true,
        impostorLeft: true,
        sessionEmpty: false,
      })
    })

    it('allows crew member to leave without ending game', async () => {
      const mockPlayer = {
        id: 'p1',
        token: 'token123',
        sessionId: 'test-session',
      }
      const mockSession = { status: 'IN_ROUND' }
      const mockRound = {
        id: 'round1',
        impostorPlayerId: 'p2',
        status: 'ACTIVE',
      }

      ;(db.sessionPlayer.findUnique as jest.Mock).mockResolvedValue(mockPlayer)
      ;(db.gameSession.findUnique as jest.Mock).mockResolvedValue(mockSession)
      ;(db.round.findFirst as jest.Mock).mockResolvedValue(mockRound)
      ;(db.sessionPlayer.delete as jest.Mock).mockResolvedValue({ id: 'p1' })
      ;(db.sessionPlayer.count as jest.Mock).mockResolvedValue(3)

      const result = await leaveSession({
        sessionId: 'test-session',
        playerId: 'p1',
        token: 'token123',
      })

      expect(result).toEqual({
        success: true,
        impostorLeft: false,
        sessionEmpty: false,
      })
    })
  })

  describe('cancelEmptySession', () => {
    it('cancels empty session in LOBBY state', async () => {
      const mockSession = { status: 'LOBBY' }

      ;(db.gameSession.findUnique as jest.Mock).mockResolvedValue(mockSession)
      ;(db.sessionPlayer.count as jest.Mock).mockResolvedValue(0)
      ;(db.gameSession.update as jest.Mock).mockResolvedValue({})

      const result = await cancelEmptySession({ sessionId: 'test-session' })

      expect(result).toEqual({
        success: true,
        impostorLeft: false,
        sessionEmpty: true,
      })

      expect(db.gameSession.update).toHaveBeenCalledWith({
        where: { sessionId: 'test-session' },
        data: {
          status: 'CANCELLED',
          finishedAt: expect.any(Date),
        },
      })
    })

    it('returns success when session does not exist', async () => {
      ;(db.gameSession.findUnique as jest.Mock).mockResolvedValue(null)

      const result = await cancelEmptySession({ sessionId: 'non-existent' })

      expect(result).toEqual({
        success: true,
        impostorLeft: false,
        sessionEmpty: true,
      })
    })

    it('returns failure when session is not in LOBBY state', async () => {
      const mockSession = { status: 'IN_ROUND' }

      ;(db.gameSession.findUnique as jest.Mock).mockResolvedValue(mockSession)

      const result = await cancelEmptySession({ sessionId: 'test-session' })

      expect(result).toEqual({
        success: false,
        impostorLeft: false,
        sessionEmpty: false,
      })

      expect(db.gameSession.update).not.toHaveBeenCalled()
    })

    it('returns failure when session has players', async () => {
      const mockSession = { status: 'LOBBY' }

      ;(db.gameSession.findUnique as jest.Mock).mockResolvedValue(mockSession)
      ;(db.sessionPlayer.count as jest.Mock).mockResolvedValue(2)

      const result = await cancelEmptySession({ sessionId: 'test-session' })

      expect(result).toEqual({
        success: false,
        impostorLeft: false,
        sessionEmpty: false,
      })

      expect(db.gameSession.update).not.toHaveBeenCalled()
    })
  })

  describe('submitVote', () => {
    it('creates a new vote with valid token', async () => {
      const mockSession = { sessionId: 'test-session' }
      const mockRound = { id: 'round1', sessionId: 'test-session' }
      const mockVoter = { id: 'p1', token: 'token123', isEliminated: false }
      const mockTarget = { id: 'p2' }
      const mockVote = {
        id: 'vote1',
        roundId: 'round1',
        voterId: 'p1',
        targetPlayerId: 'p2',
      }

      ;(db.gameSession.findUnique as jest.Mock).mockResolvedValue(mockSession)
      ;(db.round.findUnique as jest.Mock).mockResolvedValue(mockRound)
      ;(db.sessionPlayer.findFirst as jest.Mock)
        .mockResolvedValueOnce(mockVoter)
        .mockResolvedValueOnce(mockTarget)
      ;(db.vote.findUnique as jest.Mock).mockResolvedValue(null)
      ;(db.vote.findMany as jest.Mock).mockResolvedValue([])
      ;(db.sessionPlayer.findMany as jest.Mock).mockResolvedValue([mockVoter])
      ;(db.vote.create as jest.Mock).mockResolvedValue(mockVote)

      const result = await submitVote({
        sessionId: 'test-session',
        roundId: 'round1',
        voterId: 'p1',
        targetPlayerId: 'p2',
        token: 'token123',
      })

      expect(result).toEqual(mockVote)
      expect(db.vote.create).toHaveBeenCalledWith({
        data: {
          roundId: 'round1',
          voterId: 'p1',
          targetPlayerId: 'p2',
        },
      })
    })

    it('updates existing vote', async () => {
      const mockSession = { sessionId: 'test-session' }
      const mockRound = { id: 'round1', sessionId: 'test-session' }
      const mockVoter = { id: 'p1', token: 'token123', isEliminated: false }
      const mockTarget = { id: 'p3' }
      const existingVote = {
        id: 'vote1',
        roundId: 'round1',
        voterId: 'p1',
        targetPlayerId: 'p2',
      }
      const updatedVote = { ...existingVote, targetPlayerId: 'p3' }

      ;(db.gameSession.findUnique as jest.Mock).mockResolvedValue(mockSession)
      ;(db.round.findUnique as jest.Mock).mockResolvedValue(mockRound)
      ;(db.sessionPlayer.findFirst as jest.Mock)
        .mockResolvedValueOnce(mockVoter)
        .mockResolvedValueOnce(mockTarget)
      ;(db.vote.findUnique as jest.Mock).mockResolvedValue(existingVote)
      ;(db.vote.update as jest.Mock).mockResolvedValue(updatedVote)

      const result = await submitVote({
        sessionId: 'test-session',
        roundId: 'round1',
        voterId: 'p1',
        targetPlayerId: 'p3',
        token: 'token123',
      })

      expect(result).toEqual(updatedVote)
      expect(db.vote.update).toHaveBeenCalledWith({
        where: { id: 'vote1' },
        data: { targetPlayerId: 'p3' },
      })
    })

    it('throws error with invalid token', async () => {
      const mockSession = { sessionId: 'test-session' }
      const mockRound = { id: 'round1', sessionId: 'test-session' }
      const mockVoter = { id: 'p1', token: 'token123', isEliminated: false }
      const mockTarget = { id: 'p2' }

      ;(db.gameSession.findUnique as jest.Mock).mockResolvedValue(mockSession)
      ;(db.round.findUnique as jest.Mock).mockResolvedValue(mockRound)
      ;(db.sessionPlayer.findFirst as jest.Mock)
        .mockResolvedValueOnce(mockVoter)
        .mockResolvedValueOnce(mockTarget)

      await expect(
        submitVote({
          sessionId: 'test-session',
          roundId: 'round1',
          voterId: 'p1',
          targetPlayerId: 'p2',
          token: 'wrong-token',
        })
      ).rejects.toThrow(GraphQLError)

      // Reset mocks for second call
      ;(db.gameSession.findUnique as jest.Mock).mockResolvedValue(mockSession)
      ;(db.round.findUnique as jest.Mock).mockResolvedValue(mockRound)
      ;(db.sessionPlayer.findFirst as jest.Mock)
        .mockResolvedValueOnce(mockVoter)
        .mockResolvedValueOnce(mockTarget)

      await expect(
        submitVote({
          sessionId: 'test-session',
          roundId: 'round1',
          voterId: 'p1',
          targetPlayerId: 'p2',
          token: 'wrong-token',
        })
      ).rejects.toMatchObject({
        extensions: { code: 'UNAUTHORIZED' },
      })
    })

    it('clears previous round votes when all players acknowledged and new vote starts', async () => {
      const mockSession = { sessionId: 'test-session' }
      const mockRound = {
        id: 'round1',
        sessionId: 'test-session',
        resultProcessed: true,
      }
      const mockVoter = { id: 'p3', token: 'token123', isEliminated: false }
      const mockTarget = { id: 'p1' }

      const allPlayers = [
        { id: 'p1', isEliminated: false, playerStatus: 'IN_ROUND' },
        { id: 'p2', isEliminated: false, playerStatus: 'IN_ROUND' },
        { id: 'p3', isEliminated: false, playerStatus: 'IN_ROUND' },
      ]

      ;(db.gameSession.findUnique as jest.Mock).mockResolvedValue(mockSession)
      ;(db.round.findUnique as jest.Mock).mockResolvedValue(mockRound)
      ;(db.sessionPlayer.findFirst as jest.Mock)
        .mockResolvedValueOnce(mockVoter)
        .mockResolvedValueOnce(mockTarget)
      ;(db.sessionPlayer.findMany as jest.Mock).mockResolvedValue(allPlayers)
      ;(db.round.update as jest.Mock).mockResolvedValue({})
      ;(db.vote.deleteMany as jest.Mock).mockResolvedValue({ count: 3 })
      ;(db.vote.findUnique as jest.Mock).mockResolvedValue(null)
      ;(db.vote.create as jest.Mock).mockResolvedValue({
        id: 'v4',
        roundId: 'round1',
        voterId: 'p3',
        targetPlayerId: 'p1',
      })
      ;(db.sessionPlayer.update as jest.Mock).mockResolvedValue({})

      await submitVote({
        sessionId: 'test-session',
        roundId: 'round1',
        voterId: 'p3',
        targetPlayerId: 'p1',
        token: 'token123',
      })

      // Votes should be deleted when all players acknowledged
      expect(db.vote.deleteMany).toHaveBeenCalledWith({
        where: { roundId: 'round1' },
      })

      // Round flags should be reset
      expect(db.round.update).toHaveBeenCalledWith({
        where: { id: 'round1' },
        data: {
          resultProcessed: false,
          isTie: false,
        },
      })
    })
  })

  describe('processVoteResults', () => {
    it('eliminates player with most votes and checks for crew win', async () => {
      const mockRound = {
        id: 'round1',
        sessionId: 'test-session',
        status: 'ACTIVE',
        session: {},
      }

      const votes = [
        {
          id: 'v1',
          voterId: 'p1',
          targetPlayerId: 'p2',
          target: { name: 'Bob' },
          voter: {},
        },
        {
          id: 'v2',
          voterId: 'p2',
          targetPlayerId: 'p3',
          target: { name: 'Charlie' },
          voter: {},
        },
        {
          id: 'v3',
          voterId: 'p3',
          targetPlayerId: 'p2',
          target: { name: 'Bob' },
          voter: {},
        },
      ]

      const activePlayers = [
        { id: 'p1', isEliminated: false },
        { id: 'p2', isEliminated: false },
        { id: 'p3', isEliminated: false },
      ]

      const eliminatedPlayer = {
        id: 'p2',
        name: 'Bob',
        isEliminated: true,
      }

      const impostorAssignment = {
        isImpostor: true,
      }

      ;(db.sessionPlayer.findFirst as jest.Mock).mockResolvedValue({
        id: 'p1',
        token: 'token123',
        isHost: true,
      })
      ;(db.round.findUnique as jest.Mock).mockResolvedValue(mockRound)
      ;(db.vote.findMany as jest.Mock).mockResolvedValue(votes)
      ;(db.sessionPlayer.findMany as jest.Mock).mockResolvedValue(activePlayers)
      ;(db.sessionPlayer.update as jest.Mock).mockResolvedValue(
        eliminatedPlayer
      )
      ;(db.roundAssignment.findUnique as jest.Mock).mockResolvedValue(
        impostorAssignment
      )
      ;(db.round.update as jest.Mock).mockResolvedValue({})
      ;(db.gameSession.update as jest.Mock).mockResolvedValue({})

      const result = await processVoteResults({
        sessionId: 'test-session',
        roundId: 'round1',
        playerId: 'p1',
        token: 'token123',
      })

      expect(result.success).toBe(true)
      expect(result.eliminatedPlayerId).toBe('p2')
      expect(result.eliminatedPlayerName).toBe('Bob')
      expect(result.wasImpostor).toBe(true)
      expect(result.gameOver).toBe(true)
      expect(result.winner).toBe('CREW')
    })

    it('detects impostor win when crew <= 1', async () => {
      const mockRound = {
        id: 'round1',
        sessionId: 'test-session',
        status: 'ACTIVE',
        session: {},
      }

      const votes = [
        {
          id: 'v1',
          voterId: 'p1',
          targetPlayerId: 'p3',
          target: { name: 'Charlie' },
          voter: {},
        },
        {
          id: 'v2',
          voterId: 'p2',
          targetPlayerId: 'p3',
          target: { name: 'Charlie' },
          voter: {},
        },
        {
          id: 'v3',
          voterId: 'p3',
          targetPlayerId: 'p1',
          target: { name: 'Alice' },
          voter: {},
        },
      ]

      const activePlayers = [
        { id: 'p1', isEliminated: false },
        { id: 'p2', isEliminated: false },
        { id: 'p3', isEliminated: false },
      ]

      const eliminatedPlayer = {
        id: 'p3',
        name: 'Charlie',
        isEliminated: true,
      }

      const crewAssignment = {
        isImpostor: false,
      }

      const remainingPlayers = [
        { id: 'p1', isEliminated: false },
        { id: 'p2', isEliminated: false }, // impostor
      ]

      const impostorAssignment = {
        playerId: 'p2',
        isImpostor: true,
        player: { isEliminated: false },
      }

      ;(db.sessionPlayer.findFirst as jest.Mock).mockResolvedValue({
        id: 'p1',
        token: 'token123',
        isHost: true,
      })
      ;(db.round.findUnique as jest.Mock).mockResolvedValue(mockRound)
      ;(db.vote.findMany as jest.Mock).mockResolvedValue(votes)
      ;(db.sessionPlayer.findMany as jest.Mock).mockResolvedValue(activePlayers)
      ;(db.sessionPlayer.update as jest.Mock).mockResolvedValue(
        eliminatedPlayer
      )
      ;(db.roundAssignment.findUnique as jest.Mock).mockResolvedValue(
        crewAssignment
      )
      ;(db.sessionPlayer.findMany as jest.Mock).mockResolvedValue(
        remainingPlayers
      )
      ;(db.roundAssignment.findFirst as jest.Mock).mockResolvedValue(
        impostorAssignment
      )
      ;(db.round.update as jest.Mock).mockResolvedValue({})
      ;(db.gameSession.update as jest.Mock).mockResolvedValue({})

      const result = await processVoteResults({
        sessionId: 'test-session',
        roundId: 'round1',
        playerId: 'p1',
        token: 'token123',
      })

      expect(result.success).toBe(true)
      expect(result.wasImpostor).toBe(false)
      expect(result.gameOver).toBe(true)
      expect(result.winner).toBe('IMPOSTOR')
    })

    it('handles tie vote and resets voting', async () => {
      const mockRound = {
        id: 'round1',
        sessionId: 'test-session',
        status: 'ACTIVE',
        session: {},
      }

      const votes = [
        {
          id: 'v1',
          voterId: 'p1',
          targetPlayerId: 'p2',
          target: { name: 'Bob' },
          voter: {},
        },
        {
          id: 'v2',
          voterId: 'p2',
          targetPlayerId: 'p3',
          target: { name: 'Charlie' },
          voter: {},
        },
        {
          id: 'v3',
          voterId: 'p3',
          targetPlayerId: 'p1',
          target: { name: 'Alice' },
          voter: {},
        },
      ]

      const activePlayers = [
        { id: 'p1', isEliminated: false },
        { id: 'p2', isEliminated: false },
        { id: 'p3', isEliminated: false },
      ]

      ;(db.sessionPlayer.findFirst as jest.Mock).mockResolvedValue({
        id: 'p1',
        token: 'token123',
        isHost: true,
      })
      ;(db.round.findUnique as jest.Mock).mockResolvedValue(mockRound)
      ;(db.vote.findMany as jest.Mock).mockResolvedValue(votes)
      ;(db.sessionPlayer.findMany as jest.Mock).mockResolvedValue(activePlayers)
      ;(db.round.update as jest.Mock).mockResolvedValue({})
      ;(db.gameSession.update as jest.Mock).mockResolvedValue({})

      const result = await processVoteResults({
        sessionId: 'test-session',
        roundId: 'round1',
        playerId: 'p1',
        token: 'token123',
      })

      expect(result.success).toBe(true)
      expect(result.eliminatedPlayerId).toBeNull()
      expect('isTie' in result && result.isTie).toBe(true)
      expect(result.gameOver).toBe(false)

      // Votes are NOT deleted immediately - they're kept for players to see
      // Votes will be deleted when new voting starts (in submitVote)
      expect(db.round.update).toHaveBeenCalledWith({
        where: { id: 'round1' },
        data: {
          status: 'VOTING',
          isTie: true,
          resultProcessed: true,
        },
      })
    })

    it('returns early when votes already processed (idempotency)', async () => {
      const mockRound = {
        id: 'round1',
        sessionId: 'test-session',
        status: 'VOTING',
        resultProcessed: true,
        isTie: false,
        session: {},
      }

      const votes = [
        {
          id: 'v1',
          voterId: 'p1',
          targetPlayerId: 'p2',
          target: { name: 'Bob' },
          voter: {},
        },
        {
          id: 'v2',
          voterId: 'p2',
          targetPlayerId: 'p2',
          target: { name: 'Bob' },
          voter: {},
        },
      ]

      const eliminatedPlayer = {
        id: 'p2',
        name: 'Bob',
        isEliminated: true,
        eliminatedAt: new Date(),
      }

      const assignment = {
        isImpostor: false,
      }

      ;(db.sessionPlayer.findFirst as jest.Mock).mockResolvedValue({
        id: 'p1',
        token: 'token123',
        isHost: true,
      })
      ;(db.round.findUnique as jest.Mock).mockResolvedValue(mockRound)
      ;(db.vote.findMany as jest.Mock).mockResolvedValue(votes)
      ;(db.sessionPlayer.findMany as jest.Mock).mockResolvedValue([
        eliminatedPlayer,
      ])
      ;(db.roundAssignment.findUnique as jest.Mock).mockResolvedValue(
        assignment
      )

      const result = await processVoteResults({
        sessionId: 'test-session',
        roundId: 'round1',
        playerId: 'p1',
        token: 'token123',
      })

      expect(result.success).toBe(true)
      expect(result.eliminatedPlayerId).toBe('p2')
      expect(result.eliminatedPlayerName).toBe('Bob')
      expect(result.wasImpostor).toBe(false)
      expect(result.voteCounts.length).toBeGreaterThan(0)
    })

    it('throws error with invalid token', async () => {
      ;(db.sessionPlayer.findFirst as jest.Mock).mockResolvedValue({
        id: 'p1',
        token: 'token123',
        isHost: true,
      })

      await expect(
        processVoteResults({
          sessionId: 'test-session',
          roundId: 'round1',
          playerId: 'p1',
          token: 'wrong-token',
        })
      ).rejects.toThrow(GraphQLError)

      await expect(
        processVoteResults({
          sessionId: 'test-session',
          roundId: 'round1',
          playerId: 'p1',
          token: 'wrong-token',
        })
      ).rejects.toMatchObject({
        extensions: { code: 'UNAUTHORIZED' },
      })
    })

    it('throws error when player not found', async () => {
      ;(db.sessionPlayer.findFirst as jest.Mock).mockResolvedValue(null)

      await expect(
        processVoteResults({
          sessionId: 'test-session',
          roundId: 'round1',
          playerId: 'invalid',
          token: 'token123',
        })
      ).rejects.toThrow(GraphQLError)

      await expect(
        processVoteResults({
          sessionId: 'test-session',
          roundId: 'round1',
          playerId: 'invalid',
          token: 'token123',
        })
      ).rejects.toMatchObject({
        extensions: { code: 'NOT_FOUND' },
      })
    })

    it('returns false success when not all players voted', async () => {
      const mockRound = {
        id: 'round1',
        sessionId: 'test-session',
        status: 'ACTIVE',
        session: {},
      }

      const votes = [
        {
          id: 'v1',
          voterId: 'p1',
          targetPlayerId: 'p2',
          target: { name: 'Bob' },
          voter: {},
        },
      ]

      const activePlayers = [
        { id: 'p1', isEliminated: false },
        { id: 'p2', isEliminated: false },
        { id: 'p3', isEliminated: false },
      ]

      ;(db.sessionPlayer.findFirst as jest.Mock).mockResolvedValue({
        id: 'p1',
        token: 'token123',
        isHost: true,
      })
      ;(db.round.findUnique as jest.Mock).mockResolvedValue(mockRound)
      ;(db.vote.findMany as jest.Mock).mockResolvedValue(votes)
      ;(db.sessionPlayer.findMany as jest.Mock).mockResolvedValue(activePlayers)

      const result = await processVoteResults({
        sessionId: 'test-session',
        roundId: 'round1',
        playerId: 'p1',
        token: 'token123',
      })

      expect(result.success).toBe(false)
      expect(result.eliminatedPlayerId).toBeNull()
      expect(result.voteCounts.length).toBe(1)
    })

    it('handles null player name in vote results', async () => {
      const mockRound = {
        id: 'round1',
        sessionId: 'test-session',
        status: 'ACTIVE',
        session: {},
      }

      const votes = [
        {
          id: 'v1',
          voterId: 'p1',
          targetPlayerId: 'p2',
          target: { name: null }, // Null name!
          voter: {},
        },
        {
          id: 'v2',
          voterId: 'p3',
          targetPlayerId: 'p2',
          target: { name: null }, // Null name!
          voter: {},
        },
      ]

      const activePlayers = [
        { id: 'p1', isEliminated: false },
        { id: 'p2', isEliminated: false },
        { id: 'p3', isEliminated: false },
      ]

      const eliminatedPlayer = {
        id: 'p2',
        name: null,
        isEliminated: true,
      }

      const crewAssignment = {
        isImpostor: false,
      }

      const remainingPlayers = [{ id: 'p1', isEliminated: false }]

      ;(db.sessionPlayer.findFirst as jest.Mock).mockResolvedValue({
        id: 'p1',
        token: 'token123',
        isHost: true,
      })
      ;(db.round.findUnique as jest.Mock).mockResolvedValue(mockRound)
      ;(db.vote.findMany as jest.Mock).mockResolvedValue(votes)
      ;(db.sessionPlayer.findMany as jest.Mock).mockResolvedValue(activePlayers)
      ;(db.sessionPlayer.update as jest.Mock).mockResolvedValue(
        eliminatedPlayer
      )
      ;(db.roundAssignment.findUnique as jest.Mock).mockResolvedValue(
        crewAssignment
      )
      ;(db.sessionPlayer.findMany as jest.Mock).mockResolvedValue(
        remainingPlayers
      )
      ;(db.round.update as jest.Mock).mockResolvedValue({})
      ;(db.gameSession.update as jest.Mock).mockResolvedValue({})

      const result = await processVoteResults({
        sessionId: 'test-session',
        roundId: 'round1',
        playerId: 'p1',
        token: 'token123',
      })

      expect(result.success).toBe(true)
      // Should use empty string for null name
      const voteCount = result.voteCounts.find((v) => v.playerId === 'p2')
      expect(voteCount?.playerName).toBe('')
    })

    it('handles case when impostor is already eliminated', async () => {
      const mockRound = {
        id: 'round1',
        sessionId: 'test-session',
        status: 'ACTIVE',
        session: {},
      }

      const votes = [
        {
          id: 'v1',
          voterId: 'p1',
          targetPlayerId: 'p3',
          target: { name: 'Charlie' },
          voter: {},
        },
        {
          id: 'v2',
          voterId: 'p2',
          targetPlayerId: 'p3',
          target: { name: 'Charlie' },
          voter: {},
        },
      ]

      const activePlayers = [
        { id: 'p1', isEliminated: false },
        { id: 'p2', isEliminated: false },
        { id: 'p3', isEliminated: false },
      ]

      const eliminatedPlayer = {
        id: 'p3',
        name: 'Charlie',
        isEliminated: true,
      }

      const crewAssignment = {
        isImpostor: false,
      }

      const remainingPlayers = [
        { id: 'p1', isEliminated: false },
        { id: 'p2', isEliminated: false },
      ]

      // Impostor was already eliminated
      const impostorAssignment = {
        playerId: 'p2',
        isImpostor: true,
        player: { isEliminated: true }, // Already eliminated!
      }

      ;(db.sessionPlayer.findFirst as jest.Mock).mockResolvedValue({
        id: 'p1',
        token: 'token123',
        isHost: true,
      })
      ;(db.round.findUnique as jest.Mock).mockResolvedValue(mockRound)
      ;(db.vote.findMany as jest.Mock).mockResolvedValue(votes)
      ;(db.sessionPlayer.findMany as jest.Mock).mockResolvedValue(activePlayers)
      ;(db.sessionPlayer.update as jest.Mock).mockResolvedValue(
        eliminatedPlayer
      )
      ;(db.roundAssignment.findUnique as jest.Mock).mockResolvedValue(
        crewAssignment
      )
      ;(db.sessionPlayer.findMany as jest.Mock).mockResolvedValue(
        remainingPlayers
      )
      ;(db.roundAssignment.findFirst as jest.Mock).mockResolvedValue(
        impostorAssignment
      )
      ;(db.round.update as jest.Mock).mockResolvedValue({})
      ;(db.gameSession.update as jest.Mock).mockResolvedValue({})

      const result = await processVoteResults({
        sessionId: 'test-session',
        roundId: 'round1',
        playerId: 'p1',
        token: 'token123',
      })

      expect(result.success).toBe(true)
      expect(result.wasImpostor).toBe(false)
      expect(result.gameOver).toBe(false) // Game continues since impostor check is skipped
    })

    it('eliminates crew member and game continues', async () => {
      const mockRound = {
        id: 'round1',
        sessionId: 'test-session',
        status: 'ACTIVE',
        session: {},
      }

      const votes = [
        {
          id: 'v1',
          voterId: 'p1',
          targetPlayerId: 'p2',
          target: { name: 'Bob' },
          voter: {},
        },
        {
          id: 'v2',
          voterId: 'p2',
          targetPlayerId: 'p3',
          target: { name: 'Charlie' },
          voter: {},
        },
        {
          id: 'v3',
          voterId: 'p3',
          targetPlayerId: 'p2',
          target: { name: 'Bob' },
          voter: {},
        },
        {
          id: 'v4',
          voterId: 'p4',
          targetPlayerId: 'p2',
          target: { name: 'Bob' },
          voter: {},
        },
        {
          id: 'v5',
          voterId: 'p5',
          targetPlayerId: 'p2',
          target: { name: 'Bob' },
          voter: {},
        },
      ]

      const activePlayers = [
        { id: 'p1', isEliminated: false },
        { id: 'p2', isEliminated: false },
        { id: 'p3', isEliminated: false },
        { id: 'p4', isEliminated: false },
        { id: 'p5', isEliminated: false },
      ]

      const eliminatedPlayer = { id: 'p2', name: 'Bob', isEliminated: true }
      const crewAssignment = { isImpostor: false }

      // 4 crew remaining + 1 impostor = game continues
      const remainingPlayers = [
        { id: 'p1', isEliminated: false },
        { id: 'p3', isEliminated: false },
        { id: 'p4', isEliminated: false },
        { id: 'p5', isEliminated: false },
      ]

      const impostorAssignment = {
        playerId: 'p5',
        isImpostor: true,
        player: { isEliminated: false },
      }

      ;(db.sessionPlayer.findFirst as jest.Mock).mockResolvedValue({
        id: 'p1',
        token: 'token123',
        isHost: true,
      })
      ;(db.round.findUnique as jest.Mock).mockResolvedValue(mockRound)
      ;(db.vote.findMany as jest.Mock).mockResolvedValue(votes)
      ;(db.sessionPlayer.findMany as jest.Mock)
        .mockResolvedValueOnce(activePlayers)
        .mockResolvedValueOnce(remainingPlayers)
      ;(db.sessionPlayer.update as jest.Mock).mockResolvedValue(
        eliminatedPlayer
      )
      ;(db.roundAssignment.findUnique as jest.Mock).mockResolvedValue(
        crewAssignment
      )
      ;(db.roundAssignment.findFirst as jest.Mock).mockResolvedValue(
        impostorAssignment
      )
      ;(db.round.update as jest.Mock).mockResolvedValue({})
      ;(db.gameSession.update as jest.Mock).mockResolvedValue({})

      const result = await processVoteResults({
        sessionId: 'test-session',
        roundId: 'round1',
        playerId: 'p1',
        token: 'token123',
      })

      expect(result.success).toBe(true)
      expect(result.eliminatedPlayerId).toBe('p2')
      expect(result.wasImpostor).toBe(false)
      expect(result.gameOver).toBe(false) // Game continues!

      // Verify round status set to VOTING with resultProcessed flag
      expect(db.round.update).toHaveBeenCalledWith({
        where: { id: 'round1' },
        data: {
          status: 'VOTING',
          isTie: false,
          resultProcessed: true,
        },
      })

      // Verify session status set to IN_ROUND (not FINISHED)
      expect(db.gameSession.update).toHaveBeenCalledWith({
        where: { sessionId: 'test-session' },
        data: {
          status: 'IN_ROUND',
        },
      })
    })
  })

  describe('getVotingStatus', () => {
    it('returns current vote status with counts', async () => {
      const mockRound = {
        id: 'round1',
        sessionId: 'test-session',
        status: 'ACTIVE',
        startedAt: new Date('2024-01-01'),
        endedAt: null,
      }

      const votes = [
        {
          id: 'v1',
          voterId: 'p1',
          targetPlayerId: 'p2',
          target: { name: 'Bob' },
        },
        {
          id: 'v2',
          voterId: 'p2',
          targetPlayerId: 'p3',
          target: { name: 'Charlie' },
        },
      ]

      const activePlayers = [
        { id: 'p1', isEliminated: false },
        { id: 'p2', isEliminated: false },
        { id: 'p3', isEliminated: false },
      ]

      ;(db.round.findFirst as jest.Mock).mockResolvedValue(mockRound)
      ;(db.vote.findMany as jest.Mock).mockResolvedValue(votes)
      ;(db.sessionPlayer.findMany as jest.Mock)
        .mockResolvedValueOnce(activePlayers)
        .mockResolvedValueOnce([])

      const result = await getVotingStatus({
        sessionId: 'test-session',
        roundId: 'round1',
        playerId: 'p1',
      })

      expect(result.roundId).toBe('round1')
      expect(result.hasVoted).toBe(true)
      expect(result.votingComplete).toBe(false)
      expect(result.remainingVoters).toEqual(['p3'])
      expect(result.currentVotes).toEqual([
        { playerId: 'p2', playerName: 'Bob', votes: 1 },
        { playerId: 'p3', playerName: 'Charlie', votes: 1 },
      ])
      expect(result.roundEnded).toBe(false)
      expect(result.voteResult).toBeNull()
    })

    it('detects when voting is complete', async () => {
      const mockRound = {
        id: 'round1',
        sessionId: 'test-session',
        status: 'VOTING',
        startedAt: new Date('2024-01-01'),
        endedAt: null,
      }

      const votes = [
        {
          id: 'v1',
          voterId: 'p1',
          targetPlayerId: 'p2',
          target: { name: 'Bob' },
        },
        {
          id: 'v2',
          voterId: 'p2',
          targetPlayerId: 'p2',
          target: { name: 'Bob' },
        },
        {
          id: 'v3',
          voterId: 'p3',
          targetPlayerId: 'p2',
          target: { name: 'Bob' },
        },
      ]

      const activePlayers = [
        { id: 'p1', isEliminated: false },
        { id: 'p2', isEliminated: false },
        { id: 'p3', isEliminated: false },
      ]

      ;(db.round.findFirst as jest.Mock).mockResolvedValue(mockRound)
      ;(db.vote.findMany as jest.Mock).mockResolvedValue(votes)
      ;(db.sessionPlayer.findMany as jest.Mock)
        .mockResolvedValueOnce(activePlayers)
        .mockResolvedValueOnce([])

      const result = await getVotingStatus({
        sessionId: 'test-session',
        roundId: 'round1',
        playerId: 'p1',
      })

      expect(result.votingComplete).toBe(true)
      expect(result.remainingVoters).toEqual([])
    })

    it('returns vote result when player eliminated', async () => {
      const mockRound = {
        id: 'round1',
        sessionId: 'test-session',
        status: 'VOTING',
        startedAt: new Date('2024-01-01'),
        endedAt: new Date('2024-01-01T01:00:00'),
      }

      // All players voted (2 remaining players)
      const votes = [
        {
          id: 'v1',
          voterId: 'p1',
          targetPlayerId: 'p2',
          target: { name: 'Bob' },
        },
        {
          id: 'v2',
          voterId: 'p3',
          targetPlayerId: 'p2',
          target: { name: 'Bob' },
        },
      ]

      const activePlayers = [
        { id: 'p1', isEliminated: false },
        { id: 'p3', isEliminated: false },
      ]

      const eliminatedPlayer = {
        id: 'p2',
        name: 'Bob',
        isEliminated: true,
        eliminatedAt: new Date('2024-01-01T00:30:00'),
      }

      const assignment = {
        isImpostor: false,
      }

      const session = {
        status: 'IN_ROUND',
        winner: null,
      }

      ;(db.round.findFirst as jest.Mock).mockResolvedValue(mockRound)
      ;(db.vote.findMany as jest.Mock).mockResolvedValue(votes)
      ;(db.sessionPlayer.findMany as jest.Mock)
        .mockResolvedValueOnce(activePlayers)
        .mockResolvedValueOnce([eliminatedPlayer])
      ;(db.roundAssignment.findUnique as jest.Mock).mockResolvedValue(
        assignment
      )
      ;(db.gameSession.findUnique as jest.Mock).mockResolvedValue(session)

      const result = await getVotingStatus({
        sessionId: 'test-session',
        roundId: 'round1',
        playerId: 'p1',
      })

      expect(result.voteResult).toEqual({
        success: true,
        eliminatedPlayerId: 'p2',
        eliminatedPlayerName: 'Bob',
        wasImpostor: false,
        gameOver: false,
        winner: null,
        voteCounts: [{ playerId: 'p2', playerName: 'Bob', votes: 2 }],
        processedAt: expect.any(Number),
      })
    })

    it('returns empty status when round not found', async () => {
      ;(db.round.findFirst as jest.Mock).mockResolvedValue(null)

      const result = await getVotingStatus({
        sessionId: 'invalid-session',
        roundId: 'invalid-round',
        playerId: 'p1',
      })

      expect(result).toEqual({
        roundId: null,
        hasVoted: false,
        currentVotes: [],
        votingComplete: false,
        remainingVoters: [],
        roundEnded: false,
        voteResult: null,
      })
    })

    it('returns vote result when round ended', async () => {
      const mockRound = {
        id: 'round1',
        sessionId: 'test-session',
        status: 'ENDED',
        startedAt: new Date('2024-01-01'),
        endedAt: new Date('2024-01-01T01:00:00'),
      }

      // One vote from the remaining player
      const votes = [
        {
          id: 'v1',
          voterId: 'p1',
          targetPlayerId: 'p2',
          target: { name: 'Impostor' },
        },
      ]
      const activePlayers = [{ id: 'p1', isEliminated: false }]
      const eliminatedPlayers = []
      const session = { status: 'FINISHED', winner: 'IMPOSTOR' }

      ;(db.round.findFirst as jest.Mock).mockResolvedValue(mockRound)
      ;(db.vote.findMany as jest.Mock).mockResolvedValue(votes)
      ;(db.sessionPlayer.findMany as jest.Mock)
        .mockResolvedValueOnce(activePlayers)
        .mockResolvedValueOnce(eliminatedPlayers)
      ;(db.gameSession.findUnique as jest.Mock).mockResolvedValue(session)

      const result = await getVotingStatus({
        sessionId: 'test-session',
        roundId: 'round1',
        playerId: 'p1',
      })

      expect(result.roundEnded).toBe(true)
      expect(result.voteResult).toEqual({
        success: true,
        eliminatedPlayerId: null,
        eliminatedPlayerName: null,
        wasImpostor: false,
        gameOver: true,
        winner: 'IMPOSTOR',
        voteCounts: [{ playerId: 'p2', playerName: 'Impostor', votes: 1 }],
        isTie: true,
        processedAt: expect.any(Number),
      })
    })

    it('returns null winner when round ended with no winner', async () => {
      const mockRound = {
        id: 'round1',
        sessionId: 'test-session',
        status: 'ENDED',
        startedAt: new Date('2024-01-01'),
        endedAt: new Date('2024-01-01T01:00:00'),
      }

      // One vote from the remaining player
      const votes = [
        {
          id: 'v1',
          voterId: 'p1',
          targetPlayerId: 'p2',
          target: { name: 'Player' },
        },
      ]
      const activePlayers = [{ id: 'p1', isEliminated: false }]
      const eliminatedPlayers = []
      const session = { status: 'IN_ROUND', winner: null } // null winner

      ;(db.round.findFirst as jest.Mock).mockResolvedValue(mockRound)
      ;(db.vote.findMany as jest.Mock).mockResolvedValue(votes)
      ;(db.sessionPlayer.findMany as jest.Mock)
        .mockResolvedValueOnce(activePlayers)
        .mockResolvedValueOnce(eliminatedPlayers)
      ;(db.gameSession.findUnique as jest.Mock).mockResolvedValue(session)

      const result = await getVotingStatus({
        sessionId: 'test-session',
        roundId: 'round1',
        playerId: 'p1',
      })

      expect(result.roundEnded).toBe(true)
      expect(result.voteResult).toEqual({
        success: true,
        eliminatedPlayerId: null,
        eliminatedPlayerName: null,
        wasImpostor: false,
        gameOver: false,
        winner: null, // Should be null
        voteCounts: [{ playerId: 'p2', playerName: 'Player', votes: 1 }],
        isTie: true,
        processedAt: expect.any(Number),
      })
    })
  })

  // =========================
  // TRANSLATION HELPER TESTS
  // =========================

  describe('translation helpers', () => {
    it('returns translation with exact locale match', async () => {
      const mockPlayer = {
        id: 'p1',
        token: 'token123',
        sessionId: 'test-session',
      }
      const mockRound = { id: 'round1', wordPairId: 'wp1' }
      const mockAssignment = { isImpostor: false }
      const mockTranslations = [
        { locale: 'en-US', first: 'dog', second: 'cat' },
        { locale: 'en', first: 'hound', second: 'kitten' },
      ]

      ;(db.sessionPlayer.findUnique as jest.Mock).mockResolvedValue(mockPlayer)
      ;(db.round.findFirst as jest.Mock).mockResolvedValue(mockRound)
      ;(db.roundAssignment.findUnique as jest.Mock).mockResolvedValue(
        mockAssignment
      )
      ;(db.wordPairTranslation.findMany as jest.Mock).mockResolvedValue(
        mockTranslations
      )

      const result = await myAssignment({
        sessionId: 'test-session',
        playerId: 'p1',
        token: 'token123',
        locale: 'en-US',
        fallbackLocale: 'en',
      })

      expect(result?.word).toBe('dog') // exact match en-US
    })

    it('returns translation with base locale match when exact not found', async () => {
      const mockPlayer = {
        id: 'p1',
        token: 'token123',
        sessionId: 'test-session',
      }
      const mockRound = { id: 'round1', wordPairId: 'wp1' }
      const mockAssignment = { isImpostor: false }
      const mockTranslations = [
        { locale: 'en', first: 'dog', second: 'cat' },
        { locale: 'hu', first: 'kutya', second: 'macska' },
      ]

      ;(db.sessionPlayer.findUnique as jest.Mock).mockResolvedValue(mockPlayer)
      ;(db.round.findFirst as jest.Mock).mockResolvedValue(mockRound)
      ;(db.roundAssignment.findUnique as jest.Mock).mockResolvedValue(
        mockAssignment
      )
      ;(db.wordPairTranslation.findMany as jest.Mock).mockResolvedValue(
        mockTranslations
      )

      const result = await myAssignment({
        sessionId: 'test-session',
        playerId: 'p1',
        token: 'token123',
        locale: 'en-GB', // base is 'en'
        fallbackLocale: 'en',
      })

      expect(result?.word).toBe('dog') // base match 'en'
    })

    it('returns translation with fallback locale when preferred not found', async () => {
      const mockPlayer = {
        id: 'p1',
        token: 'token123',
        sessionId: 'test-session',
      }
      const mockRound = { id: 'round1', wordPairId: 'wp1' }
      const mockAssignment = { isImpostor: false }
      const mockTranslations = [
        { locale: 'en', first: 'dog', second: 'cat' },
        { locale: 'hu', first: 'kutya', second: 'macska' },
      ]

      ;(db.sessionPlayer.findUnique as jest.Mock).mockResolvedValue(mockPlayer)
      ;(db.round.findFirst as jest.Mock).mockResolvedValue(mockRound)
      ;(db.roundAssignment.findUnique as jest.Mock).mockResolvedValue(
        mockAssignment
      )
      ;(db.wordPairTranslation.findMany as jest.Mock).mockResolvedValue(
        mockTranslations
      )

      const result = await myAssignment({
        sessionId: 'test-session',
        playerId: 'p1',
        token: 'token123',
        locale: 'fr', // not available
        fallbackLocale: 'hu',
      })

      expect(result?.word).toBe('kutya') // fallback to 'hu'
    })

    it('returns en translation when preferred and fallback not found', async () => {
      const mockPlayer = {
        id: 'p1',
        token: 'token123',
        sessionId: 'test-session',
      }
      const mockRound = { id: 'round1', wordPairId: 'wp1' }
      const mockAssignment = { isImpostor: false }
      const mockTranslations = [
        { locale: 'en', first: 'dog', second: 'cat' },
        { locale: 'hu', first: 'kutya', second: 'macska' },
      ]

      ;(db.sessionPlayer.findUnique as jest.Mock).mockResolvedValue(mockPlayer)
      ;(db.round.findFirst as jest.Mock).mockResolvedValue(mockRound)
      ;(db.roundAssignment.findUnique as jest.Mock).mockResolvedValue(
        mockAssignment
      )
      ;(db.wordPairTranslation.findMany as jest.Mock).mockResolvedValue(
        mockTranslations
      )

      const result = await myAssignment({
        sessionId: 'test-session',
        playerId: 'p1',
        token: 'token123',
        locale: 'fr',
        fallbackLocale: 'de', // neither 'fr' nor 'de' available
      })

      expect(result?.word).toBe('dog') // fallback to 'en'
    })

    it('returns first available translation when nothing matches', async () => {
      const mockPlayer = {
        id: 'p1',
        token: 'token123',
        sessionId: 'test-session',
      }
      const mockRound = { id: 'round1', wordPairId: 'wp1' }
      const mockAssignment = { isImpostor: false }
      const mockTranslations = [
        { locale: 'hu', first: 'kutya', second: 'macska' },
        { locale: 'de', first: 'hund', second: 'katze' },
      ]

      ;(db.sessionPlayer.findUnique as jest.Mock).mockResolvedValue(mockPlayer)
      ;(db.round.findFirst as jest.Mock).mockResolvedValue(mockRound)
      ;(db.roundAssignment.findUnique as jest.Mock).mockResolvedValue(
        mockAssignment
      )
      ;(db.wordPairTranslation.findMany as jest.Mock).mockResolvedValue(
        mockTranslations
      )

      const result = await myAssignment({
        sessionId: 'test-session',
        playerId: 'p1',
        token: 'token123',
        locale: 'fr',
        fallbackLocale: 'es',
      })

      expect(result?.word).toBe('kutya') // first available
    })

    it('handles null locale and null fallbackLocale', async () => {
      const mockPlayer = {
        id: 'p1',
        token: 'token123',
        sessionId: 'test-session',
      }
      const mockRound = { id: 'round1', wordPairId: 'wp1' }
      const mockAssignment = { isImpostor: true }
      const mockTranslations = [{ locale: 'en', first: 'dog', second: 'cat' }]

      ;(db.sessionPlayer.findUnique as jest.Mock).mockResolvedValue(mockPlayer)
      ;(db.round.findFirst as jest.Mock).mockResolvedValue(mockRound)
      ;(db.roundAssignment.findUnique as jest.Mock).mockResolvedValue(
        mockAssignment
      )
      ;(db.wordPairTranslation.findMany as jest.Mock).mockResolvedValue(
        mockTranslations
      )

      const result = await myAssignment({
        sessionId: 'test-session',
        playerId: 'p1',
        token: 'token123',
        locale: null,
        fallbackLocale: null,
      })

      expect(result?.word).toBe('cat') // impostor gets second word, fallback to 'en'
    })

    it('handles base locale not found and falls back to fallbackLocale', async () => {
      const mockPlayer = {
        id: 'p1',
        token: 'token123',
        sessionId: 'test-session',
      }
      const mockRound = { id: 'round1', wordPairId: 'wp1' }
      const mockAssignment = { isImpostor: false }
      const mockTranslations = [
        { locale: 'hu', first: 'kutya', second: 'macska' },
        { locale: 'de', first: 'hund', second: 'katze' },
      ]

      ;(db.sessionPlayer.findUnique as jest.Mock).mockResolvedValue(mockPlayer)
      ;(db.round.findFirst as jest.Mock).mockResolvedValue(mockRound)
      ;(db.roundAssignment.findUnique as jest.Mock).mockResolvedValue(
        mockAssignment
      )
      ;(db.wordPairTranslation.findMany as jest.Mock).mockResolvedValue(
        mockTranslations
      )

      const result = await myAssignment({
        sessionId: 'test-session',
        playerId: 'p1',
        token: 'token123',
        locale: 'en-GB', // wantBase = 'en', but 'en' not available
        fallbackLocale: 'hu',
      })

      // base locale 'en' not found, should fall back to 'hu'
      expect(result?.word).toBe('kutya')
    })
  })

  // =========================
  // EDGE CASE ERROR TESTS
  // =========================

  describe('edge case error handling', () => {
    it('throws generic error for non-P2002 database errors in joinSession', async () => {
      const mockSession = { sessionId: 'test-session' }
      const genericError = new Error('Database connection failed')

      ;(db.gameSession.findUnique as jest.Mock).mockResolvedValue(mockSession)
      ;(db.sessionPlayer.findFirst as jest.Mock).mockResolvedValue(null)
      ;(db.sessionPlayer.create as jest.Mock).mockRejectedValue(genericError)

      await expect(
        joinSession({ sessionId: 'test-session', name: 'Alice' })
      ).rejects.toThrow('Database connection failed')
    })

    it('throws error when submitVote has invalid round', async () => {
      const mockSession = { sessionId: 'test-session' }
      const mockRound = { id: 'round1', sessionId: 'different-session' } // mismatched!

      ;(db.gameSession.findUnique as jest.Mock).mockResolvedValue(mockSession)
      ;(db.round.findUnique as jest.Mock).mockResolvedValue(mockRound)

      await expect(
        submitVote({
          sessionId: 'test-session',
          roundId: 'round1',
          voterId: 'p1',
          targetPlayerId: 'p2',
          token: 'token123',
        })
      ).rejects.toThrow('Invalid round')
    })

    it('throws error when submitVote voter not found', async () => {
      const mockSession = { sessionId: 'test-session' }
      const mockRound = { id: 'round1', sessionId: 'test-session' }

      ;(db.gameSession.findUnique as jest.Mock).mockResolvedValue(mockSession)
      ;(db.round.findUnique as jest.Mock).mockResolvedValue(mockRound)
      ;(db.sessionPlayer.findFirst as jest.Mock)
        .mockResolvedValueOnce(null) // voter not found
        .mockResolvedValueOnce({ id: 'p2' })

      await expect(
        submitVote({
          sessionId: 'test-session',
          roundId: 'round1',
          voterId: 'p1',
          targetPlayerId: 'p2',
          token: 'token123',
        })
      ).rejects.toThrow('Invalid voter or target')
    })

    it('throws error when submitVote target not found', async () => {
      const mockSession = { sessionId: 'test-session' }
      const mockRound = { id: 'round1', sessionId: 'test-session' }
      const mockVoter = { id: 'p1', token: 'token123', isEliminated: false }

      ;(db.gameSession.findUnique as jest.Mock).mockResolvedValue(mockSession)
      ;(db.round.findUnique as jest.Mock).mockResolvedValue(mockRound)
      ;(db.sessionPlayer.findFirst as jest.Mock)
        .mockResolvedValueOnce(mockVoter)
        .mockResolvedValueOnce(null) // target not found

      await expect(
        submitVote({
          sessionId: 'test-session',
          roundId: 'round1',
          voterId: 'p1',
          targetPlayerId: 'p2',
          token: 'token123',
        })
      ).rejects.toThrow('Invalid voter or target')
    })

    it('throws error when processVoteResults has invalid round', async () => {
      const mockRound = {
        id: 'round1',
        sessionId: 'different-session',
        session: {},
      }

      ;(db.sessionPlayer.findFirst as jest.Mock).mockResolvedValue({
        id: 'p1',
        token: 'token123',
        isHost: true,
      })
      ;(db.round.findUnique as jest.Mock).mockResolvedValue(mockRound)

      await expect(
        processVoteResults({
          sessionId: 'test-session',
          roundId: 'round1',
          playerId: 'p1',
          token: 'token123',
        })
      ).rejects.toThrow('Invalid round or session')
    })

    it('returns no-translation when translation not found in myAssignment', async () => {
      const mockPlayer = {
        id: 'p1',
        token: 'token123',
        sessionId: 'test-session',
      }
      const mockRound = { id: 'round1', wordPairId: 'wp1' }
      const mockAssignment = {
        isImpostor: false,
      }

      ;(db.sessionPlayer.findUnique as jest.Mock).mockResolvedValue(mockPlayer)
      ;(db.round.findFirst as jest.Mock).mockResolvedValue(mockRound)
      ;(db.roundAssignment.findUnique as jest.Mock).mockResolvedValue(
        mockAssignment
      )
      ;(db.wordPairTranslation.findMany as jest.Mock).mockResolvedValue([])

      const result = await myAssignment({
        sessionId: 'test-session',
        playerId: 'p1',
        token: 'token123',
        locale: 'xyz',
      })

      expect(result).toEqual({
        roundId: 'round1',
        word: '(no-translation)',
      })
    })

    it('returns null when round assignment not found in myAssignment', async () => {
      const mockPlayer = {
        id: 'p1',
        token: 'token123',
        sessionId: 'test-session',
      }
      const mockRound = { id: 'round1', wordPairId: 'wp1' }

      ;(db.sessionPlayer.findUnique as jest.Mock).mockResolvedValue(mockPlayer)
      ;(db.round.findFirst as jest.Mock).mockResolvedValue(mockRound)
      ;(db.roundAssignment.findUnique as jest.Mock).mockResolvedValue(null)

      const result = await myAssignment({
        sessionId: 'test-session',
        playerId: 'p1',
        token: 'token123',
        locale: 'en',
      })

      expect(result).toBeNull()
    })

    it('handles missing player name in vote counts', async () => {
      const mockRound = {
        id: 'round1',
        sessionId: 'test-session',
        status: 'VOTING',
      }

      const votes = [
        { voterId: 'p1', targetPlayerId: 'p2', target: { name: 'Bob' } },
        { voterId: 'p3', targetPlayerId: 'p2', target: { name: 'Bob' } },
      ]

      const activePlayers = [
        { id: 'p1', name: 'Alice', isEliminated: false },
        { id: 'p2', name: 'Bob', isEliminated: false },
        { id: 'p3', name: 'Charlie', isEliminated: false },
      ]

      ;(db.round.findFirst as jest.Mock).mockResolvedValue(mockRound)
      ;(db.vote.findMany as jest.Mock).mockResolvedValue(votes)
      ;(db.sessionPlayer.findMany as jest.Mock).mockResolvedValue(activePlayers)

      const result = await getVotingStatus({
        sessionId: 'test-session',
        roundId: 'round1',
        playerId: 'p1',
      })

      // Check vote counts
      const p2Votes = result.currentVotes.find((v) => v.playerId === 'p2')
      expect(p2Votes?.playerName).toBe('Bob')
      expect(p2Votes?.votes).toBe(2)
    })

    it('handles session not found in submitVote', async () => {
      ;(db.gameSession.findUnique as jest.Mock).mockResolvedValue(null)

      await expect(
        submitVote({
          sessionId: 'non-existent',
          roundId: 'round1',
          voterId: 'p1',
          targetPlayerId: 'p2',
          token: 'token123',
        })
      ).rejects.toThrow('Session not found')
    })
  })
})
