import ArrowBackIosNewIcon from '@mui/icons-material/ArrowBackIosNew'
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined'
import { Box } from '@mui/material'
import { action } from '@storybook/addon-actions'

import Button from './Button'

const meta = {
  title: 'UI/Button',
  component: Button,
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

export const Default = {
  args: {
    children: 'Click Me',
    onClick: action('clicked'),
  },
}

export const TextVariant = {
  args: {
    children: 'Cancel',
    variant: 'text',
    onClick: action('clicked'),
  },
}

export const Disabled = {
  args: {
    children: 'Disabled',
    disabled: true,
    onClick: action('clicked'),
  },
}

export const IconButton = {
  args: {
    type: 'icon',
    'aria-label': 'Info',
    icon: <InfoOutlinedIcon />,
    onClick: action('clicked'),
  },
}

export const IconButtonBack = {
  args: {
    type: 'icon',
    'aria-label': 'Back',
    icon: <ArrowBackIosNewIcon />,
    onClick: action('clicked'),
  },
}

export const AllVariants = {
  render: () => (
    <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', p: 2 }}>
      <Button onClick={action('primary-clicked')}>Primary</Button>
      <Button variant="text" onClick={action('text-clicked')}>
        Text
      </Button>
      <Button disabled onClick={action('disabled-clicked')}>
        Disabled
      </Button>
      <Button
        type="icon"
        aria-label="Info"
        icon={<InfoOutlinedIcon />}
        onClick={action('icon-clicked')}
      />
      <Button
        type="icon"
        aria-label="Back"
        icon={<ArrowBackIosNewIcon />}
        onClick={action('back-clicked')}
      />
    </Box>
  ),
}
