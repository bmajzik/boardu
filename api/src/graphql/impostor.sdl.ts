export const schema = gql`
  #Core types
  type GameSession {
    id: String!
    gameKey: String!
    sessionId: String!
    status: String! # "LOBBY" | "IN_ROUND" | "FINISHED" | "CANCELLED"
    currentRoundIndex: Int!
    winner: String # "CREW" | "IMPOSTOR"
    finishedAt: DateTime
    createdAt: DateTime!
    updatedAt: DateTime!

    players: [SessionPlayer!]!
    rounds: [Round!]!
  }

  type SessionPlayer {
    id: String!
    sessionId: String!
    name: String!
    isHost: Boolean!
    playerStatus: String! # "LOBBY" | "IN_ROUND" | "VOTING"
    isEliminated: Boolean!
    eliminatedAt: DateTime
    eliminationReason: String
    joinedAt: DateTime!
  }

  type WordPair {
    id: String!
    key: String
    category: String
    difficulty: Int
    isActive: Boolean!
    createdAt: DateTime!
    updatedAt: DateTime!
    translations: [WordPairTranslation!]!
  }

  type WordPairTranslation {
    id: String!
    wordPairId: String!
    locale: String!
    first: String!
    second: String!
    createdAt: DateTime!
    updatedAt: DateTime!
  }

  type Round {
    id: String!
    sessionId: String!
    index: Int!
    status: String! # "ASSIGNING" | "ACTIVE" | "VOTING" | "ENDED"
    wordPairId: String!
    impostorPlayerId: String
    startedAt: DateTime!
    endedAt: DateTime
  }

  type RoundAssignment {
    id: String!
    roundId: String!
    playerId: String!
    word: String!
    isImpostor: Boolean!
  }

  type Vote {
    id: String!
    roundId: String!
    voterId: String!
    targetPlayerId: String!
    createdAt: DateTime!
  }

  #Lightweight projection for "my word" in the current/last round
  type MyAssignment {
    roundId: String!
    word: String!
  }

  type JoinResult {
    player: SessionPlayer!
    token: String!
  }

  type LeaveResult {
    success: Boolean!
    impostorLeft: Boolean!
  }

  type VoteResult {
    success: Boolean!
    eliminatedPlayerId: String
    eliminatedPlayerName: String
    wasImpostor: Boolean
    gameOver: Boolean
    winner: String # "CREW" | "IMPOSTOR"
    voteCounts: [VoteCount!]!
    isTie: Boolean
    processedAt: Float
  }

  type VoteCount {
    playerId: String!
    playerName: String!
    votes: Int!
  }

  type VotingStatus {
    roundId: String
    hasVoted: Boolean!
    currentVotes: [VoteCount!]!
    votingComplete: Boolean!
    remainingVoters: [String!]!
    roundEnded: Boolean!
    voteResult: VoteResult
  }

  type AcknowledgeResult {
    success: Boolean!
    votesCleared: Boolean!
  }

  type Query {
    sessionById(sessionId: String!): GameSession @skipAuth

    sessionPlayers(sessionId: String!): [SessionPlayer!]! @skipAuth

    wordPairs(locale: String): [WordPair!]! @skipAuth

    myAssignment(
      sessionId: String!
      playerId: String!
      token: String!
      locale: String!
      fallbackLocale: String
    ): MyAssignment @skipAuth

    getVotingStatus(
      sessionId: String!
      roundId: String!
      playerId: String!
    ): VotingStatus! @skipAuth

    """
    Get impostor name for testing purposes
    WARNING: Only use in E2E tests!
    """
    getImpostorName(sessionId: String!): String @skipAuth
  }

  type Mutation {
    startSession(gameKey: String!, sessionId: String!): GameSession! @skipAuth

    joinSession(
      sessionId: String!
      name: String!
      makeHost: Boolean
    ): JoinResult! @skipAuth
    startRound(
      sessionId: String!
      playerId: String!
      token: String!
      locale: String
      fallbackLocale: String
    ): Round! @skipAuth

    leaveSession(
      sessionId: String!
      playerId: String!
      token: String!
    ): LeaveResult! @skipAuth

    cancelEmptySession(sessionId: String!): LeaveResult! @skipAuth

    submitVote(
      sessionId: String!
      roundId: String!
      voterId: String!
      targetPlayerId: String!
      token: String!
    ): Vote! @skipAuth

    processVoteResults(
      sessionId: String!
      roundId: String!
      playerId: String!
      token: String!
    ): VoteResult! @skipAuth

    acknowledgeVoteResult(
      sessionId: String!
      roundId: String!
      playerId: String!
      token: String!
    ): AcknowledgeResult! @skipAuth

    """
    Cleanup unfinished test sessions (for E2E test cleanup)
    Deletes sessions that don't have a winner (CREW or IMPOSTOR)
    """
    cleanupTestSessions: Int! @skipAuth
  }

  type Subscription {
    votingStatusChanged(sessionId: String!, roundId: String!): VotingStatus!
      @skipAuth
  }
`
