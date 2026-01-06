import GameSelection from './GameSelection'

const meta = {
  title: 'Components/GameSelection',
  component: GameSelection,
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
      <div
        style={{
          height: '600px',
          padding: '20px',
          width: '366px',
          margin: '0 auto',
        }}
      >
        <Story />
      </div>
    ),
  ],
}

export default meta

const mockItems = [
  { id: 'impostor', title: 'Impostor', comingSoon: false },
  { id: 'werewolf', title: 'Werewolf', comingSoon: true },
  { id: 'mafia', title: 'Mafia', comingSoon: true },
]

export const CardView = {
  args: {
    filtered: false,
    items: mockItems,
  },
}

export const ListView = {
  args: {
    filtered: true,
    items: mockItems,
  },
  decorators: [
    (Story) => (
      <div
        style={{
          height: '600px',
          padding: '20px',
          width: '366px',
          margin: '0 auto',
        }}
      >
        <Story />
      </div>
    ),
  ],
}
