import { Typography, Box } from '@mui/material'

const meta = {
  title: 'Components/ImpostorGameRoundPlayersList',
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
        ImpostorGameRoundPlayersList - Not Available in Storybook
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
        • RedwoodJS useQuery hook
        <br />
        • GraphQL subscriptions and mutations
        <br />
        • Complex custom hooks (useVotingState, useVotingFlow, etc.)
        <br />• Real-time game state management
      </Typography>
    </Box>
  ),
}
