import SettingsLanguageSelector from './SettingsLanguageSelector'

const meta = {
  title: 'Components/SettingsLanguageSelector',
  component: SettingsLanguageSelector,
  decorators: [
    (Story, context) => {
      // Sync background with theme
      const mode = context.globals.theme || 'light'
      if (context.parameters?.backgrounds) {
        context.parameters.backgrounds.default = mode
      }
      return <Story />
    },
    (Story) => (
      <div style={{ padding: '20px', maxWidth: '600px', margin: '0 auto' }}>
        <Story />
      </div>
    ),
  ],
}

export default meta

export const Default = {}
