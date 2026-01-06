import CountdownDisplay from './CountdownDisplay'

const meta = {
  title: 'Components/CountdownDisplay',
  component: CountdownDisplay,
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
          padding: '40px',
          textAlign: 'center',
          minHeight: '200px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Story />
      </div>
    ),
  ],
}

export default meta

export const CountingDown = {
  args: {
    countdown: 3,
    showMessage: false,
  },
}

export const ShowingMessage = {
  args: {
    countdown: 0,
    showMessage: true,
    message: 'Impostor John eliminated!',
  },
}

export const TieMessage = {
  args: {
    countdown: 0,
    showMessage: true,
    message: 'Voting Tie',
  },
}
