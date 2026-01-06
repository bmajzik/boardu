import React, { useState, useEffect } from 'react'

import { render, screen, fireEvent, waitFor, act } from '@testing-library/react'
import '@testing-library/jest-dom'

// ---- Mock MUI components ----
jest.mock('@mui/material', () => {
  const React = require('react')
  return {
    Box: function BoxMock({ children, sx, ...props }) {
      return React.createElement(
        'div',
        {
          'data-testid': 'mui-box',
          'data-sx': JSON.stringify(sx),
          ...props,
        },
        children
      )
    },
  }
})

// ---- Mock i18n ----
jest.mock('react-i18next', () => {
  const React = require('react')
  return {
    __esModule: true,
    useTranslation: function () {
      return {
        t: function (key, defaultValue) {
          return 'T:' + key + ':' + (defaultValue || '')
        },
        i18n: {},
        ready: true,
      }
    },
    Trans: function TransMock(props) {
      return React.createElement('span', null, props.children)
    },
  }
})

// ---- Mock Redwood router ----
jest.mock('@redwoodjs/router', () => {
  return {
    navigate: jest.fn(),
    routes: {
      game: jest.fn(function ({ id }) {
        return '/game/' + id
      }),
    },
  }
})

// ---- Mock GAMES ----
jest.mock('src/games', () => {
  return {
    GAMES: {
      impostor: { title: 'game.impostor' },
      codebreaker: { title: 'game.codebreaker' },
    },
  }
})

// ---- Mock isPlatform ----
jest.mock('src/utils/isPlatform/isPlatform', () => {
  return {
    isWebBrowser: jest.fn(() => false), // Simulate native app (not web)
    isNativeApp: jest.fn(() => true),
  }
})

// ---- Mock child components ----
jest.mock('src/components/GameSectionCard/GameSectionCard', () => {
  const React = require('react')
  return {
    __esModule: true,
    default: function MockGameSectionCard({ items, onOpenGame }) {
      return React.createElement(
        'div',
        { 'data-testid': 'game-section-card' },
        items &&
          items.map(function (it) {
            return React.createElement(
              'button',
              {
                key: it.id,
                'data-testid': 'card-item',
                onClick: function () {
                  if (onOpenGame) {
                    onOpenGame(it)
                  }
                },
              },
              it.title
            )
          })
      )
    },
  }
})

jest.mock('src/components/GameSectionList/GameSectionList', () => {
  const React = require('react')
  return {
    __esModule: true,
    default: function MockGameSectionList({ items, onOpenGame }) {
      return React.createElement(
        'div',
        { 'data-testid': 'game-section-list' },
        items &&
          items.map(function (it) {
            return React.createElement(
              'button',
              {
                key: it.id,
                'data-testid': 'list-item',
                onClick: function () {
                  if (onOpenGame) {
                    onOpenGame(it)
                  }
                },
              },
              it.title
            )
          })
      )
    },
  }
})

// ---- Component under test ----
import { navigate, routes } from '@redwoodjs/router'

import { GAMES } from 'src/games'

import GameSelection from './GameSelection'

// ---- Test helpers ----
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }

  render() {
    if (this.state.hasError) {
      return React.createElement(
        'div',
        { 'data-fallback': true },
        this.props.fallback || 'Error'
      )
    }
    return this.props.children
  }
}

function BrokenGameSelection(props) {
  if (props.shouldThrow) {
    throw new Error('Boom')
  }
  return React.createElement(GameSelection, props)
}

function AsyncItemsHarness({ fetchFn, filtered }) {
  const [items, setItems] = useState([])
  const [state, setState] = useState('idle')

  const handleLoad = function () {
    setState('loading')
    fetchFn()
      .then(function (data) {
        setItems(data)
        setState('loaded')
      })
      .catch(function (err) {
        setState('error:' + err.message)
      })
  }

  return (
    <>
      <button data-testid="load-items" onClick={handleLoad}>
        Load
      </button>
      <GameSelection filtered={filtered} items={items} />
      <div data-testid="async-state">{state}</div>
    </>
  )
}

function TimerFilteredHarness({ delay }) {
  const [filtered, setFiltered] = useState(false)
  const [ticks, setTicks] = useState(0)

  useEffect(
    function () {
      const id = setTimeout(function () {
        const next = ticks + 1
        setTicks(next)
        setFiltered(next % 2 === 1)
      }, delay)

      return function () {
        clearTimeout(id)
      }
    },
    [ticks, delay]
  )

  return (
    <GameSelection
      filtered={filtered}
      items={[
        { id: 'g1', title: 'Timer Game 1' },
        { id: 'g2', title: 'Timer Game 2' },
      ]}
    />
  )
}

// --------------------------------- TESTS ---------------------------------
describe('GameSelection - @testing-library/react', () => {
  const originalError = console.error

  beforeAll(() => {
    console.error = jest.fn(function () {
      const errorString =
        arguments[0] && arguments[0].toString ? arguments[0].toString() : ''

      if (
        errorString.indexOf('Error: Uncaught') !== -1 ||
        errorString.indexOf('The above error occurred') !== -1 ||
        errorString.indexOf('React will try to recreate') !== -1
      ) {
        return
      }

      originalError.apply(console, arguments)
    })
  })

  afterAll(() => {
    console.error = originalError
  })

  afterEach(() => {
    jest.clearAllMocks()
    jest.useRealTimers()
    if (typeof navigate.mockClear === 'function') {
      navigate.mockClear()
    }
    if (routes && routes.game && typeof routes.game.mockClear === 'function') {
      routes.game.mockClear()
    }
  })

  // ========== 1. SNAPSHOT TESTS ==========
  describe('Snapshots', () => {
    it('snapshot: default props (unfiltered, no itemsProp - uses GAMES + card)', () => {
      const { container } = render(<GameSelection />)
      expect(container.firstChild).toMatchSnapshot(
        'default-unfiltered-card-from-GAMES'
      )
    })

    it('snapshot: filtered=true uses GameSectionList', () => {
      const { container } = render(<GameSelection filtered={true} />)
      expect(container.firstChild).toMatchSnapshot('filtered-list-from-GAMES')
    })

    it('snapshot: itemsProp overrides GAMES', () => {
      const { container } = render(
        <GameSelection
          filtered={false}
          items={[
            { id: 'x1', title: 'External Game 1' },
            { id: 'x2', title: 'External Game 2' },
          ]}
        />
      )
      expect(container.firstChild).toMatchSnapshot(
        'itemsProp-overrides-GAMES-card'
      )
    })

    it('snapshot: itemsProp empty array falls back to GAMES', () => {
      const { container } = render(<GameSelection filtered={true} items={[]} />)
      expect(container.firstChild).toMatchSnapshot(
        'empty-items-fallback-GAMES-list'
      )
    })

    it('snapshot: prop variants matrix', () => {
      const variants = [
        { filtered: false, items: undefined },
        {
          filtered: true,
          items: [{ id: 'y1', title: 'Y1' }],
        },
        {
          filtered: false,
          items: [
            { id: 'y2', title: 'Y2' },
            { id: 'y3', title: 'Y3' },
          ],
        },
      ]

      variants.forEach(function (props, idx) {
        const { container } = render(<GameSelection {...props} />)
        expect(container.firstChild).toMatchSnapshot(
          'prop-variant-' + idx.toString()
        )
      })
    })

    it('snapshot: error boundary fallback when wrapped component throws', () => {
      const { container } = render(
        <ErrorBoundary fallback="EB Fallback">
          <BrokenGameSelection
            shouldThrow={true}
            filtered={false}
            items={[{ id: 'g1', title: 'Game 1' }]}
          />
        </ErrorBoundary>
      )
      expect(container.firstChild).toMatchSnapshot('error-boundary-fallback')
    })
  })

  // ========== 2. BEHAVIOR TESTS ==========
  describe('Behavior', () => {
    it('behavior: unfiltered - GameSectionCard is rendered, list is not', () => {
      render(<GameSelection />)

      expect(screen.getByTestId('game-section-card')).toBeInTheDocument()
      expect(screen.queryByTestId('game-section-list')).not.toBeInTheDocument()
    })

    it('behavior: filtered=true - GameSectionList is rendered, card is not', () => {
      render(<GameSelection filtered={true} />)

      expect(screen.getByTestId('game-section-list')).toBeInTheDocument()
      expect(screen.queryByTestId('game-section-card')).not.toBeInTheDocument()
    })

    it('behavior: uses GAMES when items prop is not provided', () => {
      render(<GameSelection filtered={true} />)

      const keys = Object.keys(GAMES)
      const expectedTexts = keys.map(function (id) {
        const titleKey = (GAMES[id] && GAMES[id].title) || id
        return 'T:' + titleKey + ':' + titleKey
      })

      expectedTexts.forEach(function (txt) {
        expect(screen.getByText(txt)).toBeInTheDocument()
      })
    })

    it('behavior: itemsProp is used instead of GAMES when non-empty', () => {
      render(
        <GameSelection
          filtered={true}
          items={[
            { id: 'ext1', title: 'External 1' },
            { id: 'ext2', title: 'External 2' },
          ]}
        />
      )

      expect(screen.getByText('External 1')).toBeInTheDocument()
      expect(screen.getByText('External 2')).toBeInTheDocument()
    })

    it('behavior: itemsProp empty array falls back to GAMES', () => {
      render(<GameSelection filtered={true} items={[]} />)

      const keys = Object.keys(GAMES)
      const expectedTexts = keys.map(function (id) {
        const titleKey = (GAMES[id] && GAMES[id].title) || id
        return 'T:' + titleKey + ':' + titleKey
      })

      expectedTexts.forEach(function (txt) {
        expect(screen.getByText(txt)).toBeInTheDocument()
      })
    })

    it('behavior: clicking card item navigates using routes.game', () => {
      const items = [
        { id: 'g1', title: 'Game 1' },
        { id: 'g2', title: 'Game 2' },
      ]

      render(<GameSelection filtered={false} items={items} />)

      const buttons = screen.getAllByTestId('card-item')
      fireEvent.click(buttons[1])

      expect(routes.game).toHaveBeenCalledTimes(1)
      expect(routes.game).toHaveBeenCalledWith({ id: 'g2' })
      expect(navigate).toHaveBeenCalledTimes(1)
      expect(navigate).toHaveBeenCalledWith('/game/g2')
    })

    it('behavior: clicking list item navigates using routes.game', () => {
      const items = [
        { id: 'g10', title: 'Game 10' },
        { id: 'g20', title: 'Game 20' },
      ]

      render(<GameSelection filtered={true} items={items} />)

      const buttons = screen.getAllByTestId('list-item')
      fireEvent.click(buttons[0])

      expect(routes.game).toHaveBeenCalledTimes(1)
      expect(routes.game).toHaveBeenCalledWith({ id: 'g10' })
      expect(navigate).toHaveBeenCalledWith('/game/g10')
    })

    it('behavior: clicking card item in web browser does not navigate (blocked)', () => {
      // Import the mock to modify it for this test
      const { isWebBrowser } = require('src/utils/isPlatform/isPlatform')

      // Temporarily make isWebBrowser return true
      isWebBrowser.mockReturnValueOnce(true)

      const items = [
        { id: 'g1', title: 'Game 1' },
        { id: 'g2', title: 'Game 2' },
      ]

      render(<GameSelection filtered={false} items={items} />)

      const buttons = screen.getAllByTestId('card-item')
      fireEvent.click(buttons[0])

      // Should NOT navigate because isWeb=true blocks it
      expect(navigate).not.toHaveBeenCalled()
      expect(routes.game).not.toHaveBeenCalled()
    })

    it('behavior: clicking list item in web browser does not navigate (blocked)', () => {
      // Import the mock to modify it for this test
      const { isWebBrowser } = require('src/utils/isPlatform/isPlatform')

      // Temporarily make isWebBrowser return true
      isWebBrowser.mockReturnValueOnce(true)

      const items = [
        { id: 'g1', title: 'Game 1' },
        { id: 'g2', title: 'Game 2' },
      ]

      render(<GameSelection filtered={true} items={items} />)

      const buttons = screen.getAllByTestId('list-item')
      fireEvent.click(buttons[0])

      // Should NOT navigate because isWeb=true blocks it
      expect(navigate).not.toHaveBeenCalled()
      expect(routes.game).not.toHaveBeenCalled()
    })

    it('behavior: prop change toggles between card and list', () => {
      const { rerender } = render(
        <GameSelection
          filtered={false}
          items={[{ id: 'g1', title: 'Game 1' }]}
        />
      )

      expect(screen.getByTestId('game-section-card')).toBeInTheDocument()
      expect(screen.queryByTestId('game-section-list')).not.toBeInTheDocument()

      rerender(
        <GameSelection
          filtered={true}
          items={[{ id: 'g1', title: 'Game 1' }]}
        />
      )

      expect(screen.getByTestId('game-section-list')).toBeInTheDocument()
      expect(screen.queryByTestId('game-section-card')).not.toBeInTheDocument()
    })

    it('behavior: async - items are loaded via Promise and passed as itemsProp', async () => {
      const fetchFn = jest.fn(function () {
        return Promise.resolve([
          { id: 'a1', title: 'Async Game 1' },
          { id: 'a2', title: 'Async Game 2' },
        ])
      })

      render(<AsyncItemsHarness fetchFn={fetchFn} filtered={true} />)

      expect(screen.getByTestId('async-state')).toHaveTextContent('idle')

      fireEvent.click(screen.getByTestId('load-items'))

      expect(screen.getByTestId('async-state')).toHaveTextContent('loading')

      await waitFor(function () {
        expect(screen.getByTestId('async-state')).toHaveTextContent('loaded')
      })

      expect(screen.getByText('Async Game 1')).toBeInTheDocument()
      expect(screen.getByText('Async Game 2')).toBeInTheDocument()
    })

    it('behavior: async - promise rejects and error state is set', async () => {
      const fetchFn = jest.fn(function () {
        return Promise.reject(new Error('Network fail'))
      })

      render(<AsyncItemsHarness fetchFn={fetchFn} filtered={false} />)

      fireEvent.click(screen.getByTestId('load-items'))

      await waitFor(function () {
        expect(screen.getByTestId('async-state')).toHaveTextContent(
          'error:Network fail'
        )
      })
    })

    it('behavior: timers - jest.useFakeTimers + advanceTimersByTime toggles filtered mode', () => {
      jest.useFakeTimers()

      render(<TimerFilteredHarness delay={300} />)

      expect(screen.getByTestId('game-section-card')).toBeInTheDocument()
      expect(screen.queryByTestId('game-section-list')).not.toBeInTheDocument()

      act(() => {
        jest.advanceTimersByTime(299)
      })

      expect(screen.getByTestId('game-section-card')).toBeInTheDocument()

      act(() => {
        jest.advanceTimersByTime(1)
      })

      expect(screen.getByTestId('game-section-list')).toBeInTheDocument()
      expect(screen.queryByTestId('game-section-card')).not.toBeInTheDocument()

      jest.useRealTimers()
    })

    it('behavior: error boundary catches wrapped component error', () => {
      render(
        <ErrorBoundary fallback="Caught!">
          <BrokenGameSelection
            shouldThrow={true}
            filtered={false}
            items={[{ id: 'g1', title: 'Game 1' }]}
          />
        </ErrorBoundary>
      )

      expect(screen.getByText('Caught!')).toBeInTheDocument()
    })
  })

  // ========== 3. EDGE CASES ==========
  describe('Edge cases', () => {
    it('edge: itemsProp = undefined and GAMES empty would still render container', () => {
      const { container } = render(<GameSelection />)
      expect(container.firstChild).toBeInTheDocument()
    })

    it('edge: huge itemsProp list renders without crashing', () => {
      const items = []
      for (let i = 0; i < 50; i += 1) {
        items.push({ id: 'g' + i.toString(), title: 'Game ' + i.toString() })
      }

      render(<GameSelection filtered={true} items={items} />)

      const buttons = screen.getAllByTestId('list-item')
      expect(buttons.length).toBe(50)
    })

    it('edge: document.hidden = true should not crash render', () => {
      const originalHidden = Object.getOwnPropertyDescriptor(
        Document.prototype,
        'hidden'
      )

      Object.defineProperty(document, 'hidden', {
        configurable: true,
        get: function () {
          return true
        },
      })

      render(
        <GameSelection
          filtered={true}
          items={[{ id: 'g1', title: 'Game 1' }]}
        />
      )

      expect(screen.getByText('Game 1')).toBeInTheDocument()

      if (originalHidden) {
        Object.defineProperty(Document.prototype, 'hidden', originalHidden)
      }
    })

    it('edge: flapping async data - first reject, then resolve', async () => {
      const calls = [
        function () {
          return Promise.reject(new Error('First fail'))
        },
        function () {
          return Promise.resolve([{ id: 'ok', title: 'OK Game' }])
        },
      ]
      let index = 0
      const fetchFn = jest.fn(function () {
        const fn = calls[index]
        index += 1
        return fn()
      })

      const { rerender } = render(
        <AsyncItemsHarness fetchFn={fetchFn} filtered={true} />
      )

      fireEvent.click(screen.getByTestId('load-items'))

      await waitFor(function () {
        expect(screen.getByTestId('async-state')).toHaveTextContent(
          'error:First fail'
        )
      })

      index = 1
      rerender(<AsyncItemsHarness fetchFn={fetchFn} filtered={true} />)

      fireEvent.click(screen.getByTestId('load-items'))

      await waitFor(function () {
        expect(screen.getByTestId('async-state')).toHaveTextContent('loaded')
      })

      expect(screen.getByText('OK Game')).toBeInTheDocument()
    })

    it('edge: rapid prop changes stabilize correctly', () => {
      const { rerender } = render(
        <GameSelection filtered={false} items={[{ id: 'g1', title: 'V1' }]} />
      )

      expect(screen.getByText('V1')).toBeInTheDocument()

      rerender(
        <GameSelection
          filtered={true}
          items={[
            { id: 'g2', title: 'V2-1' },
            { id: 'g3', title: 'V2-2' },
          ]}
        />
      )

      expect(screen.getByText('V2-1')).toBeInTheDocument()
      expect(screen.getByText('V2-2')).toBeInTheDocument()
      expect(screen.queryByText('V1')).not.toBeInTheDocument()

      rerender(
        <GameSelection
          filtered={false}
          items={[{ id: 'g4', title: 'Final' }]}
        />
      )

      expect(screen.getByText('Final')).toBeInTheDocument()
    })
  })

  // ========== 4. GUARDS & CONDITIONAL RENDERING ==========
  describe('Guards & Conditional Rendering', () => {
    it('guard: items computation prefers itemsProp when non-empty', () => {
      render(
        <GameSelection
          filtered={true}
          items={[{ id: 'x1', title: 'External Only' }]}
        />
      )

      expect(screen.getByText('External Only')).toBeInTheDocument()

      const keys = Object.keys(GAMES)
      const expectedText =
        'T:' + GAMES[keys[0]].title + ':' + GAMES[keys[0]].title
      expect(screen.queryByText(expectedText)).not.toBeInTheDocument()
    })

    it('guard: items computation falls back to GAMES when itemsProp empty', () => {
      render(<GameSelection filtered={false} items={[]} />)

      const keys = Object.keys(GAMES)
      const expectedText =
        'T:' + GAMES[keys[0]].title + ':' + GAMES[keys[0]].title
      expect(screen.getByText(expectedText)).toBeInTheDocument()
    })

    it('guard: falls back to id when game config has no title', () => {
      const originalImpostor = GAMES.impostor
      try {
        GAMES.impostor = {}

        render(<GameSelection filtered={true} items={[]} />)

        expect(screen.getByText('T:impostor:impostor')).toBeInTheDocument()
      } finally {
        GAMES.impostor = originalImpostor
      }
    })

    it('guard: Box root has expected sx (mx, my, height)', () => {
      render(<GameSelection />)

      const box = screen.getByTestId('mui-box')
      const sx = JSON.parse(box.getAttribute('data-sx'))

      expect(sx.mx).toBe('20px')
      expect(sx.my).toBe('36px')
      expect(sx.height).toBe('100%')
    })

    it('guard: filtered flag exclusively decides between card and list rendering', () => {
      const { rerender } = render(
        <GameSelection
          filtered={false}
          items={[{ id: 'g1', title: 'Game 1' }]}
        />
      )

      expect(screen.getByTestId('game-section-card')).toBeInTheDocument()
      expect(screen.queryByTestId('game-section-list')).not.toBeInTheDocument()

      rerender(
        <GameSelection
          filtered={true}
          items={[{ id: 'g1', title: 'Game 1' }]}
        />
      )

      expect(screen.getByTestId('game-section-list')).toBeInTheDocument()
      expect(screen.queryByTestId('game-section-card')).not.toBeInTheDocument()
    })
  })

  // ========== 5. QUALITY CHECKS ==========
  describe('Quality checks', () => {
    it('quality: multiple GameSelection instances render independently', () => {
      render(
        <div>
          <GameSelection
            filtered={false}
            items={[{ id: 'g1', title: 'First List Game' }]}
          />
          <GameSelection
            filtered={true}
            items={[{ id: 'g2', title: 'Second List Game' }]}
          />
        </div>
      )

      expect(screen.getByText('First List Game')).toBeInTheDocument()
      expect(screen.getByText('Second List Game')).toBeInTheDocument()
    })

    it('quality: unmount does not throw', () => {
      const { unmount } = render(
        <GameSelection
          filtered={false}
          items={[{ id: 'g1', title: 'Game 1' }]}
        />
      )

      expect(function () {
        unmount()
      }).not.toThrow()
    })

    it('quality: re-mounting after unmount works correctly', () => {
      const { unmount } = render(
        <GameSelection filtered={true} items={[{ id: 'g1', title: 'First' }]} />
      )

      unmount()

      render(
        <GameSelection
          filtered={false}
          items={[{ id: 'g2', title: 'Second' }]}
        />
      )

      expect(screen.getByText('Second')).toBeInTheDocument()
      expect(screen.queryByText('First')).not.toBeInTheDocument()
    })

    it('quality: routing helpers are called with correct arguments for multiple clicks', () => {
      const items = [
        { id: 'g1', title: 'Game 1' },
        { id: 'g2', title: 'Game 2' },
      ]

      render(<GameSelection filtered={false} items={items} />)

      const buttons = screen.getAllByTestId('card-item')
      fireEvent.click(buttons[0])
      fireEvent.click(buttons[1])

      expect(routes.game).toHaveBeenCalledTimes(2)
      expect(routes.game).toHaveBeenNthCalledWith(1, { id: 'g1' })
      expect(routes.game).toHaveBeenNthCalledWith(2, { id: 'g2' })

      expect(navigate).toHaveBeenCalledTimes(2)
      expect(navigate).toHaveBeenNthCalledWith(1, '/game/g1')
      expect(navigate).toHaveBeenNthCalledWith(2, '/game/g2')
    })
  })
})
