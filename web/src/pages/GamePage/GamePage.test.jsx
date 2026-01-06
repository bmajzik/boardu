import React from 'react'

import { render, screen, fireEvent, within } from '@testing-library/react'
import '@testing-library/jest-dom'

// ---- react-i18next mock ----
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

// ---- Games mock ----
jest.mock('src/games', () => {
  return {
    GAMES: {
      testGame: {
        title: 'gameTitleKey',
        description: 'gameDescKey',
      },
    },
  }
})

// ---- randomId mock ----
jest.mock('src/utils/randomId/randomId', () => {
  return {
    generateShortId: jest.fn(),
  }
})

// ---- router mock ----
jest.mock('@redwoodjs/router', () => {
  return {
    useParams: jest.fn(),
    navigate: jest.fn(),
    routes: {
      inGame: jest.fn(),
    },
  }
})
// eslint-disable-next-line import/order
import { useParams, navigate, routes } from '@redwoodjs/router'

// ---- web (useMutation) mock ----
jest.mock('@redwoodjs/web', () => {
  return {
    useMutation: jest.fn(),
  }
})
import { useMutation as mockUseMutation } from '@redwoodjs/web'

import { generateShortId } from 'src/utils/randomId/randomId'

// ---- GraphQL mock ----
jest.mock('src/graphql', () => {
  return {
    START_SESSION_FROM_GAME_PAGE_MUTATION: 'START_SESSION_FROM_GAME_PAGE_MUTATION',
  }
})

// ---- GameTopSection mock ----
jest.mock('src/components/GameTopSection/GameTopSection', () => {
  const React = require('react')
  return {
    __esModule: true,
    default: function MockGameTopSection({
      metaTitle,
      showInfo,
      infoContent,
      children,
    }) {
      return React.createElement(
        'div',
        { 'data-testid': 'game-top-section' },
        React.createElement(
          'div',
          { 'data-testid': 'meta-title' },
          String(metaTitle)
        ),
        showInfo &&
          React.createElement(
            'div',
            { 'data-testid': 'info-content' },
            infoContent
          ),
        React.createElement(
          'div',
          { 'data-testid': 'game-top-children' },
          children
        )
      )
    },
  }
})

// ---- GameBottomSection mock ----
jest.mock('src/components/GameBottomSection/GameBottomSection', () => {
  const React = require('react')
  return {
    __esModule: true,
    default: function MockGameBottomSection({ onStart, startLabel }) {
      return React.createElement(
        'button',
        {
          'data-testid': 'start-button',
          onClick: onStart,
        },
        startLabel
      )
    },
  }
})

// ---- Component under test ----
import GamePage from './GamePage'

// --------------------------------- TESTS ---------------------------------
describe('GamePage - @testing-library/react', () => {
  let mockStartSession
  let lastMutationOptions

  beforeEach(() => {
    // generateShortId always returns the same and should only be called once
    generateShortId.mockReset()
    generateShortId.mockReturnValue('ABC123')

    // router mock
    useParams.mockReset()
    useParams.mockReturnValue({ id: 'testGame' })
    navigate.mockReset()
    routes.inGame.mockReset()
    routes.inGame.mockReturnValue('/in-game/testGame')

    // useMutation mock
    mockStartSession = jest.fn()
    lastMutationOptions = undefined
    mockUseMutation.mockReset()
    mockUseMutation.mockImplementation((doc, options) => {
      lastMutationOptions = options
      return [mockStartSession, { loading: false }]
    })
  })

  // ========== 1. SNAPSHOT ==========
  describe('Snapshots', () => {
    it('snapshot: alap render testGame id-vel', () => {
      const { container } = render(<GamePage />)
      expect(container.firstChild).toMatchSnapshot('game-page-initial')
    })
  })

  // ========== 2. BEHAVIOR TESTS ==========
  describe('Render & behavior', () => {
    it('correct title, description and start caption are rendered, via GameTopSection mock', () => {
      render(<GamePage />)

      // Things posted by GameTopSection mock
      expect(screen.getByTestId('game-top-section')).toBeInTheDocument()
      expect(screen.getByTestId('meta-title')).toHaveTextContent(
        'T:gameTitleKey'
      )
      expect(screen.getByTestId('info-content')).toHaveTextContent(
        'T:createGameInfo'
      )

      // Content of Typography (unmocked MUI) in children – we only search within the children container
      const childrenContainer = screen.getByTestId('game-top-children')
      expect(
        within(childrenContainer).getByText('T:gameTitleKey')
      ).toBeInTheDocument()
      expect(
        within(childrenContainer).getByText('T:gameDescKey')
      ).toBeInTheDocument()

      // Start button caption
      expect(screen.getByTestId('start-button')).toHaveTextContent(
        'T:createGame'
      )
    })

    it('handleStart calls the startSession mutation with the appropriate variables', () => {
      render(<GamePage />)

      const startButton = screen.getByTestId('start-button')
      fireEvent.click(startButton)

      expect(mockStartSession).toHaveBeenCalledTimes(1)
      expect(mockStartSession).toHaveBeenCalledWith({
        variables: { gameKey: 'testGame', sessionId: 'ABC123' },
      })
    })
  })

  // ========== 3. EDGE CASES ==========
  describe('Navigation on mutation callbacks', () => {
    it('onCompleted, navigate is called with the appropriate URL', () => {
      render(<GamePage />)

      expect(lastMutationOptions).toBeDefined()

      lastMutationOptions.onCompleted()

      expect(routes.inGame).toHaveBeenCalledTimes(1)
      expect(routes.inGame).toHaveBeenCalledWith({ id: 'testGame' })
      expect(navigate).toHaveBeenCalledTimes(1)
      expect(navigate).toHaveBeenCalledWith('/in-game/testGame?s=ABC123')
    })

    it('navigate is called to the same URL even in case of onError', () => {
      render(<GamePage />)

      expect(lastMutationOptions).toBeDefined()

      lastMutationOptions.onError(new Error('boom'))

      expect(routes.inGame).toHaveBeenCalledTimes(1)
      expect(routes.inGame).toHaveBeenCalledWith({ id: 'testGame' })
      expect(navigate).toHaveBeenCalledTimes(1)
      expect(navigate).toHaveBeenCalledWith('/in-game/testGame?s=ABC123')
    })
  })

  // ========== 4. GUARDS & CONDITIONAL RENDERING ==========
  describe('Quality checks', () => {
    it('useParams provides the correct id, generateShortId runs exactly once', () => {
      render(<GamePage />)

      expect(useParams).toHaveBeenCalledTimes(1)
      expect(generateShortId).toHaveBeenCalledTimes(1)
      expect(generateShortId).toHaveBeenCalledWith()
    })

    it('start button calls mutation with the same session Id even if clicked multiple times', () => {
      render(<GamePage />)

      const startButton = screen.getByTestId('start-button')

      fireEvent.click(startButton)
      fireEvent.click(startButton)

      expect(mockStartSession).toHaveBeenCalledTimes(2)
      expect(mockStartSession).toHaveBeenNthCalledWith(1, {
        variables: { gameKey: 'testGame', sessionId: 'ABC123' },
      })
      expect(mockStartSession).toHaveBeenNthCalledWith(2, {
        variables: { gameKey: 'testGame', sessionId: 'ABC123' },
      })
    })
  })
})
