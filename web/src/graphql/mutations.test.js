import {
  IMPOSTOR_START_SESSION_MUTATION,
  IMPOSTOR_JOIN_SESSION_MUTATION,
  IMPOSTOR_START_ROUND_MUTATION,
  IMPOSTOR_LEAVE_SESSION_MUTATION,
  CANCEL_EMPTY_SESSION_MUTATION,
  START_SESSION_FROM_GAME_PAGE_MUTATION,
  SUBMIT_VOTE_MUTATION,
  PROCESS_VOTES_MUTATION,
  ACKNOWLEDGE_VOTE_RESULT_MUTATION,
  REGISTER_OR_UPDATE_DEVICE_MUTATION,
  MARK_WELCOME_AS_SEEN_WITH_CONSENT_MUTATION,
} from './mutations'

describe('GraphQL Mutations', () => {
  it('should export IMPOSTOR_START_SESSION_MUTATION', () => {
    expect(IMPOSTOR_START_SESSION_MUTATION).toBeDefined()
    expect(IMPOSTOR_START_SESSION_MUTATION.kind).toBe('Document')
    expect(IMPOSTOR_START_SESSION_MUTATION.loc.source.body).toContain(
      'mutation ImpostorStartSession'
    )
    expect(IMPOSTOR_START_SESSION_MUTATION.loc.source.body).toContain(
      'startSession'
    )
    expect(IMPOSTOR_START_SESSION_MUTATION.loc.source.body).toContain('status')
  })

  it('should export IMPOSTOR_JOIN_SESSION_MUTATION', () => {
    expect(IMPOSTOR_JOIN_SESSION_MUTATION).toBeDefined()
    expect(IMPOSTOR_JOIN_SESSION_MUTATION.kind).toBe('Document')
    expect(IMPOSTOR_JOIN_SESSION_MUTATION.loc.source.body).toContain(
      'mutation ImpostorJoinSession'
    )
    expect(IMPOSTOR_JOIN_SESSION_MUTATION.loc.source.body).toContain(
      'joinSession'
    )
  })

  it('should export IMPOSTOR_START_ROUND_MUTATION with RoundFields fragment', () => {
    expect(IMPOSTOR_START_ROUND_MUTATION).toBeDefined()
    expect(IMPOSTOR_START_ROUND_MUTATION.kind).toBe('Document')
    expect(IMPOSTOR_START_ROUND_MUTATION.loc.source.body).toContain(
      'mutation ImpostorStartRound'
    )
    expect(IMPOSTOR_START_ROUND_MUTATION.loc.source.body).toContain(
      'startRound'
    )
    expect(IMPOSTOR_START_ROUND_MUTATION.loc.source.body).toContain(
      '...RoundFields'
    )
  })

  it('should export IMPOSTOR_LEAVE_SESSION_MUTATION', () => {
    expect(IMPOSTOR_LEAVE_SESSION_MUTATION).toBeDefined()
    expect(IMPOSTOR_LEAVE_SESSION_MUTATION.kind).toBe('Document')
    expect(IMPOSTOR_LEAVE_SESSION_MUTATION.loc.source.body).toContain(
      'mutation ImpostorLeaveSession'
    )
    expect(IMPOSTOR_LEAVE_SESSION_MUTATION.loc.source.body).toContain(
      'leaveSession'
    )
  })

  it('should export CANCEL_EMPTY_SESSION_MUTATION', () => {
    expect(CANCEL_EMPTY_SESSION_MUTATION).toBeDefined()
    expect(CANCEL_EMPTY_SESSION_MUTATION.kind).toBe('Document')
    expect(CANCEL_EMPTY_SESSION_MUTATION.loc.source.body).toContain(
      'mutation CancelEmptySession'
    )
    expect(CANCEL_EMPTY_SESSION_MUTATION.loc.source.body).toContain(
      'cancelEmptySession'
    )
  })

  it('should export START_SESSION_FROM_GAME_PAGE_MUTATION', () => {
    expect(START_SESSION_FROM_GAME_PAGE_MUTATION).toBeDefined()
    expect(START_SESSION_FROM_GAME_PAGE_MUTATION.kind).toBe('Document')
    expect(START_SESSION_FROM_GAME_PAGE_MUTATION.loc.source.body).toContain(
      'mutation StartSessionFromGamePage'
    )
    expect(START_SESSION_FROM_GAME_PAGE_MUTATION.loc.source.body).toContain(
      'startSession'
    )
  })

  it('should export SUBMIT_VOTE_MUTATION', () => {
    expect(SUBMIT_VOTE_MUTATION).toBeDefined()
    expect(SUBMIT_VOTE_MUTATION.kind).toBe('Document')
    expect(SUBMIT_VOTE_MUTATION.loc.source.body).toContain(
      'mutation SubmitVote'
    )
    expect(SUBMIT_VOTE_MUTATION.loc.source.body).toContain('submitVote')
  })

  it('should export PROCESS_VOTES_MUTATION', () => {
    expect(PROCESS_VOTES_MUTATION).toBeDefined()
    expect(PROCESS_VOTES_MUTATION.kind).toBe('Document')
    expect(PROCESS_VOTES_MUTATION.loc.source.body).toContain(
      'mutation ProcessVotes'
    )
    expect(PROCESS_VOTES_MUTATION.loc.source.body).toContain(
      'processVoteResults'
    )
  })

  it('should export ACKNOWLEDGE_VOTE_RESULT_MUTATION', () => {
    expect(ACKNOWLEDGE_VOTE_RESULT_MUTATION).toBeDefined()
    expect(ACKNOWLEDGE_VOTE_RESULT_MUTATION.kind).toBe('Document')
    expect(ACKNOWLEDGE_VOTE_RESULT_MUTATION.loc.source.body).toContain(
      'mutation AcknowledgeVoteResult'
    )
    expect(ACKNOWLEDGE_VOTE_RESULT_MUTATION.loc.source.body).toContain(
      'acknowledgeVoteResult'
    )
  })

  it('should export REGISTER_OR_UPDATE_DEVICE_MUTATION', () => {
    expect(REGISTER_OR_UPDATE_DEVICE_MUTATION).toBeDefined()
    expect(REGISTER_OR_UPDATE_DEVICE_MUTATION.kind).toBe('Document')
    expect(REGISTER_OR_UPDATE_DEVICE_MUTATION.loc.source.body).toContain(
      'mutation RegisterOrUpdateDevice'
    )
    expect(REGISTER_OR_UPDATE_DEVICE_MUTATION.loc.source.body).toContain(
      'registerOrUpdateDevice'
    )
  })

  it('should export MARK_WELCOME_AS_SEEN_WITH_CONSENT_MUTATION', () => {
    expect(MARK_WELCOME_AS_SEEN_WITH_CONSENT_MUTATION).toBeDefined()
    expect(MARK_WELCOME_AS_SEEN_WITH_CONSENT_MUTATION.kind).toBe('Document')
    expect(
      MARK_WELCOME_AS_SEEN_WITH_CONSENT_MUTATION.loc.source.body
    ).toContain('mutation MarkWelcomeAsSeenWithConsent')
    expect(
      MARK_WELCOME_AS_SEEN_WITH_CONSENT_MUTATION.loc.source.body
    ).toContain('markWelcomeAsSeenWithConsent')
  })
})
