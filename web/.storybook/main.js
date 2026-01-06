import { getPaths, importStatementPath } from '@redwoodjs/project-config'

const redwoodProjectPaths = getPaths()

/**
 * Storybook configuration for RedwoodJS
 *
 * Note: RedwoodJS Storybook Vite integration does not fully support autodocs.
 * This configuration provides component previews with light/dark theme switching only.
 */
const config = {
  framework: 'storybook-framework-redwoodjs-vite',

  stories: [
    `${importStatementPath(
      redwoodProjectPaths.web.src
    )}/**/*.stories.@(js|jsx|ts|tsx)`,
  ],

  addons: ['@storybook/addon-essentials'],
}

export default config
