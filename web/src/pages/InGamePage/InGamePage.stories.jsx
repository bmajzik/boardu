import { Typography, Box } from '@mui/material'

const meta = {
  title: 'Pages/InGamePage',
}

export default meta

export const NotAvailableInStorybook = {
  render: () => (
    <Box sx={{ p: 4, textAlign: 'center' }}>
      <Typography variant="h5" sx={{ mb: 2 }}>
        InGamePage - Not Available in Storybook
      </Typography>
      <Typography variant="body1" sx={{ color: 'text.secondary', mb: 3 }}>
        This page cannot be previewed in Storybook due to complex dependencies:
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
        • RedwoodJS routing (useParams, useLocation)
        <br />
        • GraphQL queries with polling
        <br />
        • Session/localStorage management
        <br />
        • Real-time session state
        <br />• Game-specific components (ImpostorGame)
      </Typography>
      <Typography
        variant="body1"
        sx={{ mt: 3, color: 'primary.main', fontWeight: 600 }}
      >
        ➜ Test this page in the running application
      </Typography>
    </Box>
  ),
}
