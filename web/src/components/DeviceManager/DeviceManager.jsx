import React from 'react'

import WelcomeDialog from 'src/components/WelcomeDialog/WelcomeDialog'

import { useDeviceInitialization, useWelcomeConsent } from './hooks'

/**
 * DEVICE MANAGER KOMPONENS
 * =========================
 *
 * Ez a komponens kezeli a device tracking és welcome dialog megjelenítését.
 *
 * FŐ FUNKCIÓK:
 * ============
 * 1. Device ID generálás és regisztráció
 * 2. Welcome dialog megjelenítés új usereknek
 * 3. Consent kezelés (tracking engedélyezése/tiltása)
 * 4. Path blocking (bizonyos oldalak kihagyása: /game/, /in-game/, /privacy-policy)
 *
 * REFAKTORÁLÁS:
 * =============
 * A komponens refaktorálva lett kisebb részekre:
 * - useDeviceInitialization hook: Device regisztráció, welcome state, path blocking
 * - useWelcomeConsent hook: Consent handling és mentés
 */

export default function DeviceManager() {
  // ============================================
  // DEVICE INITIALIZATION HOOK
  // ============================================
  // Device regisztráció, welcome state, path blocking

  const { showWelcome, setShowWelcome, isBlockedPage } =
    useDeviceInitialization()

  // ============================================
  // WELCOME CONSENT HOOK
  // ============================================
  // Consent handling és mentés

  const { handleWelcomeClose } = useWelcomeConsent(setShowWelcome)

  // ============================================
  // RENDER
  // ============================================

  // Don't render dialog on blocked pages
  if (isBlockedPage) {
    return null
  }

  return <WelcomeDialog open={showWelcome} onClose={handleWelcomeClose} />
}
