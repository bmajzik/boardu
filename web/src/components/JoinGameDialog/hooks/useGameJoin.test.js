import { renderHook, act, waitFor } from '@testing-library/react'

// Mock react-i18next
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key) => `[t]${key}`,
  }),
}))

// Mock Redwood router
const mockNavigate = jest.fn()
jest.mock('@redwoodjs/router', () => ({
  navigate: (...args) => mockNavigate(...args),
  routes: {
    inGame: ({ id }) => `/game/${id}`,
  },
}))

// Mock Redwood web - useQuery
let mockQueryResult = {
  data: null,
  loading: false,
  error: null,
}

jest.mock('@redwoodjs/web', () => ({
  useQuery: jest.fn(() => mockQueryResult),
}))

// Mock graphql
jest.mock('src/graphql', () => ({
  VALIDATE_SESSION_QUERY: 'VALIDATE_SESSION_QUERY',
}))

import { useGameJoin } from './useGameJoin'
import { useQuery } from '@redwoodjs/web'

describe('useGameJoin', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockNavigate.mockClear()
    mockQueryResult = {
      data: null,
      loading: false,
      error: null,
    }
    useQuery.mockReturnValue(mockQueryResult)
  })

  it('initializes with empty state', () => {
    const { result } = renderHook(() => useGameJoin())

    expect(result.current.gameCode).toBe('')
    expect(result.current.error).toBe('')
    expect(result.current.joining).toBe(false)
  })

  it('handleCodeChange updates gameCode and filters invalid characters', () => {
    const { result } = renderHook(() => useGameJoin())

    act(() => {
      result.current.handleCodeChange({
        target: { value: 'abc123!@#' },
      })
    })

    // Should filter out special characters and convert to uppercase
    expect(result.current.gameCode).toBe('ABC123')
  })

  it('handleCodeChange limits to 6 characters', () => {
    const { result } = renderHook(() => useGameJoin())

    // First set a valid code under 6 chars to establish some state
    act(() => {
      result.current.handleCodeChange({
        target: { value: 'ABCDE' },
      })
    })
    expect(result.current.gameCode).toBe('ABCDE')

    // Now try to add more - should not exceed 6
    act(() => {
      result.current.handleCodeChange({
        target: { value: 'ABCDEF' },
      })
    })
    expect(result.current.gameCode).toBe('ABCDEF')

    // Trying to go over 6 should keep it at 6
    act(() => {
      result.current.handleCodeChange({
        target: { value: 'ABCDEFGHIJ' },
      })
    })
    expect(result.current.gameCode).toBe('ABCDEF')
  })

  it('handleCodeChange clears error when code changes', () => {
    const { result } = renderHook(() => useGameJoin())

    // Set an error first
    act(() => {
      result.current.handleJoin()
    })
    expect(result.current.error).toBe('[t]invalidGameCode')

    // Change the code
    act(() => {
      result.current.handleCodeChange({
        target: { value: 'ABC' },
      })
    })

    expect(result.current.error).toBe('')
  })

  it('handleJoin shows error when code is less than 6 characters', () => {
    const { result } = renderHook(() => useGameJoin())

    act(() => {
      result.current.handleCodeChange({
        target: { value: 'ABC' },
      })
    })

    act(() => {
      result.current.handleJoin()
    })

    expect(result.current.error).toBe('[t]invalidGameCode')
  })

  it('handleJoin triggers validation when code is 6 characters', () => {
    const { result } = renderHook(() => useGameJoin())

    act(() => {
      result.current.handleCodeChange({
        target: { value: 'ABC123' },
      })
    })

    act(() => {
      result.current.handleJoin()
    })

    expect(result.current.error).toBe('')
    // Query should be triggered (checked via useQuery mock)
    expect(useQuery).toHaveBeenCalled()
  })

  it('handleFocus clears error', () => {
    const { result } = renderHook(() => useGameJoin())

    // Set an error first
    act(() => {
      result.current.handleJoin()
    })
    expect(result.current.error).toBe('[t]invalidGameCode')

    // Focus input
    act(() => {
      result.current.handleFocus()
    })

    expect(result.current.error).toBe('')
  })

  it('handleReset clears all state', () => {
    const { result } = renderHook(() => useGameJoin())

    // Set some state
    act(() => {
      result.current.handleCodeChange({
        target: { value: 'ABC123' },
      })
      result.current.handleJoin()
    })

    // Reset
    act(() => {
      result.current.handleReset()
    })

    expect(result.current.gameCode).toBe('')
    expect(result.current.error).toBe('')
  })

  it('shows error when query returns error', async () => {
    mockQueryResult = {
      data: null,
      loading: false,
      error: new Error('Network error'),
    }
    useQuery.mockReturnValue(mockQueryResult)

    const { result } = renderHook(() => useGameJoin())

    act(() => {
      result.current.handleCodeChange({
        target: { value: 'ABC123' },
      })
    })

    act(() => {
      result.current.handleJoin()
    })

    await waitFor(() => {
      expect(result.current.error).toBe('[t]errorJoiningGame')
    })
  })

  it('shows error when session not found', async () => {
    mockQueryResult = {
      data: { sessionById: null },
      loading: false,
      error: null,
    }
    useQuery.mockReturnValue(mockQueryResult)

    const { result } = renderHook(() => useGameJoin())

    act(() => {
      result.current.handleCodeChange({
        target: { value: 'ABC123' },
      })
    })

    act(() => {
      result.current.handleJoin()
    })

    await waitFor(() => {
      expect(result.current.error).toBe('[t]gameNotFound')
    })
  })

  it('shows error when game already started', async () => {
    mockQueryResult = {
      data: {
        sessionById: {
          status: 'IN_ROUND',
          gameKey: 'impostor',
        },
      },
      loading: false,
      error: null,
    }
    useQuery.mockReturnValue(mockQueryResult)

    const { result } = renderHook(() => useGameJoin())

    act(() => {
      result.current.handleCodeChange({
        target: { value: 'ABC123' },
      })
    })

    act(() => {
      result.current.handleJoin()
    })

    await waitFor(() => {
      expect(result.current.error).toBe('[t]gameAlreadyStarted')
    })
  })

  it('navigates and calls onSuccess when validation succeeds', async () => {
    const onSuccess = jest.fn()

    mockQueryResult = {
      data: {
        sessionById: {
          status: 'LOBBY',
          gameKey: 'impostor',
        },
      },
      loading: false,
      error: null,
    }
    useQuery.mockReturnValue(mockQueryResult)

    const { result } = renderHook(() => useGameJoin(onSuccess))

    act(() => {
      result.current.handleCodeChange({
        target: { value: 'ABC123' },
      })
    })

    act(() => {
      result.current.handleJoin()
    })

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith(
        '/game/impostor?s=ABC123'
      )
      expect(onSuccess).toHaveBeenCalled()
    })

    // State should be reset after successful join
    expect(result.current.gameCode).toBe('')
    expect(result.current.error).toBe('')
  })

  it('does not call onSuccess when onSuccess is undefined', async () => {
    mockQueryResult = {
      data: {
        sessionById: {
          status: 'LOBBY',
          gameKey: 'impostor',
        },
      },
      loading: false,
      error: null,
    }
    useQuery.mockReturnValue(mockQueryResult)

    // Render without onSuccess callback
    const { result } = renderHook(() => useGameJoin())

    act(() => {
      result.current.handleCodeChange({
        target: { value: 'ABC123' },
      })
    })

    act(() => {
      result.current.handleJoin()
    })

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalled()
    })

    // Should not throw error when onSuccess is undefined
    expect(result.current.gameCode).toBe('')
  })
})
