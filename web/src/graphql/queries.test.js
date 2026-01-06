import {
  IMPOSTOR_SESSION_PLAYERS_QUERY,
  IMPOSTOR_MY_ASSIGNMENT_QUERY,
  IMPOSTOR_SESSION_STATUS_QUERY,
  VALIDATE_SESSION_QUERY,
  VOTING_STATUS_QUERY,
  GET_CURRENT_ROUND_QUERY,
  DEVICE_BY_DEVICE_ID_QUERY,
} from './queries'

describe('GraphQL Queries', () => {
  it('should export IMPOSTOR_SESSION_PLAYERS_QUERY with PlayerFields fragment', () => {
    expect(IMPOSTOR_SESSION_PLAYERS_QUERY).toBeDefined()
    expect(IMPOSTOR_SESSION_PLAYERS_QUERY.kind).toBe('Document')
    expect(IMPOSTOR_SESSION_PLAYERS_QUERY.loc.source.body).toContain(
      'query ImpostorSessionPlayers'
    )
    expect(IMPOSTOR_SESSION_PLAYERS_QUERY.loc.source.body).toContain(
      'sessionPlayers'
    )
    expect(IMPOSTOR_SESSION_PLAYERS_QUERY.loc.source.body).toContain(
      '...PlayerFields'
    )
  })

  it('should export IMPOSTOR_MY_ASSIGNMENT_QUERY', () => {
    expect(IMPOSTOR_MY_ASSIGNMENT_QUERY).toBeDefined()
    expect(IMPOSTOR_MY_ASSIGNMENT_QUERY.kind).toBe('Document')
    expect(IMPOSTOR_MY_ASSIGNMENT_QUERY.loc.source.body).toContain(
      'query ImpostorMyAssignment'
    )
    expect(IMPOSTOR_MY_ASSIGNMENT_QUERY.loc.source.body).toContain(
      'myAssignment'
    )
  })

  it('should export IMPOSTOR_SESSION_STATUS_QUERY', () => {
    expect(IMPOSTOR_SESSION_STATUS_QUERY).toBeDefined()
    expect(IMPOSTOR_SESSION_STATUS_QUERY.kind).toBe('Document')
    expect(IMPOSTOR_SESSION_STATUS_QUERY.loc.source.body).toContain(
      'query ImpostorSessionStatus'
    )
    expect(IMPOSTOR_SESSION_STATUS_QUERY.loc.source.body).toContain(
      'sessionById'
    )
  })

  it('should export VALIDATE_SESSION_QUERY', () => {
    expect(VALIDATE_SESSION_QUERY).toBeDefined()
    expect(VALIDATE_SESSION_QUERY.kind).toBe('Document')
    expect(VALIDATE_SESSION_QUERY.loc.source.body).toContain(
      'query ValidateSession'
    )
    expect(VALIDATE_SESSION_QUERY.loc.source.body).toContain('sessionById')
  })

  it('should export VOTING_STATUS_QUERY', () => {
    expect(VOTING_STATUS_QUERY).toBeDefined()
    expect(VOTING_STATUS_QUERY.kind).toBe('Document')
    expect(VOTING_STATUS_QUERY.loc.source.body).toContain('query VotingStatus')
    expect(VOTING_STATUS_QUERY.loc.source.body).toContain('getVotingStatus')
  })

  it('should export GET_CURRENT_ROUND_QUERY', () => {
    expect(GET_CURRENT_ROUND_QUERY).toBeDefined()
    expect(GET_CURRENT_ROUND_QUERY.kind).toBe('Document')
    expect(GET_CURRENT_ROUND_QUERY.loc.source.body).toContain(
      'query GetCurrentRound'
    )
    expect(GET_CURRENT_ROUND_QUERY.loc.source.body).toContain('sessionById')
  })

  it('should export DEVICE_BY_DEVICE_ID_QUERY', () => {
    expect(DEVICE_BY_DEVICE_ID_QUERY).toBeDefined()
    expect(DEVICE_BY_DEVICE_ID_QUERY.kind).toBe('Document')
    expect(DEVICE_BY_DEVICE_ID_QUERY.loc.source.body).toContain(
      'query DeviceByDeviceId'
    )
    expect(DEVICE_BY_DEVICE_ID_QUERY.loc.source.body).toContain(
      'deviceByDeviceId'
    )
  })
})
