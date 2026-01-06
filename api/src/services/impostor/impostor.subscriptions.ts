import { pubSub } from '@redwoodjs/realtime'

import { logger } from 'src/lib/logger'

import { getVotingStatus } from './impostor.queries'

/**
 * SUBSCRIPTIONS MODUL
 * ===================
 * Ez a modul tartalmazza a GraphQL subscription resolver-eket.
 * A subscription-ök real-time WebSocket kapcsolaton keresztül értesítik
 * a klienseket a változásokról.
 *
 * Jelenleg egyetlen subscription van: votingStatusChanged
 * Ez értesíti a játékosokat, amikor:
 * - Valaki szavaz
 * - Befejeződik a szavazás
 * - Feldolgozódik az eredmény
 * - Törlődnek a szavazatok (új szavazás kezdődik)
 */

/**
 * Real-time subscription a szavazási státusz változásokhoz
 *
 * HOGYAN MŰKÖDIK A SUBSCRIPTION:
 * ================================
 * 1. A kliens feliratkozik (subscribe) a 'votingStatusChanged' channel-re
 * 2. Amikor a szerveroldalon bármi változik (submitVote, processVoteResults, stb.),
 *    akkor a szerver publishol erre a channel-re: pubSub.publish('votingStatusChanged', roundId, payload)
 * 3. A subscription resolve függvénye lefut, amely lekérdezi a friss adatokat
 * 4. A friss adatok elküldésre kerülnek a kliensnek WebSocket-en keresztül
 *
 * CHANNEL KULCS:
 * A roundId a channel kulcs, tehát minden kör külön channel-t kap.
 * Ez biztosítja, hogy csak az adott körben levő játékosok kapjanak értesítést.
 *
 * @returns subscription objektum subscribe és resolve metódusokkal
 *
 * Használat kliens oldalon (GraphQL):
 * subscription {
 *   votingStatusChanged(sessionId: "ABC123", roundId: "round1") {
 *     hasVoted
 *     votingComplete
 *     currentVotes { playerId playerName votes }
 *     voteResult { ... }
 *   }
 * }
 */
export const votingStatusChanged = {
  /**
   * Subscribe függvény - Feliratkozás a channel-re
   *
   * Ez fut le amikor egy kliens feliratkozik a subscription-re.
   * A roundId alapján minden kör külön channel-t kap.
   */
  subscribe: (_root, { sessionId, roundId }) => {
    logger.info(
      { sessionId, roundId },
      '🔌 Client subscribed to votingStatusChanged channel'
    )
    // FONTOS: A pubSub.subscribe() eredményét KELL visszaadni!
    // A második paraméter (roundId) a channel kulcs - minden körnek külön channel-je van
    return pubSub.subscribe('votingStatusChanged', roundId)
  },

  /**
   * Resolve függvény - Adatok lekérdezése amikor változás történik
   *
   * Ez fut le amikor a szerveroldalon publisholunk a channel-re.
   * Lekérdezi a friss szavazási státuszt és elküldi a kliensnek.
   */
  resolve: async (payload) => {
    logger.info({ payload }, '📨 Subscription triggered - raw payload received')

    const { sessionId, roundId, playerId } = payload

    logger.info(
      { sessionId, roundId, playerId },
      '📨 Subscription triggered - resolving voting status'
    )

    // Lekérdezzük a friss szavazási státuszt
    const status = await getVotingStatus({
      sessionId,
      roundId,
      playerId: playerId || '',
    })

    logger.info(
      {
        sessionId,
        roundId,
        hasVoteResult: !!status.voteResult,
        votingComplete: status.votingComplete,
        roundEnded: status.roundEnded,
        voteCountsLength: status.currentVotes?.length || 0,
      },
      '📤 Sending voting status to client'
    )

    // Ezt az objektumot kapja meg a kliens
    return status
  },
}
