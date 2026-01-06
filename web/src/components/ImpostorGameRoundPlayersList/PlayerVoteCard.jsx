import React from 'react'

import { Typography } from '@mui/material'

import { AnimatedBadge, VotableGameCard } from './PlayerVoteCard.styles'

/**
 * PLAYER VOTE CARD KOMPONENS
 * ===========================
 *
 * Egy egyszerű játékos kártya a szavazási képernyőn.
 * Megjeleníti a játékos nevét és a rá leadott szavazatok számát.
 *
 * FUNKCIÓK:
 * - Kiválasztható (border color változik)
 * - Mutatja a szavazatok számát (badge)
 * - Animált megjelenés (fade-in delay alapján)
 * - Kattintható, ha még nem szavaztunk
 * - Opacity csökken, ha már leadtuk a szavazatot és ez nem a kiválasztott kártya
 *
 * HASZNÁLAT:
 * <PlayerVoteCard
 *   player={{ id: '123', name: 'Játékos neve' }}
 *   isSelected={false}
 *   voteCount={3}
 *   hasSubmittedVote={false}
 *   onSelect={(player) => console.log('Kiválasztva:', player)}
 *   index={0}
 * />
 *
 * @param {Object} player - A játékos objektum (id, name mezőkkel)
 * @param {boolean} isSelected - Ki van-e választva ez a játékos
 * @param {number} voteCount - Hány szavazatot kapott ez a játékos
 * @param {boolean} hasSubmittedVote - Leadta-e már a felhasználó a szavazatát
 * @param {Function} onSelect - Callback amikor rákattintanak (player objektumot kap paraméterben)
 * @param {number} index - A kártya indexe a listában (animációs delay számoláshoz)
 */
export default function PlayerVoteCard({
  player,
  isSelected,
  voteCount,
  hasSubmittedVote,
  onSelect,
  index,
}) {
  // ============================================
  // KATTINTHATÓSÁG LOGIKA
  // ============================================

  // Csak akkor kattintható, ha még nem szavaztunk
  // (Ha már szavaztunk, nem lehet megváltoztatni a szavazatot)
  const isClickable = !hasSubmittedVote

  // ============================================
  // RENDER
  // ============================================

  return (
    <AnimatedBadge
      // Badge a szavazatok számának megjelenítéséhez
      badgeContent={voteCount > 0 ? voteCount : null}
      invisible={true} // Mindig invisible (mert mi magunk helyezzük el custom pozícióban)
      color={voteCount > 0 ? 'primary' : 'default'}
      anchorOrigin={{
        vertical: 'middle',
        horizontal: 'right',
      }}
      index={index}
    >
      <VotableGameCard
        compact
        role="button"
        tabIndex={0}
        onClick={() => onSelect(player)}
        isClickable={isClickable}
        isSelected={isSelected}
        hasSubmittedVote={hasSubmittedVote}
      >
        <Typography
          variant="body1"
          sx={{
            ml: '27px', // Bal margó (padding helyett, hogy center-ezve legyen)
            mr: '27px', // Jobb margó (badge miatt kell a hely)
            pr: '12px', // Kis extra padding jobbra
            wordBreak: 'break-word', // Hosszú nevek tördelése
          }}
        >
          {player.name}
        </Typography>
      </VotableGameCard>
    </AnimatedBadge>
  )
}
