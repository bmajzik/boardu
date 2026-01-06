import { Typography, Box } from '@mui/material'

const meta = {
  title: 'Components/ImpostorGameInGame',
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
}

export default meta

export const NotAvailableInStorybook = {
  render: () => (
    <Box sx={{ p: 4, textAlign: 'center' }}>
      <Typography variant="h5" sx={{ mb: 2 }}>
        ImpostorGameInGame - Not Available in Storybook
      </Typography>
      <Typography variant="body1" sx={{ color: 'text.secondary', mb: 3 }}>
        This component cannot be previewed in Storybook due to complex
        dependencies:
      </Typography>
      <Typography
        variant="body2"
        component="div"
        sx={{
          color: 'text.secondary',
          textAlign: 'left',
          maxWidth: 400,
          mx: 'auto',
        }}
      >
        • Custom hooks with GraphQL dependencies
        <br />
        • useGameExit hook (GraphQL mutation: leaveSession)
        <br />
        • useGameStatus hook (GraphQL subscription: SESSION_UPDATED)
        <br />• Real-time game state management
      </Typography>
    </Box>
  ),
}
