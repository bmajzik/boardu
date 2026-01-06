import { db } from 'src/lib/db'

import {
  executeSessionCleanup,
  executeRoundCleanup,
  scheduleSessionCleanup,
  scheduleRoundCleanup,
  cleanupAllTimeouts,
} from './impostor.cleanup'

// Mock database
jest.mock('src/lib/db', () => ({
  db: {
    gameSession: {
      delete: jest.fn(),
    },
    sessionPlayer: {
      deleteMany: jest.fn(),
    },
    vote: {
      deleteMany: jest.fn(),
    },
  },
}))

// Mock logger to suppress logs during tests
jest.mock('src/lib/logger', () => ({
  logger: {
    debug: jest.fn(),
    info: jest.fn(),
    error: jest.fn(),
  },
}))

describe('impostor cleanup', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    jest.clearAllTimers()
    jest.useFakeTimers()
  })

  afterEach(() => {
    jest.clearAllTimers()
    jest.useRealTimers()
  })

  describe('executeSessionCleanup', () => {
    it('executes session cleanup successfully', async () => {
      ;(db.sessionPlayer.deleteMany as jest.Mock).mockResolvedValue({
        count: 2,
      })
      ;(db.gameSession.delete as jest.Mock).mockResolvedValue({})

      await executeSessionCleanup('test-session')

      expect(db.sessionPlayer.deleteMany).toHaveBeenCalledWith({
        where: { sessionId: 'test-session' },
      })
      expect(db.gameSession.delete).toHaveBeenCalledWith({
        where: { sessionId: 'test-session' },
      })
    })

    it('handles session cleanup errors gracefully', async () => {
      const error = new Error('Database error')
      ;(db.sessionPlayer.deleteMany as jest.Mock).mockRejectedValue(error)

      await executeSessionCleanup('test-session')

      // Should not throw, just log error
      expect(db.sessionPlayer.deleteMany).toHaveBeenCalled()
    })
  })

  describe('executeRoundCleanup', () => {
    it('executes round cleanup successfully', async () => {
      ;(db.vote.deleteMany as jest.Mock).mockResolvedValue({ count: 5 })

      await executeRoundCleanup('round1')

      expect(db.vote.deleteMany).toHaveBeenCalledWith({
        where: { roundId: 'round1' },
      })
    })

    it('handles round cleanup errors gracefully', async () => {
      const error = new Error('Database error')
      ;(db.vote.deleteMany as jest.Mock).mockRejectedValue(error)

      await executeRoundCleanup('round1')

      // Should not throw, just log error
      expect(db.vote.deleteMany).toHaveBeenCalled()
    })
  })

  describe('scheduleSessionCleanup', () => {
    it('cancels existing session cleanup when scheduling new one', () => {
      const clearTimeoutSpy = jest.spyOn(global, 'clearTimeout')

      // Schedule first cleanup
      scheduleSessionCleanup('test-session', 1000)

      // Schedule second cleanup for same session (should clear first)
      scheduleSessionCleanup('test-session', 2000)

      // Should have called clearTimeout for the first one
      expect(clearTimeoutSpy).toHaveBeenCalled()

      clearTimeoutSpy.mockRestore()
    })
  })

  describe('scheduleRoundCleanup', () => {
    it('cancels existing round cleanup when scheduling new one', () => {
      const clearTimeoutSpy = jest.spyOn(global, 'clearTimeout')

      // Schedule first cleanup
      scheduleRoundCleanup('round1', 1000)

      // Schedule second cleanup for same round (should clear first)
      scheduleRoundCleanup('round1', 2000)

      // Should have called clearTimeout for the first one
      expect(clearTimeoutSpy).toHaveBeenCalled()

      clearTimeoutSpy.mockRestore()
    })
  })

  describe('cleanupAllTimeouts', () => {
    it('clears all scheduled timeouts', () => {
      scheduleSessionCleanup('session1', 1000)
      scheduleSessionCleanup('session2', 2000)
      scheduleRoundCleanup('round1', 3000)

      const clearTimeoutSpy = jest.spyOn(global, 'clearTimeout')

      cleanupAllTimeouts()

      // Should have been called at least once (for each timeout)
      expect(clearTimeoutSpy).toHaveBeenCalled()
      expect(clearTimeoutSpy.mock.calls.length).toBeGreaterThanOrEqual(3)

      clearTimeoutSpy.mockRestore()
    })
  })
})
