import { Preferences } from '@capacitor/preferences'

/**
 * Storage utility wrapper for Capacitor Preferences API
 * Provides a simple async API for key-value storage
 * Uses native storage (iOS UserDefaults, Android SharedPreferences) when available
 * Falls back to localStorage in web-only environments
 */

/**
 * Get a value from storage
 * @param {string} key - The storage key
 * @returns {Promise<string|null>} The stored value or null if not found
 */
export async function getItem(key) {
  try {
    const { value } = await Preferences.get({ key })
    return value
  } catch (error) {
    console.error(`Failed to get item "${key}" from storage:`, error)
    return null
  }
}

/**
 * Set a value in storage
 * @param {string} key - The storage key
 * @param {string} value - The value to store
 * @returns {Promise<void>}
 */
export async function setItem(key, value) {
  try {
    await Preferences.set({ key, value })
  } catch (error) {
    console.error(`Failed to set item "${key}" in storage:`, error)
  }
}

/**
 * Remove a value from storage
 * @param {string} key - The storage key
 * @returns {Promise<void>}
 */
export async function removeItem(key) {
  try {
    await Preferences.remove({ key })
  } catch (error) {
    console.error(`Failed to remove item "${key}" from storage:`, error)
  }
}

/**
 * Clear all storage
 * @returns {Promise<void>}
 */
export async function clear() {
  try {
    await Preferences.clear()
  } catch (error) {
    console.error('Failed to clear storage:', error)
  }
}

/**
 * Get all keys from storage
 * @returns {Promise<string[]>} Array of all keys
 */
export async function keys() {
  try {
    const { keys } = await Preferences.keys()
    return keys
  } catch (error) {
    console.error('Failed to get storage keys:', error)
    return []
  }
}
