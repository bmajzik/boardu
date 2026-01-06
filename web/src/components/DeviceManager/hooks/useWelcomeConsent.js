import { useMutation } from '@redwoodjs/web'

import { MARK_WELCOME_AS_SEEN_WITH_CONSENT_MUTATION } from 'src/graphql/mutations'
import { getDeviceId } from 'src/utils/deviceId/deviceId'

/**
 * WELCOME CONSENT HOOK
 * ====================
 *
 * Ez a hook kezeli a welcome dialog bezárását és a consent mentését:
 * - Consent állapot mentése a backend-en
 * - Welcome dialog bezárása
 * - Error handling
 *
 * @param {Function} setShowWelcome - Callback a welcome dialog bezárásához
 * @returns {object} { handleWelcomeClose }
 */

export function useWelcomeConsent(setShowWelcome) {
  // ============================================
  // CONSENT MUTATION
  // ============================================

  const [markWelcomeAsSeenWithConsent] = useMutation(
    MARK_WELCOME_AS_SEEN_WITH_CONSENT_MUTATION
  )

  // ============================================
  // WELCOME CLOSE HANDLER
  // ============================================

  /**
   * Welcome dialog bezárása és consent mentése
   *
   * @param {boolean} consentGiven - User beleegyezett-e a tracking-be
   */
  const handleWelcomeClose = async (consentGiven) => {
    try {
      const deviceId = await getDeviceId()
      await markWelcomeAsSeenWithConsent({
        variables: {
          deviceId,
          consentGiven: consentGiven === true,
        },
      })
      setShowWelcome(false)
    } catch (error) {
      console.error('Failed to mark welcome as seen:', error)
      setShowWelcome(false)
    }
  }

  // ============================================
  // RETURN
  // ============================================

  return {
    handleWelcomeClose,
  }
}
