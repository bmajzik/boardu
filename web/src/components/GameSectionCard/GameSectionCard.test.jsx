import React, { useState, useEffect } from 'react'

import { render, screen, fireEvent, act } from '@testing-library/react'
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
      sx,
      comingSoon: _comingSoon,
      ...props
    }) {
      return React.createElement(
        'button',
        {
          'data-testid': 'game-card',
          'data-sx': JSON.stringify(sx),
          onClick,
          ...props,
        },
        children
      )
    },
  }
})

// ---- Mock GameSectionCardDots ----
jest.mock('src/components/GameSectionCardDots/GameSectionCardDots', () => {
  const React = require('react')
  return {
    __esModule: true,
    default: function MockGameSectionCardDots({ count, active, onSelect }) {
      return React.createElement(
        'div',
        {
          'data-testid': 'game-section-card-dots',
          'data-count': String(count),
          'data-active': String(active),
        },
        React.createElement(
          'button',
          {
            'data-testid': 'dots-select',
            onClick: function () {
              if (onSelect) onSelect(0)
            },
          },
          'Select'
        )
      )
    },
  }
})

// ---- Mock useSwipeCarousel hook ----
const mockUseSwipeCarousel = jest.fn()

jest.mock('src/hooks/useSwipeCarousel/useSwipeCarousel', () => ({
  __esModule: true,
  useSwipeCarousel: (config) => mockUseSwipeCarousel(config),
}))

// ---- Mock @mui/material/styles ----
jest.mock('@mui/material/styles', () => {
  const React = require('react')
  const mockTheme = {}
  return {
    styled: (Component) => (styles) => {
      // Return a wrapper component that passes styles as sx prop
      return function StyledComponent(props) {
        // If styles is a function, call it with props to get the actual styles
        const sx = typeof styles === 'function' ? styles(props) : styles
        return React.createElement(Component, { ...props, sx })
      }
    },
    createTheme: jest.fn(() => mockTheme),
  }
})

// ---- Component under test ----
import GameSectionCard from './GameSectionCard'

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

function BrokenGameSectionCard(props) {
  if (props.shouldThrow) {
    throw new Error('Boom')
  }
  return React.createElement(GameSectionCard, props)
}

function TimerItemsHarness({ initialItems, updatedItems, delay }) {
  const [items, setItems] = useState(initialItems)

  useEffect(
    function () {
      const id = setTimeout(function () {
        setItems(updatedItems)
      }, delay)

      return function () {
        clearTimeout(id)
      }
    },
    [delay, updatedItems]
  )

  return <GameSectionCard items={items} />
}

// Helper to create a consistent mocked swipe config
function createSwipeConfig(overrides = {}) {
  return {
    idx: 0,
    goTo: jest.fn(),
    slideW: 0,
    containerProps: { tabIndex: 0 },
    trackStyle: {
      display: 'flex',
      gap: '32px',
      willChange: 'transform',
      transform: 'translateX(0px)',
      transition: 'transform 260ms ease',
      height: '100%',
    },
    overscrollBeyond: false,
    overscrollSide: 'start',
    lastDragDistanceRef: { current: 0 },
    ...overrides,
  }
}

// --------------------------------- TESTS ---------------------------------
describe('GameSectionCard - @testing-library/react', () => {
  const originalError = console.error

  beforeAll(() => {
    console.error = jest.fn(function () {
      const errorString =
        arguments[0] && arguments[0].toString ? arguments[0].toString() : ''

      if (
        errorString.indexOf('Error: Uncaught') !== -1 ||
        errorString.indexOf('The above error occurred') !== -1 ||
        errorString.indexOf('React will try to recreate') !== -1 ||
        errorString.indexOf('React does not recognize the') !== -1 // Suppress styled-components prop warnings
      ) {
        return
      }

      originalError.apply(console, arguments)
    })
  })

  afterAll(() => {
    console.error = originalError
  })

  beforeEach(() => {
    mockUseSwipeCarousel.mockImplementation((config) =>
      createSwipeConfig({
        trackStyle: {
          display: 'flex',
          gap: `${config.gap}px`,
          willChange: 'transform',
          transform: 'translateX(0px)',
          transition: 'transform 260ms ease',
          height: '100%',
        },
      })
    )
  })

  afterEach(() => {
    jest.clearAllMocks()
    jest.useRealTimers()
  })

  // ========== 1. SNAPSHOT TESTS ==========
  describe('Snapshots', () => {
    it('snapshot: default props with no items -> placeholder slide', () => {
      const { container } = render(<GameSectionCard />)
      expect(container.firstChild).toMatchSnapshot('default-placeholder-slide')
    })

    it('snapshot: single real item', () => {
      const { container } = render(
        <GameSectionCard items={[{ id: 'g1', title: 'Game 1' }]} />
      )
      expect(container.firstChild).toMatchSnapshot('single-item')
    })

    it('snapshot: multiple items', () => {
      const { container } = render(
        <GameSectionCard
          items={[
            { id: 'g1', title: 'Game 1' },
            { id: 'g2', title: 'Game 2' },
          ]}
        />
      )
      expect(container.firstChild).toMatchSnapshot('multiple-items')
    })

    it('snapshot: overscroll indicator visible on start side (snapshot only)', () => {
      mockUseSwipeCarousel.mockImplementation(() =>
        createSwipeConfig({
          overscrollBeyond: true,
          overscrollSide: 'start',
        })
      )

      const { container } = render(
        <GameSectionCard items={[{ id: 'g1', title: 'Game 1' }]} />
      )

      expect(container.firstChild).toMatchSnapshot('overscroll-start')
    })

    it('snapshot: overscroll indicator visible on end side (snapshot only)', () => {
      mockUseSwipeCarousel.mockImplementation(() =>
        createSwipeConfig({
          overscrollBeyond: true,
          overscrollSide: 'end',
        })
      )

      const { container } = render(
        <GameSectionCard items={[{ id: 'g1', title: 'Game 1' }]} />
      )

      expect(container.firstChild).toMatchSnapshot('overscroll-end')
    })

    it('snapshot: prop variants matrix', () => {
      const variants = [
        { items: [] },
        { items: [{ id: 'a1', title: 'A1' }] },
        {
          items: [
            { id: 'b1', title: 'B1' },
            { id: 'b2', title: 'B2' },
          ],
        },
      ]

      variants.forEach(function (props, idx) {
        const { container } = render(<GameSectionCard {...props} />)
        expect(container.firstChild).toMatchSnapshot(
          'prop-variant-' + idx.toString()
        )
      })
    })

    it('snapshot: error boundary fallback when wrapped component throws', () => {
      const { container } = render(
        <ErrorBoundary fallback="EB Fallback">
          <BrokenGameSectionCard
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
    it('behavior: uses placeholder slide when items is empty', () => {
      render(<GameSectionCard />)

      const cards = screen.getAllByTestId('game-card')
      expect(cards.length).toBe(1)

      const textNodes = screen.getAllByTestId('mui-typography')
      expect(textNodes[0]).toHaveTextContent('')
    })

    it('behavior: renders one GameCard per slide when items provided', () => {
      render(
        <GameSectionCard
          items={[
            { id: 'g1', title: 'Game 1' },
            { id: 'g2', title: 'Game 2' },
          ]}
        />
      )

      const cards = screen.getAllByTestId('game-card')
      expect(cards.length).toBe(2)

      expect(screen.getByText('Game 1')).toBeInTheDocument()
      expect(screen.getByText('Game 2')).toBeInTheDocument()
    })

    it('behavior: clicking GameCard with valid id calls onOpenGame with correct object', () => {
      const onOpenGame = jest.fn()

      render(
        <GameSectionCard
          onOpenGame={onOpenGame}
          items={[
            { id: 'g1', title: 'Game 1' },
            { id: 'g2', title: 'Game 2' },
          ]}
        />
      )

      const cards = screen.getAllByTestId('game-card')
      fireEvent.click(cards[1])

      expect(onOpenGame).toHaveBeenCalledTimes(1)
      expect(onOpenGame).toHaveBeenCalledWith({
        id: 'g2',
        title: 'Game 2',
      })
    })

    it('behavior: clicking placeholder slide does not call onOpenGame', () => {
      const onOpenGame = jest.fn()

      render(<GameSectionCard onOpenGame={onOpenGame} items={[]} />)

      const cards = screen.getAllByTestId('game-card')
      fireEvent.click(cards[0])

      expect(onOpenGame).not.toHaveBeenCalled()
    })

    it('behavior: clicking GameCard does not crash when onOpenGame is undefined', () => {
      render(<GameSectionCard items={[{ id: 'g1', title: 'Game 1' }]} />)

      const cards = screen.getAllByTestId('game-card')

      expect(function () {
        fireEvent.click(cards[0])
      }).not.toThrow()
    })

    it('behavior: clicking GameCard after drag (> 10px) does not call onOpenGame', () => {
      const onOpenGame = jest.fn()
      const lastDragDistanceRef = { current: 15 } // Simulate drag > 10px

      mockUseSwipeCarousel.mockImplementation(() =>
        createSwipeConfig({
          lastDragDistanceRef,
        })
      )

      render(
        <GameSectionCard
          onOpenGame={onOpenGame}
          items={[{ id: 'g1', title: 'Game 1' }]}
        />
      )

      const cards = screen.getAllByTestId('game-card')
      fireEvent.click(cards[0])

      // Should not call onOpenGame because drag was detected
      expect(onOpenGame).not.toHaveBeenCalled()
      // Should reset the drag distance
      expect(lastDragDistanceRef.current).toBe(0)
    })

    it('behavior: clicking GameCard when disabled does not call onOpenGame', () => {
      const onOpenGame = jest.fn()

      render(
        <GameSectionCard
          onOpenGame={onOpenGame}
          items={[{ id: 'g1', title: 'Game 1' }]}
          disabled={true}
        />
      )

      const cards = screen.getAllByTestId('game-card')
      fireEvent.click(cards[0])

      // Should not call onOpenGame because component is disabled
      expect(onOpenGame).not.toHaveBeenCalled()
    })

    it('behavior: clicking GameCard with comingSoon flag does not call onOpenGame', () => {
      const onOpenGame = jest.fn()

      render(
        <GameSectionCard
          onOpenGame={onOpenGame}
          items={[{ id: 'g1', title: 'Coming Soon Game', comingSoon: true }]}
        />
      )

      const cards = screen.getAllByTestId('game-card')
      fireEvent.click(cards[0])

      // Should not call onOpenGame because game has comingSoon flag
      expect(onOpenGame).not.toHaveBeenCalled()
    })

    it('behavior: GameSectionCardDots receives correct count and exposes active index', () => {
      mockUseSwipeCarousel.mockImplementation(() =>
        createSwipeConfig({
          idx: 2,
        })
      )

      render(
        <GameSectionCard
          items={[
            { id: 'g1', title: 'Game 1' },
            { id: 'g2', title: 'Game 2' },
            { id: 'g3', title: 'Game 3' },
          ]}
        />
      )

      const dots = screen.getByTestId('game-section-card-dots')
      expect(dots).toHaveAttribute('data-count', '3')
      expect(dots).toHaveAttribute('data-active', '2')

      const dotsButton = screen.getByTestId('dots-select')
      fireEvent.click(dotsButton)
    })

    it('behavior: overscroll indicator is not rendered when overscrollBeyond=false (default)', () => {
      render(<GameSectionCard items={[{ id: 'g1', title: 'Game 1' }]} />)

      expect(
        screen.queryByRole('img', { name: 'easterEgg' })
      ).not.toBeInTheDocument()
    })

    it('behavior: error boundary catches wrapped component error', () => {
      render(
        <ErrorBoundary fallback="Caught!">
          <BrokenGameSectionCard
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
    it('edge: large number of items renders without crashing', () => {
      const items = []
      for (let i = 0; i < 50; i += 1) {
        items.push({ id: 'g' + i.toString(), title: 'Game ' + i.toString() })
      }

      render(<GameSectionCard items={items} />)

      const cards = screen.getAllByTestId('game-card')
      expect(cards.length).toBe(50)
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

      render(<GameSectionCard items={[{ id: 'g1', title: 'Game 1' }]} />)

      expect(screen.getByText('Game 1')).toBeInTheDocument()

      if (originalHidden) {
        Object.defineProperty(Document.prototype, 'hidden', originalHidden)
      }
    })

    it('edge: rapid prop changes (items) stabilize correctly', () => {
      const { rerender } = render(
        <GameSectionCard items={[{ id: 'g1', title: 'V1' }]} />
      )

      expect(screen.getByText('V1')).toBeInTheDocument()

      rerender(
        <GameSectionCard
          items={[
            { id: 'g2', title: 'V2-1' },
            { id: 'g3', title: 'V2-2' },
          ]}
        />
      )

      expect(screen.getByText('V2-1')).toBeInTheDocument()
      expect(screen.getByText('V2-2')).toBeInTheDocument()
      expect(screen.queryByText('V1')).not.toBeInTheDocument()

      rerender(<GameSectionCard items={[{ id: 'g4', title: 'Final' }]} />)

      expect(screen.getByText('Final')).toBeInTheDocument()
    })

    it('edge: uses array index as key when id is undefined', () => {
      const items = [
        { id: undefined, title: 'NoId 1' },
        { id: null, title: 'NoId 2' },
      ]

      expect(function () {
        render(<GameSectionCard items={items} />)
      }).not.toThrow()

      expect(screen.getByText('NoId 1')).toBeInTheDocument()
      expect(screen.getByText('NoId 2')).toBeInTheDocument()
    })
  })

  // ========== 4. GUARDS & STYLING ==========
  describe('Guards & Styling', () => {
    it('guard: root Box has base layout sx', () => {
      render(<GameSectionCard items={[{ id: 'g1', title: 'Game 1' }]} />)

      const boxes = screen.getAllByTestId('mui-box')
      const rootBox = boxes[0]
      const sx = JSON.parse(rootBox.getAttribute('data-sx'))

      expect(sx.position).toBe('relative')
      expect(sx.height).toBe('100%')
      expect(sx.touchAction).toBe('pan-y')
      expect(sx.userSelect).toBe('none')
      expect(sx.WebkitUserSelect).toBe('none')
      expect(sx.cursor).toBe('grab')
      expect(sx.outline).toBe('none')
    })

    it('guard: track Box uses trackStyle from hook (gap, display)', () => {
      render(<GameSectionCard items={[{ id: 'g1', title: 'Game 1' }]} />)

      const boxes = screen.getAllByTestId('mui-box')
      const trackBox = boxes[1]
      const sx = JSON.parse(trackBox.getAttribute('data-sx'))

      expect(sx.display).toBe('flex')
      expect(sx.gap).toBe('32px')
    })

    it('guard: slide container Box uses width="100%" when slideW is falsy', () => {
      mockUseSwipeCarousel.mockImplementation(() =>
        createSwipeConfig({ slideW: 0 })
      )

      render(
        <GameSectionCard
          items={[
            { id: 'g1', title: 'Game 1' },
            { id: 'g2', title: 'Game 2' },
          ]}
        />
      )

      const boxes = screen.getAllByTestId('mui-box')
      const slideBox = boxes[2]
      const sx = JSON.parse(slideBox.getAttribute('data-sx'))

      expect(sx.width).toBe('100%')
    })

    it('guard: GameCard cursor is "pointer" when game id is truthy, "default" when falsy', () => {
      render(
        <>
          <GameSectionCard items={[{ id: 'g1', title: 'Game 1' }]} />
          <GameSectionCard items={[{ id: '', title: 'Placeholder' }]} />
        </>
      )

      const cards = screen.getAllByTestId('game-card')
      const sx1 = JSON.parse(cards[0].getAttribute('data-sx'))
      const sx2 = JSON.parse(cards[1].getAttribute('data-sx'))

      expect(sx1.cursor).toBe('pointer')
      expect(sx2.cursor).toBe('default')
    })

    it('guard: GameCard with comingSoon flag has cursor "default"', () => {
      render(
        <GameSectionCard
          items={[{ id: 'g1', title: 'Coming Soon', comingSoon: true }]}
        />
      )

      const card = screen.getByTestId('game-card')
      const sx = JSON.parse(card.getAttribute('data-sx'))

      expect(sx.cursor).toBe('default')
    })

    it('guard: Typography for game title uses variant "h2" and centered text', () => {
      render(<GameSectionCard items={[{ id: 'g1', title: 'Game 1' }]} />)

      const typo = screen.getByTestId('mui-typography')
      expect(typo).toHaveAttribute('data-variant', 'h2')

      const sx = JSON.parse(typo.getAttribute('data-sx'))
      expect(sx.textAlign).toBe('center')
    })
  })

  // ========== 5. QUALITY CHECKS ==========
  describe('Quality checks', () => {
    it('quality: multiple GameSectionCard instances render independently', () => {
      render(
        <div>
          <GameSectionCard items={[{ id: 'g1', title: 'First' }]} />
          <GameSectionCard items={[{ id: 'g2', title: 'Second' }]} />
        </div>
      )

      expect(screen.getByText('First')).toBeInTheDocument()
      expect(screen.getByText('Second')).toBeInTheDocument()
    })

    it('quality: unmount does not throw', () => {
      const { unmount } = render(
        <GameSectionCard items={[{ id: 'g1', title: 'Game 1' }]} />
      )

      expect(function () {
        unmount()
      }).not.toThrow()
    })

    it('quality: re-mounting after unmount works correctly', () => {
      const { unmount } = render(
        <GameSectionCard items={[{ id: 'g1', title: 'First' }]} />
      )

      unmount()

      render(<GameSectionCard items={[{ id: 'g2', title: 'Second' }]} />)

      expect(screen.getByText('Second')).toBeInTheDocument()
      expect(screen.queryByText('First')).not.toBeInTheDocument()
    })

    it('quality: timers - jest.useFakeTimers + advanceTimersByTime re-renders with updated items', () => {
      jest.useFakeTimers()

      const initialItems = [{ id: 'g1', title: 'Initial' }]
      const updatedItems = [{ id: 'g2', title: 'Updated' }]

      render(
        <TimerItemsHarness
          initialItems={initialItems}
          updatedItems={updatedItems}
          delay={300}
        />
      )

      expect(screen.getByText('Initial')).toBeInTheDocument()

      act(function () {
        jest.advanceTimersByTime(300)
      })

      expect(screen.getByText('Updated')).toBeInTheDocument()

      jest.useRealTimers()
    })
  })
})
