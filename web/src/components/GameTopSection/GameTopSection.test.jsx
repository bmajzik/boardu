import React from 'react'

import { render, screen, fireEvent } from '@testing-library/react'
import '@testing-library/jest-dom'

// ---- Mock (navigate + routes.home) ----
const mockNavigate = jest.fn()
const mockRoutesHome = jest.fn(() => '/home')

jest.mock('@redwoodjs/router', () => ({
  __esModule: true,
  navigate: (...args) => mockNavigate(...args),
  routes: {
    home: (...args) => mockRoutesHome(...args),
  },
}))

// ---- Mock @mui/material ----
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
    Typography: function TypographyMock({
      children,
      variant,
      align,
      id,
      sx,
      ...props
    }) {
      return React.createElement(
        'div',
        {
          'data-testid': 'mui-typography',
          'data-variant': variant,
          'data-align': align,
          id,
          'data-sx': JSON.stringify(sx),
          ...props,
        },
        children
      )
    },
    Modal: function ModalMock({
      open,
      onClose,
      children,
      closeAfterTransition: _closeAfterTransition,
      slotProps: _slotProps,
      ...props
    }) {
      return React.createElement(
        'div',
        {
          'data-testid': 'mui-modal',
          'data-open': open ? 'true' : 'false',
          onClick: onClose,
          ...props,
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

// ---- Mock icons ----
jest.mock('@mui/icons-material/ArrowBackIosNew', () => {
  const React = require('react')
  return {
    __esModule: true,
    default: function ArrowBackIconMock() {
      return React.createElement('span', { 'data-testid': 'icon-back' })
    },
  }
})

jest.mock('@mui/icons-material/InfoOutlined', () => {
  const React = require('react')
  return {
    __esModule: true,
    default: function InfoIconMock() {
      return React.createElement('span', { 'data-testid': 'icon-info' })
    },
  }
})

// ---- Mock react-i18next ----
jest.mock('react-i18next', () => {
  const React = require('react')
  return {
    __esModule: true,
    useTranslation: () => ({
      t: (key) => `T:${key}`,
      i18n: {},
      ready: true,
    }),
    Trans: (props) => React.createElement('span', null, props.children),
  }
})

// ---- Mock Metadata ----
jest.mock('@redwoodjs/web', () => {
  const React = require('react')
  return {
    __esModule: true,
    Metadata: ({ title, description }) =>
      React.createElement('meta', {
        'data-testid': 'metadata',
        'data-title': title,
        'data-description': description,
      }),
  }
})

// ---- Mock ButtonBar ----
jest.mock(
  'src/components/ButtonBar/ButtonBar',
  () => {
    const React = require('react')
    return {
      __esModule: true,
      default: function ButtonBarMock({ left, right }) {
        return React.createElement(
          'div',
          { 'data-testid': 'button-bar' },
          React.createElement(
            'div',
            { 'data-testid': 'button-bar-left' },
            left
          ),
          React.createElement(
            'div',
            { 'data-testid': 'button-bar-right' },
            right
          )
        )
      },
    }
  },
  { virtual: true }
)

// ---- Mock ui Button ----
jest.mock(
  'src/ui/Button/Button',
  () => {
    const React = require('react')
    return {
      __esModule: true,
      default: function UIButtonMock({
        children,
        onClick,
        type,
        'aria-label': ariaLabel,
        color,
        icon,
      }) {
        return React.createElement(
          'button',
          {
            'data-testid': 'ui-button',
            'data-type': type || 'default',
            'data-color': color || 'default',
            'aria-label': ariaLabel,
            type: 'button',
            onClick,
          },
          icon || children
        )
      },
    }
  },
  { virtual: true }
)

// ---- Component import ----
import GameTopSection from './GameTopSection'

// --------------------------------- TESTS ---------------------------------
describe('GameTopSection - @testing-library/react', () => {
  afterEach(() => {
    jest.clearAllMocks()
  })

  // ========== 1. SNAPSHOT TESTS ==========
  describe('Snapshots', () => {
    it('snapshot: showInfo=true, with infoContent (with dialog option)', () => {
      const { container } = render(
        <GameTopSection
          metaTitle="Lobby Meta"
          showInfo
          infoContent="Some info text"
        >
          <div>Children content</div>
        </GameTopSection>
      )

      expect(container.firstChild).toMatchSnapshot(
        'host-info-and-dialog-available'
      )
    })

    it('snapshot: showInfo=false -> no info button, no dialog', () => {
      const { container } = render(
        <GameTopSection
          metaTitle="NoInfo Meta"
          showInfo={false}
          infoContent="Should not show"
        >
          <div>Children</div>
        </GameTopSection>
      )

      expect(container.firstChild).toMatchSnapshot('showInfo-false')
    })

    it('snapshot: showInfo=true, but infoContent falsy -> no dialog', () => {
      const { container } = render(
        <GameTopSection metaTitle="NoContent Meta" showInfo>
          <div>Children</div>
        </GameTopSection>
      )

      expect(container.firstChild).toMatchSnapshot('showInfo-true-no-content')
    })
  })

  // ========== 2. BEHAVIOR TESTS ==========
  describe('Behavior', () => {
    it('behavior: Metadata metaTitle + "Game-page" description', () => {
      render(
        <GameTopSection metaTitle="Meta Title">
          <div>Child</div>
        </GameTopSection>
      )

      const meta = screen.getByTestId('metadata')
      expect(meta).toHaveAttribute('data-title', 'Meta Title')
      expect(meta).toHaveAttribute('data-description', 'Game-page')
    })

    it('behavior: children appear properly in the content box', () => {
      render(
        <GameTopSection metaTitle="Meta">
          <div data-testid="inner-child">Inner content</div>
        </GameTopSection>
      )

      expect(screen.getByTestId('inner-child')).toBeInTheDocument()
    })

    it('behavior: back button calls the received onBack handler', () => {
      const onBack = jest.fn()

      render(
        <GameTopSection metaTitle="Meta" onBack={onBack}>
          <div>Child</div>
        </GameTopSection>
      )

      const backButton = screen.getByLabelText('T:back')
      fireEvent.click(backButton)

      expect(onBack).toHaveBeenCalledTimes(1)
      expect(mockRoutesHome).not.toHaveBeenCalled()
      expect(mockNavigate).not.toHaveBeenCalled()
    })

    it('behavior: back button calls navigate(routes.home()) as fallback if onBack is not specified', () => {
      render(
        <GameTopSection metaTitle="Meta default back">
          <div>Child</div>
        </GameTopSection>
      )

      const backButton = screen.getByLabelText('T:back')
      fireEvent.click(backButton)

      expect(mockRoutesHome).toHaveBeenCalledTimes(1)
      expect(mockNavigate).toHaveBeenCalledTimes(1)
      expect(mockNavigate).toHaveBeenCalledWith('/home')
    })

    it('behavior: info button opens dialog (infoContent visible)', () => {
      render(
        <GameTopSection
          metaTitle="Meta"
          showInfo
          infoContent="Dialog info text"
        >
          <div>Child</div>
        </GameTopSection>
      )

      const infoButton = screen.getByLabelText('T:info')
      fireEvent.click(infoButton)

      expect(screen.getByText('Dialog info text')).toBeInTheDocument()
      expect(screen.getByText('T:close')).toBeInTheDocument()
    })

    it('behavior: close button closing logic is called', () => {
      render(
        <GameTopSection metaTitle="Meta" showInfo infoContent="Close me">
          <div>Child</div>
        </GameTopSection>
      )

      const infoButton = screen.getByLabelText('T:info')
      fireEvent.click(infoButton)

      expect(screen.getByText('Close me')).toBeInTheDocument()

      const closeButton = screen.getByText('T:close')
      expect(() => fireEvent.click(closeButton)).not.toThrow()
      expect(screen.getByText('Close me')).toBeInTheDocument()
    })

    it('behavior: showInfo=false - no info button, no dialog', () => {
      render(
        <GameTopSection
          metaTitle="Meta"
          showInfo={false}
          infoContent="Should not show"
        >
          <div>Child</div>
        </GameTopSection>
      )

      expect(screen.queryByLabelText('T:info')).not.toBeInTheDocument()
      expect(screen.queryByText('Should not show')).not.toBeInTheDocument()
    })

    it('behavior: showInfo=true, but infoContent is false - there is an info button, but there is no content after clicking', () => {
      render(
        <GameTopSection metaTitle="Meta" showInfo>
          <div>Child</div>
        </GameTopSection>
      )

      const infoButton = screen.getByLabelText('T:info')
      expect(infoButton).toBeInTheDocument()

      fireEvent.click(infoButton)

      expect(screen.queryByText('T:close')).not.toBeInTheDocument()
    })
  })

  // ========== 3. EDGE CASES ==========
  describe('Edge cases', () => {
    it('edge: document.hidden = true esetén sem crashel a render', () => {
      const originalHidden = Object.getOwnPropertyDescriptor(
        Document.prototype,
        'hidden'
      )

      Object.defineProperty(document, 'hidden', {
        configurable: true,
        get: () => true,
      })

      render(
        <GameTopSection metaTitle="Hidden doc">
          <div>Child</div>
        </GameTopSection>
      )

      expect(screen.getByTestId('button-bar')).toBeInTheDocument()

      if (originalHidden) {
        Object.defineProperty(Document.prototype, 'hidden', originalHidden)
      }
    })
  })

  // ========== 4. GUARDS & CONDITIONAL RENDERING ==========
  describe('Guards & Styling', () => {
    it('guard: content Box layout sx (mt, p, display, flexDirection, minHeight)', () => {
      render(
        <GameTopSection metaTitle="Meta">
          <div>Child</div>
        </GameTopSection>
      )

      const boxes = screen.getAllByTestId('mui-box')
      const contentBox = boxes[0]
      const sx = JSON.parse(contentBox.getAttribute('data-sx'))

      expect(sx.mt).toBe(2)
      expect(sx.p).toBe(3)
      expect(sx.display).toBe('flex')
      expect(sx.flexDirection).toBe('column')
      expect(sx.minHeight).toBe('calc(var(--vh, 1vh) * 100)')
    })
  })

  // ========== 5. ADDITIONAL QUALITY CHECKS ==========
  describe('Quality checks', () => {
    it('quality: multiple GameTopSection instances render independently', () => {
      render(
        <div>
          <GameTopSection metaTitle="First" showInfo={false}>
            <div data-testid="child-first">First child</div>
          </GameTopSection>
          <GameTopSection metaTitle="Second" showInfo>
            <div data-testid="child-second">Second child</div>
          </GameTopSection>
        </div>
      )

      expect(screen.getByTestId('child-first')).toBeInTheDocument()
      expect(screen.getByTestId('child-second')).toBeInTheDocument()
    })

    it('quality: unmount does not throw an error', () => {
      const { unmount } = render(
        <GameTopSection metaTitle="Meta">
          <div>Child</div>
        </GameTopSection>
      )

      expect(() => unmount()).not.toThrow()
    })

    it('quality: works fine after re-mount', () => {
      const { unmount } = render(
        <GameTopSection metaTitle="First">
          <div>First</div>
        </GameTopSection>
      )

      unmount()

      render(
        <GameTopSection metaTitle="Second">
          <div>Second</div>
        </GameTopSection>
      )

      const meta = screen.getByTestId('metadata')
      expect(meta).toHaveAttribute('data-title', 'Second')
      expect(screen.getByText('Second')).toBeInTheDocument()
    })
  })
})
