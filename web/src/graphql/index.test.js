import * as graphql from './index'

describe('graphql index', () => {
  describe('fragments exports', () => {
    it('should export PlayerFields', () => {
      expect(graphql.PlayerFields).toBeDefined()
    })

    it('should export RoundFields', () => {
      expect(graphql.RoundFields).toBeDefined()
    })
  })

  describe('queries exports', () => {
    it('should export IMPOSTOR_SESSION_PLAYERS_QUERY', () => {
      expect(graphql.IMPOSTOR_SESSION_PLAYERS_QUERY).toBeDefined()
    })

    it('should export IMPOSTOR_MY_ASSIGNMENT_QUERY', () => {
      expect(graphql.IMPOSTOR_MY_ASSIGNMENT_QUERY).toBeDefined()
    })

    it('should export IMPOSTOR_SESSION_STATUS_QUERY', () => {
      expect(graphql.IMPOSTOR_SESSION_STATUS_QUERY).toBeDefined()
    })

    it('should export VALIDATE_SESSION_QUERY', () => {
      expect(graphql.VALIDATE_SESSION_QUERY).toBeDefined()
    })

    it('should export VOTING_STATUS_QUERY', () => {
      expect(graphql.VOTING_STATUS_QUERY).toBeDefined()
    })

    it('should export GET_CURRENT_ROUND_QUERY', () => {
      expect(graphql.GET_CURRENT_ROUND_QUERY).toBeDefined()
    })

    it('should export DEVICE_BY_DEVICE_ID_QUERY', () => {
      expect(graphql.DEVICE_BY_DEVICE_ID_QUERY).toBeDefined()
    })
  })

  describe('mutations exports', () => {
    it('should export IMPOSTOR_START_SESSION_MUTATION', () => {
      expect(graphql.IMPOSTOR_START_SESSION_MUTATION).toBeDefined()
    })

    it('should export IMPOSTOR_JOIN_SESSION_MUTATION', () => {
      expect(graphql.IMPOSTOR_JOIN_SESSION_MUTATION).toBeDefined()
    })

    it('should export IMPOSTOR_START_ROUND_MUTATION', () => {
      expect(graphql.IMPOSTOR_START_ROUND_MUTATION).toBeDefined()
    })

    it('should export IMPOSTOR_LEAVE_SESSION_MUTATION', () => {
      expect(graphql.IMPOSTOR_LEAVE_SESSION_MUTATION).toBeDefined()
    })

    it('should export CANCEL_EMPTY_SESSION_MUTATION', () => {
      expect(graphql.CANCEL_EMPTY_SESSION_MUTATION).toBeDefined()
    })

    it('should export START_SESSION_FROM_GAME_PAGE_MUTATION', () => {
      expect(graphql.START_SESSION_FROM_GAME_PAGE_MUTATION).toBeDefined()
    })

    it('should export SUBMIT_VOTE_MUTATION', () => {
      expect(graphql.SUBMIT_VOTE_MUTATION).toBeDefined()
    })

    it('should export PROCESS_VOTES_MUTATION', () => {
      expect(graphql.PROCESS_VOTES_MUTATION).toBeDefined()
    })

    it('should export ACKNOWLEDGE_VOTE_RESULT_MUTATION', () => {
      expect(graphql.ACKNOWLEDGE_VOTE_RESULT_MUTATION).toBeDefined()
    })

    it('should export REGISTER_OR_UPDATE_DEVICE_MUTATION', () => {
      expect(graphql.REGISTER_OR_UPDATE_DEVICE_MUTATION).toBeDefined()
    })

    it('should export MARK_WELCOME_AS_SEEN_WITH_CONSENT_MUTATION', () => {
      expect(graphql.MARK_WELCOME_AS_SEEN_WITH_CONSENT_MUTATION).toBeDefined()
    })
  })

  describe('subscriptions exports', () => {
    it('should export VOTING_STATUS_SUBSCRIPTION', () => {
      expect(graphql.VOTING_STATUS_SUBSCRIPTION).toBeDefined()
    })
  })

  it('should export all GraphQL documents as proper types', () => {
    // Check fragments
    expect(graphql.PlayerFields.kind).toBe('Document')
    expect(graphql.RoundFields.kind).toBe('Document')

    // Check a sample of queries
    expect(graphql.IMPOSTOR_SESSION_PLAYERS_QUERY.kind).toBe('Document')
    expect(graphql.VALIDATE_SESSION_QUERY.kind).toBe('Document')

    // Check a sample of mutations
    expect(graphql.IMPOSTOR_START_SESSION_MUTATION.kind).toBe('Document')
    expect(graphql.SUBMIT_VOTE_MUTATION.kind).toBe('Document')

    // Check subscription
    expect(graphql.VOTING_STATUS_SUBSCRIPTION.kind).toBe('Document')
  })
})
