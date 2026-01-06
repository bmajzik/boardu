import { db } from 'src/lib/db'
import { logger } from 'src/lib/logger'

/**
 * Map to track scheduled cleanup timeouts
 * Key: sessionId or roundId
 * Value: NodeJS.Timeout
 */
const scheduledCleanups = new Map<string, NodeJS.Timeout>()

/**
 * Execute session cleanup (internals extracted for testing)
 * @internal Exported for testing only
 */
export async function executeSessionCleanup(sessionId: string) {
  try {
    logger.info({ sessionId }, 'Executing scheduled session cleanup')
    await db.sessionPlayer.deleteMany({ where: { sessionId } })
    await db.gameSession.delete({ where: { sessionId } })
    scheduledCleanups.delete(`session:${sessionId}`)
    logger.info({ sessionId }, 'Session cleanup completed successfully')
  } catch (error) {
    logger.error({ sessionId, error }, 'Failed to execute session cleanup')
    scheduledCleanups.delete(`session:${sessionId}`)
  }
}

/**
 * Execute round cleanup (internals extracted for testing)
 * @internal Exported for testing only
 */
export async function executeRoundCleanup(roundId: string) {
  try {
    logger.info({ roundId }, 'Executing scheduled round cleanup')
    await db.vote.deleteMany({ where: { roundId } })
    scheduledCleanups.delete(`round:${roundId}`)
    logger.info({ roundId }, 'Round cleanup completed successfully')
  } catch (error) {
    logger.error({ roundId, error }, 'Failed to execute round cleanup')
    scheduledCleanups.delete(`round:${roundId}`)
  }
}

/**
 * Schedule a session cleanup with automatic timeout tracking
 * Cancels any existing cleanup for the same session
 */
export function scheduleSessionCleanup(sessionId: string, delayMs: number): void {
  // Cancel existing cleanup if present
  const existing = scheduledCleanups.get(`session:${sessionId}`)
  if (existing) {
    clearTimeout(existing)
    logger.debug(
      { sessionId },
      'Cancelled existing session cleanup before scheduling new one'
    )
  }

  // Schedule new cleanup using .bind() instead of arrow function for better testability
  const timeoutId = setTimeout(executeSessionCleanup.bind(null, sessionId), delayMs)

  scheduledCleanups.set(`session:${sessionId}`, timeoutId)
  logger.debug({ sessionId, delayMs }, 'Scheduled session cleanup')
}

/**
 * Schedule a round cleanup with automatic timeout tracking
 */
export function scheduleRoundCleanup(roundId: string, delayMs: number): void {
  const existing = scheduledCleanups.get(`round:${roundId}`)
  if (existing) {
    clearTimeout(existing)
  }

  // Schedule new cleanup using .bind() instead of arrow function for better testability
  const timeoutId = setTimeout(executeRoundCleanup.bind(null, roundId), delayMs)

  scheduledCleanups.set(`round:${roundId}`, timeoutId)
  logger.debug({ roundId, delayMs }, 'Scheduled round cleanup')
}

/**
 * Clean up all scheduled timeouts (called during process shutdown)
 */
export function cleanupAllTimeouts(): void {
  logger.info(
    { count: scheduledCleanups.size },
    'Cleaning up all scheduled timeouts'
  )
  scheduledCleanups.forEach((timeout) => clearTimeout(timeout))
  scheduledCleanups.clear()
}

/**
 * Clean up unfinished test sessions (for E2E test cleanup)
 * Deletes all sessions that don't have a winner (CREW or IMPOSTOR)
 * @returns Number of deleted sessions
 */
export async function cleanupTestSessions(): Promise<number> {
  try {
    logger.info('Cleaning up unfinished test sessions')

    // Find all sessions without a winner
    const unfinishedSessions = await db.gameSession.findMany({
      where: {
        winner: null,
      },
      select: {
        sessionId: true,
      },
    })

    logger.info(
      { count: unfinishedSessions.length },
      'Found unfinished sessions to cleanup'
    )

    // Delete all unfinished sessions (CASCADE will delete related data)
    const result = await db.gameSession.deleteMany({
      where: {
        winner: null,
      },
    })

    logger.info(
      { deletedCount: result.count },
      'Cleanup completed successfully'
    )

    return result.count
  } catch (error) {
    logger.error({ error }, 'Failed to cleanup test sessions')
    throw error
  }
}
