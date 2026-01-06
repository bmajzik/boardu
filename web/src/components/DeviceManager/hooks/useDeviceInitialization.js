import { useState, useEffect } from 'react'

import { useMutation } from '@redwoodjs/web'

import { REGISTER_OR_UPDATE_DEVICE_MUTATION } from 'src/graphql/mutations'
import { getDeviceId, getDeviceInfo } from 'src/utils/deviceId/deviceId'

/**
 * DEVICE INITIALIZATION HOOK
 * ===========================
 *
 * Ez a hook kezeli a device regisztrációt és inicializálást:
 * - Device ID és info lekérése
 * - Device regisztráció vagy frissítés a backend-en
 * - Welcome dialog megjelenítés ha még nem látta a user
 * - Path blocking logika (bizonyos oldalak kihagyása)
 * - Error handling
 *
 * BLOCKED PAGES:
 * ==============
 * Bizonyos oldalakon NEM szeretnénk device tracking-et vagy welcome dialógust:
 * - /privacy-policy: Privacy Policy olvasása
 * - /game/: Játék létrehozás/host lobby
 * - /in-game/: QR code-os játékosok (NEM szabad őket Device ID-val trackelnünk!)
 *
 * @returns {object} { showWelcome, setShowWelcome, isBlockedPage }
 */

// Pages where we DON'T want to track or show dialog
const BLOCKED_PAGES = [
  '/privacy-policy', // Privacy Policy reading
  '/welcome', // Welcome page (if exists)
  '/game/', // Game creation/host lobby
  '/in-game/', // In-game / QR code players
]

/**
 * Ellenőrzi hogy az aktuális oldal blokkolva van-e
 * @param {string} [pathname] - Optional pathname to check (for testing)
 */
export function checkIsBlockedPage(pathname) {
  const currentPath =
    pathname !== undefined
      ? pathname
      : typeof window !== 'undefined'
        ? window.location.pathname
        : ''

  return BLOCKED_PAGES.some((page) => currentPath.startsWith(page))
}

export function useDeviceInitialization() {
  const [showWelcome, setShowWelcome] = useState(false)
  const isBlockedPage = checkIsBlockedPage()

  // ============================================
  // DEVICE REGISZTRÁCIÓ MUTATION
  // ============================================

  const [registerOrUpdateDevice] = useMutation(
    REGISTER_OR_UPDATE_DEVICE_MUTATION
  )

  // ============================================
  // DEVICE INICIALIZÁLÁS
  // ============================================

  useEffect(() => {
    const initDevice = async () => {
      // Don't register device or show dialog on blocked pages
      // (QR code players should NOT be tracked with Device ID)
      if (isBlockedPage) {
        return
      }

      try {
        const deviceId = await getDeviceId()
        const deviceInfo = getDeviceInfo()

        // Register or update device in database
        // (only for normal users browsing the app)
        const { data } = await registerOrUpdateDevice({
          variables: {
            deviceId,
            deviceInfo,
          },
        })

        // Show welcome dialog if user hasn't seen it yet
        if (
          data?.registerOrUpdateDevice &&
          !data.registerOrUpdateDevice.hasSeenWelcome
        ) {
          setShowWelcome(true)
        }
      } catch (error) {
        console.error('Failed to initialize device:', error)
      }
    }

    initDevice()
  }, [registerOrUpdateDevice, isBlockedPage])

  // ============================================
  // RETURN
  // ============================================

  return {
    showWelcome,
    setShowWelcome,
    isBlockedPage,
  }
}
