import { gql } from '@redwoodjs/web'

export const VOTING_STATUS_SUBSCRIPTION = gql`
  subscription VotingStatusChanged($sessionId: String!, $roundId: String!) {
    votingStatusChanged(sessionId: $sessionId, roundId: $roundId) {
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
