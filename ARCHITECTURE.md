# Boardu - Architecture Documentation

> **Last Updated:** 2025-12-11
> **Version:** 1.0.0
> **Status:** Production

---

## Table of Contents

1. [System Overview](#system-overview)
2. [Tech Stack](#tech-stack)
3. [Frontend Architecture](#frontend-architecture)
4. [Backend Architecture](#backend-architecture)
5. [Database Design](#database-design)
6. [Data Flow](#data-flow)
7. [Security Architecture](#security-architecture)
8. [Real-Time Communication](#real-time-communication)
9. [Mobile Architecture](#mobile-architecture)
10. [Key Design Decisions](#key-design-decisions)

---

## System Overview

Boardu is a **multiplayer party game platform** built with RedwoodJS, featuring the "Impostor" game - a social deduction game where players try to identify an impostor among them.

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        CLIENT APPS                           │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │  Web Browser │  │   iOS App    │  │  Android App │      │
│  │   (React)    │  │ (Capacitor)  │  │ (Capacitor)  │      │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘      │
│         │                  │                  │               │
│         └──────────────────┼──────────────────┘               │
│                            │                                  │
└────────────────────────────┼──────────────────────────────────┘
                             │
                    ┌────────▼─────────┐
                    │  GraphQL API     │
                    │  (RedwoodJS)     │
                    │  - Queries       │
                    │  - Mutations     │
                    │  - Subscriptions │
                    └────────┬─────────┘
                             │
                    ┌────────▼─────────┐
                    │  PostgreSQL DB   │
                    │  (Prisma ORM)    │
                    └──────────────────┘
```

### Core Features

- **Session-based gameplay**: No user accounts required
- **Real-time updates**: GraphQL subscriptions for live game state
- **Multi-platform**: Web, iOS, and Android support
- **Internationalization**: Multi-language support (i18next)
- **Offline-first storage**: Capacitor Preferences for device data

---

## Tech Stack

### Frontend

| Technology | Version | Purpose |
|------------|---------|---------|
| RedwoodJS | 8.8.1 | Full-stack framework |
| React | 18.3.1 | UI library |
| Material-UI | 7.3.2 | Component library |
| Apollo Client | (via RW) | GraphQL client |
| i18next | 25.5.2 | Internationalization |
| Capacitor | 7.4.4 | Mobile framework |
| Vite | (via RW) | Build tool |

### Backend

| Technology | Version | Purpose |
|------------|---------|---------|
| RedwoodJS API | 8.8.1 | GraphQL server |
| GraphQL | (via RW) | API layer |
| Prisma | (via RW) | ORM |
| PostgreSQL | - | Production database |
| SQLite | - | Development database |

### Development Tools

- **Testing**: Jest, React Testing Library (94% coverage)
- **Storybook**: Component development
- **ESLint**: Code linting
- **Prettier**: Code formatting

---

## Frontend Architecture

### Directory Structure

```
web/src/
├── components/        # React components (31 total)
│   ├── ImpostorGameRoundPlayersList/
│   │   ├── hooks/     # Component-specific hooks
│   │   │   ├── index.js
│   │   │   ├── useVotingState.js
│   │   │   ├── useVotingFlow.js
│   │   │   ├── useVotingMutations.js
│   │   │   └── useScrollOverlay.js
│   │   ├── PlayerVoteCard.jsx
│   │   ├── VotingControls.jsx
│   │   ├── VotingDialogs.jsx
│   │   └── ImpostorGameRoundPlayersList.jsx
│   ├── [30 other components...]
│   └── DeviceManager/
├── pages/             # Route pages (6 pages)
│   ├── HomePage/
│   ├── GamePage/
│   ├── InGamePage/
│   ├── PrivacyPolicyPage/
│   ├── NotFoundPage/
│   └── FatalErrorPage/
├── hooks/             # Global custom hooks (10 hooks)
├── ui/                # Reusable UI components
├── utils/             # Utility functions
├── theme/             # Material-UI theme configuration
├── i18n/              # Internationalization setup
└── graphql/           # GraphQL queries/mutations/subscriptions
```

### Component Architecture

#### Hook-Based Pattern

**Philosophy**: Separate logic from presentation for better testability.

```javascript
// ✅ GOOD: Logic in hooks, UI in components

// Hook (testable independently)
export const useVotingState = (roundId, playerId) => {
  const [selectedPlayerId, setSelectedPlayerId] = useState(null)
  const [hasSubmittedVote, setHasSubmittedVote] = useState(false)
  // ... 15+ state variables

  // Auto-reset on round change
  useEffect(() => {
    if (roundId) {
      // Reset all states
    }
  }, [roundId])

  return {
    selectedPlayerId,
    setSelectedPlayerId,
    hasSubmittedVote,
    // ...
  }
}

// Component (simple UI)
export default function ImpostorGameRoundPlayersList() {
  const votingState = useVotingState(currentRoundId, playerId)

  return (
    <Box>
      <PlayerVoteCard
        selected={votingState.selectedPlayerId}
        onSelect={votingState.setSelectedPlayerId}
      />
    </Box>
  )
}
```

#### Hook-Based Components (5 total)

1. **ImpostorGameRoundPlayersList** (4 hooks)
   - `useVotingState`: State management
   - `useVotingFlow`: Voting workflow
   - `useVotingMutations`: GraphQL mutations
   - `useScrollOverlay`: Scroll UI logic

2. **ImpostorGameInGame** (1 hook)
   - `useGameStatus`: Game status queries

3. **DeviceManager** (2 hooks)
   - `useDeviceInitialization`: Device setup
   - `useWelcomeConsent`: Welcome flow

4. **JoinGameDialog** (1 hook)
   - `useGameJoin`: Join session logic

5. **ImpostorGame** (2 hooks)
   - `useGameRoundFlow`: Round lifecycle
   - `useWordAssignment`: Word assignment

#### Co-location Pattern

**Principle**: Keep related files together (~97% co-location).

```
Component/
├── Component.jsx          # Main component
├── Component.test.jsx     # Tests
├── Component.stories.jsx  # Storybook stories
├── hooks/                 # Component-specific hooks
│   ├── index.js           # Barrel export
│   ├── useHook.js
│   └── useHook.test.js
└── README.md              # (optional) Component docs
```

### State Management

**Strategy**: No global state library (Redux, MobX). Instead:

1. **React Context**: Theme mode only
2. **Apollo Cache**: GraphQL data
3. **Custom Hooks**: Local component state
4. **Capacitor Preferences**: Persistent device data

```javascript
// Theme Context (only global state)
const ThemeModeContext = createContext()

// Apollo Cache (GraphQL data)
const { data } = useQuery(SESSION_BY_ID, { variables: { sessionId } })

// Custom Hooks (component state)
const { selectedPlayerId } = useVotingState(roundId, playerId)

// Capacitor (persistent data)
await storage.setItem('playerId', playerId)
```

### Routing

**RedwoodJS Router** (4 routes):

```javascript
<Router>
  <Route path="/" page={HomePage} name="home" />
  <Route path="/game/{id}" page={GamePage} name="game" />
  <Route path="/in-game/{id}" page={InGamePage} name="inGame" />
  <Route path="/privacy-policy" page={PrivacyPolicyPage} name="privacyPolicy" />
  <Route notfound page={NotFoundPage} />
</Router>
```

**Route Flow**:
```
HomePage (/)
  → Create/Join Session
    → GamePage (/game/{sessionId}) - Lobby
      → InGamePage (/in-game/{sessionId}) - Active Game
```

### Theme System

**Material-UI Theme** with dynamic light/dark mode:

```javascript
// Theme creation
const theme = createAppTheme(mode) // 'light' | 'dark'

// Theme switching
const { mode, setMode, toggleMode } = useThemeMode()

// Persistence
await storage.setItem('themeMode', mode)

// System preference detection
const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
```

### Internationalization (i18n)

**i18next** with browser language detection:

```javascript
// Supported languages
const SUPPORTED_LANGUAGES = ['en', 'hu']

// Auto-detection
i18next.use(LanguageDetector)

// Usage
const { t } = useTranslation()
<Button>{t('common.submit')}</Button>
```

**Translation files**:
```
web/src/i18n/
├── en/
│   ├── common.json
│   ├── game.json
│   └── settings.json
└── hu/
    ├── common.json
    ├── game.json
    └── settings.json
```

---

## Backend Architecture

### Directory Structure

```
api/src/
├── services/
│   ├── impostor/          # Main game logic (7 files)
│   │   ├── impostor.ts           # Main exports
│   │   ├── impostor.session.ts   # Session management
│   │   ├── impostor.voting.ts    # Voting logic (801 lines)
│   │   ├── impostor.queries.ts   # GraphQL queries
│   │   ├── impostor.subscriptions.ts # Real-time
│   │   ├── impostor.cleanup.ts   # Session cleanup
│   │   ├── impostor.helpers.ts   # Utilities
│   │   └── impostor.test.ts      # Tests
│   └── device/            # Device tracking
│       └── device.ts
├── graphql/
│   └── impostor.sdl.ts    # GraphQL schema
├── lib/
│   ├── auth.js            # Authentication utilities
│   ├── rateLimit.js       # Rate limiting (167 lines)
│   ├── db.js              # Prisma client
│   ├── logger.js          # Logging
│   └── realtime.js        # PubSub setup
└── db/
    └── schema.prisma      # Database schema
```

### Service Layer Architecture

#### Impostor Service Modularization

**Reasoning**: Original service was 2000+ lines. Split into 7 modules for maintainability.

```
impostor/
├── impostor.ts              # Main exports (barrel)
├── impostor.session.ts      # 4 mutations
│   ├── startSession()
│   ├── joinSession()       (rate limited)
│   ├── startRound()        (host only)
│   └── leaveSession()
├── impostor.voting.ts       # 3 mutations (801 lines)
│   ├── submitVote()        (rate limited)
│   ├── processVoteResults() (idempotent)
│   └── acknowledgeVoteResult()
├── impostor.queries.ts      # 5 queries
│   ├── sessionById()
│   ├── sessionPlayers()
│   ├── wordPairs()
│   ├── myAssignment()
│   └── getVotingStatus()
├── impostor.subscriptions.ts # 1 subscription
│   └── votingStatusChanged()
├── impostor.cleanup.ts      # Session cleanup jobs
│   └── scheduleSessionCleanup()
├── impostor.helpers.ts      # Shared utilities
└── impostor.test.ts         # Service tests
```

### GraphQL Schema

See [API.md](./API.md) for detailed API reference.

**Schema structure**:
```graphql
# Core Types
type GameSession { ... }
type SessionPlayer { ... }
type Round { ... }
type Vote { ... }

# Result Types
type JoinResult { player, token }
type VoteResult { success, eliminated, gameOver, ... }
type VotingStatus { hasVoted, currentVotes, ... }

# Operations
type Query { ... }        # 5 queries
type Mutation { ... }     # 7 mutations
type Subscription { ... } # 1 subscription
```

### Authentication

**Strategy**: Session-based token authentication (NO user accounts).

See [SECURITY.md](./SECURITY.md) for detailed security architecture.

```typescript
// Token validation pattern (every mutation)
const player = await db.sessionPlayer.findUnique({
  where: { id: playerId }
})

if (player.token !== token) {
  throw new GraphQLError('Unauthorized: Invalid player token')
}
```

**Token lifecycle**:
1. Join session → receive `token` (CUID)
2. Store in device storage
3. Send with every mutation
4. Validate on server
5. Expires when session ends

### Rate Limiting

**Custom in-memory implementation** (no Redis dependency).

```javascript
// api/src/lib/rateLimit.js
export function checkRateLimit(key, maxRequests, windowMs) {
  // In-memory Map storage
  // Automatic cleanup (every 1000 requests)
  // GraphQL error on limit exceeded
}
```

**Protected operations**:

| Operation | Limit | Purpose |
|-----------|-------|---------|
| `submitVote` | 1 req / 2s per player | Prevent vote spamming |
| `joinSession` | 3 req / 10s per name | Prevent join spam |
| `startRound` | 3 req / 10s per session | Prevent host spam |
| `processVotes` | 5 req / 5s per session | Prevent process spam |

---

## Database Design

### Schema Overview

```
┌─────────────┐
│ GameSession │───┐
└─────────────┘   │
       │          │
       ├──────────┼───┐
       │          │   │
┌──────▼──────┐  │   │
│   Round     │  │   │
└──────┬──────┘  │   │
       │         │   │
       ├─────────┼───┼──────┐
       │         │   │      │
┌──────▼──────┐  │   │      │
│    Vote     │  │   │      │
└─────────────┘  │   │      │
                 │   │      │
┌────────────────▼───▼──────▼┐
│     SessionPlayer          │
└────────────────────────────┘

┌─────────────┐
│  WordPair   │───┐
└─────────────┘   │
                  │
         ┌────────▼────────────────┐
         │ WordPairTranslation     │
         └─────────────────────────┘

┌─────────────┐
│   Device    │ (standalone)
└─────────────┘
```

### Core Models

#### 1. GameSession
**Purpose**: Represents a game session (lobby → rounds → finished).

```prisma
model GameSession {
  id                String   @id @default(cuid())
  gameKey           String   # "impostor"
  sessionId         String   @unique # User-facing ID
  status            String   @default("LOBBY") # State machine
  currentRoundIndex Int      @default(0)
  winner            String?  # "CREW" | "IMPOSTOR"
  finishedAt        DateTime?

  players           SessionPlayer[]
  rounds            Round[]
}
```

**Status state machine**:
```
LOBBY → IN_ROUND → FINISHED
   └──────────────→ CANCELLED
```

#### 2. SessionPlayer
**Purpose**: Player in a session with authentication token.

```prisma
model SessionPlayer {
  id               String   @id @default(cuid())
  sessionId        String
  name             String
  isHost           Boolean  @default(false)
  token            String   @default(cuid()) # Authentication
  playerStatus     String   @default("LOBBY")
  isEliminated     Boolean  @default(false)
  eliminatedAt     DateTime?
  eliminationReason String? # "VOTED_OUT" | "LEFT"

  session          GameSession @relation(...)
  assignments      RoundAssignment[]
  votesCast        Vote[] @relation("VotesCast")
  votesRecv        Vote[] @relation("VotesRecv")
}
```

**PlayerStatus state machine**:
```
LOBBY → IN_ROUND → VOTING → IN_ROUND → ...
```

#### 3. Round
**Purpose**: A single round of gameplay.

```prisma
model Round {
  id               String   @id @default(cuid())
  sessionId        String
  index            Int
  status           String   @default("ASSIGNING")
  wordPairId       String
  impostorPlayerId String?
  isTie            Boolean  @default(false)
  resultProcessed  Boolean  @default(false)
  startedAt        DateTime @default(now())
  endedAt          DateTime?

  session          GameSession @relation(...)
  wordPair         WordPair @relation(...)
  impostor         SessionPlayer? @relation(...)
  assignments      RoundAssignment[]
  votes            Vote[]
}
```

**Status state machine**:
```
ASSIGNING → ACTIVE → VOTING → ENDED
```

#### 4. RoundAssignment
**Purpose**: Which word each player received.

```prisma
model RoundAssignment {
  id         String  @id @default(cuid())
  roundId    String
  playerId   String
  word       String
  isImpostor Boolean @default(false)

  round      Round @relation(...)
  player     SessionPlayer @relation(...)

  @@unique([roundId, playerId]) # One assignment per player per round
}
```

#### 5. Vote
**Purpose**: Player votes during voting phase.

```prisma
model Vote {
  id             String   @id @default(cuid())
  roundId        String
  voterId        String
  targetPlayerId String
  createdAt      DateTime @default(now())

  round          Round @relation(...)
  voter          SessionPlayer @relation("VotesCast", ...)
  target         SessionPlayer @relation("VotesRecv", ...)

  @@unique([roundId, voterId]) # One vote per player per round
}
```

#### 6. WordPair + WordPairTranslation
**Purpose**: Internationalized word pairs for gameplay.

```prisma
model WordPair {
  id           String  @id @default(cuid())
  key          String? @unique # For seeding
  category     String?
  difficulty   Int?
  isActive     Boolean @default(true)

  translations WordPairTranslation[]
  rounds       Round[]
}

model WordPairTranslation {
  id         String @id @default(cuid())
  wordPairId String
  locale     String # "en", "hu", etc.
  first      String
  second     String

  wordPair   WordPair @relation(...)

  @@unique([wordPairId, locale])
}
```

**Example data**:
```json
{
  "wordPair": {
    "key": "fruits_1",
    "category": "food",
    "translations": [
      { "locale": "en", "first": "Apple", "second": "Orange" },
      { "locale": "hu", "first": "Alma", "second": "Narancs" }
    ]
  }
}
```

#### 7. Device
**Purpose**: Track device installations and consent.

```prisma
model Device {
  id             String    @id @default(cuid())
  deviceId       String    @unique
  deviceInfo     String?   # JSON
  hasSeenWelcome Boolean   @default(false)
  consentGivenAt DateTime?
  firstSeenAt    DateTime  @default(now())
  lastSeenAt     DateTime  @updatedAt
}
```

### Database Indexes

**Performance optimizations**:

```prisma
# GameSession
@@index([status])

# SessionPlayer
@@index([sessionId])
@@unique([sessionId, name]) # Prevent duplicate names

# Round
@@index([sessionId])
@@index([status])
@@unique([sessionId, index]) # One round per index per session

# RoundAssignment
@@index([playerId])
@@unique([roundId, playerId])

# Vote
@@index([roundId])
@@index([targetPlayerId])
@@unique([roundId, voterId])

# WordPair
@@index([category])
@@index([isActive])

# WordPairTranslation
@@index([locale])
@@unique([wordPairId, locale])

# Device
@@index([deviceId])
```

---

## Data Flow

### Session Lifecycle

```
┌──────────────────────────────────────────────────────────────┐
│ SESSION LIFECYCLE                                            │
└──────────────────────────────────────────────────────────────┘

1. START SESSION
   ┌─────────────┐
   │ startSession│ mutation
   └──────┬──────┘
          │
          ▼
   ┌─────────────────┐
   │ GameSession     │ status: "LOBBY"
   │ players: []     │
   │ rounds: []      │
   └─────────────────┘

2. PLAYERS JOIN
   ┌─────────────┐
   │ joinSession │ mutation (rate limited)
   └──────┬──────┘
          │
          ▼
   ┌─────────────────┐
   │ SessionPlayer   │ token: "cuid_xyz"
   │ isHost: true    │ (first player)
   └─────────────────┘
          │
          ▼
   Client stores: { playerId, token } in Capacitor Preferences

3. START ROUND (Host only)
   ┌─────────────┐
   │ startRound  │ mutation (requires host token)
   └──────┬──────┘
          │
          ├──> Select random impostor
          ├──> Fetch WordPair (by locale)
          ├──> Create Round (status: "ASSIGNING")
          │
          ▼
   ┌─────────────────────────┐
   │ RoundAssignment (crew)  │ word: "Apple"
   │ RoundAssignment (crew)  │ word: "Apple"
   │ RoundAssignment (imp)   │ word: "Orange"
   └─────────────────────────┘
          │
          ▼
   Round status: "ASSIGNING" → "ACTIVE"
   GameSession status: "LOBBY" → "IN_ROUND"

4. PLAYERS VIEW WORDS
   ┌─────────────────┐
   │ myAssignment    │ query (requires token)
   └─────────────────┘
          │
          ▼
   Returns: { word: "Apple", roundId }

   Players discuss and try to find impostor

5. VOTING PHASE
   ┌─────────────┐
   │ submitVote  │ mutation (rate limited: 1/2s)
   └──────┬──────┘
          │
          ▼
   ┌─────────────┐
   │ Vote        │ voter → target
   └─────────────┘
          │
          ├──> If all players voted: auto-process
          │
          ▼
   ┌──────────────────┐
   │ processVoteResults│ (idempotent)
   └────────┬──────────┘
            │
            ├──> Count votes
            ├──> Detect tie
            │
            ├── TIE? ──> Round.isTie = true
            │            No elimination
            │            Re-vote
            │
            └── WINNER? ──> Eliminate player
                            Check game over
                            │
                            ├── Impostor eliminated? → CREW wins
                            ├── Crew <= 1? → IMPOSTOR wins
                            └── Continue? → Next round

6. ACKNOWLEDGE RESULTS
   ┌────────────────────────┐
   │ acknowledgeVoteResult  │ mutation
   └────────┬───────────────┘
            │
            ├──> PlayerStatus: VOTING → IN_ROUND
            │
            └──> If all acknowledged:
                 Clear votes for next round

7. GAME END
   ┌─────────────────┐
   │ GameSession     │ status: "FINISHED"
   │ winner: "CREW"  │ finishedAt: now()
   └─────────────────┘
          │
          ▼
   Schedule cleanup (60 seconds)
          │
          ▼
   Delete: Votes, RoundAssignments, Rounds, Players, Session
```

### Voting Flow (Detailed)

```
┌──────────────────────────────────────────────────────────────┐
│ VOTING FLOW (Most Complex Part)                              │
└──────────────────────────────────────────────────────────────┘

SCENARIO A: NORMAL VOTING (No Tie)
───────────────────────────────────

1. Round.status = "VOTING"
2. Players submit votes:

   Player1 → votes → Player3
   Player2 → votes → Player3
   Player3 → votes → Player1
   Player4 → votes → Player3

3. Auto-process triggers (all voted)

   Vote counts:
   - Player3: 3 votes ← WINNER
   - Player1: 1 vote

4. Process results:
   - Player3.isEliminated = true
   - Player3.eliminationReason = "VOTED_OUT"
   - Check game over:
     - Is Player3 impostor? → CREW WINS
     - Crew count <= 1? → IMPOSTOR WINS
     - Else → Continue

5. Publish result via subscription:
   {
     eliminatedPlayerId: "player3",
     wasImpostor: false,
     gameOver: false,
     voteCounts: [...]
   }

6. Players acknowledge:
   acknowledgeVoteResult() x 3 (remaining players)

7. When all acknowledged:
   - Clear votes
   - PlayerStatus: VOTING → IN_ROUND
   - Ready for next round


SCENARIO B: TIE VOTING
───────────────────────

1. Players submit votes:

   Player1 → Player3
   Player2 → Player3
   Player3 → Player1
   Player4 → Player1

2. Auto-process triggers

   Vote counts:
   - Player3: 2 votes ← TIE
   - Player1: 2 votes ← TIE

3. Process results:
   - Round.isTie = true
   - No elimination
   - Round.status stays "VOTING"

4. Publish result:
   {
     isTie: true,
     voteCounts: [...]
   }

5. Players acknowledge

6. When all acknowledged:
   - Clear votes
   - Ready for RE-VOTE (same round)


SCENARIO C: AUTO-PROCESS
─────────────────────────

submitVote() includes auto-process logic:

```typescript
// After creating/updating vote
const votingStatus = await getVotingStatus({ sessionId, roundId })

if (votingStatus.votingComplete) {
  // All players voted
  logger.info('All players voted, auto-processing...')

  await processVoteResults({
    sessionId,
    roundId,
    playerId, // Current voter
    token
  })
}
```

This ensures instant processing when last vote is cast.
```

### Real-Time Updates Flow

```
┌──────────────────────────────────────────────────────────────┐
│ REAL-TIME UPDATES (GraphQL Subscriptions)                    │
└──────────────────────────────────────────────────────────────┘

Client Side:
───────────
subscription VotingStatusChanged($sessionId: String!, $roundId: String!) {
  votingStatusChanged(sessionId: $sessionId, roundId: $roundId) {
    hasVoted
    currentVotes { playerId, votes }
    votingComplete
    roundEnded
    voteResult {
      eliminatedPlayerId
      wasImpostor
      gameOver
      winner
    }
  }
}

Server Side:
───────────
// In submitVote(), processVoteResults(), acknowledgeVoteResult()
await pubSub.publish('votingStatusChanged', {
  sessionId,
  roundId,
  votingStatus: {
    // Current voting status
  }
})

Flow:
─────
1. Player submits vote (mutation)
2. Server updates database
3. Server publishes to PubSub
4. All subscribed clients receive update
5. UI updates in real-time

Example Timeline:
────────────────
T+0s  Player1 votes → PubSub → All clients see "1/4 voted"
T+2s  Player2 votes → PubSub → All clients see "2/4 voted"
T+4s  Player3 votes → PubSub → All clients see "3/4 voted"
T+5s  Player4 votes → PubSub → Auto-process → Result published
                              → All clients see elimination
```

---

## Security Architecture

See [SECURITY.md](./SECURITY.md) for comprehensive security documentation.

### Key Security Features

1. **Token-Based Authentication**
   - Each player receives unique token (CUID)
   - Token required for all mutations
   - Tokens stored in Capacitor Preferences
   - Automatic cleanup when session ends

2. **Rate Limiting**
   - In-memory implementation (no Redis)
   - Per-operation limits (see Backend Architecture)
   - Automatic cleanup to prevent memory leaks
   - GraphQL error responses with retry info

3. **Input Validation**
   - Name length: 1-20 characters
   - Name normalization (trim, single spaces)
   - Session ID validation
   - Round state validation

4. **Authorization**
   - Host-only operations (startRound)
   - Player token validation
   - Session isolation

5. **Session Cleanup**
   - Auto-cleanup after game ends (60s delay)
   - Deletes all session data (GDPR compliance)
   - Prevents data accumulation

---

## Real-Time Communication

### PubSub Architecture

```
┌──────────────────────────────────────────────────────────────┐
│ PUBSUB PATTERN                                                │
└──────────────────────────────────────────────────────────────┘

RedwoodJS Realtime (using @redwoodjs/realtime)
│
├─ In-Memory PubSub (development)
│  └─ Single server instance
│
└─ Redis PubSub (production - optional)
   └─ Multi-server support
```

### Subscription Implementation

```typescript
// api/src/lib/realtime.js
import { createPubSub } from '@redwoodjs/realtime'

export const pubSub = createPubSub()

// Usage in services
import { pubSub } from 'src/lib/realtime'

// Publish
await pubSub.publish('votingStatusChanged', {
  sessionId,
  roundId,
  votingStatus: { ... }
})

// Subscribe (in SDL)
type Subscription {
  votingStatusChanged(sessionId: String!, roundId: String!): VotingStatus!
    @skipAuth
}
```

### Subscription Filtering

```typescript
// Server filters subscription by sessionId + roundId
// Only clients subscribed to this specific round receive updates

// Client subscribes
useSubscription(VOTING_STATUS_CHANGED, {
  variables: { sessionId, roundId }
})

// Server publishes
pubSub.publish('votingStatusChanged', {
  sessionId: 'abc123',
  roundId: 'round456',
  votingStatus: { ... }
})

// Only clients with matching variables receive this update
```

---

## Mobile Architecture

### Capacitor Integration

**Platform**: iOS + Android via Capacitor 7.4.4

```
┌──────────────────────────────────────────────────────────────┐
│ MOBILE ARCHITECTURE                                           │
└──────────────────────────────────────────────────────────────┘

┌─────────────────┐
│   React Web     │ (Same codebase for all platforms)
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│   Capacitor     │ (Bridge layer)
└────────┬────────┘
         │
    ┌────┴────┐
    │         │
    ▼         ▼
┌───────┐ ┌───────┐
│  iOS  │ │Android│
└───────┘ └───────┘
```

### Capacitor Plugins Used

1. **@capacitor/preferences** (Storage)
   ```typescript
   import * as storage from 'src/utils/storage'

   // Save data
   await storage.setItem('playerId', playerId)

   // Load data
   const playerId = await storage.getItem('playerId')

   // Platform mapping:
   // - iOS: UserDefaults
   // - Android: SharedPreferences
   // - Web: localStorage
   ```

2. **@capacitor/core** (Platform detection)
   ```typescript
   import { Capacitor } from '@capacitor/core'

   const isNativePlatform = Capacitor.isNativePlatform()
   const platform = Capacitor.getPlatform() // 'ios' | 'android' | 'web'
   ```

### Mobile-Specific Features

1. **Device ID Generation**
   ```typescript
   // web/src/utils/deviceId/deviceId.js
   import { v4 as uuidv4 } from 'uuid'

   export async function getOrCreateDeviceId() {
     let deviceId = await storage.getItem('deviceId')
     if (!deviceId) {
       deviceId = uuidv4()
       await storage.setItem('deviceId', deviceId)
     }
     return deviceId
   }
   ```

2. **Welcome Dialog**
   - First-time user experience
   - Privacy policy consent
   - Tracked per device

3. **Download App Message**
   - Shows on web browsers
   - Prompts to install native app
   - Hidden on native platforms

### Build Process

```bash
# Web build
yarn rw build web

# Copy to mobile platforms
npx cap sync

# iOS build
npx cap open ios
# Build in Xcode

# Android build
npx cap open android
# Build in Android Studio
```

---

## Key Design Decisions

### 1. Why No User Accounts?

**Decision**: Session-based token authentication instead of traditional user/password.

**Reasoning**:
- Party games are ephemeral (5-30 minutes)
- No need for persistent user profiles
- Reduces onboarding friction
- Simplifies architecture
- GDPR-friendly (automatic cleanup)

**Trade-offs**:
- ✅ Simple, fast onboarding
- ✅ No password management
- ✅ No email verification
- ❌ No cross-device sessions
- ❌ No persistent stats/history

**Future**: Can add optional account linking for leaderboards while keeping anonymous play.

---

### 2. Why Hook-Based Architecture?

**Decision**: Extract logic into custom hooks, keep components presentational.

**Reasoning**:
- **Testability**: Hooks testable independently
- **Reusability**: Logic can be shared
- **Separation of Concerns**: Clear logic/UI boundary
- **Maintainability**: Easier to reason about

**Example**:
```javascript
// 94% test coverage achieved through:
// 1. Hook unit tests (4000+ lines)
// 2. Component integration tests
// 3. Snapshot tests
```

---

### 3. Why In-Memory Rate Limiting?

**Decision**: Custom in-memory rate limiting instead of Redis.

**Reasoning**:
- **Simplicity**: No Redis dependency
- **Cost**: Free tier hosting support
- **Performance**: Fast in-memory lookups
- **Sufficient**: Single-server deployment

**Trade-offs**:
- ✅ Zero dependencies
- ✅ Fast performance
- ✅ Easy to test/debug
- ❌ Not distributed (single server only)
- ⚠️ Lost on restart (acceptable for short sessions)

**Future**: Can migrate to Redis if multi-server deployment needed.

---

### 4. Why GraphQL Subscriptions?

**Decision**: Real-time updates via GraphQL subscriptions instead of polling.

**Reasoning**:
- **Real-time**: Instant updates for voting
- **Efficient**: No polling overhead
- **Consistent**: Same API style as queries/mutations
- **RedwoodJS Native**: Built-in support

**Trade-offs**:
- ✅ Better UX (instant updates)
- ✅ Lower server load (vs polling)
- ✅ Consistent API
- ⚠️ WebSocket connection required

---

### 5. Why Modular Service Architecture?

**Decision**: Split impostor service into 7 modules instead of monolithic file.

**Reasoning**:
- **Maintainability**: 801-line voting module easier to understand
- **Testing**: Each module tested independently
- **Organization**: Clear separation of concerns
- **Collaboration**: Easier for multiple developers

**Structure**:
```
impostor.ts         # Barrel exports
impostor.session.ts # Session management
impostor.voting.ts  # Voting logic (largest)
impostor.queries.ts # GraphQL queries
impostor.subscriptions.ts # Real-time
impostor.cleanup.ts # Cleanup jobs
impostor.helpers.ts # Utilities
```

---

### 6. Why i18n from Day 1?

**Decision**: Internationalization built-in from start.

**Reasoning**:
- **Future-proof**: Hard to add later
- **Database design**: WordPairTranslation model
- **User preference**: Locale-based word pairs
- **Best practice**: Easier to add languages

**Implementation**:
- Frontend: i18next
- Backend: Locale parameter in queries
- Database: Separate translation table

---

### 7. Why Capacitor over React Native?

**Decision**: Capacitor for mobile instead of React Native.

**Reasoning**:
- **Code reuse**: 100% web code shared
- **Web-first**: Easy to test in browser
- **Tooling**: Use Vite, not Metro
- **Simplicity**: No native code needed (yet)

**Trade-offs**:
- ✅ Single codebase (web + mobile)
- ✅ Web development workflow
- ✅ Faster iteration
- ❌ WebView performance (vs native)
- ⚠️ Limited native features

---

### 8. Why PostgreSQL + SQLite?

**Decision**: PostgreSQL for production, SQLite for development.

**Reasoning**:
- **Development**: SQLite = zero setup
- **Production**: PostgreSQL = robust, scalable
- **Prisma**: Supports both seamlessly
- **Cost**: Free hosting options (Vercel + Supabase)

**Configuration**:
```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}
```

```bash
# Development
DATABASE_URL="file:./dev.db"

# Production
DATABASE_URL="postgresql://user:pass@host/db"
```

---

## Performance Considerations

### Current Optimizations

1. **Database Indexes**: All query patterns indexed
2. **GraphQL**: Field-level querying (no over-fetching)
3. **Subscriptions**: Filtered by session/round (no broadcast spam)
4. **Rate Limiting**: Prevents abuse
5. **Auto-cleanup**: Prevents data accumulation

### Future Optimizations

1. **Code Splitting**: React.lazy() for routes
2. **Bundle Optimization**: Tree-shaking, compression
3. **CDN**: Static asset delivery
4. **Caching**: Redis for frequently accessed data
5. **Database**: Connection pooling, read replicas

---

## Testing Strategy

### Coverage: 94%

```
Statements: 93.6%
Branches:   95.8%
Functions:  94.2%
Lines:      93.2%
```

### Test Types

1. **Unit Tests**: Hooks, utilities (4000+ lines)
2. **Integration Tests**: Components with mocked GraphQL
3. **Snapshot Tests**: UI consistency
4. **Service Tests**: Backend logic

### Test Organization

```
Component/
├── Component.jsx
└── Component.test.jsx

hooks/
├── useHook.js
└── useHook.test.js
```

**Co-location**: ~95% of tests next to implementation.

---

## Deployment

### Development

```bash
yarn install
yarn rw dev
# Frontend: http://localhost:8910
# Backend: http://localhost:8911/graphql
```

### Production

**Recommended**: Vercel (frontend + API) + Supabase (database)

```bash
# Build
yarn rw build

# Deploy
vercel deploy
```

**Environment Variables**:
```env
DATABASE_URL=postgresql://...
REDWOOD_API_URL=https://api.example.com
```

---

## Monitoring & Observability

### Logging

```typescript
import { logger } from 'src/lib/logger'

logger.info({ sessionId }, 'Session created')
logger.error({ error }, 'Vote submission failed')
```

### Error Tracking

- FatalErrorBoundary for unhandled errors
- GraphQL error codes for client handling
- Server-side logging for debugging

### Recommended Additions

1. **Sentry**: Error tracking
2. **LogRocket**: Session replay
3. **DataDog**: APM monitoring
4. **Prisma Insights**: Database performance

---

## Future Architecture Considerations

### Scalability

**Current**: Single-server architecture (sufficient for MVP)

**Future** (if needed):
1. **Redis PubSub**: Distributed subscriptions
2. **Load Balancer**: Multiple API servers
3. **CDN**: Static asset distribution
4. **Database Replicas**: Read scaling

### Feature Additions

1. **User Accounts** (optional)
   - OAuth (Google, Apple)
   - Link sessions to accounts
   - Cross-device play

2. **Game History**
   - Session replay
   - Statistics tracking
   - Leaderboards

3. **Custom Games**
   - User-created word pairs
   - Custom rules
   - Private sessions

---

## Glossary

| Term | Definition |
|------|------------|
| **Session** | A game instance (lobby → rounds → finished) |
| **Player** | Participant in a session (has token) |
| **Host** | First player to join (can start rounds) |
| **Round** | Single gameplay iteration (word assignment → discussion → voting) |
| **Impostor** | Randomly selected player with different word |
| **Crew** | Non-impostor players (same word) |
| **Vote** | Player's selection during voting phase |
| **Token** | CUID used for authentication |
| **WordPair** | Two words (one for crew, one for impostor) |
| **Locale** | Language code (en, hu, etc.) |

---

## References

- [SECURITY.md](./SECURITY.md) - Security architecture
- [API.md](./API.md) - GraphQL API reference
- [README.md](./README.md) - Quick start guide
- [RedwoodJS Docs](https://redwoodjs.com/docs)
- [Prisma Docs](https://www.prisma.io/docs)
- [Capacitor Docs](https://capacitorjs.com/docs)

---

**Last Updated**: 2025-12-11
**Maintainers**: Boardu Team
**Version**: 1.0.0
