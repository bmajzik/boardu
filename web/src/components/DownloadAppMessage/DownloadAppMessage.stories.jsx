import DownloadAppMessage from './DownloadAppMessage'

const meta = {
  title: 'Components/DownloadAppMessage',
  component: DownloadAppMessage,
  decorators: [
    (Story, context) => {
      // Sync background with theme
      const mode = context.globals.theme || 'light'
      if (context.parameters?.backgrounds) {
        context.parameters.backgrounds.default = mode
      }
      return <Story />
    },
  ],
  parameters: {
    layout: 'fullscreen',
  },
}

export default meta

export const Default = {
  args: {
    forceShow: true,
  },
}
