/**
 * IMPOSTOR GAME - SZAVAZÁSI KÉPERNYŐ (Játékosok Listája)
 * =======================================================
 *
 * Ez a komponens az Impostor játék szavazási fázisának fő UI-ja.
 * Megjeleníti az összes játékos kártyáját, és lehetővé teszi a szavazást.
 *
 * FUNKCIÓK:
 * ---------
 * - Játékosok listájának megjelenítése scrollozható nézetben
 * - Játékos kiválasztása szavazáshoz (tap egy kártyára)
 * - Szavazat leadása megerősítő dialógussal
 * - Szavazás visszavonása (amíg nincs feldolgozva)
 * - Kör végi eredmények megjelenítése
 * - Automatikus scroll overlay-ek (top/bottom blur)
 * - Visszalépés a játékból (exit)
 *
 * HASZNÁLT CUSTOM HOOKS:
 * ----------------------
 * - useVotingState: Szavazási state kezelése (kiválasztott játékos, dialógusok, stb.)
 * - useVotingFlow: Szavazási folyamat automatizálása (vote submitted → eredmények)
 * - useVotingMutations: GraphQL mutációk (submitVote, withdrawVote)
 * - useScrollOverlay: Scroll overlay-ek megjelenítése/elrejtése
 *
 * PROPS:
 * ------
 * - sessionId: A játék session azonosítója
 * - playerId: Az aktuális játékos azonosítója
 * - playerToken: Az aktuális játékos token-je (auth)
 *
 * MŰKÖDÉS:
 * --------
 * 1. Lekérdezi az aktuális kör adatait (játékosok, szavazatok)
 * 2. Ha a játékos rákattint egy kártyára → kiválasztja
 * 3. Ha megnyomja a "Szavazok" gombot → megerősítő dialógus
 * 4. Szavazat leadása után → automatikusan mutatja az eredményeket
 * 5. Ha mindenki szavazott → feldolgozza az eredményeket
 *
 * KOMPONENS SZERKEZET:
 * --------------------
 * - TopBlurOverlay: Felső blur overlay (scroll láthatóság)
 * - VotingHeader: Fejléc (kör szám, kilépés gomb)
 * - PlayerVoteCard: Egy játékos kártyája (név, szavazat státusz)
 * - VotingButton: Szavazás gomb (vagy visszavonás gomb)
 * - VotingDialogs: Dialógusok (megerősítés, eredmények, visszavonás)
 * - BottomBlurOverlay: Alsó blur overlay
 *
 * @component
 */
import React, { useCallback, useMemo } from 'react'

import CloseIcon from '@mui/icons-material/Close'
import { Box } from '@mui/material'
import { useTranslation } from 'react-i18next'

import { navigate, routes } from '@redwoodjs/router'
import { useQuery } from '@redwoodjs/web'

import ButtonBar from 'src/components/ButtonBar/ButtonBar'
import { GET_CURRENT_ROUND_QUERY } from 'src/graphql'
import { useGameExit } from 'src/hooks'
import Button from 'src/ui/Button/Button'

import {
  useVotingState,
  useScrollOverlay,
  useVotingFlow,
  useVotingMutations,
} from './hooks'
import {
  TopBlurOverlay,
  BottomBlurOverlay,
} from './ImpostorGameRoundPlayersList.styles'
import PlayerVoteCard from './PlayerVoteCard'
import { VotingHeader, VotingButton } from './VotingControls'
import VotingDialogs from './VotingDialogs'

/**
 * IMPOSTOR GAME ROUND PLAYERS LIST KOMPONENS
 * ===========================================
 *
 * Ez a főkomponens kezeli a szavazási képernyőt az Impostor játékban.
 *
 * FŐ FUNKCIÓK:
 * ============
 * 1. Játékosok listájának megjelenítése szavazáshoz
 * 2. Szavazat leadása és real-time szavazatszám követése
 * 3. Auto-process: Amikor mindenki szavazott, automatikus eredmény feldolgozás
 * 4. Szavazási eredmények megjelenítése (eliminált játékos, impostor-e, stb.)
 * 5. Játék vége logika (crew/impostor győzelem)
 * 6. Eliminált játékosok kezelése
 *
 * HIBRID MÓD (Realtime + Polling):
 * =================================
 * - WebSocket subscription: Real-time frissítések (50-100ms latency)
 * - Polling fallback: 1000ms polling interval (megbízható fallback)
 * - A subscription gyorsabb, de nem működik dev módban, ezért van polling is
 *
 * REFAKTORÁLÁS:
 * =============
 * A komponens refaktorálva lett kisebb részekre:
 * - useVotingState hook: Összes state kezelése
 * - useScrollOverlay hook: Scroll overlay logika
 * - useVotingFlow hook: Subscription/Polling hibrid mód + eredmény megjelenítés
 * - useVotingMutations hook: 3 mutation (submit, process, acknowledge) + auto-process
 * - PlayerVoteCard: Egyetlen játékos kártya
 * - VotingControls: Szavazás gombok és státusz
 * - VotingDialogs: Összes dialógus
 *
 * @param {string} title - A képernyő címe (pl. "Szavazás")
 * @param {Array} players - A játékosok listája
 * @param {Function} onRoundEnd - Callback amikor a kör véget ér
 * @param {string} sessionId - A session azonosítója
 * @param {string} playerId - A jelenlegi játékos azonosítója
 * @param {string} playerToken - A jelenlegi játékos token-je (auth)
 */

export default function ImpostorGameRoundPlayersList({
  title,
  players = [],
  onRoundEnd,
  sessionId,
  playerId,
  playerToken,
}) {
  const { t } = useTranslation()

  // ============================================
  // KILÉPÉS KEZELÉSE (useGameExit hook)
  // ============================================

  const {
    confirmExitOpen,
    leaving,
    handleRequestExit,
    handleCancelExit,
    handleConfirmExit,
  } = useGameExit({ sessionId, playerId, playerToken })

  // ============================================
  // AKTUÁLIS KÖR LEKÉRDEZÉSE
  // ============================================

  const { data: roundData } = useQuery(GET_CURRENT_ROUND_QUERY, {
    variables: { sessionId },
    skip: !sessionId,
    pollInterval: 2000, // Gyors frissítés a kör állapotához
    fetchPolicy: 'network-only', // Mindig friss adatot kérünk (nem cache-ből)
  })

  // Aktuális kör kiválasztása (legutóbbi ACTIVE vagy VOTING státuszú)
  const currentRound = useMemo(() => {
    const rounds = roundData?.sessionById?.rounds || []
    const activeRound = rounds
      .slice()
      .reverse()
      .find(
        (r) =>
          // Csak ACTIVE vagy VOTING körök számítanak
          // Ez megakadályozza a régi ENDED kör eredményeinek megjelenítését új kör kezdésekor
          r.status === 'ACTIVE' || r.status === 'VOTING'
      )
    return activeRound
  }, [roundData])

  const currentRoundId = currentRound?.id
  const currentRoundIndex = currentRound?.index

  // ============================================
  // STATE KEZELÉS (useVotingState hook)
  // ============================================

  const votingState = useVotingState(
    currentRoundId,
    playerId,
    currentRoundIndex
  )

  // Destructure az összes state-et a hook-ból
  // Megjegyzés: Néhány state-et csak a useVotingFlow és useVotingMutations használ
  const {
    selectedPlayerId,
    setSelectedPlayerId,
    hasSubmittedVote,
    voteCounts,
    setHasProcessedVotes,
    showVotingResult,
    setShowVotingResult,
    votingResult,
    setVotingResult,
    resultRoundId,
    setResultRoundId,
    showEliminatedDialog,
    setShowEliminatedDialog,
    showWinnerSnackbar,
    setShowWinnerSnackbar,
    winner,
    showTopOverlay,
    setShowTopOverlay,
    showBottomOverlay,
    setShowBottomOverlay,
  } = votingState

  // ============================================
  // VOTING FLOW (useVotingFlow hook)
  // ============================================
  // Hibrid mód: Subscription + Polling + Eredmény megjelenítés + Győztes snackbar

  const { votingStatus, refetchVotingStatus } = useVotingFlow(
    sessionId,
    currentRoundId,
    currentRoundIndex,
    playerId,
    votingState
  )

  // ============================================
  // VOTING MUTATIONS (useVotingMutations hook)
  // ============================================
  // Szavazat leadása, feldolgozása, visszaigazolása + Auto-process

  const { submitVote, votingLoading, acknowledgeVoteResult } =
    useVotingMutations(
      sessionId,
      currentRoundId,
      currentRoundIndex,
      playerId,
      playerToken,
      votingState,
      votingStatus,
      refetchVotingStatus
    )

  // ============================================
  // EVENT HANDLEREK
  // ============================================

  /**
   * Játékos kiválasztása szavazáshoz
   * Csak akkor működik, ha még nem szavazott és nem önmagát választja
   */
  const handlePlayerSelect = useCallback(
    (player) => {
      if (!hasSubmittedVote && player.id !== playerId) {
        setSelectedPlayerId(player.id)
      }
    },
    [hasSubmittedVote, playerId, setSelectedPlayerId]
  )

  /**
   * Szavazat leadása
   */
  const handleVoteSubmit = useCallback(async () => {
    if (!selectedPlayerId || !currentRoundId || !playerToken) {
      return
    }

    await submitVote({
      variables: {
        sessionId,
        roundId: currentRoundId,
        voterId: playerId,
        targetPlayerId: selectedPlayerId,
        token: playerToken,
      },
    })
  }, [
    selectedPlayerId,
    currentRoundId,
    sessionId,
    playerId,
    playerToken,
    submitVote,
  ])

  /**
   * Szavazási eredmény dialógus bezárása
   */
  const handleVotingResultClose = () => {
    const wasIEliminated = votingResult?.eliminatedPlayerId === playerId

    // Acknowledge: Jelezzük, hogy ezt a játékos látta az eredményt
    if (resultRoundId) {
      acknowledgeVoteResult({
        variables: {
          sessionId,
          roundId: resultRoundId,
          playerId,
          token: playerToken,
        },
      })
    }

    setShowVotingResult(false)
    setShowWinnerSnackbar(false)
    setResultRoundId(null)

    // Navigálás a játék vége vagy elimináció esetén
    if (votingResult?.gameOver) {
      navigate(routes.home())
    } else if (wasIEliminated) {
      setShowEliminatedDialog(true)
    } else {
      setVotingResult(null)
      setHasProcessedVotes(false)
      onRoundEnd()
    }
  }

  /**
   * Eliminálva dialógus bezárása
   */
  const handleEliminatedDialogClose = () => {
    setShowEliminatedDialog(false)
    setVotingResult(null)
    setHasProcessedVotes(false)
    navigate(routes.home())
  }

  // ============================================
  // SCROLL OVERLAY (useScrollOverlay hook)
  // ============================================

  const { scrollContainerRef, handleScroll } = useScrollOverlay(
    setShowTopOverlay,
    setShowBottomOverlay,
    players.filter((p) => !p.isEliminated && p.id !== playerId)
  )

  // ============================================
  // SZAVAZHÓ JÁTÉKOSOK
  // ============================================

  // Csak azok a játékosok, akik:
  // - Nincsenek eliminálva
  // - Nem a jelenlegi játékos (nem szavazhatsz önmagadra)
  const votablePlayers = players.filter(
    (p) => !p.isEliminated && p.id !== playerId
  )

  // ============================================
  // RENDER
  // ============================================

  return (
    <Box
      sx={{
        height: 'calc(var(--vh, 1vh) * 100)',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      {/* Felső navigációs sáv (Close gomb) */}
      <ButtonBar
        left={null}
        right={
          <Button
            type="icon"
            aria-label={t('close')}
            color="primary"
            onClick={handleRequestExit}
            icon={<CloseIcon />}
          />
        }
      />

      {/* Fő tartalom terület */}
      <Box
        sx={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          mt: 1.25,
          overflow: 'auto',
        }}
      >
        {/* Cím és státusz szekció */}
        <VotingHeader title={title} hasSubmittedVote={hasSubmittedVote} />

        {/* Játékosok lista scrollozható területtel */}
        <Box
          sx={{
            position: 'relative',
            flex: 1,
            overflow: 'hidden',
          }}
        >
          {/* Felső elmosódó overlay */}
          <TopBlurOverlay sx={{ opacity: showTopOverlay ? 1 : 0 }} />

          {/* Scrollozható játékos lista */}
          <Box
            ref={scrollContainerRef}
            onScroll={handleScroll}
            role="region"
            aria-label={t('currentRoundPlayers')}
            sx={{
              display: 'flex',
              flexDirection: 'column',
              gap: 2,
              px: 3,
              pt: 1.5,
              pb: 'calc(clamp(10px, 25vh, 10px) + 16px)',
              overflowY: 'auto',
              height: '100%',
            }}
          >
            {votablePlayers.map((player, index) => (
              <PlayerVoteCard
                key={player.id}
                player={player}
                isSelected={selectedPlayerId === player.id}
                voteCount={voteCounts.get(player.id) || 0}
                hasSubmittedVote={hasSubmittedVote}
                onSelect={handlePlayerSelect}
                index={index}
              />
            ))}
          </Box>

          {/* Alsó elmosódó overlay */}
          <BottomBlurOverlay sx={{ opacity: showBottomOverlay ? 1 : 0 }} />
        </Box>

        {/* Szavazás gomb */}
        <VotingButton
          hasSubmittedVote={hasSubmittedVote}
          votingLoading={votingLoading}
          selectedPlayerId={selectedPlayerId}
          currentRoundId={currentRoundId}
          onVoteSubmit={handleVoteSubmit}
        />
      </Box>

      {/* Dialógusok */}
      <VotingDialogs
        confirmExitOpen={confirmExitOpen}
        leaving={leaving}
        onCancelExit={handleCancelExit}
        onConfirmExit={handleConfirmExit}
        showVotingResult={showVotingResult}
        votingResult={votingResult}
        onVotingResultClose={handleVotingResultClose}
        showEliminatedDialog={showEliminatedDialog}
        onEliminatedDialogClose={handleEliminatedDialogClose}
        showWinnerSnackbar={showWinnerSnackbar}
        winner={winner}
      />
    </Box>
  )
}
