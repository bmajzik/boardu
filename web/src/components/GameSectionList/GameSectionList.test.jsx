import React from 'react'

import { render, screen, fireEvent } from '@testing-library/react'
import '@testing-library/jest-dom'

// ---- Mock MUI components ----
jest.mock('@mui/material', () => {
  const React = require('react')

  return {
    Stack: function StackMock({ children, spacing, ...props }) {
      return React.createElement(
        'div',
        {
          'data-testid': 'mui-stack',
          'data-spacing': spacing,
          ...props,
        },
        children
      )
    },
    Typography: function TypographyMock({ children, variant, sx, ...props }) {
      return React.createElement(
        'div',
        {
          'data-testid': 'mui-typography',
          'data-variant': variant,
          'data-sx': JSON.stringify(sx),
          ...props,
        },
        children
      )
    },
  }
})

// ---- Mock GameCard ----
jest.mock('src/components/GameCard/GameCard', () => {
  const React = require('react')

  return {
    __esModule: true,
    default: function MockGameCard({
      children,
      onClick,
      role,
      tabIndex,
      sx,
      compact: _compact,
      comingSoon: _comingSoon,
      ...props
    }) {
      return React.createElement(
        'button',
        {
          'data-testid': 'game-card',
          'data-role': role,
          'data-tabindex': tabIndex,
          'data-sx': JSON.stringify(sx),
          onClick,
          role,
          tabIndex,
          // IMPORTANT: do not spread `compact` or `comingSoon` onto the button → avoids DOM warning
          ...props,
        },
        children
      )
    },
  }
})

// ---- Component under test ----
import GameSectionList from './GameSectionList'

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

function BrokenGameSectionList(props) {
  if (props.shouldThrow) {
    throw new Error('Boom')
  }
  return React.createElement(GameSectionList, props)
}

// --------------------------------- TESTS ---------------------------------
describe('GameSectionList - @testing-library/react', () => {
  const originalError = console.error

  beforeAll(() => {
    console.error = jest.fn(function (...args) {
      const errorString = args[0] && args[0].toString ? args[0].toString() : ''

      // Ignore React "Uncaught error in ErrorBoundary" noise
      // and key warnings from the "missing id" edge-case test
      if (
        errorString.includes('Error: Uncaught') ||
        errorString.includes('The above error occurred') ||
        errorString.includes('React will try to recreate') ||
        errorString.includes(
          'Each child in a list should have a unique "key" prop.'
        )
      ) {
        return
      }

      originalError.apply(console, args)
    })
  })

  afterAll(() => {
    console.error = originalError
  })

  afterEach(() => {
    jest.clearAllMocks()
  })

  // ========== 1. SNAPSHOT TESTS ==========
  describe('Snapshots', () => {
    it('snapshot: default props (empty items) renders Stack with no GameCards', () => {
      const { container } = render(<GameSectionList />)

      expect(container.firstChild).toMatchSnapshot('default-empty-items')
    })

    it('snapshot: single item', () => {
      const { container } = render(
        <GameSectionList
          items={[{ id: 'g1', title: 'Single Game' }]}
          onOpenGame={function () {}}
        />
      )

      expect(container.firstChild).toMatchSnapshot('single-item')
    })

    it('snapshot: multiple items', () => {
      const { container } = render(
        <GameSectionList
          items={[
            { id: 'g1', title: 'Game 1' },
            { id: 'g2', title: 'Game 2' },
          ]}
          onOpenGame={function () {}}
        />
      )

      expect(container.firstChild).toMatchSnapshot('multiple-items')
    })

    it('snapshot: error boundary fallback when wrapped component throws', () => {
      const { container } = render(
        <ErrorBoundary fallback="EB Fallback">
          <BrokenGameSectionList
            shouldThrow={true}
            items={[{ id: 'g1', title: 'Game 1' }]}
          />
        </ErrorBoundary>
      )

      expect(container.firstChild).toMatchSnapshot('error-boundary-fallback')
    })
  })

  // ========== 2. BEHAVIOR TESTS ==========
  describe('Behavior', () => {
    it('behavior: renders one GameCard per item', () => {
      const items = [
        { id: 'g1', title: 'Game 1' },
        { id: 'g2', title: 'Game 2' },
        { id: 'g3', title: 'Game 3' },
      ]

      render(<GameSectionList items={items} onOpenGame={function () {}} />)

      const cards = screen.getAllByTestId('game-card')
      expect(cards).toHaveLength(3)

      expect(screen.getByText('Game 1')).toBeInTheDocument()
      expect(screen.getByText('Game 2')).toBeInTheDocument()
      expect(screen.getByText('Game 3')).toBeInTheDocument()
    })

    it('behavior: clicking GameCard calls onOpenGame with correct item', () => {
      const onOpenGame = jest.fn()
      const items = [
        { id: 'g1', title: 'Game 1' },
        { id: 'g2', title: 'Game 2' },
      ]

      render(<GameSectionList items={items} onOpenGame={onOpenGame} />)

      const cards = screen.getAllByTestId('game-card')

      fireEvent.click(cards[1])

      expect(onOpenGame).toHaveBeenCalledTimes(1)
      expect(onOpenGame).toHaveBeenCalledWith({ id: 'g2', title: 'Game 2' })
    })

    it('behavior: clicking GameCard does not crash when onOpenGame is undefined', () => {
      const items = [{ id: 'g1', title: 'Game 1' }]

      render(<GameSectionList items={items} />)

      const card = screen.getByTestId('game-card')

      expect(() => {
        fireEvent.click(card)
      }).not.toThrow()
    })

    it('behavior: clicking GameCard when disabled does not call onOpenGame', () => {
      const onOpenGame = jest.fn()
      const items = [{ id: 'g1', title: 'Game 1' }]

      render(
        <GameSectionList
          items={items}
          onOpenGame={onOpenGame}
          disabled={true}
        />
      )

      const card = screen.getByTestId('game-card')
      fireEvent.click(card)

      // Should not call onOpenGame because component is disabled
      expect(onOpenGame).not.toHaveBeenCalled()
    })

    it('behavior: clicking item without id does not call onOpenGame', () => {
      const onOpenGame = jest.fn()
      const items = [{ title: 'No ID Game' }]

      render(<GameSectionList items={items} onOpenGame={onOpenGame} />)

      const card = screen.getByTestId('game-card')
      fireEvent.click(card)

      // Should not call onOpenGame because item has no id
      expect(onOpenGame).not.toHaveBeenCalled()
    })

    it('behavior: clicking item with comingSoon flag does not call onOpenGame', () => {
      const onOpenGame = jest.fn()
      const items = [{ id: 'g1', title: 'Coming Soon Game', comingSoon: true }]

      render(<GameSectionList items={items} onOpenGame={onOpenGame} />)

      const card = screen.getByTestId('game-card')
      fireEvent.click(card)

      // Should not call onOpenGame because item has comingSoon flag
      expect(onOpenGame).not.toHaveBeenCalled()
    })

    it('behavior: no GameCards are rendered when items is empty', () => {
      render(<GameSectionList items={[]} onOpenGame={function () {}} />)

      expect(screen.queryByTestId('game-card')).not.toBeInTheDocument()
    })

    it('behavior: error boundary catches wrapped component error', () => {
      render(
        <ErrorBoundary fallback="Caught!">
          <BrokenGameSectionList
            shouldThrow={true}
            items={[{ id: 'g1', title: 'Game 1' }]}
          />
        </ErrorBoundary>
      )

      expect(screen.getByText('Caught!')).toBeInTheDocument()
    })
  })

  // ========== 3. EDGE CASES ==========
  describe('Edge cases', () => {
    it('edge: items with duplicate titles but different ids still map correctly', () => {
      const onOpenGame = jest.fn()

      const items = [
        { id: 'g1', title: 'Same Title' },
        { id: 'g2', title: 'Same Title' },
      ]

      render(<GameSectionList items={items} onOpenGame={onOpenGame} />)

      const cards = screen.getAllByTestId('game-card')
      expect(cards).toHaveLength(2)

      fireEvent.click(cards[0])
      fireEvent.click(cards[1])

      expect(onOpenGame).toHaveBeenCalledTimes(2)
      expect(onOpenGame).toHaveBeenNthCalledWith(1, items[0])
      expect(onOpenGame).toHaveBeenNthCalledWith(2, items[1])
    })

    it('edge: large number of items renders without crashing', () => {
      const items = []
      for (let i = 0; i < 50; i += 1) {
        items.push({ id: 'g' + i.toString(), title: 'Game ' + i.toString() })
      }

      render(<GameSectionList items={items} onOpenGame={function () {}} />)

      const cards = screen.getAllByTestId('game-card')
      expect(cards).toHaveLength(50)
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
        <GameSectionList
          items={[{ id: 'g1', title: 'Game 1' }]}
          onOpenGame={function () {}}
        />
      )

      expect(screen.getByText('Game 1')).toBeInTheDocument()

      if (originalHidden) {
        Object.defineProperty(Document.prototype, 'hidden', originalHidden)
      }
    })

    it('edge: item with missing id still renders', () => {
      const items = [{ title: 'No ID 1' }]

      render(<GameSectionList items={items} onOpenGame={function () {}} />)

      expect(screen.getByText('No ID 1')).toBeInTheDocument()
    })
  })

  // ========== 4. GUARDS & STYLING ==========
  describe('Guards & Styling', () => {
    it('guard: Stack root has spacing=4', () => {
      render(
        <GameSectionList
          items={[{ id: 'g1', title: 'Game 1' }]}
          onOpenGame={function () {}}
        />
      )

      const stack = screen.getByTestId('mui-stack')
      expect(stack).toHaveAttribute('data-spacing', '4')
    })

    it('guard: Typography uses variant="body1" and left margin "27px"', () => {
      render(
        <GameSectionList
          items={[{ id: 'g1', title: 'Game 1' }]}
          onOpenGame={function () {}}
        />
      )

      const typo = screen.getByTestId('mui-typography')
      expect(typo).toHaveAttribute('data-variant', 'body1')

      const sx = JSON.parse(typo.getAttribute('data-sx'))
      expect(sx.ml).toBe('27px')
    })

    it('guard: GameCard always has role="button" and tabIndex=0, cursor pointer', () => {
      render(
        <GameSectionList
          items={[{ id: 'g1', title: 'Game 1' }]}
          onOpenGame={function () {}}
        />
      )

      const card = screen.getByTestId('game-card')
      expect(card).toHaveAttribute('data-role', 'button')
      expect(card).toHaveAttribute('data-tabindex', '0')

      const sx = JSON.parse(card.getAttribute('data-sx'))
      expect(sx.cursor).toBe('pointer')
    })

    it('guard: GameCard when disabled has tabIndex=-1, cursor not-allowed, pointerEvents none', () => {
      render(
        <GameSectionList
          items={[{ id: 'g1', title: 'Game 1' }]}
          onOpenGame={function () {}}
          disabled={true}
        />
      )

      const card = screen.getByTestId('game-card')
      expect(card).toHaveAttribute('data-tabindex', '-1')

      const sx = JSON.parse(card.getAttribute('data-sx'))
      expect(sx.cursor).toBe('not-allowed')
      expect(sx.pointerEvents).toBe('none')

      // Keyframes should set opacity to 0.5 when disabled
      expect(sx['@keyframes fadeIn']).toBeDefined()
      expect(sx['@keyframes fadeIn'].to.opacity).toBe(0.5)
    })

    it('guard: GameCard with no id has cursor default instead of pointer', () => {
      render(
        <GameSectionList
          items={[{ title: 'No ID Game' }]}
          onOpenGame={function () {}}
        />
      )

      const card = screen.getByTestId('game-card')
      const sx = JSON.parse(card.getAttribute('data-sx'))
      expect(sx.cursor).toBe('default')
    })

    it('guard: GameCard with comingSoon flag has cursor default, tabIndex=-1, pointerEvents none', () => {
      render(
        <GameSectionList
          items={[{ id: 'g1', title: 'Coming Soon', comingSoon: true }]}
          onOpenGame={function () {}}
        />
      )

      const card = screen.getByTestId('game-card')
      expect(card).toHaveAttribute('data-tabindex', '-1')

      const sx = JSON.parse(card.getAttribute('data-sx'))
      expect(sx.cursor).toBe('default')
      expect(sx.pointerEvents).toBe('none')
    })
  })

  // ========== 5. QUALITY CHECKS ==========
  describe('Quality checks', () => {
    it('quality: multiple GameSectionList instances render independently', () => {
      render(
        <div>
          <GameSectionList
            items={[{ id: 'g1', title: 'First List Game' }]}
            onOpenGame={function () {}}
          />
          <GameSectionList
            items={[{ id: 'g2', title: 'Second List Game' }]}
            onOpenGame={function () {}}
          />
        </div>
      )

      expect(screen.getByText('First List Game')).toBeInTheDocument()
      expect(screen.getByText('Second List Game')).toBeInTheDocument()
    })

    it('quality: unmount does not throw', () => {
      const { unmount } = render(
        <GameSectionList
          items={[{ id: 'g1', title: 'Game 1' }]}
          onOpenGame={function () {}}
        />
      )

      expect(() => {
        unmount()
      }).not.toThrow()
    })

    it('quality: re-mounting after unmount works correctly', () => {
      const { unmount } = render(
        <GameSectionList
          items={[{ id: 'g1', title: 'First' }]}
          onOpenGame={function () {}}
        />
      )

      unmount()

      render(
        <GameSectionList
          items={[{ id: 'g2', title: 'Second' }]}
          onOpenGame={function () {}}
        />
      )

      expect(screen.getByText('Second')).toBeInTheDocument()
      expect(screen.queryByText('First')).not.toBeInTheDocument()
    })
  })
})
