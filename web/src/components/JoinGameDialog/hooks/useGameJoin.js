import { useState, useEffect } from 'react'

import { useTranslation } from 'react-i18next'

import { navigate, routes } from '@redwoodjs/router'
import { useQuery } from '@redwoodjs/web'

import { VALIDATE_SESSION_QUERY } from 'src/graphql'

/**
 * GAME JOIN HOOK
 * ==============
 *
 * Ez a custom hook kezeli a játékhoz való csatlakozás logikáját.
 *
 * FELELŐSSÉGEK:
 * - Game code input validáció (6 karakter, A-Z0-9)
 * - Session validáció GraphQL query-vel
 * - Error handling (game not found, already started, stb.)
 * - Automatikus navigáció sikeres validáció után
 * - State management (gameCode, error, loading)
 *
 * FLOW:
 * =====
 * 1. User beír egy 6 karakteres kódot
 * 2. handleJoin() → validálja a formátumot
 * 3. setShouldValidate(true) → elindul a GraphQL query
 * 4. useEffect figyeli a query eredményét:
 *    - Ha hiba → error message
 *    - Ha nincs session → "game not found"
 *    - Ha már elindult → "game already started"
 *    - Ha OK → navigál az InGame oldalra
 * 5. handleReset() → state reset (dialog bezáráskor)
 *
 * HASZNÁLAT:
 * ==========
 * const {
 *   gameCode,
 *   error,
 *   joining,
 *   handleCodeChange,
 *   handleJoin,
 *   handleFocus,
 *   handleReset,
 * } = useGameJoin()
 *
 * @returns {Object} {
 *   gameCode - Az aktuális game code input érték
 *   error - Error üzenet (vagy üres string)
 *   joining - Loading állapot (GraphQL query fut-e)
 *   handleCodeChange - Input change handler
 *   handleJoin - Join gomb handler
 *   handleFocus - Input focus handler
 *   handleReset - State reset (dialog bezáráskor)
 * }
 */
export const useGameJoin = (onSuccess) => {
  const { t } = useTranslation()

  // ============================================
  // STATE
  // ============================================

  // A beírt game code (max 6 karakter, A-Z0-9)
  const [gameCode, setGameCode] = useState('')

  // Error üzenet (ha van validációs vagy query hiba)
  const [error, setError] = useState('')

  // Elinduljön-e a validációs query
  const [shouldValidate, setShouldValidate] = useState(false)

  // ============================================
  // GRAPHQL QUERY - SESSION VALIDÁCIÓ
  // ============================================

  /**
   * Session validációs query
   *
   * Lekérdezi a session-t a megadott kóddal és ellenőrzi:
   * - Létezik-e a session
   * - LOBBY státuszban van-e (nem indult még el)
   *
   * Skip: Csak akkor fut, ha shouldValidate = true
   */
  const {
    data,
    loading: joining,
    error: queryError,
  } = useQuery(VALIDATE_SESSION_QUERY, {
    variables: { sessionId: gameCode.trim().toUpperCase() },
    skip: !shouldValidate || !gameCode.trim(),
    fetchPolicy: 'network-only', // Mindig friss adatot kérünk
  })

  // ============================================
  // VALIDATION FLOW
  // ============================================

  /**
   * Validation flow useEffect
   *
   * Amikor a shouldValidate true-ra vált és van query eredmény,
   * ez a useEffect kezeli a flow-t:
   *
   * 1. Query error → "Error joining game"
   * 2. Session not found → "Game not found"
   * 3. Session status !== LOBBY → "Game already started"
   * 4. Success → Navigál az InGame oldalra
   */
  useEffect(() => {
    // Ha nincs validáció folyamatban, kilépünk
    if (!shouldValidate) return

    // GraphQL query error esetén
    if (queryError) {
      setError(t('errorJoiningGame'))
      setShouldValidate(false)
      return
    }

    // Ha van adat, ellenőrizzük
    if (data) {
      const session = data.sessionById

      // Session nem létezik
      if (!session) {
        setError(t('gameNotFound'))
        setShouldValidate(false)
        return
      }

      // Session már elindult (nem LOBBY státuszban van)
      if (session.status !== 'LOBBY') {
        setError(t('gameAlreadyStarted'))
        setShouldValidate(false)
        return
      }

      // Minden OK → Navigálás az InGame oldalra
      const gameId = session.gameKey
      const code = gameCode.trim().toUpperCase()
      navigate(`${routes.inGame({ id: gameId })}?s=${encodeURIComponent(code)}`)

      // Reset state és onSuccess callback meghívása
      handleReset()
      if (onSuccess) onSuccess()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, queryError, shouldValidate, gameCode, t])

  // ============================================
  // EVENT HANDLERS
  // ============================================

  /**
   * Game code input változás kezelése
   *
   * - Csak A-Z és 0-9 karaktereket enged meg
   * - Maximum 6 karakter
   * - Automatikusan uppercase-re konvertál
   * - Ha volt hiba, törli
   */
  const handleCodeChange = (e) => {
    const value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '')
    if (value.length <= 6) {
      setGameCode(value)
      if (error) setError('')
      setShouldValidate(false)
    }
  }

  /**
   * Join gomb megnyomása
   *
   * - Validálja a kód hosszát (6 karakter)
   * - Ha valid, elindul a GraphQL query
   */
  const handleJoin = async () => {
    const code = gameCode.trim().toUpperCase()

    // Validáció: 6 karakternek kell lennie
    if (code.length !== 6) {
      setError(t('invalidGameCode'))
      return
    }

    // Error törlése és query indítása
    setError('')
    setShouldValidate(true)
  }

  /**
   * Input focus kezelése
   *
   * - Ha volt hiba, törli (clean slate)
   * - Leállítja a validációt
   */
  const handleFocus = () => {
    if (error) setError('')
    if (shouldValidate) setShouldValidate(false)
  }

  /**
   * State reset
   *
   * Dialog bezáráskor hívandó, hogy tiszta állapottal
   * nyíljon meg legközelebb.
   */
  const handleReset = () => {
    setGameCode('')
    setError('')
    setShouldValidate(false)
  }

  // ============================================
  // VISSZATÉRÉSI ÉRTÉK
  // ============================================

  return {
    // State
    gameCode,
    error,
    joining,

    // Handlers
    handleCodeChange,
    handleJoin,
    handleFocus,
    handleReset,
  }
}
