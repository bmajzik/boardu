/**
 * USE SESSION JOIN HOOK - SESSION CSATLAKOZÁS KEZELÉSE
 * ======================================================
 *
 * Ez a hook a SESSION CSATLAKOZÁS TELJES FLOW-ját kezeli:
 * - Név input state kezelése
 * - joinSession mutation végrehajtása
 * - PlayerId és playerToken mentése storage-ba
 * - Storage-ból betöltés (page refresh esetén)
 * - Hibakezelés (név már foglalt, stb.)
 *
 * FŐ FUNKCIÓK:
 * ============
 * 1. Név input state kezelése (name, setName)
 * 2. joinSession mutation végrehajtása (start)
 * 3. PlayerId és playerToken storage kezelés (mentés/betöltés)
 * 4. Hiba kezelés (errorText, resetError)
 * 5. Loading state (submitting)
 *
 * HASZNÁLAT:
 * ==========
 * - InGamePage használja (GameJoinPanel prop-oknak)
 *
 * PARAMÉTEREK:
 * ============
 * @param {object} config - Konfiguráció objektum
 * @param {DocumentNode} config.mutationDocument - GraphQL mutation (pl. IMPOSTOR_JOIN_SESSION_MUTATION)
 * @param {object} config.variablesBase - Alap mutation változók (pl. { sessionId })
 * @param {string} config.storageKey - Storage kulcs (pl. 'impostor:abc123:playerId')
 * @param {function} config.getMakeHost - Callback: creator-e a játékos? () => boolean
 * @param {function} config.mapCompleted - Optional: mutation válasz mapping
 * @param {function} config.errorToFriendly - Hiba fordítás (error, code) => string
 * @param {function} config.onCompleted - Optional: callback mutation siker után
 *
 * VISSZATÉRÉSI ÉRTÉK:
 * ===================
 * @returns {object} {
 *   name: string - Aktuális név input érték
 *   setName: function - Név setter
 *   start: function - Join mutation indítása
 *   submitting: boolean - Mutation folyamatban van-e
 *   errorText: string - Hibaüzenet (pl. "Name is already taken")
 *   resetError: function - Hiba törlése
 *   playerId: string|null - Játékos azonosító (storage-ból vagy mutation-ből)
 *   setPlayerId: function - PlayerId setter
 *   playerToken: string|null - Játékos token (storage-ból vagy mutation-ből)
 *   setPlayerToken: function - PlayerToken setter
 * }
 *
 * RÉSZLETES FLOW:
 * ===============
 *
 * FLOW 1: HOOK INICIALIZÁLÁSA (mount)
 * ------------------------------------
 * 1. InGamePage rendereli GameJoinPanel-t
 *    - useSessionJoin hook hívása konfigurációval
 * 2. State inicializálás:
 *    - name = '' (üres név input)
 *    - playerId = null
 *    - playerToken = null
 *    - errorText = ''
 * 3. useEffect (mount) - Storage betöltés:
 *    a) storage.getItem(storageKey) → playerId (ha van)
 *    b) storage.getItem(`${storageKey}_token`) → playerToken (ha van)
 *    c) Ha találunk: setPlayerId, setPlayerToken
 * 4. Visszatérés: { name, setName, start, submitting, errorText, resetError, playerId, playerToken }
 *
 * FLOW 2: NÉV BEÍRÁSA (user input)
 * ---------------------------------
 * 1. User beírja a nevét: "Alice"
 *    → GameJoinPanel onChange → setName("Alice")
 * 2. name state frissül: "" → "Alice"
 * 3. Re-render: GameJoinPanel input value frissül
 *
 * FLOW 3: JOIN GOMB MEGNYOMÁSA (mutation indítás)
 * ------------------------------------------------
 * 1. User megnyomja a "Join" gombot
 *    → GameJoinPanel onSubmit → start()
 * 2. start() callback végrehajtása:
 *    a) Név validálás: name.trim() → "Alice"
 *       Ha üres: return (ne indítson mutation-t)
 *    b) errorText törlése: setErrorText('')
 *    c) makeHost meghatározás:
 *       - getMakeHost() callback hívása
 *       - Visszatérés: true (ha creator) vagy false
 *    d) mutation indítása:
 *       Variables: {
 *         ...variablesBase, // { sessionId: 'abc123' }
 *         name: 'Alice',
 *         makeHost: true/false
 *       }
 * 3. submitting (loading) = true
 * 4. GameJoinPanel re-render: TextField disabled, gomb disabled + loading spinner
 *
 * FLOW 4: MUTATION SIKER (onCompleted)
 * -------------------------------------
 * 1. Server válasz: {
 *      joinSession: {
 *        player: { id: 'player123', name: 'Alice', isHost: true },
 *        token: 'jwt-token-xyz'
 *      }
 *    }
 * 2. onCompleted callback végrehajtása:
 *    a) Válasz mapping (mapCompleted vagy default):
 *       - Ha mapCompleted létezik: mapCompleted(res) → data
 *       - Különben: default mapping:
 *         data = {
 *           id: 'player123',
 *           token: 'jwt-token-xyz',
 *           name: 'Alice',
 *           isHost: true
 *         }
 *    b) Storage mentés (ha data.id létezik):
 *       - storage.setItem(storageKey, 'player123')
 *       - storage.setItem(`${storageKey}_token`, 'jwt-token-xyz')
 *       - setPlayerToken('jwt-token-xyz')
 *    c) State frissítés:
 *       - setPlayerId('player123')
 *       - setErrorText('')
 *    d) Optional callback hívás (ha onCompleted prop létezik):
 *       - onCompleted(res) - InGamePage-ben: setIsHostLocal, setJustJoined
 * 3. submitting = false
 * 4. InGamePage re-render:
 *    - myPlayerId = 'player123' → GameJoinPanel eltűnik
 *    - LobbyComponent megjelenik (lásd InGamePage.jsx dokumentáció)
 *
 * FLOW 5: MUTATION HIBA (onError)
 * --------------------------------
 * 1. Server válasz: Error (pl. "Name is already taken")
 * 2. onError callback végrehajtása:
 *    a) GraphQL hiba parsing:
 *       - err.graphQLErrors[0] → firstError
 *       - firstError.extensions.code → code (pl. 'NAME_TAKEN')
 *    b) Hiba fordítás (ha errorToFriendly callback létezik):
 *       - errorToFriendly(firstError, code) → "Name is already taken" (i18n)
 *       - setErrorText("Name is already taken")
 *    c) Fallback (ha nincs errorToFriendly):
 *       - setErrorText(firstError.message vagy "Unknown error")
 * 3. submitting = false
 * 4. GameJoinPanel re-render:
 *    - TextField error={true} (piros border)
 *    - errorText megjelenik (Typography color="error")
 *
 * FLOW 6: HIBA TÖRLÉSE (user input vagy focus)
 * ---------------------------------------------
 * 1. User kattint az input mezőre VAGY elkezd írni
 *    → GameJoinPanel onFocus vagy onChange → resetError()
 * 2. resetError() callback végrehajtása:
 *    → setErrorText('')
 * 3. Re-render: hiba eltűnik, TextField normál border
 *
 * FLOW 7: PAGE REFRESH (storage betöltés)
 * ----------------------------------------
 * 1. User refresh-eli az oldalt (F5 vagy újratöltés)
 * 2. InGamePage újra renderelődik
 * 3. useSessionJoin hook mount useEffect fut:
 *    a) storage.getItem(storageKey) → 'player123'
 *    b) storage.getItem(`${storageKey}_token`) → 'jwt-token-xyz'
 *    c) setPlayerId('player123')
 *    d) setPlayerToken('jwt-token-xyz')
 * 4. InGamePage re-render:
 *    - myPlayerId = 'player123' → GameJoinPanel eltűnik
 *    - LobbyComponent megjelenik (lásd InGamePage.jsx dokumentáció)
 * 5. Játékos nem veszti el a helyét a session-ben (seamless experience)
 *
 * STORAGE KEYS:
 * =============
 * - storageKey: `${gameId}:${sessionId}:playerId` → playerId
 *   Példa: 'impostor:abc123:playerId' → 'player123'
 * - tokenKey: `${storageKey}_token` → playerToken
 *   Példa: 'impostor:abc123:playerId_token' → 'jwt-token-xyz'
 *
 * HIBA KÓDOK (GraphQL error extensions):
 * =======================================
 * - NAME_TAKEN: Név már foglalt
 * - SESSION_NOT_FOUND: Session nem található
 * - SESSION_FULL: Session tele van
 * - Egyéb: Unknown error
 *
 * MAKE HOST LOGIKA:
 * =================
 * - getMakeHost() callback:
 *   - Visszatérés: true (ha storage-ban creator === '1')
 *   - Visszatérés: false (ha nem creator)
 * - Ha makeHost === true:
 *   - Server: player.isHost = true
 *   - InGamePage: storage.setItem(hostKey, '1')
 *   - LobbyComponent: "Start Game" gomb megjelenik
 *
 * @hook
 */

import { useState, useCallback, useEffect } from 'react'

import { useMutation } from '@redwoodjs/web'

import * as storage from 'src/utils/storage'

export default function useSessionJoin({
  mutationDocument,
  variablesBase,
  storageKey,
  getMakeHost,
  mapCompleted,
  errorToFriendly,
  onCompleted,
}) {
  const [name, setName] = useState('')
  const [playerId, setPlayerId] = useState(null)
  const [playerToken, setPlayerToken] = useState(null)
  const [errorText, setErrorText] = useState('')

  // Load stored player ID and token on mount
  useEffect(() => {
    if (storageKey) {
      const loadPlayerData = async () => {
        try {
          const storedPlayerId = await storage.getItem(storageKey)
          const storedToken = await storage.getItem(`${storageKey}_token`)
          if (storedPlayerId) {
            setPlayerId(storedPlayerId)
          }
          if (storedToken) {
            setPlayerToken(storedToken)
          }
        } catch {
          console.log('storage not available')
        }
      }
      loadPlayerData()
    }
  }, [storageKey])

  const [mutate, { loading }] = useMutation(mutationDocument, {
    onCompleted: async (res) => {
      const data = mapCompleted
        ? mapCompleted(res) || {}
        : {
            id: res?.joinSession?.player?.id,
            token: res?.joinSession?.token,
            ...res?.joinSession?.player,
          }

      if (data.id) {
        try {
          if (storageKey) {
            await storage.setItem(storageKey, data.id)
            // Store token separately for security
            if (data.token) {
              await storage.setItem(`${storageKey}_token`, data.token)
              setPlayerToken(data.token)
            }
          }
        } catch {
          console.log('useSessionJoin: storage not available', data.id)
        }
        setPlayerId(data.id)
        setErrorText('')

        if (typeof onCompleted === 'function') {
          onCompleted(res)
        }
      }
    },
    onError: (err) => {
      const graphQLErrors = err?.graphQLErrors || []
      if (graphQLErrors.length > 0) {
        const firstError = graphQLErrors[0]
        const code = firstError?.extensions?.code

        if (typeof errorToFriendly === 'function') {
          const friendly = errorToFriendly(firstError, code)
          setErrorText(friendly)
        } else {
          setErrorText(firstError?.message || 'Unknown error')
        }
      } else {
        setErrorText(err?.message || 'Unknown error')
      }
    },
  })

  const resetError = useCallback(() => {
    setErrorText('')
  }, [])

  const start = useCallback(async () => {
    const trimmed = (name || '').trim()
    if (!trimmed) return

    setErrorText('')

    const makeHost = typeof getMakeHost === 'function' ? !!getMakeHost() : false

    await mutate({
      variables: {
        ...(variablesBase || {}),
        name: trimmed,
        makeHost,
      },
    })
  }, [name, mutate, variablesBase, getMakeHost])

  return {
    name,
    setName,
    start,
    submitting: loading,
    errorText,
    resetError,
    playerId,
    setPlayerId,
    playerToken,
    setPlayerToken,
  }
}
