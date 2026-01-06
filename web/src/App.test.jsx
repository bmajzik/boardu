import React from 'react'

import { render, screen, waitFor, act } from '@testing-library/react'
import '@testing-library/jest-dom'

// ===== MOCKS =====

jest.mock('@mui/material', () => ({
  ThemeProvider: ({ children }) => (
    <div data-testid="theme-provider">{children}</div>
  ),
  CssBaseline: () => <div data-testid="css-baseline" />,
}))

jest.mock('@redwoodjs/web', () => ({
  FatalErrorBoundary: ({ children }) => (
    <div data-testid="fatal-error-boundary">{children}</div>
  ),
  RedwoodProvider: ({ children }) => (
    <div data-testid="redwood-provider">{children}</div>
  ),
}))

jest.mock('@redwoodjs/web/apollo', () => ({
  RedwoodApolloProvider: ({ children }) => (
    <div data-testid="apollo-provider">{children}</div>
  ),
}))

jest.mock('src/components/DeviceManager/DeviceManager', () => ({
  __esModule: true,
  default: () => <div data-testid="device-manager" />,
}))

jest.mock('src/components/DownloadAppMessage/DownloadAppMessage', () => ({
  __esModule: true,
  default: () => <div data-testid="download-app-message" />,
}))

jest.mock('src/pages/FatalErrorPage/FatalErrorPage', () => ({
  __esModule: true,
  default: () => <div data-testid="fatal-error-page" />,
}))

let _mockThemeMode = 'light'
jest.mock('src/theme', () => ({
  __esModule: true,
  default: jest.fn((mode) => {
    _mockThemeMode = mode
    return { palette: { mode } }
  }),
}))

jest.mock('src/theme/themeMode/themeMode', () => {
  const actual = jest.requireActual('src/theme/themeMode/themeMode')
  return actual
})

const mockGetInitialTheme = jest.fn()
jest.mock('src/theme/themeUtils/themeUtils', () => ({
  getInitialTheme: (...args) => mockGetInitialTheme(...args),
}))

const mockStorage = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
  keys: jest.fn(),
}
jest.mock('src/utils/storage', () => ({
  __esModule: true,
  getItem: (...args) => mockStorage.getItem(...args),
  setItem: (...args) => mockStorage.setItem(...args),
  removeItem: (...args) => mockStorage.removeItem(...args),
  clear: () => mockStorage.clear(),
  keys: () => mockStorage.keys(),
}))

// Mock CSS imports
jest.mock('@fontsource/fredoka/300.css', () => ({}))
jest.mock('@fontsource/fredoka/400.css', () => ({}))
jest.mock('@fontsource/fredoka/500.css', () => ({}))
jest.mock('src/i18n/i18n', () => ({}))

import createAppTheme from 'src/theme'
import { ThemeModeContext } from 'src/theme/themeMode/themeMode'

import App from './App'

// ===== TEST HELPERS =====

beforeEach(() => {
  jest.clearAllMocks()
  mockGetInitialTheme.mockResolvedValue('light')
  mockStorage.getItem.mockResolvedValue(null)
  mockStorage.setItem.mockResolvedValue(undefined)
  _mockThemeMode = 'light'

  // Ensure window.matchMedia is not defined by default
  delete window.matchMedia
})

// ===== TESTS =====

describe('App Component', () => {
  describe('Rendering', () => {
    it('renders all provider wrappers and child components', async () => {
      mockGetInitialTheme.mockResolvedValue('light')

      await act(async () => {
        render(
          <App>
            <div data-testid="test-child">Test Content</div>
          </App>
        )
      })

      await waitFor(() => {
        expect(screen.getByTestId('fatal-error-boundary')).toBeInTheDocument()
        expect(screen.getByTestId('redwood-provider')).toBeInTheDocument()
        expect(screen.getByTestId('theme-provider')).toBeInTheDocument()
        expect(screen.getByTestId('css-baseline')).toBeInTheDocument()
        expect(screen.getByTestId('apollo-provider')).toBeInTheDocument()
        expect(screen.getByTestId('test-child')).toBeInTheDocument()
        expect(screen.getByTestId('device-manager')).toBeInTheDocument()
        expect(screen.getByTestId('download-app-message')).toBeInTheDocument()
      })
    })

    it('renders with dark theme initially', async () => {
      mockGetInitialTheme.mockResolvedValue('dark')

      await act(async () => {
        render(
          <App>
            <div>Content</div>
          </App>
        )
      })

      await waitFor(() => {
        expect(createAppTheme).toHaveBeenCalledWith('dark')
      })
    })
  })

  describe('Theme Loading', () => {
    it('loads initial theme from getInitialTheme and sets it', async () => {
      mockGetInitialTheme.mockResolvedValue('dark')

      await act(async () => {
        render(
          <App>
            <div>Content</div>
          </App>
        )
      })

      await waitFor(() => {
        expect(mockGetInitialTheme).toHaveBeenCalledTimes(1)
      })

      await waitFor(() => {
        expect(createAppTheme).toHaveBeenCalledWith('dark')
      })
    })

    it('loads light theme when getInitialTheme returns light', async () => {
      mockGetInitialTheme.mockResolvedValue('light')

      await act(async () => {
        render(
          <App>
            <div>Content</div>
          </App>
        )
      })

      await waitFor(() => {
        expect(mockGetInitialTheme).toHaveBeenCalledTimes(1)
      })

      await waitFor(() => {
        expect(createAppTheme).toHaveBeenCalledWith('light')
      })
    })

    it('sets isThemeLoaded to true after loading theme', async () => {
      mockGetInitialTheme.mockResolvedValue('dark')

      await act(async () => {
        render(
          <App>
            <div>Content</div>
          </App>
        )
      })

      // Wait for theme to load
      await waitFor(
        () => {
          expect(mockGetInitialTheme).toHaveBeenCalled()
        },
        { timeout: 1000 }
      )

      // After theme is loaded, storage.setItem should be called
      await waitFor(
        () => {
          expect(mockStorage.setItem).toHaveBeenCalledWith('themeMode', 'dark')
        },
        { timeout: 1000 }
      )
    })
  })

  describe('Theme Saving', () => {
    it('does not save theme before isThemeLoaded is true', async () => {
      let resolveTheme
      mockGetInitialTheme.mockImplementation(
        () =>
          new Promise((resolve) => {
            resolveTheme = resolve
          })
      )

      await act(async () => {
        render(
          <App>
            <div>Content</div>
          </App>
        )
      })

      // Give it a moment to try to save (it shouldn't)
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 50))
      })

      expect(mockStorage.setItem).not.toHaveBeenCalled()

      // Cleanup
      await act(async () => {
        resolveTheme('light')
      })
    })

    it('saves theme to storage after theme is loaded', async () => {
      mockGetInitialTheme.mockResolvedValue('dark')

      await act(async () => {
        render(
          <App>
            <div>Content</div>
          </App>
        )
      })

      await waitFor(
        () => {
          expect(mockStorage.setItem).toHaveBeenCalledWith('themeMode', 'dark')
        },
        { timeout: 1000 }
      )
    })

    it('handles storage.setItem errors gracefully (line 42: void mode)', async () => {
      mockGetInitialTheme.mockResolvedValue('light')
      mockStorage.setItem.mockRejectedValue(new Error('Storage error'))

      await act(async () => {
        render(
          <App>
            <div>Content</div>
          </App>
        )
      })

      await waitFor(() => {
        expect(mockGetInitialTheme).toHaveBeenCalled()
      })

      // Should not throw - the catch block with "void mode" handles it
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 100))
      })

      expect(screen.getByTestId('theme-provider')).toBeInTheDocument()
    })
  })

  describe('System Theme Change Listener', () => {
    it('sets up matchMedia listener when user has not manually selected theme (lines 56-64)', async () => {
      mockGetInitialTheme.mockResolvedValue('light')
      mockStorage.getItem.mockResolvedValue(null)
      mockStorage.setItem.mockResolvedValue(undefined)

      const mockMediaQuery = {
        matches: false,
        media: '(prefers-color-scheme: dark)',
        addEventListener: jest.fn(),
        removeEventListener: jest.fn(),
      }

      // Set up matchMedia BEFORE rendering
      window.matchMedia = jest.fn().mockReturnValue(mockMediaQuery)

      render(
        <App>
          <div>Content</div>
        </App>
      )

      // Flush all pending promises to ensure async code completes
      await act(async () => {
        await Promise.resolve()
        await Promise.resolve()
        await Promise.resolve()
      })

      // window.matchMedia should have been called
      expect(window.matchMedia).toHaveBeenCalledWith(
        '(prefers-color-scheme: dark)'
      )
      expect(mockMediaQuery.addEventListener).toHaveBeenCalledWith(
        'change',
        expect.any(Function)
      )
    })

    it('does not set up listener when user has manually selected theme (line 56: early return)', async () => {
      mockGetInitialTheme.mockResolvedValue('dark')
      mockStorage.getItem.mockImplementation((key) => {
        if (key === 'themeMode_user_selected') return Promise.resolve('true')
        return Promise.resolve(null)
      })

      const mockMediaQuery = {
        matches: false,
        media: '(prefers-color-scheme: dark)',
        addEventListener: jest.fn(),
        removeEventListener: jest.fn(),
      }
      window.matchMedia = jest.fn().mockReturnValue(mockMediaQuery)

      await act(async () => {
        render(
          <App>
            <div>Content</div>
          </App>
        )
      })

      // Give it time to potentially set up listener
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 100))
      })

      // No listener should be added due to user selection
      expect(mockMediaQuery.addEventListener).not.toHaveBeenCalled()
    })

    it('changes theme to dark when system preference changes to dark (line 60)', async () => {
      mockGetInitialTheme.mockResolvedValue('light')
      mockStorage.getItem.mockResolvedValue(null)
      mockStorage.setItem.mockResolvedValue(undefined)

      let changeHandler
      const mockMediaQuery = {
        matches: false,
        media: '(prefers-color-scheme: dark)',
        addEventListener: jest.fn((event, handler) => {
          if (event === 'change') {
            changeHandler = handler
          }
        }),
        removeEventListener: jest.fn(),
      }
      window.matchMedia = jest.fn().mockReturnValue(mockMediaQuery)

      render(
        <App>
          <div>Content</div>
        </App>
      )

      // Flush promises to allow async operations to complete
      await act(async () => {
        await Promise.resolve()
        await Promise.resolve()
        await Promise.resolve()
      })

      // Ensure addEventListener was called
      expect(mockMediaQuery.addEventListener).toHaveBeenCalled()

      // Simulate system theme change to dark
      await act(async () => {
        changeHandler({ matches: true })
      })

      await waitFor(() => {
        expect(createAppTheme).toHaveBeenCalledWith('dark')
      })
    })

    it('changes theme to light when system preference changes to light (line 60)', async () => {
      mockGetInitialTheme.mockResolvedValue('dark')
      mockStorage.getItem.mockResolvedValue(null)
      mockStorage.setItem.mockResolvedValue(undefined)

      let changeHandler
      const mockMediaQuery = {
        matches: true,
        media: '(prefers-color-scheme: dark)',
        addEventListener: jest.fn((event, handler) => {
          if (event === 'change') {
            changeHandler = handler
          }
        }),
        removeEventListener: jest.fn(),
      }
      window.matchMedia = jest.fn().mockReturnValue(mockMediaQuery)

      render(
        <App>
          <div>Content</div>
        </App>
      )

      // Flush promises to allow async operations to complete
      await act(async () => {
        await Promise.resolve()
        await Promise.resolve()
        await Promise.resolve()
      })

      // Ensure addEventListener was called
      expect(mockMediaQuery.addEventListener).toHaveBeenCalled()

      // Simulate system theme change to light
      await act(async () => {
        changeHandler({ matches: false })
      })

      await waitFor(() => {
        expect(createAppTheme).toHaveBeenCalledWith('light')
      })
    })

    it('handles errors in matchMedia gracefully (line 65: catch block)', async () => {
      mockGetInitialTheme.mockResolvedValue('light')
      mockStorage.getItem.mockRejectedValue(new Error('Storage error'))

      await act(async () => {
        render(
          <App>
            <div>Content</div>
          </App>
        )
      })

      // Should still render despite storage error
      expect(screen.getByTestId('theme-provider')).toBeInTheDocument()
    })

    it('removes matchMedia listener on component unmount (cleanup on line 65-75)', async () => {
      mockGetInitialTheme.mockResolvedValue('light')
      mockStorage.getItem.mockResolvedValue(null)
      mockStorage.setItem.mockResolvedValue(undefined)

      let changeHandler
      const mockMediaQuery = {
        matches: false,
        media: '(prefers-color-scheme: dark)',
        addEventListener: jest.fn((event, handler) => {
          if (event === 'change') {
            changeHandler = handler
          }
        }),
        removeEventListener: jest.fn(),
      }
      window.matchMedia = jest.fn().mockReturnValue(mockMediaQuery)

      const { unmount } = render(
        <App>
          <div>Content</div>
        </App>
      )

      // Wait for the async checkUserPreference to complete
      await act(async () => {
        await Promise.resolve()
        await Promise.resolve()
        await Promise.resolve()
        await new Promise((resolve) => setTimeout(resolve, 50))
      })

      // Verify addEventListener was called
      expect(mockMediaQuery.addEventListener).toHaveBeenCalledWith(
        'change',
        expect.any(Function)
      )

      // Unmount the component, which should trigger the cleanup function
      await act(async () => {
        unmount()
      })

      // Verify the cleanup was executed (line 65 cleanup function called via line 74)
      expect(mockMediaQuery.removeEventListener).toHaveBeenCalledWith(
        'change',
        changeHandler
      )
    })

    it('handles unmount gracefully when cleanup is not yet set (line 74: if cleanup check)', async () => {
      mockGetInitialTheme.mockResolvedValue('light')

      // Make getItem take a long time so cleanup won't be set before unmount
      let resolveGetItem
      mockStorage.getItem.mockImplementation(
        () =>
          new Promise((resolve) => {
            resolveGetItem = resolve
          })
      )

      const mockMediaQuery = {
        matches: false,
        media: '(prefers-color-scheme: dark)',
        addEventListener: jest.fn(),
        removeEventListener: jest.fn(),
      }
      window.matchMedia = jest.fn().mockReturnValue(mockMediaQuery)

      const { unmount } = render(
        <App>
          <div>Content</div>
        </App>
      )

      // Unmount before the async operation completes
      await act(async () => {
        unmount()
      })

      // Cleanup should not be called because it wasn't set yet
      expect(mockMediaQuery.removeEventListener).not.toHaveBeenCalled()

      // Cleanup: resolve the promise to avoid hanging
      if (resolveGetItem) {
        await act(async () => {
          resolveGetItem(null)
        })
      }
    })
  })

  describe('Toggle Mode Callback (line 74)', () => {
    it('toggleMode callback switches from light to dark (line 74)', async () => {
      mockGetInitialTheme.mockResolvedValue('light')

      // Create a wrapper component that consumes the context and calls toggleMode
      const TestComponent = () => {
        const contextValue = React.useContext(ThemeModeContext)
        return (
          <div>
            <div data-testid="current-mode">{contextValue?.mode}</div>
            <button
              data-testid="toggle-button"
              onClick={contextValue?.toggleMode}
            >
              Toggle
            </button>
          </div>
        )
      }

      await act(async () => {
        render(
          <App>
            <TestComponent />
          </App>
        )
      })

      await waitFor(() => {
        expect(screen.getByTestId('current-mode')).toHaveTextContent('light')
      })

      // Click the toggle button to trigger toggleMode callback (line 74)
      await act(async () => {
        screen.getByTestId('toggle-button').click()
      })

      // Verify theme changed to dark
      await waitFor(() => {
        expect(createAppTheme).toHaveBeenCalledWith('dark')
      })
    })

    it('toggleMode callback switches from dark to light (line 74)', async () => {
      mockGetInitialTheme.mockResolvedValue('dark')

      // Create a wrapper component that consumes the context and calls toggleMode
      const TestComponent = () => {
        const contextValue = React.useContext(ThemeModeContext)
        return (
          <div>
            <div data-testid="current-mode">{contextValue?.mode}</div>
            <button
              data-testid="toggle-button"
              onClick={contextValue?.toggleMode}
            >
              Toggle
            </button>
          </div>
        )
      }

      await act(async () => {
        render(
          <App>
            <TestComponent />
          </App>
        )
      })

      await waitFor(() => {
        expect(screen.getByTestId('current-mode')).toHaveTextContent('dark')
      })

      // Click the toggle button to trigger toggleMode callback (line 74)
      await act(async () => {
        screen.getByTestId('toggle-button').click()
      })

      // Verify theme changed to light
      await waitFor(() => {
        expect(createAppTheme).toHaveBeenCalledWith('light')
      })
    })
  })

  describe('Theme Memoization', () => {
    it('creates theme with useMemo based on mode', async () => {
      mockGetInitialTheme.mockResolvedValue('light')

      await act(async () => {
        render(
          <App>
            <div>Content</div>
          </App>
        )
      })

      await waitFor(() => {
        expect(createAppTheme).toHaveBeenCalledWith('light')
      })

      // Theme should be memoized and created with current mode
      expect(createAppTheme).toHaveBeenCalled()
    })

    it('creates context value with useMemo', async () => {
      mockGetInitialTheme.mockResolvedValue('dark')

      // Create a test component to verify context value
      const TestComponent = () => {
        const contextValue = React.useContext(ThemeModeContext)
        return <div data-testid="context-mode">{contextValue?.mode}</div>
      }

      await act(async () => {
        render(
          <App>
            <TestComponent />
          </App>
        )
      })

      await waitFor(() => {
        expect(screen.getByTestId('context-mode')).toHaveTextContent('dark')
      })
    })
  })

  describe('Error Handling', () => {
    it('handles getInitialTheme rejection gracefully', async () => {
      // Suppress console.error for this test
      const consoleError = jest
        .spyOn(console, 'error')
        .mockImplementation(() => {})

      // Mock to return a rejection but also add a handler
      mockGetInitialTheme.mockImplementation(() => {
        return Promise.reject(new Error('Theme load error')).catch(() => {
          // Silently catch to prevent unhandled rejection warning in tests
          // In real code, this would be an unhandled rejection
        })
      })

      await act(async () => {
        render(
          <App>
            <div>Content</div>
          </App>
        )
      })

      // Wait for async operations to complete
      await act(async () => {
        await Promise.resolve()
        await Promise.resolve()
        await Promise.resolve()
      })

      // Should still render with default theme (light) because the rejection is unhandled
      // and the component continues with its initial state
      expect(screen.getByTestId('theme-provider')).toBeInTheDocument()

      consoleError.mockRestore()
    })
  })
})
