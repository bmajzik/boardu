import { Typography } from '@mui/material'
import { action } from '@storybook/addon-actions'

import Button from 'src/ui/Button/Button'

import Dialog from './Dialog'

const meta = {
  title: 'Components/Dialog',
  component: Dialog,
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
  args: {
    open: true,
    onClose: action('onClose'),
  },
}

export default meta

export const Default = {
  args: {
    labelledBy: 'dialog-title',
    describedBy: 'dialog-desc',
    children: (
      <>
        <Typography
          id="dialog-title"
          variant="h4"
          align="center"
          sx={{ mb: 2, fontWeight: 600 }}
        >
          Dialog Title
        </Typography>
        <Typography id="dialog-desc" variant="body1" align="center">
          This is the dialog content. It can contain any kind of content you
          want to display.
        </Typography>
        <div
          style={{
            marginTop: '24px',
            display: 'flex',
            justifyContent: 'center',
          }}
        >
          <Button onClick={action('button-clicked')}>Close</Button>
        </div>
      </>
    ),
  },
}

export const WithBackdropClose = {
  args: {
    closeOnBackdropClick: true,
    labelledBy: 'dialog-title',
    children: (
      <>
        <Typography
          id="dialog-title"
          variant="h4"
          align="center"
          sx={{ mb: 2 }}
        >
          Click Outside to Close
        </Typography>
        <Typography variant="body1" align="center">
          You can close this dialog by clicking outside of it.
        </Typography>
      </>
    ),
  },
}

export const NoBackdropClose = {
  args: {
    closeOnBackdropClick: false,
    disableEscapeKeyDown: true,
    labelledBy: 'dialog-title',
    children: (
      <>
        <Typography
          id="dialog-title"
          variant="h4"
          align="center"
          sx={{ mb: 2 }}
        >
          Cannot Close by Clicking Outside
        </Typography>
        <Typography variant="body1" align="center" sx={{ mb: 3 }}>
          This dialog can only be closed using the button below.
        </Typography>
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <Button onClick={action('close-clicked')}>Close</Button>
        </div>
      </>
    ),
  },
}
