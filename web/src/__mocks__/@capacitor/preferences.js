/**
 * Mock for @capacitor/preferences
 * Mirrors operations to localStorage for test compatibility
 */

export const Preferences = {
  get: jest.fn().mockImplementation((opts) => {
    const { key } = opts
    if (typeof localStorage !== 'undefined') {
      try {
        const value = localStorage.getItem(key)
        return Promise.resolve({ value })
      } catch {
        // ignore
      }
    }
    return Promise.resolve({ value: null })
  }),

  set: jest.fn().mockImplementation((opts) => {
    const { key, value } = opts
    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem(key, value)
      } catch {
        // ignore
      }
    }
    return Promise.resolve()
  }),

  remove: jest.fn().mockImplementation((opts) => {
    const { key } = opts
    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.removeItem(key)
      } catch {
        // ignore
      }
    }
    return Promise.resolve()
  }),

  clear: jest.fn().mockImplementation(() => {
    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.clear()
      } catch {
        // ignore
      }
    }
    return Promise.resolve()
  }),

  keys: jest.fn().mockImplementation(() => {
    if (typeof localStorage !== 'undefined') {
      try {
        return Promise.resolve({ keys: Object.keys(localStorage) })
      } catch {
        // ignore
      }
    }
    return Promise.resolve({ keys: [] })
  }),
}
