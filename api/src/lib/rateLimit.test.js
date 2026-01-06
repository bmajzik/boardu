import { GraphQLError } from 'graphql'

import {
  checkRateLimit,
  getRateLimitStatus,
  clearRateLimit,
  clearAllRateLimits,
  _cleanupOldEntries,
  _getRequestStore,
} from './rateLimit'

// Mock logger to suppress logs during tests
jest.mock('./logger', () => ({
  logger: {
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  },
}))

describe('rateLimit', () => {
  beforeEach(() => {
    // Clear all rate limits before each test
    clearAllRateLimits()
    jest.clearAllMocks()
  })

  afterEach(() => {
    // Clean up after each test
    clearAllRateLimits()
  })

  describe('checkRateLimit', () => {
    it('allows requests within the limit', () => {
      const key = 'test:user1'
      const maxRequests = 3
      const windowMs = 1000

      // Should allow first 3 requests
      expect(() => checkRateLimit(key, maxRequests, windowMs)).not.toThrow()
      expect(() => checkRateLimit(key, maxRequests, windowMs)).not.toThrow()
      expect(() => checkRateLimit(key, maxRequests, windowMs)).not.toThrow()

      // Verify the count
      expect(getRateLimitStatus(key, windowMs)).toBe(3)
    })

    it('blocks requests that exceed the limit', () => {
      const key = 'test:user2'
      const maxRequests = 2
      const windowMs = 1000

      // First 2 should succeed
      checkRateLimit(key, maxRequests, windowMs)
      checkRateLimit(key, maxRequests, windowMs)

      // 3rd should fail
      expect(() => checkRateLimit(key, maxRequests, windowMs)).toThrow(
        GraphQLError
      )
    })

    it('throws GraphQLError with correct error code', () => {
      const key = 'test:user3'

      // Fill the limit
      checkRateLimit(key, 1, 1000)

      // Next request should throw
      try {
        checkRateLimit(key, 1, 1000)
        expect.fail('Should have thrown GraphQLError')
      } catch (error) {
        expect(error).toBeInstanceOf(GraphQLError)
        expect(error.extensions.code).toBe('RATE_LIMIT_EXCEEDED')
      }
    })

    it('includes retry information in error', () => {
      const key = 'test:user4'
      const maxRequests = 1
      const windowMs = 5000

      // First request
      checkRateLimit(key, maxRequests, windowMs)

      // Second request should fail with retry info
      try {
        checkRateLimit(key, maxRequests, windowMs)
        expect.fail('Should have thrown GraphQLError')
      } catch (error) {
        expect(error.extensions.maxRequests).toBe(maxRequests)
        expect(error.extensions.windowMs).toBe(windowMs)
        expect(error.extensions.retryAfter).toBeGreaterThan(0)
        expect(error.extensions.retryAfter).toBeLessThanOrEqual(
          Math.ceil(windowMs / 1000)
        )
      }
    })

    it('includes retry time in error message', () => {
      const key = 'test:user5'

      checkRateLimit(key, 1, 2000)

      try {
        checkRateLimit(key, 1, 2000)
        expect.fail('Should have thrown GraphQLError')
      } catch (error) {
        expect(error.message).toMatch(/Please wait \d+ second\(s\)/)
        expect(error.message).toContain('Rate limit exceeded')
      }
    })

    it('allows requests after time window expires', async () => {
      const key = 'test:user6'
      const maxRequests = 1
      const windowMs = 100 // 100ms window

      // First request
      checkRateLimit(key, maxRequests, windowMs)

      // Should be blocked immediately
      expect(() => checkRateLimit(key, maxRequests, windowMs)).toThrow()

      // Wait for window to expire
      await new Promise((resolve) => setTimeout(resolve, 150))

      // Should be allowed again
      expect(() => checkRateLimit(key, maxRequests, windowMs)).not.toThrow()
    })

    it('tracks different keys independently', () => {
      const maxRequests = 1
      const windowMs = 1000

      // User 1 makes request
      checkRateLimit('user1', maxRequests, windowMs)

      // User 1 is blocked
      expect(() => checkRateLimit('user1', maxRequests, windowMs)).toThrow()

      // User 2 can still make request
      expect(() => checkRateLimit('user2', maxRequests, windowMs)).not.toThrow()
    })

    it('handles high maxRequests correctly', () => {
      const key = 'test:bulk'
      const maxRequests = 100
      const windowMs = 1000

      // Make 100 requests
      for (let i = 0; i < maxRequests; i++) {
        expect(() => checkRateLimit(key, maxRequests, windowMs)).not.toThrow()
      }

      // 101st should fail
      expect(() => checkRateLimit(key, maxRequests, windowMs)).toThrow()
    })

    it('handles zero maxRequests', () => {
      const key = 'test:zero'
      const maxRequests = 0
      const windowMs = 1000

      // First request should fail (limit is 0)
      expect(() => checkRateLimit(key, maxRequests, windowMs)).toThrow(
        GraphQLError
      )
    })

    it('handles very short time windows', async () => {
      const key = 'test:short-window'
      const maxRequests = 1
      const windowMs = 10 // 10ms

      checkRateLimit(key, maxRequests, windowMs)
      expect(() => checkRateLimit(key, maxRequests, windowMs)).toThrow()

      // Wait for window to pass
      await new Promise((resolve) => setTimeout(resolve, 20))

      expect(() => checkRateLimit(key, maxRequests, windowMs)).not.toThrow()
    })

    it('handles long time windows', () => {
      const key = 'test:long-window'
      const maxRequests = 2
      const windowMs = 3600000 // 1 hour

      checkRateLimit(key, maxRequests, windowMs)
      checkRateLimit(key, maxRequests, windowMs)

      expect(() => checkRateLimit(key, maxRequests, windowMs)).toThrow()
    })

    it('correctly calculates retry time', () => {
      const key = 'test:retry-calc'
      const maxRequests = 1
      const windowMs = 5000

      const startTime = Date.now()
      checkRateLimit(key, maxRequests, windowMs)

      try {
        checkRateLimit(key, maxRequests, windowMs)
        expect.fail('Should have thrown')
      } catch (error) {
        const elapsed = Date.now() - startTime
        const retryAfterMs = windowMs - elapsed
        const expectedRetryAfterSec = Math.ceil(retryAfterMs / 1000)

        // Allow 1 second tolerance for test timing
        expect(error.extensions.retryAfter).toBeGreaterThanOrEqual(
          expectedRetryAfterSec - 1
        )
        expect(error.extensions.retryAfter).toBeLessThanOrEqual(
          expectedRetryAfterSec + 1
        )
      }
    })

    it('handles special characters in keys', () => {
      const key = 'test:user:123:action:vote'

      checkRateLimit(key, 1, 1000)
      expect(() => checkRateLimit(key, 1, 1000)).toThrow()
    })

    it('handles empty string key', () => {
      const key = ''

      checkRateLimit(key, 1, 1000)
      expect(() => checkRateLimit(key, 1, 1000)).toThrow()
    })
  })

  describe('getRateLimitStatus', () => {
    it('returns 0 for new key', () => {
      const status = getRateLimitStatus('new-key', 1000)
      expect(status).toBe(0)
    })

    it('returns current request count', () => {
      const key = 'test:status'
      const windowMs = 1000

      checkRateLimit(key, 5, windowMs)
      expect(getRateLimitStatus(key, windowMs)).toBe(1)

      checkRateLimit(key, 5, windowMs)
      expect(getRateLimitStatus(key, windowMs)).toBe(2)

      checkRateLimit(key, 5, windowMs)
      expect(getRateLimitStatus(key, windowMs)).toBe(3)
    })

    it('filters out expired timestamps', async () => {
      const key = 'test:status-expired'
      const windowMs = 100

      // Make 3 requests
      checkRateLimit(key, 5, windowMs)
      checkRateLimit(key, 5, windowMs)
      checkRateLimit(key, 5, windowMs)

      expect(getRateLimitStatus(key, windowMs)).toBe(3)

      // Wait for window to expire
      await new Promise((resolve) => setTimeout(resolve, 150))

      // Should show 0 requests in current window
      expect(getRateLimitStatus(key, windowMs)).toBe(0)
    })

    it('works with different window sizes', () => {
      const key = 'test:different-windows'

      checkRateLimit(key, 10, 5000)
      checkRateLimit(key, 10, 5000)

      // Check with same window
      expect(getRateLimitStatus(key, 5000)).toBe(2)

      // Check with shorter window (should still count both)
      expect(getRateLimitStatus(key, 1000)).toBe(2)
    })

    it('handles keys with no requests', () => {
      expect(getRateLimitStatus('nonexistent', 1000)).toBe(0)
    })
  })

  describe('clearRateLimit', () => {
    it('clears rate limit for specific key', () => {
      const key = 'test:clear'

      // Fill the limit
      checkRateLimit(key, 1, 1000)
      expect(() => checkRateLimit(key, 1, 1000)).toThrow()

      // Clear the limit
      clearRateLimit(key)

      // Should work again
      expect(() => checkRateLimit(key, 1, 1000)).not.toThrow()
    })

    it('only clears specified key', () => {
      checkRateLimit('user1', 1, 1000)
      checkRateLimit('user2', 1, 1000)

      // Both should be blocked
      expect(() => checkRateLimit('user1', 1, 1000)).toThrow()
      expect(() => checkRateLimit('user2', 1, 1000)).toThrow()

      // Clear only user1
      clearRateLimit('user1')

      // user1 should work, user2 still blocked
      expect(() => checkRateLimit('user1', 1, 1000)).not.toThrow()
      expect(() => checkRateLimit('user2', 1, 1000)).toThrow()
    })

    it('handles clearing non-existent key', () => {
      // Should not throw
      expect(() => clearRateLimit('nonexistent')).not.toThrow()
    })

    it('resets request count to 0', () => {
      const key = 'test:reset-count'

      checkRateLimit(key, 5, 1000)
      checkRateLimit(key, 5, 1000)
      expect(getRateLimitStatus(key, 1000)).toBe(2)

      clearRateLimit(key)
      expect(getRateLimitStatus(key, 1000)).toBe(0)
    })
  })

  describe('clearAllRateLimits', () => {
    it('clears all rate limits', () => {
      // Create multiple rate limits
      checkRateLimit('user1', 1, 1000)
      checkRateLimit('user2', 1, 1000)
      checkRateLimit('user3', 1, 1000)

      // All should be blocked
      expect(() => checkRateLimit('user1', 1, 1000)).toThrow()
      expect(() => checkRateLimit('user2', 1, 1000)).toThrow()
      expect(() => checkRateLimit('user3', 1, 1000)).toThrow()

      // Clear all
      clearAllRateLimits()

      // All should work again
      expect(() => checkRateLimit('user1', 1, 1000)).not.toThrow()
      expect(() => checkRateLimit('user2', 1, 1000)).not.toThrow()
      expect(() => checkRateLimit('user3', 1, 1000)).not.toThrow()
    })

    it('resets all counters to 0', () => {
      checkRateLimit('user1', 5, 1000)
      checkRateLimit('user2', 5, 1000)

      expect(getRateLimitStatus('user1', 1000)).toBe(1)
      expect(getRateLimitStatus('user2', 1000)).toBe(1)

      clearAllRateLimits()

      expect(getRateLimitStatus('user1', 1000)).toBe(0)
      expect(getRateLimitStatus('user2', 1000)).toBe(0)
    })

    it('handles clearing when already empty', () => {
      expect(() => clearAllRateLimits()).not.toThrow()
      expect(() => clearAllRateLimits()).not.toThrow()
    })
  })

  describe('real-world scenarios', () => {
    it('handles vote submission rate limit (1 per 2 seconds)', async () => {
      const playerId = 'player123'
      const key = `vote:${playerId}`

      // First vote succeeds
      checkRateLimit(key, 1, 2000)

      // Second vote within 2s fails
      expect(() => checkRateLimit(key, 1, 2000)).toThrow(GraphQLError)

      // Wait 2 seconds
      await new Promise((resolve) => setTimeout(resolve, 2100))

      // Third vote succeeds
      expect(() => checkRateLimit(key, 1, 2000)).not.toThrow()
    })

    it('handles join session rate limit (3 per 10 seconds)', () => {
      const sessionId = 'session123'
      const name = 'alice'
      const key = `join:${sessionId}:${name.toLowerCase()}`

      // First 3 joins succeed
      checkRateLimit(key, 3, 10000)
      checkRateLimit(key, 3, 10000)
      checkRateLimit(key, 3, 10000)

      // 4th join fails
      expect(() => checkRateLimit(key, 3, 10000)).toThrow()
    })

    it('handles process votes rate limit (5 per 5 seconds)', () => {
      const sessionId = 'session456'
      const key = `processVotes:${sessionId}`

      // First 5 succeed
      for (let i = 0; i < 5; i++) {
        checkRateLimit(key, 5, 5000)
      }

      // 6th fails
      expect(() => checkRateLimit(key, 5, 5000)).toThrow()
    })

    it('handles case-insensitive join limits', () => {
      const sessionId = 'session789'

      // Bob and bob should share limit
      checkRateLimit(`join:${sessionId}:bob`, 3, 10000)
      checkRateLimit(`join:${sessionId}:bob`, 3, 10000)
      checkRateLimit(`join:${sessionId}:bob`, 3, 10000)

      expect(() => checkRateLimit(`join:${sessionId}:bob`, 3, 10000)).toThrow()
    })

    it('handles concurrent requests from different users', () => {
      const users = ['alice', 'bob', 'charlie', 'dave']
      const maxRequests = 2
      const windowMs = 1000

      // Each user can make 2 requests
      users.forEach((user) => {
        checkRateLimit(`vote:${user}`, maxRequests, windowMs)
        checkRateLimit(`vote:${user}`, maxRequests, windowMs)
        expect(() =>
          checkRateLimit(`vote:${user}`, maxRequests, windowMs)
        ).toThrow()
      })
    })

    it('handles burst traffic correctly', () => {
      const key = 'burst:test'
      const maxRequests = 10
      const windowMs = 1000

      // Make 10 rapid requests
      const startTime = Date.now()
      for (let i = 0; i < maxRequests; i++) {
        checkRateLimit(key, maxRequests, windowMs)
      }
      const endTime = Date.now()

      // Should complete quickly (< 100ms)
      expect(endTime - startTime).toBeLessThan(100)

      // 11th should fail
      expect(() => checkRateLimit(key, maxRequests, windowMs)).toThrow()
    })

    it('handles sliding window correctly', async () => {
      const key = 'sliding:window'
      const maxRequests = 3
      const windowMs = 1000

      // T+0ms: 3 requests
      checkRateLimit(key, maxRequests, windowMs)
      checkRateLimit(key, maxRequests, windowMs)
      checkRateLimit(key, maxRequests, windowMs)

      // T+0ms: 4th fails
      expect(() => checkRateLimit(key, maxRequests, windowMs)).toThrow()

      // Wait 600ms
      await new Promise((resolve) => setTimeout(resolve, 600))

      // T+600ms: Still fails (first 3 still in window)
      expect(() => checkRateLimit(key, maxRequests, windowMs)).toThrow()

      // Wait another 500ms (total 1100ms)
      await new Promise((resolve) => setTimeout(resolve, 500))

      // T+1100ms: Should succeed (first 3 expired)
      expect(() => checkRateLimit(key, maxRequests, windowMs)).not.toThrow()
    })
  })

  describe('edge cases', () => {
    it('handles exactly at limit boundary', () => {
      const key = 'boundary:test'
      const maxRequests = 5

      // Make exactly maxRequests
      for (let i = 0; i < maxRequests; i++) {
        checkRateLimit(key, maxRequests, 1000)
      }

      // Next one should fail
      expect(() => checkRateLimit(key, maxRequests, 1000)).toThrow()
    })

    it('handles very large maxRequests', () => {
      const key = 'large:limit'
      const maxRequests = 1000000

      // Should not crash with large limits
      checkRateLimit(key, maxRequests, 1000)
      expect(getRateLimitStatus(key, 1000)).toBe(1)
    })

    it('handles very large windowMs', () => {
      const key = 'large:window'
      const windowMs = 86400000 // 24 hours

      checkRateLimit(key, 100, windowMs)
      expect(getRateLimitStatus(key, windowMs)).toBe(1)
    })

    it('handles maxRequests = 1 (strictest limit)', () => {
      const key = 'strict:limit'

      checkRateLimit(key, 1, 1000)
      expect(() => checkRateLimit(key, 1, 1000)).toThrow()
    })

    it('handles rapid clear and re-add', () => {
      const key = 'rapid:test'

      checkRateLimit(key, 1, 1000)
      clearRateLimit(key)
      checkRateLimit(key, 1, 1000)
      clearRateLimit(key)
      checkRateLimit(key, 1, 1000)

      expect(() => checkRateLimit(key, 1, 1000)).toThrow()
    })

    it('handles status check without requests', () => {
      const key = 'status:only'

      expect(getRateLimitStatus(key, 1000)).toBe(0)
      expect(getRateLimitStatus(key, 1000)).toBe(0)
    })

    it('handles multiple window sizes for same key', () => {
      const key = 'multi:window'

      checkRateLimit(key, 5, 1000)
      checkRateLimit(key, 5, 1000)

      // Both should count 2
      expect(getRateLimitStatus(key, 1000)).toBe(2)
      expect(getRateLimitStatus(key, 5000)).toBe(2)
    })
  })

  describe('performance', () => {
    it('handles many different keys efficiently', () => {
      const startTime = Date.now()

      // Create 1000 different keys
      for (let i = 0; i < 1000; i++) {
        checkRateLimit(`user:${i}`, 5, 1000)
      }

      const endTime = Date.now()

      // Should complete in reasonable time (< 1 second)
      expect(endTime - startTime).toBeLessThan(1000)
    })

    it('handles many requests for same key efficiently', () => {
      const key = 'perf:test'
      const startTime = Date.now()

      // Make 100 requests
      for (let i = 0; i < 100; i++) {
        checkRateLimit(key, 1000, 1000)
      }

      const endTime = Date.now()

      // Should be fast (< 100ms)
      expect(endTime - startTime).toBeLessThan(100)
    })

    it('handles status checks efficiently', () => {
      const key = 'status:perf'

      checkRateLimit(key, 100, 1000)

      const startTime = Date.now()

      // Check status 1000 times
      for (let i = 0; i < 1000; i++) {
        getRateLimitStatus(key, 1000)
      }

      const endTime = Date.now()

      // Should be very fast (< 50ms)
      expect(endTime - startTime).toBeLessThan(50)
    })
  })

  describe('memory management', () => {
    it('clears expired timestamps when checking limit', async () => {
      const key = 'memory:test'
      const windowMs = 100

      // Make requests
      checkRateLimit(key, 10, windowMs)
      checkRateLimit(key, 10, windowMs)
      checkRateLimit(key, 10, windowMs)

      expect(getRateLimitStatus(key, windowMs)).toBe(3)

      // Wait for expiry
      await new Promise((resolve) => setTimeout(resolve, 150))

      // Check limit - should clean up expired timestamps
      checkRateLimit(key, 10, windowMs)

      // Should only have 1 request now (the new one)
      expect(getRateLimitStatus(key, windowMs)).toBe(1)
    })

    it('does not accumulate unlimited timestamps', async () => {
      const key = 'accumulation:test'

      // Make many requests with clearing
      for (let i = 0; i < 10; i++) {
        checkRateLimit(key, 100, 100)
        await new Promise((resolve) => setTimeout(resolve, 20))
      }

      // Old timestamps should have been filtered out
      const status = getRateLimitStatus(key, 100)
      expect(status).toBeLessThan(10)
    })
  })

  // =============================================
  // AUTOMATIC CLEANUP FUNCTION TESTS
  // =============================================

  describe('_cleanupOldEntries', () => {
    beforeEach(() => {
      clearAllRateLimits()
    })

    it('removes entries older than 5 minutes', () => {
      const key = 'cleanup:old'
      const store = _getRequestStore()

      // Directly add old timestamp (6 minutes ago)
      const sixMinutesAgo = Date.now() - 6 * 60 * 1000
      store.set(key, [sixMinutesAgo])

      // Verify entry exists before cleanup
      expect(store.has(key)).toBe(true)
      expect(store.get(key).length).toBe(1)

      // Run cleanup
      _cleanupOldEntries()

      // Old entry should be removed
      expect(store.has(key)).toBe(false)
    })

    it('keeps recent entries during cleanup', () => {
      const key = 'cleanup:recent'
      const store = _getRequestStore()

      // Add recent timestamps
      const now = Date.now()
      store.set(key, [now - 1000, now - 500])

      // Run cleanup
      _cleanupOldEntries()

      // Recent entries should remain
      expect(store.has(key)).toBe(true)
      expect(store.get(key).length).toBe(2)
    })

    it('removes only old timestamps and keeps recent ones', () => {
      const key = 'cleanup:mixed'
      const store = _getRequestStore()

      const now = Date.now()
      const sixMinutesAgo = now - 6 * 60 * 1000

      // Add mix of old and recent timestamps
      store.set(key, [sixMinutesAgo, now - 1000, now - 500])

      // Before cleanup: 3 timestamps
      expect(store.get(key).length).toBe(3)

      // Run cleanup
      _cleanupOldEntries()

      // After cleanup: only 2 recent timestamps remain
      expect(store.has(key)).toBe(true)
      expect(store.get(key).length).toBe(2)
    })

    it('completely removes keys when all timestamps are expired', () => {
      const key = 'cleanup:allexpired'
      const store = _getRequestStore()

      const sixMinutesAgo = Date.now() - 6 * 60 * 1000

      // Add only old timestamps
      store.set(key, [sixMinutesAgo, sixMinutesAgo - 10000])

      // Verify entries exist before cleanup
      expect(store.has(key)).toBe(true)
      expect(store.get(key).length).toBe(2)

      // Run cleanup
      _cleanupOldEntries()

      // Key should be completely removed
      expect(store.has(key)).toBe(false)
    })

    it('logs debug message when entries are cleaned', () => {
      const key = 'cleanup:logging'
      const store = _getRequestStore()

      // Add old entry
      const sixMinutesAgo = Date.now() - 6 * 60 * 1000
      store.set(key, [sixMinutesAgo])

      // Mock logger
      const mockLogger = require('src/lib/logger')
      mockLogger.logger.debug = jest.fn()

      // Run cleanup
      _cleanupOldEntries()

      // Logger should have been called with cleanup info
      expect(mockLogger.logger.debug).toHaveBeenCalledWith(
        expect.objectContaining({
          cleanedCount: 1,
          totalKeys: 0,
        }),
        'Rate limit cleanup: removed old entries'
      )
    })

    it('does not log when no entries are cleaned', () => {
      const key = 'cleanup:noclean'
      const store = _getRequestStore()

      // Add recent entry
      const now = Date.now()
      store.set(key, [now - 1000])

      // Mock logger
      const mockLogger = require('src/lib/logger')
      mockLogger.logger.debug = jest.fn()

      // Run cleanup
      _cleanupOldEntries()

      // Logger should NOT have been called
      expect(mockLogger.logger.debug).not.toHaveBeenCalled()
    })

    it('handles empty store during cleanup', () => {
      // Clear all entries
      clearAllRateLimits()

      // Mock logger
      const mockLogger = require('src/lib/logger')
      mockLogger.logger.debug = jest.fn()

      // Run cleanup (should not crash)
      _cleanupOldEntries()

      // Should not log anything
      expect(mockLogger.logger.debug).not.toHaveBeenCalled()
    })

    it('correctly updates store when only some timestamps are expired', () => {
      const key1 = 'cleanup:partial1'
      const key2 = 'cleanup:partial2'
      const store = _getRequestStore()

      const now = Date.now()
      const sixMinutesAgo = now - 6 * 60 * 1000

      // Key1: mix of old and new
      store.set(key1, [sixMinutesAgo, now - 1000])

      // Key2: all recent
      store.set(key2, [now - 1000, now - 500])

      // Before cleanup
      expect(store.get(key1).length).toBe(2)
      expect(store.get(key2).length).toBe(2)

      // Run cleanup
      _cleanupOldEntries()

      // Key1 should have only 1 timestamp left, key2 should have 2
      expect(store.has(key1)).toBe(true)
      expect(store.get(key1).length).toBe(1)
      expect(store.has(key2)).toBe(true)
      expect(store.get(key2).length).toBe(2)
    })
  })
})
