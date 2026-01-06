import { gql } from '@redwoodjs/web'

import { PlayerFields } from './fragments'

export const IMPOSTOR_SESSION_PLAYERS_QUERY = gql`
  query ImpostorSessionPlayers($sessionId: String!) {
    sessionPlayers(sessionId: $sessionId) {
      ...PlayerFields
    }
  }
  ${PlayerFields}
`

export const IMPOSTOR_MY_ASSIGNMENT_QUERY = gql`
  query ImpostorMyAssignment(
    $sessionId: String!
    $playerId: String!
    $token: String!
    $locale: String!
    $fallbackLocale: String
  ) {
    myAssignment(
      sessionId: $sessionId
      playerId: $playerId
      token: $token
      locale: $locale
      fallbackLocale: $fallbackLocale
    ) {
      roundId
      word
    }
  }
`

export const IMPOSTOR_SESSION_STATUS_QUERY = gql`
  query ImpostorSessionStatus($sessionId: String!) {
    sessionById(sessionId: $sessionId) {
      sessionId
      status
      winner
    }
  }
`

export const VALIDATE_SESSION_QUERY = gql`
  query ValidateSession($sessionId: String!) {
    sessionById(sessionId: $sessionId) {
      sessionId
      status
      gameKey
    }
  }
`

export const VOTING_STATUS_QUERY = gql`
  query VotingStatus(
    $sessionId: String!
    $roundId: String!
    $playerId: String!
  ) {
    getVotingStatus(
      sessionId: $sessionId
      roundId: $roundId
      playerId: $playerId
    ) {
      roundId
      hasVoted
      currentVotes {
        playerId
        playerName
        votes
      }
      votingComplete
      remainingVoters
      roundEnded
      voteResult {
        success
        eliminatedPlayerId
        eliminatedPlayerName
        wasImpostor
        gameOver
        winner
        isTie
        voteCounts {
          playerId
          playerName
          votes
        }
      }
    }
  }
`

export const GET_CURRENT_ROUND_QUERY = gql`
  query GetCurrentRound($sessionId: String!) {
    sessionById(sessionId: $sessionId) {
      sessionId
      currentRoundIndex
      rounds {
        id
        status
        index
      }
    }
  }
`

export const DEVICE_BY_DEVICE_ID_QUERY = gql`
  query DeviceByDeviceId($deviceId: String!) {
    deviceByDeviceId(deviceId: $deviceId) {
      id
      deviceId
      hasSeenWelcome
      firstSeenAt
      lastSeenAt
    }
  }
`
