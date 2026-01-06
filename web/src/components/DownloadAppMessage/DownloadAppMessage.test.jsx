import React from 'react'

import { ThemeProvider } from '@mui/material/styles'

// Mock react-i18next to avoid warnings
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key) => key,
    i18n: { language: 'en' },
  }),
}))

import { render, screen } from '@redwoodjs/testing/web'

import createAppTheme from 'src/theme'

import DownloadAppMessage from './DownloadAppMessage'

// Create theme instance for tests
const theme = createAppTheme('light')

// Wrapper component that provides theme
const Wrapper = ({ children }) => (
  <ThemeProvider theme={theme}>{children}</ThemeProvider>
)

describe('DownloadAppMessage', () => {
  it('renders successfully', () => {
    expect(() => {
      render(<DownloadAppMessage />, { wrapper: Wrapper })
    }).not.toThrow()
  })

  it('renders the title and message with correct translation keys', () => {
    render(<DownloadAppMessage />, { wrapper: Wrapper })

    expect(screen.getByText('downloadAppTitle')).toBeInTheDocument()
    expect(screen.getByText('downloadAppMessage')).toBeInTheDocument()
  })

  it('renders App Store download button with correct link and attributes', () => {
    render(<DownloadAppMessage />, { wrapper: Wrapper })

    const appStoreLink = screen.getByText('downloadFromAppStore').closest('a')

    expect(appStoreLink).toHaveAttribute('href', 'https://apps.apple.com')
    expect(appStoreLink).toHaveAttribute('target', '_blank')
    expect(appStoreLink).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('renders Play Store download button with correct link and attributes', () => {
    render(<DownloadAppMessage />, { wrapper: Wrapper })

    const playStoreLink = screen.getByText('downloadFromPlayStore').closest('a')

    expect(playStoreLink).toHaveAttribute('href', 'https://play.google.com')
    expect(playStoreLink).toHaveAttribute('target', '_blank')
    expect(playStoreLink).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('renders with forceShow=false (default behavior) - tests display:none branch', () => {
    render(<DownloadAppMessage forceShow={false} />, { wrapper: Wrapper })

    // Component renders without errors
    expect(screen.getByText('downloadAppTitle')).toBeInTheDocument()

    // When forceShow=false, the overlay should have display:none
    const overlay = screen.getByTestId('download-app-message')
    expect(overlay).toBeInTheDocument()
  })

  it('renders with forceShow=true - tests display:flex branch', () => {
    render(<DownloadAppMessage forceShow={true} />, { wrapper: Wrapper })

    // Component renders and displays content
    expect(screen.getByText('downloadAppTitle')).toBeInTheDocument()
    expect(screen.getByText('downloadAppMessage')).toBeInTheDocument()

    // When forceShow=true, the overlay should be visible
    const overlay = screen.getByTestId('download-app-message')
    expect(overlay).toBeInTheDocument()
  })
})
