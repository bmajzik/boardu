import RevealableWord from './RevealableWord'

const meta = {
  title: 'Components/RevealableWord',
  component: RevealableWord,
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
      <div style={{ padding: '40px', textAlign: 'center' }}>
        <Story />
      </div>
    ),
  ],
}

export default meta

export const Default = {
  args: {
    word: 'IMPOSTOR',
  },
}

export const ShortWord = {
  args: {
    word: 'Apple',
  },
}

export const LongWord = {
  args: {
    word: 'Constantinople',
  },
}
