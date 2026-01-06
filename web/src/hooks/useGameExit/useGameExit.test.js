import React from 'react'

import { render, screen, act } from '@testing-library/react'
import '@testing-library/jest-dom'

// eslint-disable-next-line import/order
import useGameExit from './useGameExit'

jest.mock('@redwoodjs/router', () => {
  const navigate = jest.fn()
  const routes = {
    home: jest.fn(() => '/home'),
  }

  return {
    navigate,
    routes,
  }
})

jest.mock('@redwoodjs/web', () => ({
  useMutation: jest.fn(),
}))

jest.mock('src/graphql', () => ({
  IMPOSTOR_LEAVE_SESSION_MUTATION: 'DUMMY_LEAVE_MUTATION',
}))

import { navigate, routes } from '@redwoodjs/router'
import { useMutation } from '@redwoodjs/web'

let leaveSessionMock
let lastMutationOptions
let lastHookResult

function TestComponent(props) {
  const hook = useGameExit(props)
  lastHookResult = hook

  return (
    <div
      data-testid="state"
      data-open={hook.confirmExitOpen ? 'true' : 'false'}
      data-leaving={hook.leaving ? 'true' : 'false'}
    />
  )
}

beforeEach(() => {
  leaveSessionMock = jest.fn().mockResolvedValue({ data: { ok: true } })
  lastMutationOptions = null

  useMutation.mockImplementation((doc, options = {}) => {
    lastMutationOptions = options
    return [leaveSessionMock, { loading: false }]
  })

  jest.spyOn(Storage.prototype, 'getItem')
  jest.spyOn(Storage.prototype, 'setItem')
  jest.spyOn(Storage.prototype, 'removeItem')
  jest.spyOn(Storage.prototype, 'clear')

  // router mock reset
  navigate.mockClear()
  routes.home.mockClear()

  lastHookResult = null
})

afterEach(() => {
  jest.restoreAllMocks()
})

describe('useGameExit hook', () => {
  it('default state: confirmExitOpen false, leaving a mutation loading value, onError callback passes', () => {
    useMutation.mockImplementation((doc, options = {}) => {
      lastMutationOptions = options
      leaveSessionMock = jest.fn().mockResolvedValue({})
      return [leaveSessionMock, { loading: true }]
    })

    render(<TestComponent sessionId="S1" playerId="P1" gameId="g1" />)

    const state = screen.getByTestId('state')
    expect(state).toHaveAttribute('data-open', 'false')
    expect(state).toHaveAttribute('data-leaving', 'true')

    expect(typeof lastMutationOptions.onError).toBe('function')
    expect(() => lastMutationOptions.onError(new Error('boom'))).not.toThrow()
  })

  it('handleRequestExit and handleCancelExit toggle the confirmExitOpen state', () => {
    render(<TestComponent sessionId="S1" playerId="P1" gameId="g1" />)

    const state = screen.getByTestId('state')
    expect(state).toHaveAttribute('data-open', 'false')

    act(() => {
      lastHookResult.handleRequestExit()
    })
    expect(state).toHaveAttribute('data-open', 'true')

    act(() => {
      lastHookResult.handleCancelExit()
    })
    expect(state).toHaveAttribute('data-open', 'false')
  })

  it('handleConfirmExit: if there is a sessionId and playerId, call the leaveSession mutation, delete the localStorage keys and navigate to home', async () => {
    render(
      <TestComponent
        sessionId="S1"
        playerId="P1"
        playerToken="TOKEN1"
        gameId="g1"
      />
    )

    localStorage.setItem('g1:S1:playerId', 'PID')
    localStorage.setItem('g1:S1:isHost', '1')
    localStorage.setItem('g1:S1:creator', '1')

    await act(async () => {
      await lastHookResult.handleConfirmExit()
    })

    expect(leaveSessionMock).toHaveBeenCalledTimes(1)
    expect(leaveSessionMock).toHaveBeenCalledWith({
      variables: { sessionId: 'S1', playerId: 'P1', token: 'TOKEN1' },
    })

    // localStorage cleanup
    expect(localStorage.removeItem).toHaveBeenCalledWith('g1:S1:playerId')
    expect(localStorage.removeItem).toHaveBeenCalledWith('g1:S1:isHost')
    expect(localStorage.removeItem).toHaveBeenCalledWith('g1:S1:creator')

    // navigate(routes.home())
    expect(routes.home).toHaveBeenCalledTimes(1)
    expect(navigate).toHaveBeenCalledWith('/home')
  })

  it('handleConfirmExit: if there is no sessionId or playerId, it does not call mutation, but cleanup + navigation is run, and the default gameId is also used', async () => {
    render(<TestComponent sessionId={null} playerId={null} />)

    await act(async () => {
      await lastHookResult.handleConfirmExit()
    })

    expect(leaveSessionMock).not.toHaveBeenCalled()

    expect(localStorage.removeItem).toHaveBeenCalledWith(
      'impostor:null:playerId'
    )
    expect(localStorage.removeItem).toHaveBeenCalledWith('impostor:null:isHost')
    expect(localStorage.removeItem).toHaveBeenCalledWith(
      'impostor:null:creator'
    )

    // navigate(routes.home())
    expect(routes.home).toHaveBeenCalledTimes(1)
    expect(navigate).toHaveBeenCalledWith('/home')
  })

  it('handleConfirmExit: if the mutation rejects, the finally block still runs, cleanupLocalStorage and navigate are called', async () => {
    leaveSessionMock = jest.fn().mockRejectedValue(new Error('leave fail'))
    useMutation.mockImplementation((doc, options = {}) => {
      lastMutationOptions = options
      return [leaveSessionMock, { loading: false }]
    })

    render(
      <TestComponent
        sessionId="S2"
        playerId="P2"
        playerToken="TOKEN2"
        gameId="g2"
      />
    )

    await act(async () => {
      await lastHookResult.handleConfirmExit().catch(() => {})
    })

    expect(leaveSessionMock).toHaveBeenCalledTimes(1)
    expect(leaveSessionMock).toHaveBeenCalledWith({
      variables: { sessionId: 'S2', playerId: 'P2', token: 'TOKEN2' },
    })

    // cleanupLocalStorage + navigate
    expect(localStorage.removeItem).toHaveBeenCalledWith('g2:S2:playerId')
    expect(localStorage.removeItem).toHaveBeenCalledWith('g2:S2:isHost')
    expect(localStorage.removeItem).toHaveBeenCalledWith('g2:S2:creator')
    expect(navigate).toHaveBeenCalledWith('/home')
  })

  it('handleDirectExit: deletes localStorage keys and navigates to home even without mutation', async () => {
    render(<TestComponent sessionId="S3" playerId="P3" gameId="g3" />)

    localStorage.setItem('g3:S3:playerId', 'X')
    localStorage.setItem('g3:S3:isHost', '1')
    localStorage.setItem('g3:S3:creator', '1')

    await act(async () => {
      await lastHookResult.handleDirectExit()
    })

    expect(leaveSessionMock).not.toHaveBeenCalled()

    expect(localStorage.removeItem).toHaveBeenCalledWith('g3:S3:playerId')
    expect(localStorage.removeItem).toHaveBeenCalledWith('g3:S3:isHost')
    expect(localStorage.removeItem).toHaveBeenCalledWith('g3:S3:creator')

    expect(routes.home).toHaveBeenCalledTimes(1)
    expect(navigate).toHaveBeenCalledWith('/home')
  })

  it('cleanupLocalStorage catch branch also runs if removeItem throws an error, but navigate is still called (handleDirectExit)', async () => {
    render(<TestComponent sessionId="S4" playerId="P4" gameId="g4" />)

    localStorage.removeItem.mockImplementation(() => {
      throw new Error('remove fail')
    })

    // Should not throw despite error in removeItem
    await act(async () => {
      await lastHookResult.handleDirectExit()
    })

    expect(localStorage.removeItem).toHaveBeenCalled()

    expect(navigate).toHaveBeenCalledWith('/home')
  })
})
