/**
 * Mock implementation of storage utility for tests
 * Mirrors changes to localStorage for backward compatibility with existing tests
 * Returns resolved promises immediately (synchronously) to avoid act() warnings
 */

const storage = {}

export function getItem(key) {
  // Also check localStorage for backward compatibility
  if (typeof localStorage !== 'undefined') {
    try {
      const fromLocalStorage = localStorage.getItem(key)
      if (fromLocalStorage !== null) {
        return Promise.resolve(fromLocalStorage)
      }
    } catch {
      // ignore
    }
  }
  return Promise.resolve(storage[key] || null)
}

export function setItem(key, value) {
  storage[key] = value
  // Also mirror to localStorage for backward compatibility with existing tests
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(key, value)
    } catch {
      // ignore
    }
  }
  return Promise.resolve()
}

export function removeItem(key) {
  delete storage[key]
  // Also mirror to localStorage
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.removeItem(key)
    } catch {
      // ignore
    }
  }
  return Promise.resolve()
}

export function clear() {
  for (const key in storage) {
    delete storage[key]
  }
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.clear()
    } catch {
      // ignore
    }
  }
  return Promise.resolve()
}

export function keys() {
  return Promise.resolve(Object.keys(storage))
}

// Helper for tests to reset storage between tests
export function __resetMockStorage() {
  for (const key in storage) {
    delete storage[key]
  }
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.clear()
    } catch {
      // ignore
    }
  }
}
