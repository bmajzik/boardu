import { action } from '@storybook/addon-actions'

import VotingResultDialog from './VotingResultDialog'

const meta = {
  title: 'Components/VotingResultDialog',
  component: VotingResultDialog,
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

const mockResult = {
  eliminatedPlayerName: 'John',
  wasImpostor: true,
  isTie: false,
  gameOver: false,
  voteCounts: [
    { playerId: '1', playerName: 'John', votes: 3 },
    { playerId: '2', playerName: 'Sarah', votes: 2 },
    { playerId: '3', playerName: 'Mike', votes: 1 },
    { playerId: '4', playerName: 'Emma', votes: 0 },
  ],
}

export const ImpostorEliminated = {
  args: {
    open: true,
    onClose: action('onClose'),
    result: mockResult,
  },
}

export const CrewEliminated = {
  args: {
    open: true,
    onClose: action('onClose'),
    result: {
      ...mockResult,
      wasImpostor: false,
      eliminatedPlayerName: 'Sarah',
    },
  },
}

export const TieVote = {
  args: {
    open: true,
    onClose: action('onClose'),
    result: {
      ...mockResult,
      isTie: true,
      eliminatedPlayerName: null,
      voteCounts: [
        { playerId: '1', playerName: 'John', votes: 2 },
        { playerId: '2', playerName: 'Sarah', votes: 2 },
        { playerId: '3', playerName: 'Mike', votes: 1 },
      ],
    },
  },
}

export const GameOver = {
  args: {
    open: true,
    onClose: action('onClose'),
    result: {
      ...mockResult,
      gameOver: true,
    },
  },
}
