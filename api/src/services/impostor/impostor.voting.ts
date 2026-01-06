import { GraphQLError } from 'graphql'

import { pubSub } from '@redwoodjs/realtime'

import { db } from 'src/lib/db'
import { logger } from 'src/lib/logger'
import { checkRateLimit } from 'src/lib/rateLimit'

import { scheduleSessionCleanup } from './impostor.cleanup'

/**
 * VOTING MODUL
 * ============
 * Ez a modul tartalmazza a szavazási logikát az impostor játékhoz.
 * Ez a legkomplexebb modul a játékban (670 sor).
 *
 * FŐ FUNKCIONALITÁS:
 * ==================
 *
 * 1. submitVote() - Szavazat leadása
 *    ├─ Rate limiting (1 szavazat / 2 másodperc)
 *    ├─ Token validáció
 *    ├─ Szavazat leadása vagy módosítása
 *    ├─ Auto-process: ha mindenki szavazott, automatikus feldolgozás
 *    └─ Real-time pubSub értesítés
 *
 * 2. processVoteResults() - Szavazatok feldolgozása
 *    ├─ Idempotens: többszöri hívás ugyanazt az eredményt adja
 *    ├─ Szavazatok összeszámlálása
 *    ├─ Döntetlen detektálása
 *    ├─ Játékos eliminálása (ha van győztes)
 *    ├─ Játék vége logika (impostor elkapva / crew túl kevés)
 *    ├─ Real-time pubSub értesítés
 *    └─ Session cleanup időzítése (ha vége a játéknak)
 *
 * 3. acknowledgeVoteResult() - Eredmény visszaigazolása
 *    ├─ Játékos státuszának beállítása IN_ROUND-ra
 *    ├─ Ellenőrzés: mindenki látta-e az eredményt?
 *    ├─ Ha mindenki látta: szavazatok törlése (új szavazás előkészítése)
 *    └─ Real-time pubSub értesítés
 *
 * FONTOS FLOW-K:
 * ==============
 *
 * NORMÁL SZAVAZÁS FLOW:
 * 1. Játékosok szavaznak (submitVote)
 * 2. Amikor mindenki szavazott: auto-process (processVoteResults)
 * 3. Eredmény megjelenik mindenkinek (subscription)
 * 4. Játékosok visszaigazolják (acknowledgeVoteResult)
 * 5. Amikor mindenki visszaigazolta: szavazatok törlése
 *
 * DÖNTETLEN FLOW:
 * 1. Szavazás befejeződik
 * 2. Több játékos azonos szavazatszámmal
 * 3. round.isTie = true
 * 4. Senki sem lesz eliminálva
 * 5. Új szavazás kezdődik ugyanebben a körben
 *
 * JÁTÉK VÉGE LOGIKA:
 * - Impostor elkapva → CREW győz
 * - Crew <= 1 játékos → IMPOSTOR győz
 * - Session cleanup 60 másodperc múlva
 */

/**
 * Szavazat leadása vagy módosítása
 *
 * MŰKÖDÉS:
 * - Ha a játékos még nem szavazott: új szavazat létrehozása
 * - Ha már szavazott: szavazat módosítása
 * - Ha mindenki szavazott: automatikus feldolgozás (auto-process)
 *
 * RATE LIMITING: 1 szavazat / 2 másodperc / játékos
 * Ez megakadályozza a spam-et és a gyors szavazat-változtatást
 */
export const submitVote = async ({
  sessionId,
  roundId,
  voterId,
  targetPlayerId,
  token,
}: {
  sessionId: string
  roundId: string
  voterId: string
  targetPlayerId: string
  token: string
}) => {
  // Rate limit: 1 vote per 2 seconds per player
  // Prevents vote spamming and rapid vote changes
  checkRateLimit(`vote:${voterId}`, 1, 2000)

  const session = await db.gameSession.findUnique({
    where: { sessionId },
  })
  if (!session) throw new Error('Session not found')

  const round = await db.round.findUnique({
    where: { id: roundId },
  })
  if (!round || round.sessionId !== sessionId) {
    throw new Error('Invalid round')
  }

  const [voter, target] = await Promise.all([
    db.sessionPlayer.findFirst({
      where: { id: voterId, sessionId },
      select: {
        id: true,
        token: true,
        isEliminated: true,
      },
    }),
    db.sessionPlayer.findFirst({
      where: { id: targetPlayerId, sessionId },
    }),
  ])

  if (!voter || !target) {
    throw new Error('Invalid voter or target')
  }

  // Token validation - security check
  if (voter.token !== token) {
    throw new GraphQLError('Unauthorized: Invalid player token', {
      extensions: { code: 'UNAUTHORIZED' },
    })
  }

  // Check if this is first vote in a new voting phase (after results were processed)
  const currentRound = await db.round.findUnique({
    where: { id: roundId },
    select: { resultProcessed: true, isTie: true },
  })

  // If results were already processed, check if ALL players acknowledged the result
  if (currentRound?.resultProcessed) {
    const activePlayers = await db.sessionPlayer.findMany({
      where: { sessionId, isEliminated: false },
      select: { id: true, name: true, playerStatus: true },
    })

    const allPlayersAcknowledged = activePlayers.every(
      (p) => p.playerStatus === 'IN_ROUND'
    )

    if (allPlayersAcknowledged) {
      // All players saw the result, now we can clear votes and start new voting
      await db.round.update({
        where: { id: roundId },
        data: {
          resultProcessed: false,
          isTie: false,
        },
      })

      // Delete old votes from previous voting phase
      await db.vote.deleteMany({
        where: { roundId },
      })

      logger.info(
        { roundId, sessionId, voterId, playerCount: activePlayers.length },
        '🧹 All players acknowledged result, cleared votes for new voting phase'
      )
    } else {
      const stillVoting = activePlayers.filter(
        (p) => p.playerStatus === 'VOTING'
      )
      logger.info(
        {
          roundId,
          sessionId,
          voterId,
          stillVotingCount: stillVoting.length,
          stillVotingPlayers: stillVoting.map((p) => p.name),
        },
        '⏳ Waiting for all players to acknowledge result before clearing votes'
      )
    }
  }

  const existingVote = await db.vote.findUnique({
    where: { roundId_voterId: { roundId, voterId } },
  })

  let vote
  if (existingVote) {
    vote = await db.vote.update({
      where: { id: existingVote.id },
      data: { targetPlayerId },
    })
  } else {
    vote = await db.vote.create({
      data: {
        roundId,
        voterId,
        targetPlayerId,
      },
    })

    // Set player status to VOTING when they submit their first vote
    await db.sessionPlayer.update({
      where: { id: voterId },
      data: { playerStatus: 'VOTING' },
    })

    logger.info({ voterId, roundId }, '🗳️ Player status set to VOTING')
  }

  // AUTO-PROCESS: Check if all players voted after this vote
  // Note: We only publish AFTER auto-process completes to avoid race conditions
  // If we publish here, clients get notified before results are ready
  // If yes, automatically process results without waiting for client call
  const allVotesAfterSubmit = await db.vote.findMany({
    where: { roundId },
  })
  const activePlayersAfterSubmit = await db.sessionPlayer.findMany({
    where: { sessionId, isEliminated: false },
  })
  const voterIdsAfterSubmit = new Set(allVotesAfterSubmit.map((v) => v.voterId))
  const allVotedAfterSubmit = activePlayersAfterSubmit.every((p) =>
    voterIdsAfterSubmit.has(p.id)
  )

  if (allVotedAfterSubmit) {
    logger.info(
      {
        sessionId,
        roundId,
        voterId,
        voteCount: allVotesAfterSubmit.length,
        playerCount: activePlayersAfterSubmit.length,
      },
      '🔥 All players voted! Auto-processing results immediately'
    )

    // Process votes immediately in background (don't await - fire and forget)
    // This ensures submitVote response is not delayed
    // Auto-process will publish results when ready
    processVoteResults({
      sessionId,
      roundId,
      playerId: voterId,
      token,
    })
      .then(() => {
        logger.info(
          { sessionId, roundId },
          '✅ Auto-process completed successfully'
        )
      })
      .catch((error) => {
        logger.error(
          { sessionId, roundId, error },
          '❌ Auto-process vote results failed'
        )
      })
  } else {
    // Not all players voted yet - publish intermediate state
    // This notifies clients about vote count progress
    logger.info(
      {
        sessionId,
        roundId,
        voterId,
        voteCount: allVotesAfterSubmit.length,
        playerCount: activePlayersAfterSubmit.length,
      },
      '⏳ Not all players voted yet - publishing intermediate state'
    )
    pubSub.publish('votingStatusChanged', roundId, {
      sessionId,
      roundId,
      playerId: voterId,
    })
  }

  return vote
}

/**
 * Process voting results for a round
 * Determines if someone is eliminated, if it's a tie, or if the game is over
 */
export const processVoteResults = async ({
  sessionId,
  roundId,
  playerId,
  token,
}: {
  sessionId: string
  roundId: string
  playerId: string
  token: string
}) => {
  // Rate limit: 5 requests per 5 seconds per session
  // Prevents host from spamming vote processing
  checkRateLimit(`processVotes:${sessionId}`, 5, 5000)

  logger.info({ sessionId, roundId, playerId }, '🔄 processVoteResults called')

  // Validate that the caller is a valid player with token
  const caller = await db.sessionPlayer.findFirst({
    where: { id: playerId, sessionId },
    select: {
      id: true,
      token: true,
      isHost: true,
    },
  })

  if (!caller) {
    throw new GraphQLError('Player not found', {
      extensions: { code: 'NOT_FOUND' },
    })
  }

  if (caller.token !== token) {
    throw new GraphQLError('Unauthorized: Invalid player token', {
      extensions: { code: 'UNAUTHORIZED' },
    })
  }

  const round = await db.round.findUnique({
    where: { id: roundId },
    include: {
      session: true,
    },
  })

  if (!round || round.sessionId !== sessionId) {
    throw new Error('Invalid round or session')
  }

  // Check if votes were already processed (idempotency check)
  // Check if results were already processed (idempotent behavior)
  const existingVotes = await db.vote.findMany({
    where: { roundId },
    include: {
      voter: { select: { name: true } },
      target: { select: { name: true } },
    },
  })

  if (round.resultProcessed && round.status === 'VOTING') {
    logger.info(
      {
        roundId,
        playerId,
        sessionId,
        existingVotes: existingVotes.length,
        roundStatus: round.status,
        isTie: round.isTie,
        resultProcessed: round.resultProcessed,
      },
      '🔁 Votes already processed (idempotent), returning cached result from DB'
    )

    // Re-calculate voteCounts from existing votes in DB
    const voteCountMap = new Map<string, number>()
    const playerNames = new Map<string, string>()

    existingVotes.forEach((vote) => {
      voteCountMap.set(
        vote.targetPlayerId,
        (voteCountMap.get(vote.targetPlayerId) || 0) + 1
      )
      if (!playerNames.has(vote.targetPlayerId)) {
        playerNames.set(vote.targetPlayerId, vote.target.name)
      }
    })

    const voteCounts = Array.from(voteCountMap.entries()).map(
      ([playerId, votes]) => ({
        playerId,
        playerName: playerNames.get(playerId) || '',
        votes,
      })
    )

    // Idempotent response: votes already processed by another player
    // Fetch the result from DB to return to this player
    if (round.isTie) {
      // Tie result
      return {
        success: true,
        eliminatedPlayerId: null,
        eliminatedPlayerName: null,
        wasImpostor: false,
        gameOver: false,
        winner: null,
        voteCounts,
        isTie: true,
        processedAt: Date.now(),
      }
    } else {
      // Someone was eliminated - fetch who
      const eliminatedPlayers = await db.sessionPlayer.findMany({
        where: {
          sessionId,
          isEliminated: true,
        },
        orderBy: {
          eliminatedAt: 'desc',
        },
        take: 1,
      })

      const eliminatedPlayer = eliminatedPlayers[0]

      if (eliminatedPlayer) {
        const assignment = await db.roundAssignment.findUnique({
          where: {
            roundId_playerId: { roundId, playerId: eliminatedPlayer.id },
          },
        })

        return {
          success: true,
          eliminatedPlayerId: eliminatedPlayer.id,
          eliminatedPlayerName: eliminatedPlayer.name,
          wasImpostor: assignment?.isImpostor || false,
          gameOver: round.session.status === 'FINISHED',
          winner: round.session.winner || null,
          voteCounts,
          processedAt: Date.now(),
        }
      }
    }

    // Fallback: return what we have
    return {
      success: true,
      eliminatedPlayerId: null,
      eliminatedPlayerName: null,
      wasImpostor: false,
      gameOver: false,
      winner: null,
      voteCounts,
      isTie: round.isTie,
    }
  }

  logger.info(
    {
      roundId,
      sessionId,
      existingVotes: existingVotes.length,
      roundStatus: round.status,
    },
    '📊 Processing votes - not idempotent, calculating results'
  )

  const votes = await db.vote.findMany({
    where: { roundId },
    include: {
      target: true,
      voter: true,
    },
  })

  const activePlayers = await db.sessionPlayer.findMany({
    where: { sessionId, isEliminated: false },
  })

  const voterIds = new Set(votes.map((v) => v.voterId))
  const allVoted = activePlayers.every((p) => voterIds.has(p.id))

  const voteCountMap = new Map<string, number>()
  const playerNameMap = new Map<string, string>()

  votes.forEach((vote) => {
    const currentCount = voteCountMap.get(vote.targetPlayerId) || 0
    voteCountMap.set(vote.targetPlayerId, currentCount + 1)
    playerNameMap.set(vote.targetPlayerId, vote.target.name)
  })

  const voteCounts = Array.from(voteCountMap.entries()).map(([id, count]) => ({
    playerId: id,
    playerName: playerNameMap.get(id) || '',
    votes: count,
  }))

  if (!allVoted) {
    return {
      success: false,
      eliminatedPlayerId: null,
      eliminatedPlayerName: null,
      wasImpostor: false,
      gameOver: false,
      winner: null,
      voteCounts,
    }
  }

  let maxVotes = 0
  let eliminatedPlayerId: string | null = null

  voteCountMap.forEach((count, playerId) => {
    if (count > maxVotes) {
      maxVotes = count
      eliminatedPlayerId = playerId
    }
  })

  const tiedPlayers = Array.from(voteCountMap.entries()).filter(
    ([_, count]) => count === maxVotes && count > 0
  )

  if (!eliminatedPlayerId || tiedPlayers.length > 1) {
    await db.round.update({
      where: { id: roundId },
      data: {
        status: 'VOTING',
        isTie: true,
        resultProcessed: true,
      },
    })

    await db.gameSession.update({
      where: { sessionId },
      data: {
        status: 'IN_ROUND',
      },
    })

    const tieResult = {
      success: true,
      eliminatedPlayerId: null,
      eliminatedPlayerName: null,
      wasImpostor: false,
      gameOver: false,
      winner: null,
      voteCounts,
      isTie: true,
      processedAt: Date.now(),
    }

    // Publish real-time event for tie situation
    pubSub.publish('votingStatusChanged', roundId, {
      sessionId,
      roundId,
      playerId,
    })

    // DON'T delete votes here - keep them so ALL players can fetch the result
    // Votes will be deleted when NEW voting starts (in submitVote)

    return tieResult
  }

  logger.info(
    { roundId, sessionId, eliminatedPlayerId, voteCounts },
    '👤 Eliminating player and calculating game state'
  )

  const eliminatedPlayer = await db.sessionPlayer.update({
    where: { id: eliminatedPlayerId },
    data: {
      isEliminated: true,
      eliminatedAt: new Date(),
      eliminationReason: 'VOTED_OUT',
    },
  })

  const assignment = await db.roundAssignment.findUnique({
    where: {
      roundId_playerId: { roundId, playerId: eliminatedPlayerId! },
    },
  })

  const wasImpostor = assignment?.isImpostor || false

  logger.info(
    {
      roundId,
      eliminatedPlayerId,
      eliminatedPlayerName: eliminatedPlayer.name,
      wasImpostor,
    },
    '🎯 Player eliminated'
  )

  let gameOver = false
  let winner = null

  if (wasImpostor) {
    gameOver = true
    winner = 'CREW'
  } else {
    const remainingPlayers = await db.sessionPlayer.findMany({
      where: { sessionId, isEliminated: false },
    })

    const impostorAssignment = await db.roundAssignment.findFirst({
      where: { roundId, isImpostor: true },
      include: { player: true },
    })

    if (impostorAssignment && !impostorAssignment.player.isEliminated) {
      const remainingCrew = remainingPlayers.filter(
        (p) => p.id !== impostorAssignment.playerId
      ).length

      if (remainingCrew <= 1) {
        gameOver = true
        winner = 'IMPOSTOR'
      }
    }
  }

  // Lezárjuk a kört CSAK ha vége a játéknak
  if (gameOver) {
    await db.round.update({
      where: { id: roundId },
      data: {
        status: 'ENDED',
        endedAt: new Date(),
      },
    })

    await db.gameSession.update({
      where: { sessionId },
      data: {
        status: 'FINISHED',
        winner,
        finishedAt: new Date(),
      },
    })

    // Schedule cleanup with tracking (prevents memory leaks)
    // 60 seconds delay to give users time to see the results
    scheduleSessionCleanup(sessionId, 60000)
  } else {
    await db.round.update({
      where: { id: roundId },
      data: {
        status: 'VOTING',
        isTie: false,
        resultProcessed: true,
      },
    })

    await db.gameSession.update({
      where: { sessionId },
      data: {
        status: 'IN_ROUND',
      },
    })
  }

  const result = {
    success: true,
    eliminatedPlayerId: eliminatedPlayer.id,
    eliminatedPlayerName: eliminatedPlayer.name,
    wasImpostor,
    gameOver,
    winner,
    voteCounts,
    processedAt: Date.now(),
  }

  logger.info(
    {
      roundId,
      sessionId,
      result: {
        eliminatedPlayerId: result.eliminatedPlayerId,
        eliminatedPlayerName: result.eliminatedPlayerName,
        wasImpostor: result.wasImpostor,
        gameOver: result.gameOver,
        winner: result.winner,
        voteCountsLength: result.voteCounts.length,
      },
    },
    '📢 Publishing final vote results to all clients'
  )

  // Publish real-time event to notify all clients about vote results
  pubSub.publish('votingStatusChanged', roundId, {
    sessionId,
    roundId,
    playerId,
  })

  logger.info({ roundId, sessionId }, '✅ Vote results published successfully')

  // DON'T delete votes here - keep them so ALL players can fetch the result
  // Votes will be deleted when NEW voting starts (in submitVote)

  return result
}

/**
 * Acknowledge that player has seen the vote result dialog
 * Sets player status to IN_ROUND
 * Triggers vote cleanup if all players acknowledged
 */
export const acknowledgeVoteResult = async ({
  sessionId,
  roundId,
  playerId,
  token,
}: {
  sessionId: string
  roundId: string
  playerId: string
  token: string
}) => {
  logger.info(
    { sessionId, roundId, playerId },
    '👁️ Player acknowledging vote result'
  )

  // Verify player token
  const player = await db.sessionPlayer.findUnique({
    where: { id: playerId },
  })

  if (!player || player.token !== token) {
    throw new GraphQLError('Unauthorized: Invalid player or token', {
      extensions: { code: 'UNAUTHORIZED' },
    })
  }

  // Set player status to IN_ROUND (they saw the result)
  await db.sessionPlayer.update({
    where: { id: playerId },
    data: {
      playerStatus: 'IN_ROUND',
    },
  })

  logger.info({ playerId, roundId }, '✅ Player status set to IN_ROUND')

  // Check if ALL players acknowledged
  const activePlayers = await db.sessionPlayer.findMany({
    where: { sessionId, isEliminated: false },
    select: { id: true, name: true, playerStatus: true },
  })

  const allPlayersAcknowledged = activePlayers.every(
    (p) => p.playerStatus === 'IN_ROUND'
  )

  let votesCleared = false

  if (allPlayersAcknowledged) {
    // All players saw the result, clear votes and reset flags
    const round = await db.round.findUnique({
      where: { id: roundId },
      select: { resultProcessed: true },
    })

    if (round?.resultProcessed) {
      await db.round.update({
        where: { id: roundId },
        data: {
          resultProcessed: false,
          isTie: false,
        },
      })

      await db.vote.deleteMany({
        where: { roundId },
      })

      votesCleared = true

      logger.info(
        { roundId, sessionId, playerCount: activePlayers.length },
        '🧹 All players acknowledged, votes cleared'
      )

      // Publish status change so all clients know votes are cleared
      pubSub.publish('votingStatusChanged', roundId, {
        sessionId,
        roundId,
        playerId,
      })
    }
  } else {
    const stillVoting = activePlayers.filter((p) => p.playerStatus === 'VOTING')
    logger.info(
      {
        roundId,
        sessionId,
        playerId,
        stillVotingCount: stillVoting.length,
        stillVotingPlayers: stillVoting.map((p) => p.name),
      },
      '⏳ Waiting for more players to acknowledge result'
    )
  }

  return {
    success: true,
    votesCleared,
  }
}
