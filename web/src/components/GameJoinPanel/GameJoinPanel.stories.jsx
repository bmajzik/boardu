import { useState } from 'react'

import { action } from '@storybook/addon-actions'

import GameJoinPanel from './GameJoinPanel'

const meta = {
  title: 'Components/GameJoinPanel',
  component: GameJoinPanel,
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
      <div style={{ padding: '20px', minHeight: '600px' }}>
        <Story />
      </div>
    ),
  ],
}

export default meta

function DefaultStory() {
  const [name, setName] = useState('')
  return (
    <GameJoinPanel
      title="Impostor"
      name={name}
      setName={setName}
      onSubmit={action('onSubmit')}
      joining={false}
      errorText={null}
      resetError={action('resetError')}
    />
  )
}

export const Default = {
  render: () => <DefaultStory />,
}

export const WithError = {
  args: {
    title: 'Impostor',
    name: 'John',
    setName: action('setName'),
    onSubmit: action('onSubmit'),
    joining: false,
    errorText: 'Name is already taken',
    resetError: action('resetError'),
  },
}

export const Joining = {
  args: {
    title: 'Impostor',
    name: 'Alice',
    setName: action('setName'),
    onSubmit: action('onSubmit'),
    joining: true,
    errorText: null,
    resetError: action('resetError'),
  },
}
