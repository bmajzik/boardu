import React from 'react'

import { render, screen, fireEvent, act, waitFor } from '@testing-library/react'
import '@testing-library/jest-dom'

// ---- MUI mock ----
jest.mock('@mui/material', () => {
  const React = require('react')
  return {
    Box: function BoxMock({ children, ...props }) {
      return React.createElement(
        'div',
        {
          'data-testid': 'mui-box',
          ...props,
        },
        children
      )
    },
    Typography: function TypographyMock({ children, ...props }) {
      return React.createElement(
        'p',
        {
          'data-testid': 'mui-typography',
          ...props,
        },
        children
      )
    },
    TextField: function TextFieldMock({
      value,
      onChange,
      onFocus,
      disabled,
      placeholder,
      inputProps,
      error,
      helperText,
    }) {
      return React.createElement('input', {
        'data-testid': 'game-code-input',
        value,
        onChange,
        onFocus,
        disabled,
        placeholder,
        maxLength: inputProps?.maxLength,
        style: inputProps?.style,
        'data-error': error ? 'true' : 'false',
        helpertext: helperText || '',
      })
    },
    Modal: function ModalMock({
      open,
      onClose,
      children,
      closeAfterTransition: _closeAfterTransition,
      slotProps: _slotProps,
      keepMounted: _keepMounted,
      ...rest
    }) {
      if (!open) return null
      return React.createElement(
        'div',
        {
          'data-testid': 'mui-modal',
          ...rest,
          onClick: (e) => {
            if (e.target.getAttribute('data-testid') === 'mui-modal') {
              onClose?.(e, 'backdropClick')
            }
          },
        },
        children
      )
    },
  }
})

// Mock @mui/material/styles to provide theme for styled components
jest.mock('@mui/material/styles', () => {
  const mockTheme = {}
  return {
    styled: (component) => () => component,
    createTheme: jest.fn(() => mockTheme),
  }
})

// ---- i18n mock ----
jest.mock('react-i18next', () => {
  return {
    useTranslation: function () {
      return {
        t: function (key) {
          return `T:${key}`
        },
        i18n: {},
        ready: true,
      }
    },
  }
})

// ---- Mock Redwood router ----
jest.mock('@redwoodjs/router', () => {
  return {
    navigate: jest.fn(),
    routes: {
      inGame: jest.fn(),
    },
  }
})

// eslint-disable-next-line import/order
import { navigate, routes } from '@redwoodjs/router'

// ---- Redwood web (useQuery) mock ----
jest.mock('@redwoodjs/web', () => {
  return {
    useQuery: jest.fn(),
  }
})

import { useQuery as mockUseQuery } from '@redwoodjs/web'

// ---- GraphQL mock ----
jest.mock('src/graphql', () => {
  return {
    VALIDATE_SESSION_QUERY: 'VALIDATE_SESSION_QUERY',
  }
})

// ---- Button mock ----
jest.mock('src/ui/Button/Button', () => {
  const React = require('react')
  return {
    __esModule: true,
    default: function MockButton({
      children,
      onClick,
      disabled,
      variant,
      ...props
    }) {
      return React.createElement(
        'button',
        {
          'data-testid': 'ui-button',
          'data-variant': variant || 'default',
          disabled,
          onClick,
          ...props,
        },
        children
      )
    },
  }
})

// ---- Component under test ----
import JoinGameDialog from './JoinGameDialog'

// --------------------------------- TESTS ---------------------------------
describe('JoinGameDialog - @testing-library/react', () => {
  beforeEach(() => {
    mockUseQuery.mockReset()
    mockUseQuery.mockReturnValue({
      data: undefined,
      loading: false,
      error: undefined,
    })
    navigate.mockReset()
    routes.inGame.mockReset()
  })

  // ========== 1. SNAPSHOT TESTS ==========
  describe('Snapshots', () => {
    it('snapshot: open=false -> dialog not rendered', () => {
      const { container } = render(
        <JoinGameDialog open={false} onClose={jest.fn()} />
      )
      expect(container.firstChild).toMatchSnapshot('dialog-closed')
    })

    it('snapshot: open=true -> basic view', () => {
      const { container } = render(
        <JoinGameDialog open={true} onClose={jest.fn()} />
      )
      expect(container.firstChild).toMatchSnapshot('dialog-open-initial')
    })
  })

  // ========== 2. BEHAVIOR TESTS ==========
  describe('Behavior', () => {
    it('useQuery is called with correct query and options (skip=true by default)', () => {
      render(<JoinGameDialog open={true} onClose={jest.fn()} />)

      expect(mockUseQuery).toHaveBeenCalledTimes(1)
      const [query, options] = mockUseQuery.mock.calls[0]

      expect(query).toBe('VALIDATE_SESSION_QUERY')
      expect(options.fetchPolicy).toBe('network-only')
      expect(options.variables).toEqual({ sessionId: '' })
      expect(options.skip).toBe(true)
    })

    it('entering game code updates the input, filter, uppercase, join button is enabled', () => {
      render(<JoinGameDialog open={true} onClose={jest.fn()} />)

      const input = screen.getByTestId('game-code-input')
      const joinButton = screen.getAllByTestId('ui-button')[0]

      // initially empty -> disabled (joining || !gameCode.trim())
      expect(joinButton).toBeDisabled()

      // enter a valid 6-character code, lowercase + noise
      fireEvent.change(input, {
        target: { value: 'a1b2c3!' },
      })

      // handler uppercaseli + filters the characters and allows max length 6
      expect(input.value).toBe('A1B2C3')
      // still loading=false, so join is enabled
      expect(joinButton).toBeEnabled()
    })

    it('join writes invalidGameCode error for invalid code (not 6 characters)', () => {
      render(<JoinGameDialog open={true} onClose={jest.fn()} />)

      const input = screen.getByTestId('game-code-input')
      const joinButton = screen.getAllByTestId('ui-button')[0]

      fireEvent.change(input, { target: { value: 'abc' } })
      fireEvent.click(joinButton)

      expect(input).toHaveAttribute('helpertext', 'T:invalidGameCode')
    })

    it('focus clears the error (handleFocus)', () => {
      render(<JoinGameDialog open={true} onClose={jest.fn()} />)

      const input = screen.getByTestId('game-code-input')
      const joinButton = screen.getAllByTestId('ui-button')[0]

      // generate an error
      fireEvent.change(input, { target: { value: 'abc' } })
      fireEvent.click(joinButton)
      expect(input).toHaveAttribute('helpertext', 'T:invalidGameCode')

      // focus clears the error
      fireEvent.focus(input)
      expect(input).toHaveAttribute('helpertext', '')
    })

    it('form submit (handleSubmit) calls handleJoin', () => {
      const { container } = render(
        <JoinGameDialog open={true} onClose={jest.fn()} />
      )

      const input = screen.getByTestId('game-code-input')
      const form = container.querySelector('form')

      fireEvent.change(input, { target: { value: 'ABCDEF' } })

      fireEvent.submit(form)

      // since query comes without data/error by default, no error is displayed,
      // we just make sure that it doesn't throw an error and the code stays 6 long
      expect(input.value).toBe('ABCDEF')
    })
  })

  // ========== 3. EDGE CASES ==========
  describe('Server interaction / validation branches', () => {
    it('in case of queryError an errorJoiningGame error is displayed', async () => {
      mockUseQuery.mockReturnValue({
        data: undefined,
        loading: false,
        error: new Error('boom'),
      })

      render(<JoinGameDialog open={true} onClose={jest.fn()} />)

      const input = screen.getByTestId('game-code-input')
      const joinButton = screen.getAllByTestId('ui-button')[0]

      fireEvent.change(input, { target: { value: 'ABCDEF' } })

      await act(async () => {
        fireEvent.click(joinButton)
      })

      await waitFor(() => {
        expect(input).toHaveAttribute('helpertext', 'T:errorJoiningGame')
      })
    })

    it('data.sessionById = null -> gameNotFound error', async () => {
      mockUseQuery.mockReturnValue({
        data: { sessionById: null },
        loading: false,
        error: undefined,
      })

      render(<JoinGameDialog open={true} onClose={jest.fn()} />)

      const input = screen.getByTestId('game-code-input')
      const joinButton = screen.getAllByTestId('ui-button')[0]

      fireEvent.change(input, { target: { value: 'ABCDEF' } })

      await act(async () => {
        fireEvent.click(joinButton)
      })

      await waitFor(() => {
        expect(input).toHaveAttribute('helpertext', 'T:gameNotFound')
      })
    })

    it("session.status !== 'LOBBY' -> error gameAlreadyStarted", async () => {
      mockUseQuery.mockReturnValue({
        data: { sessionById: { status: 'IN_PROGRESS', gameKey: 'G1' } },
        loading: false,
        error: undefined,
      })

      render(<JoinGameDialog open={true} onClose={jest.fn()} />)

      const input = screen.getByTestId('game-code-input')
      const joinButton = screen.getAllByTestId('ui-button')[0]

      fireEvent.change(input, { target: { value: 'ABCDEF' } })

      await act(async () => {
        fireEvent.click(joinButton)
      })

      await waitFor(() => {
        expect(input).toHaveAttribute('helpertext', 'T:gameAlreadyStarted')
      })
    })

    it("session.status === 'LOBBY' -> navigate + handleClose is called, code resets", async () => {
      mockUseQuery.mockReturnValue({
        data: { sessionById: { status: 'LOBBY', gameKey: 'GAME123' } },
        loading: false,
        error: undefined,
      })

      const onClose = jest.fn()
      routes.inGame.mockReturnValue('/in-game/GAME123')

      const { container } = render(
        <JoinGameDialog open={true} onClose={onClose} />
      )

      const input = screen.getByTestId('game-code-input')
      const joinButton = screen.getAllByTestId('ui-button')[0]

      // enter lowercase code to see uppercase too
      fireEvent.change(input, { target: { value: 'a1b2c3' } })

      await act(async () => {
        fireEvent.click(joinButton)
      })

      // navigate with appropriate URL (encodeURIComponent + inGame route)
      expect(routes.inGame).toHaveBeenCalledWith({ id: 'GAME123' })
      expect(navigate).toHaveBeenCalledWith('/in-game/GAME123?s=A1B2C3')

      // handleClose has run: code reset, onClose called
      expect(onClose).toHaveBeenCalledTimes(1)
      // we re-retrieve the input, because unmount/re-render may also occur
      const inputAfter = container.querySelector(
        'input[data-testid="game-code-input"]'
      )
      expect(inputAfter.value).toBe('')
    })
  })

  // ========== 4. GUARDS & CONDITIONAL RENDERING ==========
  describe('Edge cases / extra branches', () => {
    it('handleCodeChange does not allow codes longer than 6 characters', () => {
      render(<JoinGameDialog open={true} onClose={jest.fn()} />)

      const input = screen.getByTestId('game-code-input')

      fireEvent.change(input, { target: { value: 'ABCDEF' } })
      expect(input.value).toBe('ABCDEF')

      // now let's try longer code
      fireEvent.change(input, { target: { value: 'ABCDEFGH' } })

      // since value.length>6, state is not updated -> still 6 in length
      expect(input.value).toBe('ABCDEF')
    })

    it('handleCodeChange clears the error even in case of an error (if (error) setError(""))', () => {
      render(<JoinGameDialog open={true} onClose={jest.fn()} />)

      const input = screen.getByTestId('game-code-input')
      const joinButton = screen.getAllByTestId('ui-button')[0]

      // cause an error
      fireEvent.change(input, { target: { value: 'abc' } }) // 3 char
      fireEvent.click(joinButton)
      expect(input).toHaveAttribute('helpertext', 'T:invalidGameCode')

      // now enter a valid code -> in handleCodeChange if (error) setError('')
      fireEvent.change(input, { target: { value: 'ABCDEF' } })

      expect(input).toHaveAttribute('helpertext', '')
    })

    it('handleFocus also clears the shouldValidate flag (skip back to true)', () => {
      mockUseQuery.mockReturnValue({
        data: undefined,
        loading: false,
        error: undefined,
      })

      render(<JoinGameDialog open={true} onClose={jest.fn()} />)

      const input = screen.getByTestId('game-code-input')
      const joinButton = screen.getAllByTestId('ui-button')[0]

      // initial call
      expect(mockUseQuery).toHaveBeenCalledTimes(1)
      const [, opts1] = mockUseQuery.mock.calls[0]
      expect(opts1.skip).toBe(true)

      // enter code
      fireEvent.change(input, { target: { value: 'ABCDEF' } })
      // new render -> call 2
      expect(mockUseQuery).toHaveBeenCalledTimes(2)
      const [, opts2] = mockUseQuery.mock.calls[1]
      expect(opts2.skip).toBe(true) // shouldValidate is still false

      // JOIN -> shouldValidate=true, skip false
      fireEvent.click(joinButton)
      expect(mockUseQuery).toHaveBeenCalledTimes(3)
      const [, opts3] = mockUseQuery.mock.calls[2]
      expect(opts3.skip).toBe(false)

      // focus -> handleFocus: shouldValidate=false -> skip again true
      fireEvent.focus(input)
      expect(mockUseQuery).toHaveBeenCalledTimes(4)
      const [, opts4] = mockUseQuery.mock.calls[3]
      expect(opts4.skip).toBe(true)
    })

    it('input and buttons disabled when loading=true (joining)', () => {
      mockUseQuery.mockReturnValue({
        data: undefined,
        loading: true,
        error: undefined,
      })

      render(<JoinGameDialog open={true} onClose={jest.fn()} />)

      const input = screen.getByTestId('game-code-input')
      const [joinButton, cancelButton] = screen.getAllByTestId('ui-button')

      expect(input.disabled).toBe(true)
      expect(joinButton).toBeDisabled()
      expect(cancelButton).toBeDisabled()
    })
  })

  // ========== 5. QUALITY CHECKS ==========
  describe('Quality checks & handleClose', () => {
    it('cancel button calls handleClose: state reset + onClose', () => {
      const onClose = jest.fn()
      render(<JoinGameDialog open={true} onClose={onClose} />)

      const input = screen.getByTestId('game-code-input')
      const [joinButton, cancelButton] = screen.getAllByTestId('ui-button')

      // generate error + status
      fireEvent.change(input, { target: { value: 'abc' } })
      fireEvent.click(joinButton)
      expect(input).toHaveAttribute('helpertext', 'T:invalidGameCode')

      // cancel -> handleClose
      fireEvent.click(cancelButton)

      expect(onClose).toHaveBeenCalledTimes(1)
      expect(input.value).toBe('')
    })
  })
})
