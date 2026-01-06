import { GraphQLError } from 'graphql'

import { db } from 'src/lib/db'
import { logger } from 'src/lib/logger'

import { pickTranslationForLocale } from './impostor.helpers'

/**
 * QUERIES MODUL
 * =============
 * Ez a modul tartalmazza az összes GraphQL query resolver függvényt.
 * Ezek csak adatokat kérdeznek le az adatbázisból, nem módosítanak semmit.
 */

/**
 * Session lekérdezése ID alapján a körökkel együtt
 *
 * Egy játék session-t kérdez le az adatbázisból az összes hozzá tartozó
 * körrel (round) együtt. A köröket csökkenő sorrendben adja vissza (legújabb elől).
 *
 * @param sessionId - A session egyedi azonosítója
 * @returns Session objektum a rounds tömbbel vagy null
 *
 * Használat: Főoldalon a session állapotának megjelenítéséhez
 */
export const sessionById = ({ sessionId }: { sessionId: string }) => {
  return db.gameSession.findUnique({
    where: { sessionId },
    include: {
      rounds: {
        orderBy: { index: 'desc' }, // Legújabb kör legyen elől
        select: {
          id: true,
          status: true,
          index: true,
        },
      },
    },
  })
}

/**
 * Egy session összes játékosának lekérdezése
 *
 * Visszaadja az összes játékost egy sessionben, csatlakozási idő szerint
 * növekvő sorrendben (aki hamarabb csatlakozott, az előrébb van).
 *
 * @param sessionId - A session egyedi azonosítója
 * @returns Játékosok tömbje csatlakozási idő szerint rendezve
 *
 * Használat: Lobby-ban és játékban a játékoslista megjelenítéséhez
 */
export const sessionPlayers = ({ sessionId }: { sessionId: string }) => {
  return db.sessionPlayer.findMany({
    where: { sessionId },
    orderBy: { joinedAt: 'asc' }, // Aki előbb jött, legyen elől
  })
}

/**
 * Aktív szópárok lekérdezése fordításokkal
 *
 * Az összes aktív (isActive=true) szópárt lekérdezi az adatbázisból.
 * Ha locale van megadva, csak az adott nyelvű fordításokat tölti be,
 * különben az összes fordítást.
 *
 * @param locale - Opcionális nyelvi kód (pl. "hu", "en")
 * @returns Szópárok tömbje a fordításokkal
 *
 * Használat: Admin felületen a szópárok kezeléséhez, illetve
 * kör indításakor a választható szópárok lekéréséhez
 */
export const wordPairs = async ({ locale }: { locale?: string | null }) => {
  // Ha van megadva locale, csak azt a nyelvet töltjük be, különben mindent
  const includeTranslations =
    locale && locale.trim() ? { where: { locale } } : true

  const pairs = await db.wordPair.findMany({
    where: { isActive: true }, // Csak az aktív szópárokat
    orderBy: { createdAt: 'asc' },
    include: { translations: includeTranslations },
  })
  return pairs
}

/**
 * Játékos saját szavának lekérdezése az aktuális körben
 *
 * Ez a függvény adja meg egy játékosnak, hogy milyen szót kapott az aktuális körben.
 * FONTOS BIZTONSÁGI LOGIKA:
 * - Token validációval ellenőrzi, hogy a játékos jogosult-e lekérdezni a saját szavát
 * - Ez megakadályozza, hogy valaki más játékosok szavait olvassa le
 *
 * Működés:
 * 1. Ellenőrzi a token-t (biztonsági ellenőrzés)
 * 2. Megkeresi a legutóbbi kört
 * 3. Megnézi, hogy a játékos impostor-e vagy sem
 * 4. A megfelelő fordítást választja ki a játékos nyelvén
 * 5. Ha impostor: a második szót adja, ha nem: az első szót
 *
 * @param sessionId - A session azonosítója
 * @param playerId - A játékos azonosítója
 * @param token - A játékos titkos tokenje (biztonsági ellenőrzéshez)
 * @param locale - A játékos nyelve (pl. "hu-HU")
 * @param fallbackLocale - Tartalék nyelv, ha nincs fordítás az elsődleges nyelven
 * @returns { roundId, word } objektum vagy null, ha nincs aktív kör
 *
 * GraphQL példa:
 * query {
 *   myAssignment(sessionId: "ABC123", playerId: "player1", token: "secret", locale: "hu-HU") {
 *     roundId
 *     word
 *   }
 * }
 */
export const myAssignment = async ({
  sessionId,
  playerId,
  token,
  locale,
  fallbackLocale,
}: {
  sessionId: string
  playerId: string
  token: string
  locale: string
  fallbackLocale?: string | null
}) => {
  // ============================================
  // BIZTONSÁGI ELLENŐRZÉSEK
  // ============================================

  // 1. Ellenőrizzük, hogy létezik-e a játékos
  const player = await db.sessionPlayer.findUnique({
    where: { id: playerId },
    select: { token: true, sessionId: true },
  })

  if (!player) {
    throw new GraphQLError('Player not found', {
      extensions: { code: 'NOT_FOUND' },
    })
  }

  // 2. Ellenőrizzük, hogy a játékos ehhez a sessionhöz tartozik-e
  if (player.sessionId !== sessionId) {
    throw new GraphQLError('Player does not belong to this session', {
      extensions: { code: 'FORBIDDEN' },
    })
  }

  // 3. Ellenőrizzük a token-t (ez akadályozza meg, hogy más játékosok szavait olvassa valaki)
  if (player.token !== token) {
    throw new GraphQLError('Unauthorized: Invalid player token', {
      extensions: { code: 'UNAUTHORIZED' },
    })
  }

  // ============================================
  // SZÓ LEKÉRDEZÉSE
  // ============================================

  // Megkeressük a legutóbbi kört ebben a sessionben
  const lastRound = await db.round.findFirst({
    where: { sessionId },
    orderBy: { index: 'desc' }, // Legújabb kör
    select: { id: true, wordPairId: true },
  })
  if (!lastRound) return null // Nincs még kör indítva

  // Megkeressük, hogy ebben a körben ez a játékos impostor-e vagy sem
  const ra = await db.roundAssignment.findUnique({
    where: { roundId_playerId: { roundId: lastRound.id, playerId } },
    select: { isImpostor: true },
  })
  if (!ra) return null // Nincs assignment (nem kellene előfordulnia)

  // Lekérdezzük a fordítást a játékos nyelvén
  const tr = await pickTranslationForLocale(
    lastRound.wordPairId,
    locale,
    fallbackLocale
  )

  // Ha impostor: második szót kapja (másik szót)
  // Ha NEM impostor: első szót kapja (normál szót)
  const word = tr ? (ra.isImpostor ? tr.second : tr.first) : '(no-translation)'

  return { roundId: lastRound.id, word }
}

/**
 * Szavazási státusz lekérdezése egy körhöz
 *
 * Ez a függvény adja vissza a szavazás aktuális állását egy körben.
 * Tartalmazza:
 * - Ki szavazott már és ki nem
 * - Jelenlegi szavazati eredmények (ki hány szavazatot kapott)
 * - Befejeződött-e a szavazás
 * - Végleges eredmény, ha már mindenki szavazott
 *
 * FONTOS: Ez a függvényt a subscription is használja, hogy real-time
 * frissítéseket küldjön a klienseknek.
 *
 * @param sessionId - A session azonosítója
 * @param roundId - A kör azonosítója
 * @param playerId - A lekérdező játékos azonosítója
 * @returns VotingStatus objektum az összes szavazási információval
 *
 * Visszatérési érték szerkezete:
 * {
 *   roundId: string
 *   hasVoted: boolean - Szavazott-e már ez a játékos
 *   currentVotes: [{ playerId, playerName, votes }] - Ki hány szavazatot kapott
 *   votingComplete: boolean - Mindenki szavazott-e már
 *   remainingVoters: string[] - Kik nem szavaztak még
 *   roundEnded: boolean - Befejeződött-e a kör
 *   voteResult: VoteResult | null - Végleges eredmény, ha van
 * }
 */
export const getVotingStatus = async ({
  sessionId,
  roundId,
  playerId,
}: {
  sessionId: string
  roundId: string
  playerId: string
}) => {
  // Lekérdezzük a kört
  const round = await db.round.findFirst({
    where: {
      id: roundId,
      sessionId: sessionId,
    },
  })

  // Ha nincs ilyen kör, üres eredményt adunk
  if (!round) {
    return {
      roundId: null,
      hasVoted: false,
      currentVotes: [],
      votingComplete: false,
      remainingVoters: [],
      roundEnded: false,
      voteResult: null,
    }
  }

  // Lekérdezzük az összes szavazatot ebben a körben
  const votes = await db.vote.findMany({
    where: { roundId },
    include: { target: true }, // Kell a célpont neve is
  })

  // Lekérdezzük az aktív (nem eliminált) játékosokat
  const activePlayers = await db.sessionPlayer.findMany({
    where: { sessionId, isEliminated: false },
  })

  // Ellenőrizzük, hogy ez a játékos szavazott-e már
  const hasVoted = votes.some((v) => v.voterId === playerId)

  // Gyűjtjük össze, kik szavaztak már
  const votedPlayerIds = new Set(votes.map((v) => v.voterId))

  // Kik NEM szavaztak még
  const remainingVoters = activePlayers
    .filter((p) => !votedPlayerIds.has(p.id))
    .map((p) => p.id)

  // ============================================
  // SZAVAZATI EREDMÉNYEK ÖSSZEGZÉSE
  // ============================================

  // Összeszámoljuk, ki hány szavazatot kapott
  const voteCountMap = new Map<string, { count: number; name: string }>()
  votes.forEach((vote) => {
    const current = voteCountMap.get(vote.targetPlayerId) || {
      count: 0,
      name: vote.target.name,
    }
    voteCountMap.set(vote.targetPlayerId, {
      count: current.count + 1,
      name: vote.target.name,
    })
  })

  // Átalakítjuk tömbbé a kiküldéshez
  const currentVotes = Array.from(voteCountMap.entries()).map(([id, data]) => ({
    playerId: id,
    playerName: data.name,
    votes: data.count,
  }))

  const votingComplete = remainingVoters.length === 0 // Mindenki szavazott?
  const roundEnded = round.status === 'ENDED' // Befejeződött a kör?

  // ============================================
  // VÉGLEGES EREDMÉNY LEKÉRDEZÉSE (HA VAN)
  // ============================================

  let voteResult = null

  // Megkeressük, ki lett eliminálva ebben a körben (ha volt ilyen)
  const eliminatedPlayers = await db.sessionPlayer.findMany({
    where: {
      sessionId,
      isEliminated: true,
      eliminatedAt: {
        gte: round.startedAt, // A kör kezdete után
        lte: round.endedAt || new Date(), // A kör vége előtt (vagy most)
      },
    },
    orderBy: {
      eliminatedAt: 'desc',
    },
    take: 1, // Csak a legutóbbit
  })

  const eliminatedPlayer = eliminatedPlayers[0]

  // Csak akkor adjuk vissza a voteResult-ot, ha:
  // 1. Van eredmény (kör véget ért VAGY van eliminált játékos VAGY döntetlen)
  // 2. ÉS a szavazás befejeződött (mindenki szavazott)
  // Ez biztosítja, hogy MINDEN játékos lássa az eredményt, még akkor is,
  // ha már törölve lettek a szavazatok (új szavazás előtt)
  if ((roundEnded || eliminatedPlayer || round.isTie) && votingComplete) {
    logger.info(
      {
        roundId,
        sessionId,
        roundEnded,
        hasEliminatedPlayer: !!eliminatedPlayer,
        currentVotesLength: currentVotes.length,
        votesInDB: votes.length,
      },
      '🔍 Building voteResult in getVotingStatus'
    )

    if (eliminatedPlayer) {
      // Valaki ki lett szavazva - megnézzük, hogy impostor volt-e
      const assignment = await db.roundAssignment.findUnique({
        where: {
          roundId_playerId: { roundId, playerId: eliminatedPlayer.id },
        },
      })

      const session = await db.gameSession.findUnique({
        where: { sessionId },
      })

      voteResult = {
        success: true,
        eliminatedPlayerId: eliminatedPlayer.id,
        eliminatedPlayerName: eliminatedPlayer.name,
        wasImpostor: assignment?.isImpostor || false,
        gameOver: session?.status === 'FINISHED',
        winner: session?.winner || null,
        voteCounts: currentVotes,
        processedAt: Date.now(),
      }

      logger.info(
        {
          roundId,
          voteResult: {
            eliminatedPlayerId: voteResult.eliminatedPlayerId,
            eliminatedPlayerName: voteResult.eliminatedPlayerName,
            wasImpostor: voteResult.wasImpostor,
            voteCountsLength: voteResult.voteCounts.length,
          },
        },
        '✅ voteResult built with eliminated player'
      )
    } else {
      // Döntetlen - senki sem lett eliminálva, de a szavazás befejeződött
      const session = await db.gameSession.findUnique({
        where: { sessionId },
      })

      voteResult = {
        success: true,
        eliminatedPlayerId: null,
        eliminatedPlayerName: null,
        wasImpostor: false,
        gameOver: session?.status === 'FINISHED',
        winner: session?.winner || null,
        voteCounts: currentVotes,
        isTie: true,
        processedAt: Date.now(),
      }

      logger.info(
        {
          roundId,
          voteResult: {
            isTie: true,
            voteCountsLength: voteResult.voteCounts.length,
          },
        },
        '✅ voteResult built for tie'
      )
    }
  }

  return {
    roundId,
    hasVoted,
    currentVotes,
    votingComplete,
    remainingVoters,
    roundEnded,
    voteResult,
  }
}

/**
 * Impostor nevének lekérdezése egy adott sessionben
 *
 * FIGYELEM: Ez a függvény CSAK E2E TESZTELÉSHEZ KÉSZÜLT!
 * Éles környezetben NEM szabad használni, mert ez csalni lenne a játékban.
 *
 * A függvény megkeresi a legutóbbi kört a megadott sessionben,
 * és visszaadja az impostor játékos nevét.
 *
 * @param sessionId - A session azonosítója
 * @returns Az impostor játékos neve vagy null, ha nincs aktív kör vagy impostor
 *
 * GraphQL példa:
 * query {
 *   getImpostorName(sessionId: "ABC123")
 * }
 */
export const getImpostorName = async ({
  sessionId,
}: {
  sessionId: string
}): Promise<string | null> => {
  logger.warn(
    { sessionId },
    '⚠️ getImpostorName called - should only be used in E2E tests!'
  )

  // Megkeressük a legutóbbi kört ebben a sessionben
  const lastRound = await db.round.findFirst({
    where: { sessionId },
    orderBy: { index: 'desc' }, // Legújabb kör
    include: {
      impostor: true, // Include the impostor player
    },
  })

  // Ha nincs kör vagy nincs impostor, null-t adunk vissza
  if (!lastRound || !lastRound.impostor) {
    logger.info({ sessionId }, 'No round or impostor found')
    return null
  }

  logger.info(
    { sessionId, impostorName: lastRound.impostor.name },
    '🔍 Impostor found'
  )

  return lastRound.impostor.name
}
