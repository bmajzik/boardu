/**
 * In-Memory Rate Limiting Utility
 *
 * DESIGN:
 * - Stores request timestamps in memory (Map)
 * - No external dependencies (Redis, etc.)
 * - Automatic cleanup of old entries
 * - Per-key rate limiting (e.g., per player, per session)
 *
 * LIMITATIONS:
 * - Does NOT work in multi-server setup (each server has own memory)
 * - Resets on server restart
 * - For single-server deployments or development
 *
 * USAGE:
 *   import { checkRateLimit } from 'src/lib/rateLimit'
 *
 *   // Allow max 1 request per 2 seconds
 *   await checkRateLimit('vote:player123', 1, 2000)
 */

import { GraphQLError } from 'graphql'

import { logger } from 'src/lib/logger'

/**
 * Map to store request timestamps
 * Key: string (e.g., "vote:player123")
 * Value: array of timestamps (milliseconds)
 */
const requestStore = new Map()

/**
 * Cleanup old entries periodically to prevent memory leak
 * Runs every 60 seconds, removes entries older than 5 minutes
 */
const CLEANUP_INTERVAL = 60 * 1000 // 1 minute
const MAX_ENTRY_AGE = 5 * 60 * 1000 // 5 minutes

/**
 * Get request store for testing purposes only
 * @private
 */
export const _getRequestStore = () => requestStore

/**
 * Cleanup function that removes old rate limit entries
 * Exported for testing purposes
 * @private
 */
export const _cleanupOldEntries = () => {
  const now = Date.now()
  let cleanedCount = 0

  for (const [key, timestamps] of requestStore.entries()) {
    // Remove timestamps older than MAX_ENTRY_AGE
    const validTimestamps = timestamps.filter(
      (time) => now - time < MAX_ENTRY_AGE
    )

    if (validTimestamps.length === 0) {
      // No valid timestamps, remove entire key
      requestStore.delete(key)
      cleanedCount++
    } else if (validTimestamps.length < timestamps.length) {
      // Some timestamps removed, update
      requestStore.set(key, validTimestamps)
    }
  }

  if (cleanedCount > 0) {
    logger.debug(
      { cleanedCount, totalKeys: requestStore.size },
      'Rate limit cleanup: removed old entries'
    )
  }
}

// Run cleanup every minute
setInterval(_cleanupOldEntries, CLEANUP_INTERVAL)

/**
 * Check rate limit for a given key
 *
 * @param {string} key - Unique identifier (e.g., "vote:player123", "session:abc")
 * @param {number} maxRequests - Maximum allowed requests in the time window
 * @param {number} windowMs - Time window in milliseconds
 * @throws {GraphQLError} If rate limit exceeded
 *
 * @example
 *   // Allow 1 vote per 2 seconds per player
 *   await checkRateLimit(`vote:${playerId}`, 1, 2000)
 *
 * @example
 *   // Allow 5 sessions per minute per IP
 *   await checkRateLimit(`session:${ipAddress}`, 5, 60000)
 */
export function checkRateLimit(key, maxRequests, windowMs) {
  const now = Date.now()

  // Get existing timestamps for this key
  const timestamps = requestStore.get(key) || []

  // Filter out timestamps outside the current window
  const validTimestamps = timestamps.filter((time) => now - time < windowMs)

  // Check if limit exceeded
  if (validTimestamps.length >= maxRequests) {
    const oldestRequest = Math.min(...validTimestamps)
    const retryAfterMs = windowMs - (now - oldestRequest)
    const retryAfterSec = Math.ceil(retryAfterMs / 1000)

    logger.warn(
      {
        key,
        currentRequests: validTimestamps.length,
        maxRequests,
        windowMs,
        retryAfterSec,
      },
      'Rate limit exceeded'
    )

    throw new GraphQLError(
      `Rate limit exceeded. Please wait ${retryAfterSec} second(s) before trying again.`,
      {
        extensions: {
          code: 'RATE_LIMIT_EXCEEDED',
          maxRequests,
          windowMs,
          retryAfter: retryAfterSec,
        },
      }
    )
  }

  // Add current timestamp
  validTimestamps.push(now)
  requestStore.set(key, validTimestamps)

  // Log successful rate limit check (debug only)
  logger.debug(
    {
      key,
      currentRequests: validTimestamps.length,
      maxRequests,
      windowMs,
    },
    'Rate limit check passed'
  )
}

/**
 * Get current request count for a key (for testing/monitoring)
 *
 * @param {string} key
 * @param {number} windowMs
 * @returns {number} Number of requests in the current window
 */
export function getRateLimitStatus(key, windowMs) {
  const now = Date.now()
  const timestamps = requestStore.get(key) || []
  const validTimestamps = timestamps.filter((time) => now - time < windowMs)
  return validTimestamps.length
}

/**
 * Clear rate limit for a key (for testing)
 *
 * @param {string} key
 */
export function clearRateLimit(key) {
  requestStore.delete(key)
}

/**
 * Clear all rate limits (for testing)
 */
export function clearAllRateLimits() {
  requestStore.clear()
}
