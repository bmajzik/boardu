/**
 * ============================================================================
 * AUTHENTICATION STRATEGY - SESSION-BASED TOKEN AUTH
 * ============================================================================
 *
 * IMPORTANT: This application uses SESSION-BASED TOKEN AUTHENTICATION,
 * NOT traditional user/password authentication.
 *
 * DESIGN DECISION (Intentional):
 * ------------------------------
 * This is a party/social game where:
 * - Players join temporary game sessions
 * - No persistent user accounts needed
 * - No email/password registration
 * - Sessions are ephemeral (cleaned up after game ends)
 *
 * HOW IT WORKS:
 * ------------
 * 1. Player joins session → receives playerId + unique token (CUID)
 * 2. Token stored in device local storage (Capacitor Preferences)
 * 3. All mutations require: playerId + token validation
 * 4. Token validation happens in service layer (impostor.ts)
 * 5. After game ends → session cleanup removes all data
 *
 * SECURITY MODEL:
 * --------------
 * - Each SessionPlayer has a unique token (SessionPlayer.token in DB)
 * - Mutations validate: db.sessionPlayer.token === provided token
 * - Prevents: vote manipulation, unauthorized player actions
 * - Does NOT prevent: session URL sharing (intentional for party games)
 *
 * WHY NOT dbAuth/JWT?
 * ------------------
 * ❌ Overkill for ephemeral game sessions
 * ❌ Adds complexity (login/register UI, password reset, etc.)
 * ❌ Not needed - players don't need persistent accounts
 * ✅ Current approach: simple, secure enough, fits use case
 *
 * FUTURE CONSIDERATIONS:
 * ---------------------
 * If persistent features needed (e.g., player stats, match history):
 * - Consider adding optional account linking
 * - Keep current session auth for anonymous play
 * - Add OAuth (Google/Apple) for optional persistent accounts
 *
 * DO NOT "FIX" THIS:
 * -----------------
 * This is NOT a bug or incomplete implementation.
 * This is an intentional architectural decision.
 * See: api/src/services/impostor/impostor.ts for token validation examples
 *
 * ============================================================================
 */

/**
 * Placeholder for RedwoodJS auth directive compatibility
 * Always returns true because we use token-based session auth
 * in the service layer, not directive-based auth
 */
export const isAuthenticated = () => {
  return true
}

/**
 * Not used - we don't have role-based access control
 * All authorization is session-token based
 */
export const hasRole = ({ roles }) => {
  return roles !== undefined
}

/**
 * Required by RedwoodJS @requireAuth directive
 * Not used - we use @skipAuth + manual token validation
 */
export const requireAuth = () => {
  return isAuthenticated()
}

/**
 * Not used - we don't have persistent user accounts
 * Players are identified by playerId + token per session
 */
export const getCurrentUser = async () => {
  return null // No user concept, only session players
}
