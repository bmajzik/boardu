import React from 'react'

import { render, screen, act } from '@testing-library/react'
import '@testing-library/jest-dom'

import { useMutation } from '@redwoodjs/web'

import useSessionJoin from 'src/hooks/useSessionJoin/useSessionJoin'
import * as storage from 'src/utils/storage'

jest.mock('@redwoodjs/web', () => ({
  useMutation: jest.fn(),
}))

jest.mock('src/utils/storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
}))

let mutationFn
let mutationOptions
let lastHookResult

function TestComponent(props) {
  const hook = useSessionJoin(props)
  lastHookResult = hook

  return (
    <div
      data-testid="state"
      data-name={hook.name}
      data-submitting={hook.submitting ? 'true' : 'false'}
      data-error={hook.errorText}
      data-player-id={hook.playerId || ''}
      data-player-token={hook.playerToken || ''}
    />
  )
}

beforeEach(() => {
  jest.clearAllMocks()
  jest.spyOn(console, 'log').mockImplementation(() => {})

  mutationFn = jest.fn().mockResolvedValue({})
  mutationOptions = null
  lastHookResult = null

  useMutation.mockImplementation((doc, options = {}) => {
    mutationOptions = options
    return [mutationFn, { loading: false }]
  })

  storage.getItem.mockResolvedValue(null)
  storage.setItem.mockResolvedValue(undefined)
})

afterEach(() => {
  console.log.mockRestore()
})

describe('useSessionJoin', () => {
  const mockMutationDoc = 'MOCK_MUTATION'

  it('should initialize with default state', () => {
    render(
      <TestComponent
        mutationDocument={mockMutationDoc}
        variablesBase={{ sessionId: 'S1' }}
        storageKey="test_key"
      />
    )

    const state = screen.getByTestId('state')
    expect(state).toHaveAttribute('data-name', '')
    expect(state).toHaveAttribute('data-submitting', 'false')
    expect(state).toHaveAttribute('data-error', '')
    expect(state).toHaveAttribute('data-player-id', '')
    expect(state).toHaveAttribute('data-player-token', '')
  })

  it('should load player ID and token from storage on mount', async () => {
    storage.getItem.mockImplementation((key) => {
      if (key === 'test_key') return Promise.resolve('player-123')
      if (key === 'test_key_token') return Promise.resolve('token-456')
      return Promise.resolve(null)
    })

    await act(async () => {
      render(
        <TestComponent
          mutationDocument={mockMutationDoc}
          variablesBase={{ sessionId: 'S1' }}
          storageKey="test_key"
        />
      )
    })

    // Wait for useEffect to complete
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0))
    })

    expect(storage.getItem).toHaveBeenCalledWith('test_key')
    expect(storage.getItem).toHaveBeenCalledWith('test_key_token')
    expect(lastHookResult.playerId).toBe('player-123')
    expect(lastHookResult.playerToken).toBe('token-456')
  })

  it('should handle storage errors gracefully when loading', async () => {
    storage.getItem.mockRejectedValue(new Error('Storage error'))

    await act(async () => {
      render(
        <TestComponent
          mutationDocument={mockMutationDoc}
          storageKey="test_key"
        />
      )
    })

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0))
    })

    expect(console.log).toHaveBeenCalledWith('storage not available')
  })

  it('should not load from storage if storageKey is not provided', async () => {
    render(
      <TestComponent
        mutationDocument={mockMutationDoc}
        variablesBase={{ sessionId: 'S1' }}
      />
    )

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0))
    })

    expect(storage.getItem).not.toHaveBeenCalled()
  })

  it('should update name via setName', () => {
    render(<TestComponent mutationDocument={mockMutationDoc} />)

    act(() => {
      lastHookResult.setName('John')
    })

    expect(lastHookResult.name).toBe('John')
  })

  it('should call mutation on start with trimmed name', async () => {
    mutationFn.mockResolvedValue({
      joinSession: {
        player: { id: 'p1', name: 'John' },
        token: 'tok1',
      },
    })

    render(
      <TestComponent
        mutationDocument={mockMutationDoc}
        variablesBase={{ sessionId: 'S1' }}
        storageKey="test_key"
      />
    )

    act(() => {
      lastHookResult.setName('  John  ')
    })

    await act(async () => {
      await lastHookResult.start()
    })

    expect(mutationFn).toHaveBeenCalledWith({
      variables: {
        sessionId: 'S1',
        name: 'John',
        makeHost: false,
      },
    })
  })

  it('should not call mutation on start if name is empty', async () => {
    render(<TestComponent mutationDocument={mockMutationDoc} />)

    await act(async () => {
      await lastHookResult.start()
    })

    expect(mutationFn).not.toHaveBeenCalled()
  })

  it('should not call mutation on start if name is only whitespace', async () => {
    render(<TestComponent mutationDocument={mockMutationDoc} />)

    act(() => {
      lastHookResult.setName('   ')
    })

    await act(async () => {
      await lastHookResult.start()
    })

    expect(mutationFn).not.toHaveBeenCalled()
  })

  it('should call getMakeHost when provided and pass result to mutation', async () => {
    const getMakeHost = jest.fn().mockReturnValue(true)

    render(
      <TestComponent
        mutationDocument={mockMutationDoc}
        variablesBase={{ sessionId: 'S1' }}
        getMakeHost={getMakeHost}
      />
    )

    act(() => {
      lastHookResult.setName('Host')
    })

    await act(async () => {
      await lastHookResult.start()
    })

    expect(getMakeHost).toHaveBeenCalled()
    expect(mutationFn).toHaveBeenCalledWith({
      variables: {
        sessionId: 'S1',
        name: 'Host',
        makeHost: true,
      },
    })
  })

  it('should handle onCompleted with default mapping', async () => {
    const mockResponse = {
      joinSession: {
        player: { id: 'p1', name: 'John', isHost: true },
        token: 'tok1',
      },
    }

    render(
      <TestComponent mutationDocument={mockMutationDoc} storageKey="test_key" />
    )

    await act(async () => {
      await mutationOptions.onCompleted(mockResponse)
    })

    expect(storage.setItem).toHaveBeenCalledWith('test_key', 'p1')
    expect(storage.setItem).toHaveBeenCalledWith('test_key_token', 'tok1')
    expect(lastHookResult.playerId).toBe('p1')
    expect(lastHookResult.playerToken).toBe('tok1')
  })

  it('should handle onCompleted with custom mapCompleted', async () => {
    const mockResponse = {
      customJoin: {
        userId: 'u1',
        authToken: 'auth1',
      },
    }

    const mapCompleted = jest.fn((res) => ({
      id: res.customJoin.userId,
      token: res.customJoin.authToken,
    }))

    render(
      <TestComponent
        mutationDocument={mockMutationDoc}
        storageKey="test_key"
        mapCompleted={mapCompleted}
      />
    )

    await act(async () => {
      await mutationOptions.onCompleted(mockResponse)
    })

    expect(mapCompleted).toHaveBeenCalledWith(mockResponse)
    expect(storage.setItem).toHaveBeenCalledWith('test_key', 'u1')
    expect(storage.setItem).toHaveBeenCalledWith('test_key_token', 'auth1')
  })

  it('should handle onCompleted without storageKey', async () => {
    const mockResponse = {
      joinSession: {
        player: { id: 'p1' },
        token: 'tok1',
      },
    }

    render(<TestComponent mutationDocument={mockMutationDoc} />)

    await act(async () => {
      await mutationOptions.onCompleted(mockResponse)
    })

    expect(storage.setItem).not.toHaveBeenCalled()
    expect(lastHookResult.playerId).toBe('p1')
  })

  it('should handle storage errors in onCompleted', async () => {
    storage.setItem.mockRejectedValue(new Error('Storage write error'))

    const mockResponse = {
      joinSession: {
        player: { id: 'p1' },
        token: 'tok1',
      },
    }

    render(
      <TestComponent mutationDocument={mockMutationDoc} storageKey="test_key" />
    )

    await act(async () => {
      await mutationOptions.onCompleted(mockResponse)
    })

    expect(console.log).toHaveBeenCalledWith(
      'useSessionJoin: storage not available',
      'p1'
    )
    expect(lastHookResult.playerId).toBe('p1')
  })

  it('should call custom onCompleted callback if provided', async () => {
    const onCompleted = jest.fn()
    const mockResponse = {
      joinSession: {
        player: { id: 'p1' },
        token: 'tok1',
      },
    }

    render(
      <TestComponent
        mutationDocument={mockMutationDoc}
        onCompleted={onCompleted}
      />
    )

    await act(async () => {
      await mutationOptions.onCompleted(mockResponse)
    })

    expect(onCompleted).toHaveBeenCalledWith(mockResponse)
  })

  it('should not crash if onCompleted callback is not a function', async () => {
    const mockResponse = {
      joinSession: {
        player: { id: 'p1' },
        token: 'tok1',
      },
    }

    render(
      <TestComponent
        mutationDocument={mockMutationDoc}
        onCompleted="not-a-function"
      />
    )

    await act(async () => {
      await expect(
        mutationOptions.onCompleted(mockResponse)
      ).resolves.toBeUndefined()
    })
  })

  it('should handle onError with errorToFriendly function', () => {
    const errorToFriendly = jest.fn(() => 'Friendly error message')

    render(
      <TestComponent
        mutationDocument={mockMutationDoc}
        errorToFriendly={errorToFriendly}
      />
    )

    const error = {
      graphQLErrors: [
        {
          message: 'Original error',
          extensions: { code: 'ERROR_CODE' },
        },
      ],
    }

    act(() => {
      mutationOptions.onError(error)
    })

    expect(errorToFriendly).toHaveBeenCalledWith(
      error.graphQLErrors[0],
      'ERROR_CODE'
    )
    expect(lastHookResult.errorText).toBe('Friendly error message')
  })

  it('should handle onError without errorToFriendly function', () => {
    render(<TestComponent mutationDocument={mockMutationDoc} />)

    const error = {
      graphQLErrors: [
        {
          message: 'GraphQL error message',
          extensions: { code: 'ERROR_CODE' },
        },
      ],
    }

    act(() => {
      mutationOptions.onError(error)
    })

    expect(lastHookResult.errorText).toBe('GraphQL error message')
  })

  it('should handle onError with no graphQL errors', () => {
    render(<TestComponent mutationDocument={mockMutationDoc} />)

    const error = {
      message: 'Network error',
      graphQLErrors: [],
    }

    act(() => {
      mutationOptions.onError(error)
    })

    expect(lastHookResult.errorText).toBe('Network error')
  })

  it('should handle onError with no error message', () => {
    render(<TestComponent mutationDocument={mockMutationDoc} />)

    const error = {}

    act(() => {
      mutationOptions.onError(error)
    })

    expect(lastHookResult.errorText).toBe('Unknown error')
  })

  it('should reset error text via resetError', () => {
    render(<TestComponent mutationDocument={mockMutationDoc} />)

    act(() => {
      mutationOptions.onError({ message: 'Some error' })
    })

    expect(lastHookResult.errorText).toBe('Some error')

    act(() => {
      lastHookResult.resetError()
    })

    expect(lastHookResult.errorText).toBe('')
  })

  it('should clear error text when start is called', async () => {
    render(
      <TestComponent
        mutationDocument={mockMutationDoc}
        variablesBase={{ sessionId: 'S1' }}
      />
    )

    act(() => {
      mutationOptions.onError({ message: 'Some error' })
    })

    expect(lastHookResult.errorText).toBe('Some error')

    act(() => {
      lastHookResult.setName('John')
    })

    await act(async () => {
      await lastHookResult.start()
    })

    expect(lastHookResult.errorText).toBe('')
  })

  it('should reflect loading state from useMutation', () => {
    useMutation.mockImplementation((doc, options) => {
      mutationOptions = options
      return [mutationFn, { loading: true }]
    })

    render(<TestComponent mutationDocument={mockMutationDoc} />)

    expect(lastHookResult.submitting).toBe(true)
  })

  it('should allow manual setting of playerId and playerToken', () => {
    render(<TestComponent mutationDocument={mockMutationDoc} />)

    act(() => {
      lastHookResult.setPlayerId('manual-id')
      lastHookResult.setPlayerToken('manual-token')
    })

    expect(lastHookResult.playerId).toBe('manual-id')
    expect(lastHookResult.playerToken).toBe('manual-token')
  })

  it('should handle mapCompleted returning null/undefined', async () => {
    const mapCompleted = jest.fn(() => null)

    render(
      <TestComponent
        mutationDocument={mockMutationDoc}
        mapCompleted={mapCompleted}
      />
    )

    const mockResponse = { someData: 'test' }

    await act(async () => {
      await mutationOptions.onCompleted(mockResponse)
    })

    // Should not crash and playerId should remain null
    expect(lastHookResult.playerId).toBeNull()
  })

  it('should handle onCompleted when data.id is missing', async () => {
    const mockResponse = {
      joinSession: {
        player: { name: 'John' },
        // no id
      },
    }

    render(<TestComponent mutationDocument={mockMutationDoc} />)

    await act(async () => {
      await mutationOptions.onCompleted(mockResponse)
    })

    // Should not set playerId
    expect(lastHookResult.playerId).toBeNull()
  })

  it('should store only player ID when token is not present', async () => {
    const mockResponse = {
      joinSession: {
        player: { id: 'p1' },
        // no token
      },
    }

    render(
      <TestComponent mutationDocument={mockMutationDoc} storageKey="test_key" />
    )

    await act(async () => {
      await mutationOptions.onCompleted(mockResponse)
    })

    expect(storage.setItem).toHaveBeenCalledWith('test_key', 'p1')
    expect(storage.setItem).toHaveBeenCalledTimes(1) // Only once, no token
  })

  it('should handle onError when graphQL error has no message property', () => {
    render(<TestComponent mutationDocument={mockMutationDoc} />)

    const error = {
      graphQLErrors: [
        {
          // no message property
          extensions: { code: 'ERROR_CODE' },
        },
      ],
    }

    act(() => {
      mutationOptions.onError(error)
    })

    expect(lastHookResult.errorText).toBe('Unknown error')
  })

  it('should call mutation with empty variablesBase when not provided', async () => {
    mutationFn.mockResolvedValue({
      joinSession: {
        player: { id: 'p1', name: 'John' },
        token: 'tok1',
      },
    })

    render(
      <TestComponent
        mutationDocument={mockMutationDoc}
        // no variablesBase
      />
    )

    act(() => {
      lastHookResult.setName('John')
    })

    await act(async () => {
      await lastHookResult.start()
    })

    expect(mutationFn).toHaveBeenCalledWith({
      variables: {
        name: 'John',
        makeHost: false,
      },
    })
  })
})
