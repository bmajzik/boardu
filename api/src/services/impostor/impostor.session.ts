import { GraphQLError } from 'graphql'

import { db } from 'src/lib/db'
import { checkRateLimit } from 'src/lib/rateLimit'

import { scheduleSessionCleanup } from './impostor.cleanup'
import { pickRandomIndex } from './impostor.helpers'

/**
 * SESSION MODUL
 * =============
 * Ez a modul tartalmazza a játék session-ökkel kapcsolatos mutation függvényeket:
 * - Session létrehozása
 * - Játékos csatlakozása
 * - Kör indítása
 * - Játékos kilépése
 *
 * Minden mutation tartalmaz rate limiting-et és biztonsági ellenőrzéseket.
 */

/**
 * Session létrehozása vagy meglévő session lekérdezése
 *
 * Ez az első lépés egy játék indításához. Ha a sessionId már létezik,
 * akkor csak lekérdezi, ha nem, akkor létrehozza LOBBY státuszban.
 *
 * @param gameKey - A játék típus azonosítója (pl. "impostor")
 * @param sessionId - Egyedi session azonosító (amit a kliens generál)
 * @returns A létrehozott vagy meglévő session objektum
 *
 * Használat: Amikor egy játékos létrehoz egy új játék szobát
 */
export const startSession = async ({
  gameKey,
  sessionId,
}: {
  gameKey: string
  sessionId: string
}) => {
  return db.gameSession.upsert({
    where: { sessionId },
    update: {}, // Ha már létezik, nem csinálunk semmit
    create: { gameKey, sessionId, status: 'LOBBY', currentRoundIndex: 0 },
  })
}

/**
 * Join a session as a new player
 * Includes rate limiting and name validation
 */
export const joinSession = async ({
  sessionId,
  name,
}: {
  sessionId: string
  name: string
  makeHost?: boolean
}) => {
  // Normalize name once (trim + collapse whitespace)
  const normalizedName = name.trim().replace(/\s+/g, ' ')

  // Rate limit: 3 join attempts per 10 seconds per session+name combination
  // Use lowercase for case-insensitive rate limiting (prevents "Bob" vs "bob" bypass)
  checkRateLimit(`join:${sessionId}:${normalizedName.toLowerCase()}`, 3, 10000)

  const session = await db.gameSession.findUnique({
    where: { sessionId },
    select: { sessionId: true },
  })
  if (!session) throw new Error('Session not found')

  const existingHost = await db.sessionPlayer.findFirst({
    where: { sessionId, isHost: true },
    select: { id: true },
  })

  const shouldBeHost = existingHost ? false : true
  if (!normalizedName) {
    throw new GraphQLError('Empty name is not allowed', {
      extensions: { code: 'BAD_USER_INPUT', field: 'name' },
    })
  }

  try {
    const player = await db.sessionPlayer.create({
      data: { sessionId, name: normalizedName, isHost: shouldBeHost },
      select: {
        id: true,
        sessionId: true,
        name: true,
        isHost: true,
        isEliminated: true,
        eliminatedAt: true,
        eliminationReason: true,
        joinedAt: true,
        token: true,
      },
    })

    // Return player and token separately (token shouldn't be in general queries)
    return {
      player: {
        id: player.id,
        sessionId: player.sessionId,
        name: player.name,
        isHost: player.isHost,
        isEliminated: player.isEliminated,
        eliminatedAt: player.eliminatedAt,
        eliminationReason: player.eliminationReason,
        joinedAt: player.joinedAt,
      },
      token: player.token,
    }
  } catch (e) {
    if (e?.code === 'P2002') {
      throw new GraphQLError('Player name already exists in this session', {
        extensions: { code: 'NAME_TAKEN', field: 'name' },
      })
    }
    throw e
  }
}

/**
 * Start a new round
 * Assigns random word pair and impostor, creates assignments for all players
 */
export const startRound = async ({
  sessionId,
  playerId,
  token,
}: {
  sessionId: string
  playerId: string
  token: string
  locale?: string | null
  fallbackLocale?: string | null
}) => {
  // Rate limit: 3 requests per 10 seconds per session
  // Prevents host from spamming round starts
  checkRateLimit(`startRound:${sessionId}`, 3, 10000)

  // Token validation - only host can start rounds
  const caller = await db.sessionPlayer.findUnique({
    where: { id: playerId },
    select: { token: true, sessionId: true, isHost: true, name: true },
  })

  if (!caller) {
    throw new GraphQLError('Player not found', {
      extensions: { code: 'NOT_FOUND' },
    })
  }

  if (caller.sessionId !== sessionId) {
    throw new GraphQLError('Player does not belong to this session', {
      extensions: { code: 'FORBIDDEN' },
    })
  }

  if (caller.token !== token) {
    throw new GraphQLError('Unauthorized: Invalid player token', {
      extensions: { code: 'UNAUTHORIZED' },
    })
  }

  if (!caller.isHost) {
    throw new GraphQLError('Only the host can start rounds', {
      extensions: { code: 'FORBIDDEN', field: 'isHost' },
    })
  }

  const session = await db.gameSession.findUnique({ where: { sessionId } })
  if (!session) throw new Error('Session not found')

  const players = await db.sessionPlayer.findMany({
    where: { sessionId, isEliminated: false },
    orderBy: { joinedAt: 'asc' },
  })
  if (players.length < 3) throw new Error('Need at least 3 players')

  const candidates = await db.wordPair.findMany({
    where: { isActive: true, translations: { some: {} } },
    include: { translations: false },
  })
  if (!candidates.length) throw new Error('No active word pairs')

  const wp = candidates[pickRandomIndex(candidates.length)]
  const impostorIdx = pickRandomIndex(players.length)
  const impostorId = players[impostorIdx].id
  const nextIndex = session.currentRoundIndex

  const created = await db.$transaction(async (tx) => {
    // Close all previous rounds to prevent showing old results
    await tx.round.updateMany({
      where: {
        sessionId,
        status: { in: ['ACTIVE', 'VOTING'] },
      },
      data: {
        status: 'ENDED',
        endedAt: new Date(),
      },
    })

    const round = await tx.round.create({
      data: {
        sessionId,
        index: nextIndex,
        status: 'ACTIVE',
        wordPairId: wp.id,
        impostorPlayerId: impostorId,
        startedAt: new Date(),
      },
    })

    for (const p of players) {
      await tx.roundAssignment.create({
        data: {
          roundId: round.id,
          playerId: p.id,
          isImpostor: p.id === impostorId,
          word: 'placeholder',
        },
      })
    }

    await tx.gameSession.update({
      where: { sessionId },
      data: { status: 'IN_ROUND', currentRoundIndex: { increment: 1 } },
    })

    // Set all active players to IN_ROUND status
    await tx.sessionPlayer.updateMany({
      where: { sessionId, isEliminated: false },
      data: {
        playerStatus: 'IN_ROUND',
      },
    })

    return round
  })

  return created
}

/**
 * Remove a player from the session
 *
 * BEHAVIOR:
 * - Validates player token before allowing removal
 * - Deletes the SessionPlayer record
 * - Handles session status based on remaining players and current state:
 *
 * WHEN LAST PLAYER LEAVES:
 * - If session was in LOBBY → status becomes 'CANCELLED'
 * - If session was in IN_ROUND → status becomes 'FINISHED' with winner='CANCELLED'
 *
 * WHEN IMPOSTOR LEAVES (during game):
 * - Session becomes 'FINISHED' with winner='CREW'
 * - All active rounds are ended
 * - Cleanup is scheduled after 20 seconds
 *
 * @param sessionId - The session to leave
 * @param playerId - The player leaving
 * @param token - Player's auth token for validation
 * @returns {success, impostorLeft, sessionEmpty}
 */
export const leaveSession = async ({
  sessionId,
  playerId,
  token,
}: {
  sessionId: string
  playerId: string
  token: string
}) => {
  // Token validation - prevent players from removing other players
  const player = await db.sessionPlayer.findUnique({
    where: { id: playerId },
    select: { token: true, sessionId: true },
  })

  if (!player) {
    throw new GraphQLError('Player not found', {
      extensions: { code: 'NOT_FOUND' },
    })
  }

  if (player.sessionId !== sessionId) {
    throw new GraphQLError('Player does not belong to this session', {
      extensions: { code: 'FORBIDDEN' },
    })
  }

  if (player.token !== token) {
    throw new GraphQLError('Unauthorized: Invalid player token', {
      extensions: { code: 'UNAUTHORIZED' },
    })
  }

  // Get current session status to determine cancellation behavior
  const session = await db.gameSession.findUnique({
    where: { sessionId },
    select: { status: true },
  })

  const round = await db.round.findFirst({
    where: { sessionId },
    orderBy: { index: 'desc' },
    select: { id: true, impostorPlayerId: true, status: true },
  })

  const impostorLeaving =
    !!round?.impostorPlayerId && round.impostorPlayerId === playerId

  await db.sessionPlayer.delete({ where: { id: playerId } })

  const remainingPlayers = await db.sessionPlayer.count({
    where: { sessionId },
  })

  if (remainingPlayers === 0) {
    // If last player leaves from LOBBY → CANCELLED
    // If last player leaves from IN_ROUND → FINISHED with winner='CANCELLED'
    if (session?.status === 'LOBBY') {
      await db.gameSession.update({
        where: { sessionId },
        data: {
          status: 'CANCELLED',
          finishedAt: new Date(),
        },
      })
    } else {
      await db.gameSession.update({
        where: { sessionId },
        data: {
          status: 'FINISHED',
          winner: 'CANCELLED',
          finishedAt: new Date(),
        },
      })

      await db.round.updateMany({
        where: { sessionId, NOT: { status: 'ENDED' } },
        data: { status: 'ENDED', endedAt: new Date() },
      })
    }

    return { success: true, impostorLeft: impostorLeaving, sessionEmpty: true }
  }

  if (impostorLeaving) {
    await db.$transaction(async (tx) => {
      await tx.gameSession.update({
        where: { sessionId },
        data: { status: 'FINISHED', winner: 'CREW', finishedAt: new Date() },
      })
      await tx.round.updateMany({
        where: { sessionId, NOT: { status: 'ENDED' } },
        data: { status: 'ENDED', endedAt: new Date() },
      })
    })

    // Schedule cleanup with tracking (prevents memory leaks)
    // 20 seconds delay when impostor leaves (game cancelled)
    scheduleSessionCleanup(sessionId, 20000)
  }

  return { success: true, impostorLeft: impostorLeaving, sessionEmpty: false }
}

/**
 * Cancel an empty session (no players joined yet)
 *
 * USE CASE:
 * When the session creator clicks back on the name input screen
 * before entering their name and joining. The GameSession exists
 * but has no SessionPlayer records.
 *
 * BEHAVIOR:
 * - Only cancels if session is in LOBBY state
 * - Only cancels if session has 0 players
 * - Sets status to 'CANCELLED' with finishedAt timestamp
 *
 * SAFETY:
 * - No token required (session has no players to validate against)
 * - Safe because it only affects empty sessions
 * - Returns success:false if session has players (use leaveSession instead)
 *
 * @param sessionId - The session to cancel
 * @returns {success, impostorLeft: false, sessionEmpty}
 */
export const cancelEmptySession = async ({
  sessionId,
}: {
  sessionId: string
}) => {
  const session = await db.gameSession.findUnique({
    where: { sessionId },
    select: { status: true },
  })

  if (!session) {
    return { success: true, impostorLeft: false, sessionEmpty: true }
  }

  if (session.status !== 'LOBBY') {
    return { success: false, impostorLeft: false, sessionEmpty: false }
  }

  const playerCount = await db.sessionPlayer.count({
    where: { sessionId },
  })

  if (playerCount > 0) {
    return { success: false, impostorLeft: false, sessionEmpty: false }
  }

  await db.gameSession.update({
    where: { sessionId },
    data: {
      status: 'CANCELLED',
      finishedAt: new Date(),
    },
  })

  return { success: true, impostorLeft: false, sessionEmpty: true }
}
