import { Typography, Box } from '@mui/material'

const meta = {
  title: 'Pages/NotFoundPage',
}

export default meta

export const NotAvailableInStorybook = {
  render: () => (
    <Box sx={{ p: 4, textAlign: 'center' }}>
      <Typography variant="h5" sx={{ mb: 2 }}>
        NotFoundPage - Not Available in Storybook
      </Typography>
      <Typography variant="body1" sx={{ color: 'text.secondary', mb: 3 }}>
        This page cannot be previewed in Storybook due to:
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
        • RedwoodJS routing (navigate, routes)
      </Typography>
      <Typography
        variant="body1"
        sx={{ mt: 3, color: 'primary.main', fontWeight: 600 }}
      >
        ➜ Preview Dialog component instead
      </Typography>
    </Box>
  ),
}
