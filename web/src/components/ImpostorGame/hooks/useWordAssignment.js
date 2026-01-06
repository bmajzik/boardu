import { useTranslation } from 'react-i18next'

import { useQuery } from '@redwoodjs/web'

import { IMPOSTOR_MY_ASSIGNMENT_QUERY } from 'src/graphql'

/**
 * USE WORD ASSIGNMENT HOOK - SZÓ KIOSZTÁS KEZELÉSE
 * ==================================================
 *
 * Ez a hook a JÁTÉKOS SZÓ KIOSZTÁSÁT kezeli az Impostor játékban:
 * - myAssignment GraphQL query polling-gal (1500ms)
 * - myWord és hasAssignment computed values
 * - Gyors frissítés a kör indulásakor
 *
 * FŐ FUNKCIÓK:
 * ============
 * 1. Szó kiosztás lekérdezése (IMPOSTOR_MY_ASSIGNMENT_QUERY)
 * 2. Polling: 1500ms intervallummal (gyors frissítés)
 * 3. Computed values: myWord, hasAssignment
 * 4. i18n támogatás (locale alapú szó kiosztás)
 *
 * HASZNÁLAT:
 * ==========
 * - ImpostorGame használja (szó megjelenítéséhez)
 * - Impostor azonosításához (hasAssignment check)
 *
 * PARAMÉTEREK:
 * ============
 * @param {string} sessionId - Session azonosító
 * @param {string} playerId - Játékos azonosítója
 * @param {string} playerToken - Játékos token (auth)
 *
 * VISSZATÉRÉSI ÉRTÉK:
 * ===================
 * @returns {object} {
 *   myWord: string - Játékos szava (crew szó vagy 'impostor')
 *   hasAssignment: boolean - Van-e már kiosztott szó
 * }
 *
 * RÉSZLETES FLOW:
 * ===============
 *
 * FLOW 1: HOOK INICIALIZÁLÁSA (mount)
 * ------------------------------------
 * 1. ImpostorGame rendereli ezt a hook-ot
 *    - sessionId, playerId, playerToken prop-okkal
 * 2. i18n inicializálás:
 *    - i18n.language → locale (pl. 'hu', 'en')
 * 3. GraphQL query indítása (IMPOSTOR_MY_ASSIGNMENT_QUERY):
 *    Variables: {
 *      sessionId: 'abc123',
 *      playerId: 'player123',
 *      token: 'jwt-token-xyz',
 *      locale: 'hu',
 *      fallbackLocale: 'en'
 *    }
 * 4. Query konfiguráció:
 *    - skip: !sessionId || !playerId || !playerToken (ne fusson ha nincs auth)
 *    - pollInterval: 1500 (1.5 másodpercenként frissít)
 *    - fetchPolicy: 'cache-and-network' (cache + friss adat)
 *
 * FLOW 2: QUERY SIKER - SZÓ KIOSZTVA (onCompleted)
 * --------------------------------------------------
 * 1. Server válasz:
 *    {
 *      myAssignment: {
 *        word: 'kutya' (crew szó) vagy 'impostor'
 *      }
 *    }
 * 2. Computed values frissülnek:
 *    - myWord = 'kutya'
 *    - hasAssignment = true
 * 3. ImpostorGame re-render:
 *    - hasAssignment === true → Word megjelenik
 *    - myWord megjelenítése (ImpostorGameInGame-ben)
 *
 * FLOW 3: QUERY SIKER - NINCS KIOSZTÁS (még)
 * --------------------------------------------
 * 1. Server válasz:
 *    {
 *      myAssignment: null
 *    }
 * 2. Computed values frissülnek:
 *    - myWord = '' (üres string)
 *    - hasAssignment = false
 * 3. ImpostorGame re-render:
 *    - hasAssignment === false → "Waiting for round to start..." üzenet
 *
 * FLOW 4: POLLING - KÖR INDÍTÁSA
 * --------------------------------
 * 1. Host megnyomja a "Start Round" gombot
 *    → startRound mutation (ImpostorGameLobby)
 * 2. Server kiosztja a szavakat (backend logic):
 *    - Random impostor választás (1 játékos)
 *    - Impostor kap: word = 'impostor'
 *    - Crew tagok kapnak: word = random crew szó (pl. 'kutya')
 * 3. Polling (1500ms) detektálja a változást:
 *    - myAssignment query újrafut automatikusan
 * 4. Query siker:
 *    - myWord frissül: '' → 'kutya'
 *    - hasAssignment frissül: false → true
 * 5. ImpostorGame re-render:
 *    - Átváltás lobby-ról játék képernyőre (ImpostorGameInGame)
 *    - Szó megjelenik a UI-ban
 *
 * FLOW 5: i18n TÁMOGATÁS (nyelv váltás)
 * ---------------------------------------
 * 1. User vált nyelvet (pl. hu → en)
 *    → i18n.language változik
 * 2. Query újrafut új locale-lal:
 *    Variables: {
 *      locale: 'en',
 *      fallbackLocale: 'en'
 *    }
 * 3. Server új szót ad vissza (angol):
 *    - 'kutya' → 'dog'
 * 4. myWord frissül: 'kutya' → 'dog'
 * 5. UI frissül az új szóval
 *
 * POLLING LOGIKA:
 * ===============
 * - Intervallum: 1500ms (1.5 másodperc)
 * - Miért gyors? Gyors feedback a kör indításakor
 * - Cache-and-network: Azonnal mutatja a cache-t, majd frissít
 * - Auto cleanup: unmount-kor automatikusan leáll
 *
 * SKIP LOGIKA:
 * ============
 * Query nem fut, ha:
 * - sessionId === null (nincs session)
 * - playerId === null (nincs bejelentkezve)
 * - playerToken === null (nincs auth token)
 *
 * Miért? Felesleges query futtatás, és hibát okozna a backend-en.
 *
 * COMPUTED VALUES LOGIKA:
 * =======================
 * - myWord: myAData?.myAssignment?.word || ''
 *   Ha nincs assignment → üres string
 * - hasAssignment: !!myAData?.myAssignment
 *   Ha van assignment objektum → true, különben false
 *
 * HASZNÁLATI ESETEK:
 * ==================
 * 1. KÖR INDÍTÁSA ELŐTT:
 *    - hasAssignment === false
 *    - myWord === ''
 *    - UI: "Waiting for round to start..."
 *
 * 2. KÖR INDÍTÁSA UTÁN (crew tag):
 *    - hasAssignment === true
 *    - myWord === 'kutya' (crew szó)
 *    - UI: "Your word: kutya"
 *
 * 3. KÖR INDÍTÁSA UTÁN (impostor):
 *    - hasAssignment === true
 *    - myWord === 'impostor'
 *    - UI: "You are the impostor!"
 *
 * @hook
 */

export function useWordAssignment(sessionId, playerId, playerToken) {
  const { i18n } = useTranslation()

  // ============================================
  // WORD ASSIGNMENT QUERY
  // ============================================

  const { data: myAData } = useQuery(IMPOSTOR_MY_ASSIGNMENT_QUERY, {
    variables: {
      sessionId,
      playerId: playerId || '',
      token: playerToken || '',
      locale: i18n.language,
      fallbackLocale: 'en',
    },
    skip: !sessionId || !playerId || !playerToken,
    pollInterval: 1500, // Fast word assignment updates
    fetchPolicy: 'cache-and-network',
  })

  // ============================================
  // COMPUTED VALUES
  // ============================================

  const myWord = myAData?.myAssignment?.word || ''
  const hasAssignment = !!myAData?.myAssignment

  // ============================================
  // RETURN
  // ============================================

  return {
    myWord,
    hasAssignment,
  }
}
