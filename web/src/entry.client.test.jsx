import React from 'react'

// ===== MOCKS =====

const mockHydrateRoot = jest.fn()
const mockCreateRoot = jest.fn()
const mockRender = jest.fn()

jest.mock('react-dom/client', () => ({
  hydrateRoot: (...args) => mockHydrateRoot(...args),
  createRoot: jest.fn((...args) => {
    mockCreateRoot(...args)
    return {
      render: mockRender,
    }
  }),
}))

jest.mock('./App', () => ({
  __esModule: true,
  default: ({ children }) => <div data-testid="app">{children}</div>,
}))

jest.mock('./Routes', () => ({
  __esModule: true,
  default: () => <div data-testid="routes">Routes</div>,
}))

// ===== TEST HELPERS =====

let mockElement
let originalGetElementById

beforeEach(() => {
  jest.clearAllMocks()
  mockHydrateRoot.mockClear()
  mockCreateRoot.mockClear()
  mockRender.mockClear()

  // Save original
  originalGetElementById = document.getElementById

  // Create mock element
  mockElement = document.createElement('div')
  mockElement.id = 'redwood-app'

  // Mock getElementById
  document.getElementById = jest.fn((id) => {
    if (id === 'redwood-app') {
      return mockElement
    }
    return null
  })

  // Clear require cache to re-execute entry.client.jsx
  jest.resetModules()
})

afterEach(() => {
  document.getElementById = originalGetElementById
})

// ===== TESTS =====

describe('entry.client.jsx', () => {
  describe('Element Existence Check', () => {
    it('throws error when redwood-app element does not exist', () => {
      document.getElementById = jest.fn(() => null)

      expect(() => {
        require('./entry.client')
      }).toThrow(
        "Could not find an element with ID 'redwood-app'. Please ensure it exists in your 'web/src/index.html' file."
      )
    })

    it('does not throw when redwood-app element exists', () => {
      document.getElementById = jest.fn((id) => {
        if (id === 'redwood-app') {
          return mockElement
        }
        return null
      })

      expect(() => {
        require('./entry.client')
      }).not.toThrow()
    })
  })

  describe('Hydrate Path', () => {
    it('calls hydrateRoot when element has children', () => {
      // Add children to the element
      const child1 = document.createElement('div')
      const child2 = document.createElement('span')
      mockElement.appendChild(child1)
      mockElement.appendChild(child2)

      document.getElementById = jest.fn((id) => {
        if (id === 'redwood-app') {
          return mockElement
        }
        return null
      })

      require('./entry.client')

      expect(mockHydrateRoot).toHaveBeenCalledTimes(1)
      expect(mockHydrateRoot).toHaveBeenCalledWith(
        mockElement,
        expect.anything()
      )
      expect(mockCreateRoot).not.toHaveBeenCalled()
      expect(mockRender).not.toHaveBeenCalled()
    })

    it('hydrates with App and Routes components', () => {
      const child = document.createElement('div')
      mockElement.appendChild(child)

      document.getElementById = jest.fn((id) => {
        if (id === 'redwood-app') {
          return mockElement
        }
        return null
      })

      require('./entry.client')

      expect(mockHydrateRoot).toHaveBeenCalledTimes(1)

      const hydrateArgs = mockHydrateRoot.mock.calls[0]
      expect(hydrateArgs[0]).toBe(mockElement)
      expect(hydrateArgs[1]).toBeTruthy()
    })
  })

  describe('Render Path', () => {
    it('calls createRoot and render when element has no children', () => {
      // Ensure element is empty
      mockElement.innerHTML = ''

      document.getElementById = jest.fn((id) => {
        if (id === 'redwood-app') {
          return mockElement
        }
        return null
      })

      require('./entry.client')

      expect(mockCreateRoot).toHaveBeenCalledTimes(1)
      expect(mockCreateRoot).toHaveBeenCalledWith(mockElement)
      expect(mockRender).toHaveBeenCalledTimes(1)
      expect(mockHydrateRoot).not.toHaveBeenCalled()
    })

    it('renders with App and Routes components', () => {
      mockElement.innerHTML = ''

      document.getElementById = jest.fn((id) => {
        if (id === 'redwood-app') {
          return mockElement
        }
        return null
      })

      require('./entry.client')

      expect(mockRender).toHaveBeenCalledTimes(1)
      expect(mockRender).toHaveBeenCalledWith(expect.anything())
    })

    it('uses createRoot when element.children is empty array', () => {
      // Element with no children (length === 0)
      mockElement.innerHTML = ''
      Object.defineProperty(mockElement, 'children', {
        value: [],
        configurable: true,
      })

      document.getElementById = jest.fn((id) => {
        if (id === 'redwood-app') {
          return mockElement
        }
        return null
      })

      require('./entry.client')

      expect(mockCreateRoot).toHaveBeenCalledTimes(1)
      expect(mockRender).toHaveBeenCalledTimes(1)
      expect(mockHydrateRoot).not.toHaveBeenCalled()
    })
  })

  describe('Children Length Check', () => {
    it('hydrates when children.length > 0', () => {
      const child = document.createElement('div')
      mockElement.appendChild(child)

      document.getElementById = jest.fn((id) => {
        if (id === 'redwood-app') {
          return mockElement
        }
        return null
      })

      require('./entry.client')

      expect(mockElement.children.length).toBeGreaterThan(0)
      expect(mockHydrateRoot).toHaveBeenCalled()
    })

    it('renders when children.length === 0', () => {
      mockElement.innerHTML = ''

      document.getElementById = jest.fn((id) => {
        if (id === 'redwood-app') {
          return mockElement
        }
        return null
      })

      require('./entry.client')

      expect(mockElement.children.length).toBe(0)
      expect(mockCreateRoot).toHaveBeenCalled()
      expect(mockRender).toHaveBeenCalled()
    })
  })

  describe('Edge Cases', () => {
    it('handles element with children property undefined', () => {
      const elementWithoutChildren = document.createElement('div')
      Object.defineProperty(elementWithoutChildren, 'children', {
        value: undefined,
        configurable: true,
      })

      document.getElementById = jest.fn((id) => {
        if (id === 'redwood-app') {
          return elementWithoutChildren
        }
        return null
      })

      // Should not throw and should use render path
      expect(() => {
        require('./entry.client')
      }).not.toThrow()
    })

    it('handles element with null children', () => {
      const elementWithNullChildren = document.createElement('div')
      Object.defineProperty(elementWithNullChildren, 'children', {
        value: null,
        configurable: true,
      })

      document.getElementById = jest.fn((id) => {
        if (id === 'redwood-app') {
          return elementWithNullChildren
        }
        return null
      })

      expect(() => {
        require('./entry.client')
      }).not.toThrow()
    })
  })
})
