import Button from 'src/ui/Button/Button'

import CardIcon from './CardIcon'

const meta = {
  title: 'UI/CardIcon',
  component: CardIcon,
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
  render: () => (
    <Button type="icon" aria-label="Card view" icon={<CardIcon />} />
  ),
}
