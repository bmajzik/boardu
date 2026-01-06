import { Typography, Box } from '@mui/material'

const meta = {
  title: 'Pages/HomePage',
}

export default meta

export const NotAvailableInStorybook = {
  render: () => (
    <Box sx={{ p: 4, textAlign: 'center' }}>
      <Typography variant="h5" sx={{ mb: 2 }}>
        HomePage - Not Available in Storybook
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
        • RedwoodJS routing and navigation
        <br />
        • Game selection with state management
        <br />
        • Filter toggle functionality
        <br />• Platform detection (isWebBrowser)
      </Typography>
      <Typography
        variant="body1"
        sx={{ mt: 3, color: 'primary.main', fontWeight: 600 }}
      >
        ➜ Preview GameSelection component instead
      </Typography>
    </Box>
  ),
}
