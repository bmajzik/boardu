import { gql } from '@redwoodjs/web'

export const PlayerFields = gql`
  fragment PlayerFields on SessionPlayer {
    id
    name
    isEliminated
    isHost
    playerStatus
  }
`

export const RoundFields = gql`
  fragment RoundFields on Round {
    id
    index
    status
  }
`
