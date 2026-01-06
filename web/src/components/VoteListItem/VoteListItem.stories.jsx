import { List } from '@mui/material'

import VoteListItem from './VoteListItem'

const meta = {
  title: 'Components/VoteListItem',
  component: VoteListItem,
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
      <List
        style={{
          padding: '20px',
          maxWidth: '400px',
          margin: '0 auto',
          gap: '30px',
        }}
      >
        <Story />
      </List>
    ),
  ],
}

export default meta

export const Default = {
  args: {
    voteCount: {
      playerId: '1',
      playerName: 'John',
      votes: 3,
    },
    isLast: false,
  },
}

export const NoVotes = {
  args: {
    voteCount: {
      playerId: '2',
      playerName: 'Sarah',
      votes: 0,
    },
    isLast: false,
  },
}

export const LastItem = {
  args: {
    voteCount: {
      playerId: '3',
      playerName: 'Mike',
      votes: 1,
    },
    isLast: true,
  },
}

export const LongName = {
  args: {
    voteCount: {
      playerId: '4',
      playerName: 'Christopher Alexander Thompson',
      votes: 5,
    },
    isLast: false,
  },
}

export const MultipleItems = {
  render: () => (
    <>
      <VoteListItem
        voteCount={{ playerId: '1', playerName: 'John', votes: 3 }}
        isLast={false}
      />
      <VoteListItem
        voteCount={{ playerId: '2', playerName: 'Sarah', votes: 2 }}
        isLast={false}
      />
      <VoteListItem
        voteCount={{ playerId: '3', playerName: 'Mike', votes: 1 }}
        isLast={true}
      />
    </>
  ),
}
