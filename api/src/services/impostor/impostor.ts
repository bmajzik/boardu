/**
 * IMPOSTOR GAME SERVICE - FŐ EXPORT MODUL
 * =========================================
 *
 * Ez a fájl lett refaktorálva több kisebb modulra a jobb karbantarthatóság érdekében.
 *
 * MODUL STRUKTÚRA:
 * ================
 *
 * 1. impostor.helpers.ts (54 sor)
 *    └─ Segédfüggvények
 *       ├─ pickRandomIndex() - Véletlen index generálás
 *       ├─ baseLang() - Nyelvi kód alapjának kinyerése
 *       └─ pickTranslationForLocale() - Legjobb fordítás kiválasztása
 *
 * 2. impostor.queries.ts (417 sor)
 *    └─ GraphQL Query resolverek (csak adatlekérdezés, nincs módosítás)
 *       ├─ sessionById() - Session lekérdezése
 *       ├─ sessionPlayers() - Játékosok lekérdezése
 *       ├─ wordPairs() - Szópárok lekérdezése
 *       ├─ myAssignment() - Játékos saját szavának lekérdezése (TOKEN VÉDETT!)
 *       └─ getVotingStatus() - Szavazási státusz lekérdezése
 *
 * 3. impostor.session.ts
 *    └─ Session kezelés mutációk
 *       ├─ startSession() - Session létrehozása
 *       ├─ joinSession() - Játékos csatlakozása (rate limited, név validáció)
 *       ├─ startRound() - Kör indítása (csak host, random impostor kiválasztás)
 *       ├─ leaveSession() - Játékos kilépése (LOBBY→CANCELLED, IN_ROUND→FINISHED)
 *       └─ cancelEmptySession() - Üres session törlése (nincs játékos)
 *
 * 4. impostor.voting.ts (670 sor)
 *    └─ Szavazási logika mutációk
 *       ├─ submitVote() - Szavazat leadása (auto-process ha mindenki szavazott)
 *       ├─ processVoteResults() - Szavazatok feldolgozása (döntetlen, elimináció, győzelem)
 *       └─ acknowledgeVoteResult() - Eredmény visszaigazolása (szavazatok törlése ha mindenki látta)
 *
 * 5. impostor.subscriptions.ts (104 sor)
 *    └─ Real-time WebSocket subscriptions
 *       └─ votingStatusChanged - Szavazási változások real-time értesítése
 *
 * 6. impostor.cleanup.ts (változatlan)
 *    └─ Session cleanup időzítők (memory leak megelőzés)
 *
 * REFAKTORÁLÁS EREDMÉNYE:
 * =======================
 * Előtte: 1,406 soros monolitikus fájl
 * Utána: 6 jól szervezett, fókuszált modul
 *
 * Előnyök:
 * ✓ Könnyebb navigáció és kódolvasás
 * ✓ Tisztább felelősségi körök
 * ✓ Egyszerűbb tesztelés (modulonként)
 * ✓ Jobb karbantarthatóság
 */

import { cleanupAllTimeouts, cleanupTestSessions } from './impostor.cleanup'

// Register cleanup on process termination
process.on('SIGTERM', cleanupAllTimeouts)
process.on('SIGINT', cleanupAllTimeouts)

// Export cleanup function for E2E tests
export { cleanupTestSessions }

// Re-export all query resolvers
export {
  sessionById,
  sessionPlayers,
  wordPairs,
  myAssignment,
  getVotingStatus,
  getImpostorName,
} from './impostor.queries'

// Re-export all session mutations
export {
  startSession,
  joinSession,
  startRound,
  leaveSession,
  cancelEmptySession,
} from './impostor.session'

// Re-export all voting mutations
export {
  submitVote,
  processVoteResults,
  acknowledgeVoteResult,
} from './impostor.voting'

// Re-export subscription resolvers
export { votingStatusChanged } from './impostor.subscriptions'
