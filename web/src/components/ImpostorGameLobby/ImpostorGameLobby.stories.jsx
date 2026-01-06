import { Typography, Box } from '@mui/material'

const meta = {
  title: 'Components/ImpostorGameLobby',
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
        ImpostorGameLobby - Not Available in Storybook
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
        • RedwoodJS useMutation hook
        <br />
        • GraphQL mutation (IMPOSTOR_START_ROUND_MUTATION)
        <br />• Requires GraphQL client context
      </Typography>
      <Typography
        variant="body1"
        sx={{ mt: 3, color: 'primary.main', fontWeight: 600 }}
      >
        ➜ Preview GameSessionLobby component instead
      </Typography>
    </Box>
  ),
}
