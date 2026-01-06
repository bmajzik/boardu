# Boardu - GraphQL API Reference

> **Last Updated:** 2025-12-11
> **GraphQL Endpoint:** `/graphql`
> **API Version:** 1.0.0

---

## Table of Contents

1. [Overview](#overview)
2. [Authentication](#authentication)
3. [Error Codes](#error-codes)
4. [Rate Limiting](#rate-limiting)
5. [Queries](#queries)
6. [Mutations](#mutations)
7. [Subscriptions](#subscriptions)
8. [Types](#types)
9. [Enums](#enums)
10. [Examples](#examples)

---

## Overview

The Boardu API is a **GraphQL API** built with RedwoodJS. All operations use `@skipAuth` directive because authentication is handled via **token validation** in the service layer.

### Endpoint

```
Development: http://localhost:8911/graphql
Production:  https://your-domain.com/graphql
```

### GraphQL Playground

Development mode includes GraphQL Playground:
```
http://localhost:8911/graphql
```

---

## Authentication

### Token-Based Authentication

**Strategy**: Session-based tokens (NO user accounts).

See [SECURITY.md](./SECURITY.md) for detailed authentication architecture.

#### How It Works

1. **Join Session** → Receive `token` (CUID)
2. **Store Token** → Client storage (Capacitor Preferences)
3. **Include Token** → Every mutation requiring authentication
4. **Validation** → Server validates `playerId` + `token` pair
5. **Expiration** → Token expires when session ends

#### Token Validation Pattern

Every protected mutation validates:

```typescript
// Server-side validation
const player = await db.sessionPlayer.findUnique({
  where: { id: playerId }
})

if (player.token !== token) {
  throw new GraphQLError('Unauthorized: Invalid player token', {
    extensions: { code: 'UNAUTHORIZED' }
  })
}
```

#### Public vs Protected Operations

| Operation | Auth Required | Token Validation |
|-----------|---------------|------------------|
| `startSession` | ❌ No | - |
| `joinSession` | ❌ No | Returns token |
| `sessionById` | ❌ No | - |
| `wordPairs` | ❌ No | - |
| `startRound` | ✅ Yes | Host only |
| `submitVote` | ✅ Yes | Player token |
| `processVoteResults` | ✅ Yes | Host only |
| `leaveSession` | ✅ Yes | Player token |
| `myAssignment` | ✅ Yes | Player token |
| `acknowledgeVoteResult` | ✅ Yes | Player token |

---

## Error Codes

### GraphQL Error Extensions

All errors include standardized error codes in `extensions.code`:

```graphql
{
  "errors": [
    {
      "message": "Unauthorized: Invalid player token",
      "extensions": {
        "code": "UNAUTHORIZED"
      }
    }
  ]
}
```

### Error Code Reference

| Code | Description | Common Causes |
|------|-------------|---------------|
| `UNAUTHORIZED` | Invalid or missing token | Wrong token, expired session |
| `RATE_LIMIT_EXCEEDED` | Too many requests | Exceeded rate limit |
| `SESSION_NOT_FOUND` | Session doesn't exist | Invalid sessionId |
| `PLAYER_NOT_FOUND` | Player doesn't exist | Invalid playerId |
| `ROUND_NOT_FOUND` | Round doesn't exist | Invalid roundId |
| `INVALID_SESSION_STATE` | Session in wrong state | E.g., starting round in finished session |
| `INVALID_ROUND_STATE` | Round in wrong state | E.g., voting in lobby |
| `NOT_HOST` | Only host can perform action | Non-host trying to start round |
| `DUPLICATE_NAME` | Name already taken | Another player with same name |
| `INVALID_INPUT` | Validation failed | E.g., name too long/short |

### Rate Limit Error Format

```json
{
  "errors": [
    {
      "message": "Rate limit exceeded. Please wait 1 second(s) before trying again.",
      "extensions": {
        "code": "RATE_LIMIT_EXCEEDED",
        "maxRequests": 1,
        "windowMs": 2000,
        "retryAfterSec": 1
      }
    }
  ]
}
```

---

## Rate Limiting

All mutation operations are **rate limited** to prevent abuse.

See [ARCHITECTURE.md - Rate Limiting](./ARCHITECTURE.md#rate-limiting) for implementation details.

### Rate Limit Rules

| Mutation | Limit | Window | Key |
|----------|-------|--------|-----|
| `submitVote` | 1 request | 2 seconds | `vote:{voterId}` |
| `joinSession` | 3 requests | 10 seconds | `join:{sessionId}:{name}` |
| `startRound` | 3 requests | 10 seconds | `startRound:{sessionId}` |
| `processVoteResults` | 5 requests | 5 seconds | `processVotes:{sessionId}` |

### Rate Limit Behavior

1. **Count requests** in sliding window
2. **Block if exceeded** → Return `RATE_LIMIT_EXCEEDED` error
3. **Auto-cleanup** every 1000 requests (prevent memory leak)

**Example Error**:
```graphql
mutation {
  submitVote(...) # 1st request → ✅ Success
  submitVote(...) # 2nd request (< 2s) → ❌ RATE_LIMIT_EXCEEDED
}
```

---

## Queries

### 1. sessionById

**Get session details by ID.**

```graphql
query SessionById($sessionId: String!) {
  sessionById(sessionId: $sessionId) {
    id
    gameKey
    sessionId
    status
    currentRoundIndex
    winner
    finishedAt
    createdAt
    updatedAt
    players {
      id
      name
      isHost
      playerStatus
      isEliminated
      eliminatedAt
      eliminationReason
      joinedAt
    }
    rounds {
      id
      index
      status
      wordPairId
      impostorPlayerId
      isTie
      startedAt
      endedAt
    }
  }
}
```

**Parameters**:
- `sessionId` (String!): Unique session identifier

**Returns**: `GameSession` or `null`

**Auth**: Public (no token required)

**Example**:
```graphql
query {
  sessionById(sessionId: "abc123") {
    status
    players {
      name
      isHost
    }
  }
}
```

**Response**:
```json
{
  "data": {
    "sessionById": {
      "status": "LOBBY",
      "players": [
        { "name": "Alice", "isHost": true },
        { "name": "Bob", "isHost": false }
      ]
    }
  }
}
```

---

### 2. sessionPlayers

**Get all players in a session.**

```graphql
query SessionPlayers($sessionId: String!) {
  sessionPlayers(sessionId: $sessionId) {
    id
    name
    isHost
    playerStatus
    isEliminated
    eliminatedAt
    eliminationReason
    joinedAt
  }
}
```

**Parameters**:
- `sessionId` (String!): Session ID

**Returns**: `[SessionPlayer!]!` (array, never null)

**Auth**: Public

**Example**:
```graphql
query {
  sessionPlayers(sessionId: "abc123") {
    name
    isEliminated
  }
}
```

---

### 3. wordPairs

**Get available word pairs (optionally filtered by locale).**

```graphql
query WordPairs($locale: String) {
  wordPairs(locale: $locale) {
    id
    key
    category
    difficulty
    isActive
    createdAt
    updatedAt
    translations {
      id
      locale
      first
      second
    }
  }
}
```

**Parameters**:
- `locale` (String, optional): Language code (e.g., "en", "hu")

**Returns**: `[WordPair!]!`

**Auth**: Public

**Behavior**:
- If `locale` provided: Returns only word pairs with that locale
- If `locale` omitted: Returns all active word pairs

**Example**:
```graphql
query {
  wordPairs(locale: "en") {
    translations {
      first
      second
    }
  }
}
```

**Response**:
```json
{
  "data": {
    "wordPairs": [
      {
        "translations": [
          { "first": "Apple", "second": "Orange" }
        ]
      }
    ]
  }
}
```

---

### 4. myAssignment

**Get current player's word assignment for a round.**

```graphql
query MyAssignment(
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
```

**Parameters**:
- `sessionId` (String!): Session ID
- `playerId` (String!): Player ID
- `token` (String!): Authentication token
- `locale` (String!): Preferred language
- `fallbackLocale` (String, optional): Fallback language

**Returns**: `MyAssignment`

**Auth**: ✅ Required (token validation)

**Behavior**:
- Returns word for **current or last round**
- Uses locale to fetch translated word
- Falls back to `fallbackLocale` if locale unavailable
- Returns `null` if no assignment exists

**Example**:
```graphql
query {
  myAssignment(
    sessionId: "abc123"
    playerId: "player1"
    token: "cuid_xyz"
    locale: "en"
  ) {
    roundId
    word
  }
}
```

**Response**:
```json
{
  "data": {
    "myAssignment": {
      "roundId": "round1",
      "word": "Apple"
    }
  }
}
```

**Error Cases**:
- Invalid token → `UNAUTHORIZED`
- No assignment → Returns `null`

---

### 5. getVotingStatus

**Get current voting status for a round.**

```graphql
query GetVotingStatus(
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
      voteCounts {
        playerId
        playerName
        votes
      }
      isTie
      processedAt
    }
  }
}
```

**Parameters**:
- `sessionId` (String!): Session ID
- `roundId` (String!): Round ID
- `playerId` (String!): Current player ID (for `hasVoted` check)

**Returns**: `VotingStatus!`

**Auth**: Public (but `hasVoted` personalized to playerId)

**Example**:
```graphql
query {
  getVotingStatus(
    sessionId: "abc123"
    roundId: "round1"
    playerId: "player1"
  ) {
    hasVoted
    votingComplete
    currentVotes {
      playerName
      votes
    }
  }
}
```

**Response (During Voting)**:
```json
{
  "data": {
    "getVotingStatus": {
      "hasVoted": true,
      "votingComplete": false,
      "currentVotes": [
        { "playerName": "Alice", "votes": 2 },
        { "playerName": "Bob", "votes": 1 }
      ]
    }
  }
}
```

**Response (After Processing)**:
```json
{
  "data": {
    "getVotingStatus": {
      "hasVoted": true,
      "votingComplete": true,
      "roundEnded": true,
      "voteResult": {
        "eliminatedPlayerId": "player2",
        "eliminatedPlayerName": "Alice",
        "wasImpostor": false,
        "gameOver": false,
        "isTie": false
      }
    }
  }
}
```

---

## Mutations

### 1. startSession

**Create a new game session.**

```graphql
mutation StartSession(
  $gameKey: String!
  $sessionId: String!
) {
  startSession(
    gameKey: $gameKey
    sessionId: $sessionId
  ) {
    id
    gameKey
    sessionId
    status
    currentRoundIndex
    createdAt
  }
}
```

**Parameters**:
- `gameKey` (String!): Game type (currently only "impostor")
- `sessionId` (String!): User-provided session ID (must be unique)

**Returns**: `GameSession!`

**Auth**: Public

**Rate Limit**: None

**Example**:
```graphql
mutation {
  startSession(
    gameKey: "impostor"
    sessionId: "my-game-123"
  ) {
    sessionId
    status
  }
}
```

**Response**:
```json
{
  "data": {
    "startSession": {
      "sessionId": "my-game-123",
      "status": "LOBBY"
    }
  }
}
```

**Error Cases**:
- Duplicate `sessionId` → Database unique constraint error

---

### 2. joinSession

**Join an existing session as a new player.**

```graphql
mutation JoinSession(
  $sessionId: String!
  $name: String!
  $makeHost: Boolean
) {
  joinSession(
    sessionId: $sessionId
    name: $name
    makeHost: $makeHost
  ) {
    player {
      id
      name
      isHost
      playerStatus
      joinedAt
    }
    token
  }
}
```

**Parameters**:
- `sessionId` (String!): Session to join
- `name` (String!): Player name (1-20 characters)
- `makeHost` (Boolean, optional): Make this player host (dev/testing only)

**Returns**: `JoinResult!` with `player` and `token`

**Auth**: Public (returns token)

**Rate Limit**: ✅ 3 requests / 10 seconds per `join:{sessionId}:{name}`

**Behavior**:
- **Name validation**: 1-20 characters, trimmed, single spaces
- **First player**: Automatically becomes host
- **Token generation**: Returns unique CUID token
- **Client storage**: Client should store `playerId` + `token`

**Example**:
```graphql
mutation {
  joinSession(
    sessionId: "my-game-123"
    name: "Alice"
  ) {
    player {
      id
      name
      isHost
    }
    token
  }
}
```

**Response**:
```json
{
  "data": {
    "joinSession": {
      "player": {
        "id": "ckx1234",
        "name": "Alice",
        "isHost": true
      },
      "token": "ckx5678"
    }
  }
}
```

**Client Should Store**:
```typescript
await storage.setItem('playerId', player.id)
await storage.setItem('playerId_token', token)
```

**Error Cases**:
- Session not found → `SESSION_NOT_FOUND`
- Duplicate name → `DUPLICATE_NAME`
- Invalid name length → `INVALID_INPUT`
- Rate limit exceeded → `RATE_LIMIT_EXCEEDED`

---

### 3. startRound

**Start a new round (host only).**

```graphql
mutation StartRound(
  $sessionId: String!
  $playerId: String!
  $token: String!
  $locale: String
  $fallbackLocale: String
) {
  startRound(
    sessionId: $sessionId
    playerId: $playerId
    token: $token
    locale: $locale
    fallbackLocale: $fallbackLocale
  ) {
    id
    sessionId
    index
    status
    wordPairId
    impostorPlayerId
    startedAt
  }
}
```

**Parameters**:
- `sessionId` (String!): Session ID
- `playerId` (String!): Host player ID
- `token` (String!): Host's token
- `locale` (String, optional): Preferred language for word pairs
- `fallbackLocale` (String, optional): Fallback language

**Returns**: `Round!`

**Auth**: ✅ Required (host only)

**Rate Limit**: ✅ 3 requests / 10 seconds per `startRound:{sessionId}`

**Behavior**:
1. **Validate host**: Only host can start rounds
2. **Select impostor**: Random non-eliminated player
3. **Fetch word pair**: Random active word pair (by locale)
4. **Create assignments**: One per non-eliminated player
   - Crew gets `wordPair.first`
   - Impostor gets `wordPair.second`
5. **Update states**:
   - Round: `ASSIGNING` → `ACTIVE`
   - Session: `LOBBY` → `IN_ROUND`
   - Players: `LOBBY` → `IN_ROUND`

**Example**:
```graphql
mutation {
  startRound(
    sessionId: "my-game-123"
    playerId: "ckx1234"
    token: "ckx5678"
    locale: "en"
  ) {
    id
    index
    impostorPlayerId
  }
}
```

**Response**:
```json
{
  "data": {
    "startRound": {
      "id": "round1",
      "index": 0,
      "impostorPlayerId": "player3"
    }
  }
}
```

**Error Cases**:
- Not host → `NOT_HOST`
- Invalid token → `UNAUTHORIZED`
- Session finished → `INVALID_SESSION_STATE`
- Not enough players → `INVALID_INPUT`
- Rate limit → `RATE_LIMIT_EXCEEDED`

---

### 4. submitVote

**Submit or change vote during voting phase.**

```graphql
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
    roundId
    voterId
    targetPlayerId
    createdAt
  }
}
```

**Parameters**:
- `sessionId` (String!): Session ID
- `roundId` (String!): Round ID
- `voterId` (String!): Player casting vote
- `targetPlayerId` (String!): Player being voted for
- `token` (String!): Voter's token

**Returns**: `Vote!`

**Auth**: ✅ Required (token validation)

**Rate Limit**: ✅ 1 request / 2 seconds per `vote:{voterId}`

**Behavior**:
1. **Token validation**: Verify voter identity
2. **Upsert vote**: Create new or update existing vote
3. **Check completion**: If all players voted → auto-process
4. **Publish update**: PubSub notification to all clients

**Auto-Process**: When last vote is cast, automatically calls `processVoteResults()`

**Example**:
```graphql
mutation {
  submitVote(
    sessionId: "my-game-123"
    roundId: "round1"
    voterId: "player1"
    targetPlayerId: "player3"
    token: "ckx5678"
  ) {
    id
    targetPlayerId
  }
}
```

**Response**:
```json
{
  "data": {
    "submitVote": {
      "id": "vote1",
      "targetPlayerId": "player3"
    }
  }
}
```

**Error Cases**:
- Invalid token → `UNAUTHORIZED`
- Round not in voting → `INVALID_ROUND_STATE`
- Voting for eliminated player → `INVALID_INPUT`
- Voting for self (possibly allowed, check implementation)
- Rate limit → `RATE_LIMIT_EXCEEDED`

---

### 5. processVoteResults

**Process votes and determine elimination (host or auto-process).**

```graphql
mutation ProcessVoteResults(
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
    voteCounts {
      playerId
      playerName
      votes
    }
    isTie
    processedAt
  }
}
```

**Parameters**:
- `sessionId` (String!): Session ID
- `roundId` (String!): Round ID
- `playerId` (String!): Requesting player ID (usually host)
- `token` (String!): Player's token

**Returns**: `VoteResult!`

**Auth**: ✅ Required

**Rate Limit**: ✅ 5 requests / 5 seconds per `processVotes:{sessionId}`

**Idempotency**: ✅ Multiple calls return same result (via `round.resultProcessed` flag)

**Behavior**:
1. **Count votes**: Aggregate votes per player
2. **Detect tie**: Multiple players with max votes
3. **Handle tie**:
   - Set `round.isTie = true`
   - No elimination
   - Return result with `isTie: true`
4. **Handle winner**:
   - Eliminate player with most votes
   - Check game over conditions:
     - Impostor eliminated → CREW wins
     - Crew count <= 1 → IMPOSTOR wins
   - Set round status to `ENDED` (unless tie)
5. **Schedule cleanup**: If game over, cleanup in 60s
6. **Publish result**: PubSub notification

**Example (Normal)**:
```graphql
mutation {
  processVoteResults(
    sessionId: "my-game-123"
    roundId: "round1"
    playerId: "player1"
    token: "ckx5678"
  ) {
    eliminatedPlayerId
    wasImpostor
    gameOver
    voteCounts {
      playerName
      votes
    }
  }
}
```

**Response (Elimination)**:
```json
{
  "data": {
    "processVoteResults": {
      "eliminatedPlayerId": "player3",
      "wasImpostor": false,
      "gameOver": false,
      "voteCounts": [
        { "playerName": "Alice", "votes": 3 },
        { "playerName": "Bob", "votes": 1 }
      ]
    }
  }
}
```

**Response (Tie)**:
```json
{
  "data": {
    "processVoteResults": {
      "eliminatedPlayerId": null,
      "isTie": true,
      "voteCounts": [
        { "playerName": "Alice", "votes": 2 },
        { "playerName": "Bob", "votes": 2 }
      ]
    }
  }
}
```

**Response (Game Over)**:
```json
{
  "data": {
    "processVoteResults": {
      "eliminatedPlayerId": "player3",
      "wasImpostor": true,
      "gameOver": true,
      "winner": "CREW"
    }
  }
}
```

**Error Cases**:
- Round already processed (idempotent) → Returns cached result
- Invalid token → `UNAUTHORIZED`
- Rate limit → `RATE_LIMIT_EXCEEDED`

---

### 6. acknowledgeVoteResult

**Player acknowledges they've seen the vote result.**

```graphql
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
```

**Parameters**:
- `sessionId` (String!): Session ID
- `roundId` (String!): Round ID
- `playerId` (String!): Acknowledging player ID
- `token` (String!): Player's token

**Returns**: `AcknowledgeResult!`

**Auth**: ✅ Required

**Rate Limit**: None

**Behavior**:
1. **Update status**: `playerStatus: VOTING → IN_ROUND`
2. **Check all acknowledged**: All non-eliminated players acknowledged?
3. **Clear votes**: If yes, delete all votes for this round
4. **Publish update**: PubSub notification

**Example**:
```graphql
mutation {
  acknowledgeVoteResult(
    sessionId: "my-game-123"
    roundId: "round1"
    playerId: "player1"
    token: "ckx5678"
  ) {
    success
    votesCleared
  }
}
```

**Response**:
```json
{
  "data": {
    "acknowledgeVoteResult": {
      "success": true,
      "votesCleared": true
    }
  }
}
```

**`votesCleared: true`** means all players acknowledged and votes were deleted.

---

### 7. leaveSession

**Player leaves the session.**

```graphql
mutation LeaveSession(
  $sessionId: String!
  $playerId: String!
  $token: String!
) {
  leaveSession(
    sessionId: $sessionId
    playerId: $playerId
    token: $token
  ) {
    success
    impostorLeft
  }
}
```

**Parameters**:
- `sessionId` (String!): Session ID
- `playerId` (String!): Leaving player ID
- `token` (String!): Player's token

**Returns**: `LeaveResult!`

**Auth**: ✅ Required

**Rate Limit**: None

**Behavior**:
1. **Token validation**: Verify player identity
2. **Mark eliminated**:
   - `isEliminated = true`
   - `eliminationReason = "LEFT"`
3. **Check impostor**: Was this player the impostor?
4. **Game over check**: If impostor left → CREW wins
5. **Cleanup session**: If all players left → delete session

**Example**:
```graphql
mutation {
  leaveSession(
    sessionId: "my-game-123"
    playerId: "player1"
    token: "ckx5678"
  ) {
    success
    impostorLeft
  }
}
```

**Response**:
```json
{
  "data": {
    "leaveSession": {
      "success": true,
      "impostorLeft": false
    }
  }
}
```

**If impostor leaves**:
```json
{
  "data": {
    "leaveSession": {
      "success": true,
      "impostorLeft": true
    }
  }
}
```

**UI Behavior**: If `impostorLeft: true`, show banner "Impostor left! Crew wins!"

---

## Subscriptions

### 1. votingStatusChanged

**Real-time updates for voting status.**

```graphql
subscription VotingStatusChanged(
  $sessionId: String!
  $roundId: String!
) {
  votingStatusChanged(
    sessionId: $sessionId
    roundId: $roundId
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
      voteCounts {
        playerId
        playerName
        votes
      }
      isTie
      processedAt
    }
  }
}
```

**Parameters**:
- `sessionId` (String!): Session ID
- `roundId` (String!): Round ID to watch

**Returns**: `VotingStatus!` (on each update)

**Auth**: Public

**Trigger Events**: Published when:
1. Player submits vote (`submitVote`)
2. Votes processed (`processVoteResults`)
3. Player acknowledges result (`acknowledgeVoteResult`)

**Example (Client)**:
```graphql
subscription {
  votingStatusChanged(
    sessionId: "my-game-123"
    roundId: "round1"
  ) {
    votingComplete
    currentVotes {
      playerName
      votes
    }
    voteResult {
      eliminatedPlayerName
      gameOver
    }
  }
}
```

**Event Flow**:
```
1. Player1 votes → PubSub publish → All clients receive:
   { votingComplete: false, currentVotes: [...] }

2. Player2 votes → PubSub publish → All clients receive:
   { votingComplete: false, currentVotes: [...] }

3. Player3 votes (last) → Auto-process → PubSub publish:
   { votingComplete: true, voteResult: {...} }

4. Player1 acknowledges → PubSub publish → All clients receive:
   { ... }
```

**Client Usage**:
```typescript
const { data } = useSubscription(VOTING_STATUS_CHANGED, {
  variables: { sessionId, roundId }
})

useEffect(() => {
  if (data?.votingStatusChanged?.voteResult) {
    // Show elimination dialog
  }
}, [data])
```

---

## Types

### GameSession

```graphql
type GameSession {
  id: String!
  gameKey: String!              # "impostor"
  sessionId: String!            # User-facing ID
  status: String!               # "LOBBY" | "IN_ROUND" | "FINISHED" | "CANCELLED"
  currentRoundIndex: Int!       # 0-based index
  winner: String                # "CREW" | "IMPOSTOR" (if finished)
  finishedAt: DateTime
  createdAt: DateTime!
  updatedAt: DateTime!

  players: [SessionPlayer!]!
  rounds: [Round!]!
}
```

### SessionPlayer

```graphql
type SessionPlayer {
  id: String!
  sessionId: String!
  name: String!
  isHost: Boolean!
  playerStatus: String!         # "LOBBY" | "IN_ROUND" | "VOTING"
  isEliminated: Boolean!
  eliminatedAt: DateTime
  eliminationReason: String     # "VOTED_OUT" | "LEFT" | "KICKED" | "TIMEOUT"
  joinedAt: DateTime!

  # Note: token NOT exposed in GraphQL schema (security)
}
```

### Round

```graphql
type Round {
  id: String!
  sessionId: String!
  index: Int!                   # 0-based round number
  status: String!               # "ASSIGNING" | "ACTIVE" | "VOTING" | "ENDED"
  wordPairId: String!
  impostorPlayerId: String      # null if impostor eliminated
  isTie: Boolean!               # Last voting was a tie
  startedAt: DateTime!
  endedAt: DateTime
}
```

### RoundAssignment

```graphql
type RoundAssignment {
  id: String!
  roundId: String!
  playerId: String!
  word: String!                 # The word this player received
  isImpostor: Boolean!          # Is this player the impostor?
}
```

### Vote

```graphql
type Vote {
  id: String!
  roundId: String!
  voterId: String!              # Who voted
  targetPlayerId: String!       # Who they voted for
  createdAt: DateTime!
}
```

### WordPair

```graphql
type WordPair {
  id: String!
  key: String                   # Optional unique key (for seeding)
  category: String              # e.g., "animals", "food"
  difficulty: Int               # 1-5
  isActive: Boolean!
  createdAt: DateTime!
  updatedAt: DateTime!

  translations: [WordPairTranslation!]!
}
```

### WordPairTranslation

```graphql
type WordPairTranslation {
  id: String!
  wordPairId: String!
  locale: String!               # "en", "hu", etc.
  first: String!                # Word for crew
  second: String!               # Word for impostor
  createdAt: DateTime!
  updatedAt: DateTime!
}
```

### MyAssignment

**Lightweight projection** (doesn't include impostor flag for security).

```graphql
type MyAssignment {
  roundId: String!
  word: String!                 # Your word (crew or impostor word)
}
```

### JoinResult

```graphql
type JoinResult {
  player: SessionPlayer!
  token: String!                # CUID token (store securely!)
}
```

### LeaveResult

```graphql
type LeaveResult {
  success: Boolean!
  impostorLeft: Boolean!        # Show special message if true
}
```

### VoteResult

```graphql
type VoteResult {
  success: Boolean!
  eliminatedPlayerId: String    # null if tie
  eliminatedPlayerName: String  # null if tie
  wasImpostor: Boolean          # Was eliminated player impostor?
  gameOver: Boolean!
  winner: String                # "CREW" | "IMPOSTOR" (if gameOver)
  voteCounts: [VoteCount!]!
  isTie: Boolean!
  processedAt: Float            # Timestamp (for idempotency)
}
```

### VoteCount

```graphql
type VoteCount {
  playerId: String!
  playerName: String!
  votes: Int!                   # Number of votes received
}
```

### VotingStatus

```graphql
type VotingStatus {
  roundId: String
  hasVoted: Boolean!            # Has current player voted?
  currentVotes: [VoteCount!]!   # Live vote counts
  votingComplete: Boolean!      # All players voted?
  remainingVoters: [String!]!   # Player IDs who haven't voted
  roundEnded: Boolean!          # Round finished?
  voteResult: VoteResult        # null until processed
}
```

### AcknowledgeResult

```graphql
type AcknowledgeResult {
  success: Boolean!
  votesCleared: Boolean!        # Were votes cleared? (all ack'd)
}
```

---

## Enums

**Note**: GraphQL schema uses `String` for enums (SQLite compatibility).

### GameStatus

```typescript
type GameStatus = "LOBBY" | "IN_ROUND" | "FINISHED" | "CANCELLED"
```

**State transitions**:
```
LOBBY → IN_ROUND → FINISHED
  └──────────────→ CANCELLED
```

### PlayerStatus

```typescript
type PlayerStatus = "LOBBY" | "IN_ROUND" | "VOTING"
```

**State transitions**:
```
LOBBY → IN_ROUND ⇄ VOTING
```

### RoundStatus

```typescript
type RoundStatus = "ASSIGNING" | "ACTIVE" | "VOTING" | "ENDED"
```

**State transitions**:
```
ASSIGNING → ACTIVE → VOTING → ENDED
                        ↓
                      VOTING (if tie)
```

### EliminationReason

```typescript
type EliminationReason = "VOTED_OUT" | "LEFT" | "KICKED" | "TIMEOUT"
```

### Winner

```typescript
type Winner = "CREW" | "IMPOSTOR"
```

---

## Examples

### Complete Game Flow

```graphql
# 1. CREATE SESSION
mutation {
  startSession(
    gameKey: "impostor"
    sessionId: "party-game-1"
  ) {
    sessionId
    status
  }
}

# 2. JOIN SESSION (Player 1 - becomes host)
mutation {
  joinSession(
    sessionId: "party-game-1"
    name: "Alice"
  ) {
    player {
      id
      isHost
    }
    token
  }
}
# Store: playerId="p1", token="t1"

# 3. JOIN SESSION (Player 2)
mutation {
  joinSession(
    sessionId: "party-game-1"
    name: "Bob"
  ) {
    player { id }
    token
  }
}
# Store: playerId="p2", token="t2"

# 4. START ROUND (Host only)
mutation {
  startRound(
    sessionId: "party-game-1"
    playerId: "p1"
    token: "t1"
    locale: "en"
  ) {
    id
    index
  }
}

# 5. GET MY WORD (Each player)
query {
  myAssignment(
    sessionId: "party-game-1"
    playerId: "p1"
    token: "t1"
    locale: "en"
  ) {
    word
  }
}
# Alice gets: "Apple"
# Bob gets: "Orange" (impostor!)

# 6. SUBSCRIBE TO VOTING (Each player)
subscription {
  votingStatusChanged(
    sessionId: "party-game-1"
    roundId: "round1"
  ) {
    votingComplete
    voteResult {
      eliminatedPlayerName
    }
  }
}

# 7. SUBMIT VOTES
mutation {
  submitVote(
    sessionId: "party-game-1"
    roundId: "round1"
    voterId: "p1"
    targetPlayerId: "p2"
    token: "t1"
  ) {
    id
  }
}

mutation {
  submitVote(
    sessionId: "party-game-1"
    roundId: "round1"
    voterId: "p2"
    targetPlayerId: "p1"
    token: "t2"
  ) {
    id
  }
}
# Auto-process triggers!
# Subscription fires with voteResult

# 8. ACKNOWLEDGE RESULT (Each player)
mutation {
  acknowledgeVoteResult(
    sessionId: "party-game-1"
    roundId: "round1"
    playerId: "p1"
    token: "t1"
  ) {
    success
  }
}
```

---

## Client Best Practices

### 1. Token Management

```typescript
// After joinSession
const { data } = await joinSession({ ... })
await storage.setItem('playerId', data.player.id)
await storage.setItem('playerId_token', data.token)

// Include in every mutation
const token = await storage.getItem('playerId_token')
submitVote({ ..., token })
```

### 2. Subscription Lifecycle

```typescript
// Subscribe when entering game
useEffect(() => {
  const subscription = client.subscribe({
    query: VOTING_STATUS_CHANGED,
    variables: { sessionId, roundId }
  })

  return () => subscription.unsubscribe()
}, [sessionId, roundId])
```

### 3. Error Handling

```typescript
try {
  await submitVote({ ... })
} catch (error) {
  if (error.extensions?.code === 'RATE_LIMIT_EXCEEDED') {
    const retryAfter = error.extensions.retryAfterSec
    showToast(`Please wait ${retryAfter}s before voting again`)
  }
}
```

### 4. Optimistic Updates

```typescript
const [submitVote] = useMutation(SUBMIT_VOTE, {
  optimisticResponse: {
    submitVote: {
      id: 'temp-id',
      voterId: playerId,
      targetPlayerId,
      createdAt: new Date().toISOString()
    }
  }
})
```

---

## Rate Limit Testing

### Test Rate Limits

```bash
# Should succeed
curl -X POST http://localhost:8911/graphql \
  -H "Content-Type: application/json" \
  -d '{"query":"mutation { submitVote(...) }"}'

# Should fail (within 2s)
curl -X POST http://localhost:8911/graphql \
  -H "Content-Type: application/json" \
  -d '{"query":"mutation { submitVote(...) }"}'
```

### Expected Response

```json
{
  "errors": [
    {
      "message": "Rate limit exceeded. Please wait 1 second(s) before trying again.",
      "extensions": {
        "code": "RATE_LIMIT_EXCEEDED",
        "retryAfterSec": 1
      }
    }
  ]
}
```

---

## Versioning

**Current Version**: 1.0.0

### Breaking Changes Policy

- Major version bump for breaking changes
- Deprecation warnings before removal
- Migration guides provided

---

## Support

For issues, questions, or feature requests:

1. Check [ARCHITECTURE.md](./ARCHITECTURE.md) for system design
2. Check [SECURITY.md](./SECURITY.md) for auth questions
3. Open GitHub issue for bugs/features

---

**Last Updated**: 2025-12-11
**GraphQL Playground**: http://localhost:8911/graphql (dev only)
**Schema Version**: 1.0.0
