import * as storage from '../storage'

//
// Generate a simple UUID v4
//
function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
    const r = (Math.random() * 16) | 0
    const v = c === 'x' ? r : (r & 0x3) | 0x8
    return v.toString(16)
  })
}

//
// Get or create a device ID for this installation
// Uses Capacitor Preferences (native storage on iOS/Android)
//
export async function getDeviceId() {
  const STORAGE_KEY = 'device_id'

  try {
    // Check if we already have a device ID
    let deviceId = await storage.getItem(STORAGE_KEY)

    if (!deviceId) {
      // Generate new device ID
      deviceId = generateUUID()
      await storage.setItem(STORAGE_KEY, deviceId)
    }

    return deviceId
  } catch (error) {
    // If storage is not available (unlikely), generate temporary ID
    console.error('Failed to access storage for device ID:', error)
    return generateUUID()
  }
}

//
// Get device information (platform, user agent, etc.)
//
export function getDeviceInfo() {
  try {
    return JSON.stringify({
      platform: navigator.platform || 'unknown',
      userAgent: navigator.userAgent || 'unknown',
      language: navigator.language || 'unknown',
      screenWidth: window.screen.width,
      screenHeight: window.screen.height,
    })
  } catch (error) {
    console.error('Failed to get device info:', error)
    return null
  }
}
