import React from 'react'

import { CssBaseline } from '@mui/material'
import { ThemeProvider } from '@mui/material/styles'

import createAppTheme from '../src/theme'

/**
 * Storybook Preview Configuration
 *
 * Provides:
 * - Light/Dark theme switching via toolbar
 * - Centered component layout
 * - MUI theme integration
 *
 * Note: Autodocs are not supported in RedwoodJS Storybook Vite.
 * Stories show component previews only.
 */

const lightTheme = createAppTheme('light')
const darkTheme = createAppTheme('dark')

export const parameters = {
  controls: {
    matchers: {
      color: /(background|color)$/i,
      date: /Date$/i,
    },
  },
  backgrounds: {
    disable: false,
    values: [
      {
        name: 'light',
        value: lightTheme.palette.background.default,
      },
      {
        name: 'dark',
        value: darkTheme.palette.background.default,
      },
    ],
  },
  layout: 'centered',
}

export const decorators = [
  (Story, context) => {
    const mode = context.globals.theme || 'light'
    const theme = mode === 'dark' ? darkTheme : lightTheme

    if (context.parameters.backgrounds) {
      context.parameters.backgrounds.default = mode
    }

    return (
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <Story />
      </ThemeProvider>
    )
  },
]

export const globalTypes = {
  theme: {
    name: 'Theme',
    description: 'Global theme for components',
    defaultValue: 'light',
    toolbar: {
      icon: 'circlehollow',
      items: [
        { value: 'light', title: 'Light', icon: 'sun' },
        { value: 'dark', title: 'Dark', icon: 'moon' },
      ],
      showName: true,
      dynamicTitle: true,
    },
  },
}
