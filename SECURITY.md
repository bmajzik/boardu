# Security Architecture

## Authentication Strategy

### Design Decision: Session-Based Token Authentication

**This application intentionally uses SESSION-BASED TOKEN AUTH, not traditional user/password authentication.**

#### Why This Approach?

This is a **party/social game** with the following characteristics:

- ✅ Players join temporary, ephemeral game sessions
- ✅ Sessions last 5-30 minutes
- ✅ No need for persistent user accounts
- ✅ No email/password registration
- ✅ Session data is cleaned up after games end

**Traditional auth (dbAuth/JWT) would be overkill** and add unnecessary complexity:
- ❌ Login/register UI not needed
- ❌ Password reset flows not needed
- ❌ User account management not needed
- ❌ Session persistence across devices not needed

---

## How Authentication Works

### 1. Player Joins Session

```graphql
mutation JoinSession {
  joinSession(sessionId: "abc123", name: "Player1") {
    player {
      id          # Unique player ID (CUID)
      name
      isHost
    }
    token         # Secret token for this player (CUID)
  }
}
```

**What happens:**
- Player receives a unique `playerId` + secret `token`
- Token stored in device local storage (Capacitor Preferences API)
- Token remains valid for the session lifetime

### 2. Player Makes Actions

All mutations require token validation:

```graphql
mutation SubmitVote {
  submitVote(
    sessionId: "abc123"
    roundId: "round1"
    playerId: "player_abc"    # Who you claim to be
    token: "cuid_xyz_secret"  # Proof you are that player
    targetPlayerId: "player_def"
  ) {
    success
  }
}
```

**Server validates:**
```typescript
// api/src/services/impostor/impostor.ts
const voter = await db.sessionPlayer.findUnique({
  where: { id: playerId }
})

if (voter.token !== token) {
  throw new GraphQLError('Unauthorized: Invalid player token')
}
```

### 3. Session Cleanup

After game ends:
- 10-second delay
- All session data deleted (players, votes, rounds)
- Tokens become invalid

---

## Security Model

### What This Protects Against ✅

1. **Vote Manipulation**
   - ❌ Cannot vote as another player (need their token)
   - ❌ Cannot submit multiple votes (server checks player ID)
   - ❌ Cannot process votes without being host (host validation)

2. **Unauthorized Actions**
   - ❌ Cannot start rounds without being host
   - ❌ Cannot modify another player's state
   - ❌ Cannot access another player's secret word

3. **Data Integrity**
   - ✅ Each action validated against player's token
   - ✅ Database constraints prevent duplicate votes
   - ✅ Round state transitions validated

### What This Does NOT Protect Against ⚠️

1. **Session URL Sharing**
   - ✅ **INTENTIONAL:** Anyone with session URL can join
   - ✅ This is a feature (easy invite for party games)
   - ✅ Mitigated: sessions are short-lived

2. **Token Theft**
   - ⚠️ If someone accesses device storage → can impersonate
   - ✅ Acceptable risk: requires physical device access
   - ✅ Mitigated: tokens expire when session ends

3. **Replay Attacks**
   - ⚠️ Captured tokens valid until session ends
   - ✅ Acceptable: session-based games, short duration
   - ✅ Mitigated: automatic cleanup after game

---

## Implementation Details

### Database Schema

```prisma
model SessionPlayer {
  id        String  @id @default(cuid())
  sessionId String
  name      String

  // Authentication token (unique CUID)
  token     String  @default(cuid())

  // ... other fields
}
```

### Token Storage (Client)

```javascript
// web/src/hooks/useSessionJoin/useSessionJoin.js
await storage.setItem('playerId', playerId)
await storage.setItem('playerId_token', token) // Separate for security
```

Uses Capacitor Preferences API:
- iOS: `UserDefaults`
- Android: `SharedPreferences`
- Web: `localStorage`

### GraphQL Schema

```graphql
type Mutation {
  # All mutations use @skipAuth directive
  # Token validation happens in service layer
  submitVote(
    sessionId: String!
    roundId: String!
    playerId: String!
    token: String!      # Required for validation
    targetPlayerId: String!
  ): Vote! @skipAuth
}
```

**Why @skipAuth?**
- We validate tokens manually in service layer
- More flexible than directive-based auth
- Better error messages (can return GraphQL errors)

---

## Future Considerations

### If Persistent Features Needed

If future requirements include:
- Player statistics across sessions
- Match history
- Leaderboards
- Friend lists

**Recommended approach:**

1. **Keep current session auth** for anonymous play
2. **Add optional account linking:**
   ```
   - OAuth (Google, Apple Sign-In)
   - Link anonymous sessions to account
   - Store session history in User model
   ```
3. **Hybrid model:**
   ```
   - Anonymous players: current token auth
   - Registered players: OAuth + session linking
   - Both can play together in same session
   ```

### Example Future Schema

```prisma
model User {
  id           String   @id @default(cuid())
  email        String   @unique
  provider     String   // "google", "apple"
  providerId   String

  // Link to session players
  sessionPlayers SessionPlayer[]
}

model SessionPlayer {
  // ... existing fields
  userId    String?  // Optional: linked to User
  user      User?    @relation(fields: [userId], references: [id])
}
```

---

## Security Checklist

### Current Implementation ✅

- [x] Token validation on all mutations
- [x] Tokens stored separately in device storage
- [x] GraphQL error codes for auth failures
- [x] Session cleanup removes all data
- [x] No sensitive data in tokens (just CUID)
- [x] CORS configured for allowed origins
- [x] HTTPS enforced in production
- [x] Rate limiting (in-memory implementation)

### Not Implemented (By Design) ⚠️

- [ ] Email/password authentication - NOT NEEDED
- [ ] User accounts - NOT NEEDED
- [ ] Role-based access control - NOT NEEDED (host flag sufficient)
- [ ] Token refresh - NOT NEEDED (sessions short-lived)

---

## Common Questions

### Q: "Why not use dbAuth?"
**A:** Adds complexity (login UI, password hashing, sessions) not needed for ephemeral party games.

### Q: "Is this secure enough?"
**A:** Yes, for the use case. Tokens prevent vote manipulation and unauthorized actions. Session URL sharing is intentional.

### Q: "What if someone steals a token?"
**A:** They can impersonate that player until session ends (~30min max). Acceptable risk for party games.

### Q: "Should we add passwords?"
**A:** No, unless requirements change to need persistent accounts. Current approach fits the use case perfectly.

### Q: "Is rate limiting implemented?"
**A:** Yes! In-memory rate limiting is implemented for critical mutations (submitVote, joinSession, startRound, processVoteResults). See ARCHITECTURE.md for details.

---

## References

- Auth implementation: `api/src/lib/auth.js`
- Token validation: `api/src/services/impostor/impostor.ts`
- Token storage: `web/src/hooks/useSessionJoin/useSessionJoin.js`
- Database schema: `api/db/schema.prisma`
- GraphQL schema: `api/src/graphql/impostor.sdl.ts`

---

**Last Updated:** 2025-12-11
**Status:** ✅ Intentional Design Decision - Do Not "Fix"
