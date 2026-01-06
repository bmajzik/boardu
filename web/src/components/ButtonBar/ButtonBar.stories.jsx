import ArrowBackIosNewIcon from '@mui/icons-material/ArrowBackIosNew'
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined'

import Button from 'src/ui/Button/Button'

import ButtonBar from './ButtonBar'

const meta = {
  title: 'Components/ButtonBar',
  component: ButtonBar,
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
      <div style={{ padding: '20px', maxWidth: '600px', margin: '0 auto' }}>
        <Story />
      </div>
    ),
  ],
}

export default meta

export const Default = {
  args: {
    right: (
      <Button
        type="icon"
        aria-label="Info"
        color="primary"
        icon={<InfoOutlinedIcon />}
      />
    ),
  },
}

export const WithBackButton = {
  args: {
    left: (
      <Button type="icon" aria-label="Back" icon={<ArrowBackIosNewIcon />} />
    ),
    right: (
      <Button
        type="icon"
        aria-label="Info"
        color="primary"
        icon={<InfoOutlinedIcon />}
      />
    ),
    sx: { gap: 30 },
  },
}
