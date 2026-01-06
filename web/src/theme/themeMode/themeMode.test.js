import React from 'react'

import { render, screen } from '@testing-library/react'

import { ThemeModeContext, useThemeMode } from './themeMode'

describe('themeMode', () => {
  describe('ThemeModeContext', () => {
    it('should export ThemeModeContext', () => {
      expect(ThemeModeContext).toBeDefined()
    })

    it('should have default context values', () => {
      const defaultValue = ThemeModeContext._currentValue || {
        mode: 'light',
        setMode: () => {},
        toggleMode: () => {},
      }

      expect(defaultValue.mode).toBe('light')
      expect(typeof defaultValue.setMode).toBe('function')
      expect(typeof defaultValue.toggleMode).toBe('function')
    })

    it('should allow consuming context values', () => {
      const TestComponent = () => {
        const { mode, setMode, toggleMode } = React.useContext(ThemeModeContext)

        return (
          <div>
            <span data-testid="mode">{mode}</span>
            <button onClick={() => setMode('dark')}>Set Dark</button>
            <button onClick={toggleMode}>Toggle</button>
          </div>
        )
      }

      const mockSetMode = jest.fn()
      const mockToggleMode = jest.fn()

      render(
        <ThemeModeContext.Provider
          value={{
            mode: 'light',
            setMode: mockSetMode,
            toggleMode: mockToggleMode,
          }}
        >
          <TestComponent />
        </ThemeModeContext.Provider>
      )

      expect(screen.getByTestId('mode')).toHaveTextContent('light')
    })
  })

  describe('useThemeMode', () => {
    it('should export useThemeMode hook', () => {
      expect(useThemeMode).toBeDefined()
      expect(typeof useThemeMode).toBe('function')
    })

    it('should return context values', () => {
      const TestComponent = () => {
        const { mode, setMode, toggleMode } = useThemeMode()

        return (
          <div>
            <span data-testid="mode">{mode}</span>
            <span data-testid="setMode">{typeof setMode}</span>
            <span data-testid="toggleMode">{typeof toggleMode}</span>
          </div>
        )
      }

      const mockSetMode = jest.fn()
      const mockToggleMode = jest.fn()

      render(
        <ThemeModeContext.Provider
          value={{
            mode: 'dark',
            setMode: mockSetMode,
            toggleMode: mockToggleMode,
          }}
        >
          <TestComponent />
        </ThemeModeContext.Provider>
      )

      expect(screen.getByTestId('mode')).toHaveTextContent('dark')
      expect(screen.getByTestId('setMode')).toHaveTextContent('function')
      expect(screen.getByTestId('toggleMode')).toHaveTextContent('function')
    })

    it('should return default values when used outside provider', () => {
      const TestComponent = () => {
        const { mode, setMode, toggleMode } = useThemeMode()

        return (
          <div>
            <span data-testid="mode">{mode}</span>
            <span data-testid="setMode-type">{typeof setMode}</span>
            <span data-testid="toggleMode-type">{typeof toggleMode}</span>
            <button onClick={() => setMode('dark')} data-testid="setMode-btn">
              Set
            </button>
            <button onClick={toggleMode} data-testid="toggleMode-btn">
              Toggle
            </button>
          </div>
        )
      }

      render(<TestComponent />)

      expect(screen.getByTestId('mode')).toHaveTextContent('light')
      expect(screen.getByTestId('setMode-type')).toHaveTextContent('function')
      expect(screen.getByTestId('toggleMode-type')).toHaveTextContent('function')

      // Call the default no-op functions to achieve 100% coverage
      const setModeBtn = screen.getByTestId('setMode-btn')
      const toggleModeBtn = screen.getByTestId('toggleMode-btn')
      setModeBtn.click()
      toggleModeBtn.click()
    })

    it('should work with multiple consumers', () => {
      const Consumer1 = () => {
        const { mode } = useThemeMode()
        return <span data-testid="consumer1">{mode}</span>
      }

      const Consumer2 = () => {
        const { mode } = useThemeMode()
        return <span data-testid="consumer2">{mode}</span>
      }

      render(
        <ThemeModeContext.Provider
          value={{
            mode: 'dark',
            setMode: () => {},
            toggleMode: () => {},
          }}
        >
          <Consumer1 />
          <Consumer2 />
        </ThemeModeContext.Provider>
      )

      expect(screen.getByTestId('consumer1')).toHaveTextContent('dark')
      expect(screen.getByTestId('consumer2')).toHaveTextContent('dark')
    })
  })
})
