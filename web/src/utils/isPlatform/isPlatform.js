import { Capacitor } from '@capacitor/core'

/**
 * Platform Detection Utility
 * ===========================
 *
 * Capacitor-alapú platform detekció, hogy megkülönböztessük:
 * - Natív app (iOS/Android) - letöltött app a store-ból
 * - Web böngésző - mobilon vagy desktopban böngészőből játszik
 *
 * HASZNÁLAT:
 * ==========
 * import { isNativeApp, isWebBrowser, getPlatformInfo } from 'src/utils/isPlatform/isPlatform'
 *
 * if (isWebBrowser()) {
 *   // Csak böngészőben futó kód (nem natív app)
 *   showDownloadAppMessage()
 * }
 */

/**
 * Ellenőrzi, hogy natív app-ban fut-e (iOS vagy Android)
 * @returns {boolean} true ha natív app, false ha web
 */
export function isNativeApp() {
  // E2E tesztekben natív app-ot szimulálunk
  if (typeof window !== 'undefined' && window.__E2E_TEST__) {
    return true
  }
  return Capacitor.isNativePlatform()
}

/**
 * Ellenőrzi, hogy web böngészőben fut-e
 * @returns {boolean} true ha web böngésző, false ha natív app
 */
export function isWebBrowser() {
  // E2E tesztekben natív app-ot szimulálunk (nem web)
  if (typeof window !== 'undefined' && window.__E2E_TEST__) {
    return false
  }

  // Development környezetben mindig natív módot szimulálunk
  if (process.env.NODE_ENV === 'development') {
    return false
  }

  return !Capacitor.isNativePlatform()
}

/**
 * Ellenőrzi, hogy iOS app-ban fut-e
 * @returns {boolean} true ha iOS natív app
 */
export function isIOS() {
  return Capacitor.getPlatform() === 'ios'
}

/**
 * Ellenőrzi, hogy Android app-ban fut-e
 * @returns {boolean} true ha Android natív app
 */
export function isAndroid() {
  return Capacitor.getPlatform() === 'android'
}

/**
 * Visszaadja a platform típusát
 * @returns {'ios' | 'android' | 'web'} Platform neve
 */
export function getPlatform() {
  return Capacitor.getPlatform()
}

/**
 * Részletes platform információ
 * @returns {object} Platform adatok
 */
export function getPlatformInfo() {
  const platform = Capacitor.getPlatform()
  const isNative = Capacitor.isNativePlatform()

  return {
    platform, // 'ios', 'android', vagy 'web'
    isNative, // true ha iOS/Android app
    isWeb: !isNative, // true ha web böngésző
    isIOS: platform === 'ios',
    isAndroid: platform === 'android',
  }
}
