import React from 'react'

import { render, screen, fireEvent, within } from '@testing-library/react'
import '@testing-library/jest-dom'

// react-i18next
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

// MUI components – Box, Typography, Stack with forwardRef
jest.mock('@mui/material', () => {
  const React = require('react')

  const MockBox = React.forwardRef(function MockBox(
    { children, compact: _compact, ...props },
    ref
  ) {
    return React.createElement(
      'div',
      { 'data-testid': 'mui-box', ref, ...props },
      children
    )
  })

  const MockTypography = React.forwardRef(function MockTypography(
    { children, ...props },
    ref
  ) {
    return React.createElement(
      'p',
      { 'data-testid': 'mui-typography', ref, ...props },
      children
    )
  })

  const MockStack = React.forwardRef(function MockStack(
    { children, ...props },
    ref
  ) {
    return React.createElement(
      'div',
      { 'data-testid': 'mui-stack', ref, ...props },
      children
    )
  })

  return {
    Box: MockBox,
    Typography: MockTypography,
    Stack: MockStack,
    keyframes: function (strings, ...values) {
      return (
        'keyframes-' + strings.map((str, i) => str + (values[i] || '')).join('')
      )
    },
    Grow: ({ children, ...props }) =>
      React.createElement(
        'div',
        { 'data-testid': 'mui-grow', ...props },
        children
      ),
    Zoom: ({ children, key, ...props }) =>
      React.createElement(
        'div',
        { 'data-testid': 'mui-zoom', key, ...props },
        children
      ),
  }
})

// Mock @mui/material/styles
jest.mock('@mui/material/styles', () => {
  const mockTheme = {}
  return {
    styled: (component) => () => component,
    createTheme: jest.fn(() => mockTheme),
  }
})

// MUI icons
jest.mock('@mui/icons-material/ViewStream', () => {
  const React = require('react')
  return {
    __esModule: true,
    default: function MockViewStreamIcon() {
      return React.createElement('span', {
        'data-testid': 'view-stream-icon',
      })
    },
  }
})

jest.mock('@mui/icons-material/Settings', () => {
  const React = require('react')
  return {
    __esModule: true,
    default: function MockSettingsIcon() {
      return React.createElement('span', {
        'data-testid': 'settings-icon',
      })
    },
  }
})

// Redwood Metadata
jest.mock('@redwoodjs/web', () => {
  const React = require('react')
  return {
    Metadata: function MockMetadata({ title, description }) {
      return React.createElement(
        'div',
        {
          'data-testid': 'metadata',
          'data-title': title,
          'data-description': description,
        },
        null
      )
    },
  }
})

// isPlatform utility
jest.mock('src/utils/isPlatform/isPlatform', () => {
  return {
    isWebBrowser: jest.fn(() => false), // Simulate native app (not web)
    isNativeApp: jest.fn(() => true),
  }
})

// ButtonBar
jest.mock('src/components/ButtonBar/ButtonBar', () => {
  const React = require('react')
  return {
    __esModule: true,
    default: function MockButtonBar({ left, right }) {
      return React.createElement(
        'div',
        { 'data-testid': 'button-bar' },
        React.createElement('div', { 'data-testid': 'button-bar-left' }, left),
        React.createElement('div', { 'data-testid': 'button-bar-right' }, right)
      )
    },
  }
})

// SettingsCard – open + onClose to test
let mockLastSettingsCardProps

jest.mock('src/components/SettingsCard/SettingsCard', () => {
  const React = require('react')
  return {
    __esModule: true,
    default: function MockSettingsCard(props) {
      mockLastSettingsCardProps = props
      const { open, onClose } = props
      return React.createElement(
        'div',
        {
          'data-testid': 'settings-card',
          'data-open': open ? 'true' : 'false',
        },
        React.createElement(
          'button',
          {
            'data-testid': 'settings-card-close',
            onClick: onClose,
          },
          'CloseSettings'
        )
      )
    },
  }
})

// JoinGameDialog – for testing open + onClose
let mockLastJoinGameDialogProps

jest.mock('src/components/JoinGameDialog/JoinGameDialog', () => {
  const React = require('react')
  return {
    __esModule: true,
    default: function MockJoinGameDialog(props) {
      mockLastJoinGameDialogProps = props
      const { open, onClose } = props
      return React.createElement(
        'div',
        {
          'data-testid': 'join-game-dialog',
          'data-open': open ? 'true' : 'false',
        },
        React.createElement(
          'button',
          {
            'data-testid': 'join-dialog-close',
            onClick: onClose,
          },
          'CloseJoin'
        )
      )
    },
  }
})

// UI Button
jest.mock('src/ui/Button/Button', () => {
  const React = require('react')
  return {
    __esModule: true,
    default: function MockButton({ children, onClick, type, icon, ...props }) {
      const testId = type === 'icon' ? 'icon-button' : 'ui-button'
      return React.createElement(
        'button',
        {
          'data-testid': testId,
          'data-type': type || 'default',
          onClick,
          ...props,
        },
        icon,
        children
      )
    },
  }
})

// CardIcon – a branch of the filter icon
jest.mock('src/ui/CardIcon/CardIcon', () => {
  const React = require('react')
  return {
    __esModule: true,
    default: function MockCardIcon() {
      return React.createElement('span', {
        'data-testid': 'card-icon',
      })
    },
  }
})

// DownloadAppMessage
jest.mock('src/components/DownloadAppMessage/DownloadAppMessage', () => {
  const React = require('react')
  return {
    __esModule: true,
    default: function MockDownloadAppMessage({ forceShow }) {
      return React.createElement('div', {
        'data-testid': 'download-app-message',
        'data-force-show': forceShow ? 'true' : 'false',
      })
    },
  }
})

// IMPORTANT: We are NOT mocking GameSelection now, we are using the real component,
// so Jest doesn't have to look for a file for jest.mock.

import { isWebBrowser } from 'src/utils/isPlatform/isPlatform'

import HomePage from './HomePage'

// --------------------------------- TESTS ---------------------------------
describe('HomePage - @testing-library/react', () => {
  beforeEach(() => {
    mockLastSettingsCardProps = undefined
    mockLastJoinGameDialogProps = undefined
    // Reset isPlatform mock to default (native app)
    isWebBrowser.mockReturnValue(false)
  })

  // ========== 1. SNAPSHOT TESTS ==========
  describe('Snapshots', () => {
    it('snapshot: base render', () => {
      const { container } = render(<HomePage />)
      expect(container.firstChild).toMatchSnapshot('home-page-initial')
    })
  })

  // ========== 2. BEHAVIOR TESTS ==========
  describe('Render & behavior', () => {
    it('Metadata is rendered with the title Home', () => {
      render(<HomePage />)

      const meta = screen.getByTestId('metadata')
      expect(meta).toHaveAttribute('data-title', 'Home')
      expect(meta).toHaveAttribute('data-description', 'Home page')
    })

    it('top ButtonBar: games title and filter icon button rendered', () => {
      render(<HomePage />)

      const bars = screen.getAllByTestId('button-bar')
      expect(bars).toHaveLength(2)

      const topBar = bars[0]
      const topLeft = within(topBar).getByTestId('button-bar-left')
      const topRight = within(topBar).getByTestId('button-bar-right')

      // Address
      expect(within(topLeft).getByText('T:games')).toBeInTheDocument()

      // Filter button
      const filterButton = within(topRight).getByRole('button', {
        name: 'T:toggleFilter',
      })
      expect(filterButton).toBeInTheDocument()
      expect(
        within(filterButton).getByTestId('view-stream-icon')
      ).toBeInTheDocument()
    })

    it('filter button click icon switch ViewStream <-> CardIcon', () => {
      render(<HomePage />)

      const bars = screen.getAllByTestId('button-bar')
      const topBar = bars[0]
      const topRight = within(topBar).getByTestId('button-bar-right')
      const filterButton = within(topRight).getByRole('button', {
        name: 'T:toggleFilter',
      })

      // Initially ViewStream icon
      expect(
        within(filterButton).getByTestId('view-stream-icon')
      ).toBeInTheDocument()
      expect(
        within(filterButton).queryByTestId('card-icon')
      ).not.toBeInTheDocument()

      // 1st click -> CardIcon
      fireEvent.click(filterButton)

      expect(within(filterButton).getByTestId('card-icon')).toBeInTheDocument()
      expect(
        within(filterButton).queryByTestId('view-stream-icon')
      ).not.toBeInTheDocument()

      // 2nd click -> back to ViewStream
      fireEvent.click(filterButton)

      expect(
        within(filterButton).getByTestId('view-stream-icon')
      ).toBeInTheDocument()
      expect(
        within(filterButton).queryByTestId('card-icon')
      ).not.toBeInTheDocument()
    })

    it('bottom ButtonBar: joinGame and settings icon button rendered', () => {
      render(<HomePage />)

      const bars = screen.getAllByTestId('button-bar')
      const bottomBar = bars[1]
      const bottomLeft = within(bottomBar).getByTestId('button-bar-left')
      const bottomRight = within(bottomBar).getByTestId('button-bar-right')

      // Join button
      const joinButton = within(bottomLeft).getByRole('button', {
        name: 'T:joinGame',
      })
      expect(joinButton).toBeInTheDocument()

      // Settings icon button
      const settingsButton = within(bottomRight).getByRole('button', {
        name: 'T:openSettings',
      })
      expect(settingsButton).toBeInTheDocument()
      expect(
        within(settingsButton).getByTestId('settings-icon')
      ).toBeInTheDocument()
    })
  })

  // ========== 3. OPEN-CLOSE LOGIG ==========
  describe('Dialogs & state', () => {
    it('SettingsCard open flag can be controlled with the settings icon button and onClose', () => {
      render(<HomePage />)

      // Initially open=false
      expect(screen.getByTestId('settings-card')).toHaveAttribute(
        'data-open',
        'false'
      )
      expect(mockLastSettingsCardProps.open).toBe(false)

      // Settings button (bottom right)
      const bars = screen.getAllByTestId('button-bar')
      const bottomBar = bars[1]
      const bottomRight = within(bottomBar).getByTestId('button-bar-right')
      const settingsButton = within(bottomRight).getByRole('button', {
        name: 'T:openSettings',
      })

      fireEvent.click(settingsButton)

      // open=true
      expect(screen.getByTestId('settings-card')).toHaveAttribute(
        'data-open',
        'true'
      )
      expect(mockLastSettingsCardProps.open).toBe(true)

      // SettingsCard internal close button -> onClose -> open=false
      const closeSettings = screen.getByTestId('settings-card-close')
      fireEvent.click(closeSettings)

      expect(screen.getByTestId('settings-card')).toHaveAttribute(
        'data-open',
        'false'
      )
      expect(mockLastSettingsCardProps.open).toBe(false)
    })

    it('JoinGameDialogs open flag can be controlled with joinGame button and onClose', () => {
      render(<HomePage />)

      // Initially open=false
      expect(screen.getByTestId('join-game-dialog')).toHaveAttribute(
        'data-open',
        'false'
      )
      expect(mockLastJoinGameDialogProps.open).toBe(false)

      // Join button (bottom left)
      const bars = screen.getAllByTestId('button-bar')
      const bottomBar = bars[1]
      const bottomLeft = within(bottomBar).getByTestId('button-bar-left')
      const joinButton = within(bottomLeft).getByRole('button', {
        name: 'T:joinGame',
      })

      fireEvent.click(joinButton)

      // open=true
      expect(screen.getByTestId('join-game-dialog')).toHaveAttribute(
        'data-open',
        'true'
      )
      expect(mockLastJoinGameDialogProps.open).toBe(true)

      // JoinGameDialog inner close button
      const closeJoin = screen.getByTestId('join-dialog-close')
      fireEvent.click(closeJoin)

      expect(screen.getByTestId('join-game-dialog')).toHaveAttribute(
        'data-open',
        'false'
      )
      expect(mockLastJoinGameDialogProps.open).toBe(false)
    })
  })

  // ========== 4. DOWNLOAD APP MESSAGE ==========
  describe('DownloadAppMessage', () => {
    it('DownloadAppMessage is NOT rendered on native app', () => {
      isWebBrowser.mockReturnValue(false)
      render(<HomePage />)

      const downloadMessage = screen.queryByTestId('download-app-message')
      expect(downloadMessage).not.toBeInTheDocument()
    })

    it('DownloadAppMessage is rendered with forceShow=true on web browser', () => {
      isWebBrowser.mockReturnValue(true)
      render(<HomePage />)

      const downloadMessage = screen.getByTestId('download-app-message')
      expect(downloadMessage).toBeInTheDocument()
      expect(downloadMessage).toHaveAttribute('data-force-show', 'true')
    })
  })

  // ========== 5. QUALITY CHECKS ==========
  describe('Quality checks', () => {
    it('clicking the filter button multiple times does not throw an error, the icon is always in one of the states', () => {
      render(<HomePage />)

      const bars = screen.getAllByTestId('button-bar')
      const topBar = bars[0]
      const topRight = within(topBar).getByTestId('button-bar-right')
      const filterButton = within(topRight).getByRole('button', {
        name: 'T:toggleFilter',
      })

      for (let i = 0; i < 5; i += 1) {
        fireEvent.click(filterButton)
        const hasViewStream =
          within(filterButton).queryByTestId('view-stream-icon')
        const hasCardIcon = within(filterButton).queryByTestId('card-icon')
        expect(hasViewStream || hasCardIcon).toBeTruthy()
      }
    })
  })
})
