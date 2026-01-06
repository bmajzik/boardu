import { gql } from '@redwoodjs/web'

import { RoundFields } from './fragments'

export const IMPOSTOR_START_SESSION_MUTATION = gql`
  mutation ImpostorStartSession($gameKey: String!, $sessionId: String!) {
    startSession(gameKey: $gameKey, sessionId: $sessionId) {
      id
      sessionId
      status
    }
  }
`

export const IMPOSTOR_JOIN_SESSION_MUTATION = gql`
  mutation ImpostorJoinSession(
    $sessionId: String!
    $name: String!
    $makeHost: Boolean
  ) {
    joinSession(sessionId: $sessionId, name: $name, makeHost: $makeHost) {
      player {
        id
        name
        isHost
      }
      token
    }
  }
`

export const IMPOSTOR_START_ROUND_MUTATION = gql`
  mutation ImpostorStartRound(
    $sessionId: String!
    $playerId: String!
    $token: String!
    $locale: String
    $fallback: String
  ) {
    startRound(
      sessionId: $sessionId
      playerId: $playerId
      token: $token
      locale: $locale
      fallbackLocale: $fallback
    ) {
      ...RoundFields
    }
  }
  ${RoundFields}
`

export const IMPOSTOR_LEAVE_SESSION_MUTATION = gql`
  mutation ImpostorLeaveSession(
    $sessionId: String!
    $playerId: String!
    $token: String!
  ) {
    leaveSession(sessionId: $sessionId, playerId: $playerId, token: $token) {
      success
      impostorLeft
    }
  }
`

export const CANCEL_EMPTY_SESSION_MUTATION = gql`
  mutation CancelEmptySession($sessionId: String!) {
    cancelEmptySession(sessionId: $sessionId) {
      success
    }
  }
`

export const START_SESSION_FROM_GAME_PAGE_MUTATION = gql`
  mutation StartSessionFromGamePage($gameKey: String!, $sessionId: String!) {
    startSession(gameKey: $gameKey, sessionId: $sessionId) {
      sessionId
      status
    }
  }
`

export const SUBMIT_VOTE_MUTATION = gql`
  mutation SubmitVote(
    $sessionId: String!
    $roundId: String!
    $voterId: String!
    $targetPlayerId: String!
    $token: String!
  ) {
    submitVote(
      sessionId: $sessionId
      roundId: $roundId
      voterId: $voterId
      targetPlayerId: $targetPlayerId
      token: $token
    ) {
      id
    }
  }
`

export const PROCESS_VOTES_MUTATION = gql`
  mutation ProcessVotes(
    $sessionId: String!
    $roundId: String!
    $playerId: String!
    $token: String!
  ) {
    processVoteResults(
      sessionId: $sessionId
      roundId: $roundId
      playerId: $playerId
      token: $token
    ) {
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
`

export const ACKNOWLEDGE_VOTE_RESULT_MUTATION = gql`
  mutation AcknowledgeVoteResult(
    $sessionId: String!
    $roundId: String!
    $playerId: String!
    $token: String!
  ) {
    acknowledgeVoteResult(
      sessionId: $sessionId
      roundId: $roundId
      playerId: $playerId
      token: $token
    ) {
      success
      votesCleared
    }
  }
`

export const REGISTER_OR_UPDATE_DEVICE_MUTATION = gql`
  mutation RegisterOrUpdateDevice($deviceId: String!, $deviceInfo: String) {
    registerOrUpdateDevice(deviceId: $deviceId, deviceInfo: $deviceInfo) {
      id
      deviceId
      hasSeenWelcome
      firstSeenAt
      lastSeenAt
    }
  }
`

export const MARK_WELCOME_AS_SEEN_WITH_CONSENT_MUTATION = gql`
  mutation MarkWelcomeAsSeenWithConsent(
    $deviceId: String!
    $consentGiven: Boolean!
  ) {
    markWelcomeAsSeenWithConsent(
      deviceId: $deviceId
      consentGiven: $consentGiven
    ) {
      id
      deviceId
      hasSeenWelcome
      consentGivenAt
    }
  }
`
