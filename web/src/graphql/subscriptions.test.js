import { VOTING_STATUS_SUBSCRIPTION } from './subscriptions'

describe('GraphQL Subscriptions', () => {
  describe('VOTING_STATUS_SUBSCRIPTION', () => {
    it('should export VOTING_STATUS_SUBSCRIPTION', () => {
      expect(VOTING_STATUS_SUBSCRIPTION).toBeDefined()
      expect(VOTING_STATUS_SUBSCRIPTION.kind).toBe('Document')
    })

    it('should contain subscription definition', () => {
      expect(VOTING_STATUS_SUBSCRIPTION.loc.source.body).toContain(
        'subscription VotingStatusChanged'
      )
    })

    it('should include votingStatusChanged operation', () => {
      expect(VOTING_STATUS_SUBSCRIPTION.loc.source.body).toContain(
        'votingStatusChanged'
      )
    })

    it('should include required parameters', () => {
      const source = VOTING_STATUS_SUBSCRIPTION.loc.source.body

      expect(source).toContain('$sessionId: String!')
      expect(source).toContain('$roundId: String!')
    })

    it('should include all required fields', () => {
      const source = VOTING_STATUS_SUBSCRIPTION.loc.source.body

      expect(source).toContain('roundId')
      expect(source).toContain('hasVoted')
      expect(source).toContain('currentVotes')
      expect(source).toContain('votingComplete')
      expect(source).toContain('remainingVoters')
      expect(source).toContain('roundEnded')
      expect(source).toContain('voteResult')
    })

    it('should include nested currentVotes fields', () => {
      const source = VOTING_STATUS_SUBSCRIPTION.loc.source.body

      expect(source).toContain('playerId')
      expect(source).toContain('playerName')
      expect(source).toContain('votes')
    })

    it('should include nested voteResult fields', () => {
      const source = VOTING_STATUS_SUBSCRIPTION.loc.source.body

      expect(source).toContain('success')
      expect(source).toContain('eliminatedPlayerId')
      expect(source).toContain('eliminatedPlayerName')
      expect(source).toContain('wasImpostor')
      expect(source).toContain('gameOver')
      expect(source).toContain('winner')
      expect(source).toContain('isTie')
      expect(source).toContain('voteCounts')
    })
  })
})
