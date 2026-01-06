# Storybook Configuration

## Overview

This Storybook setup provides simple component previews for development and testing.

## Features

- ✅ Component preview in Canvas mode
- ✅ Light/Dark theme switching (top toolbar)
- ✅ Centered layout for components
- ✅ MUI theme integration
- ✅ Viewport testing (mobile, tablet)

## Limitations

⚠️ **Autodocs Not Supported**

RedwoodJS Storybook Vite integration does not fully support the autodocs feature. This means:

- No auto-generated documentation pages
- No props tables
- No component descriptions in Docs tab
- Stories show component previews only

## Usage

### Running Storybook

```bash
yarn rw storybook
```

### Theme Switching

Use the **Theme** selector in the top toolbar to switch between light and dark themes.

### Writing Stories

Keep stories simple - focus on component states and variants:

```jsx
import { MyComponent } from './MyComponent'

const meta = {
  title: 'Components/MyComponent',
  component: MyComponent,
  args: {
    // default args
  },
}

export default meta

export const Default = {}

export const Variant = {
  args: {
    // override args
  },
}
```

## Configuration Files

- `main.js` - Storybook framework and addon configuration
- `preview.ts` - Global decorators, parameters, and theme setup
