import ImpostorGame from 'src/components/ImpostorGame'
import ImpostorGameLobby from 'src/components/ImpostorGameLobby'
import {
  IMPOSTOR_SESSION_PLAYERS_QUERY,
  IMPOSTOR_START_SESSION_MUTATION,
  IMPOSTOR_JOIN_SESSION_MUTATION,
  IMPOSTOR_SESSION_STATUS_QUERY,
} from 'src/graphql'

export const GAMES = {
  impostor: {
    title: 'impostorGameTitle',
    description: 'impostorGameText',
    Component: ImpostorGame,
    LobbyComponent: ImpostorGameLobby,
    queries: {
      sessionPlayers: IMPOSTOR_SESSION_PLAYERS_QUERY,
      sessionStatus: IMPOSTOR_SESSION_STATUS_QUERY,
    },
    mutations: {
      startSession: IMPOSTOR_START_SESSION_MUTATION,
      joinSession: IMPOSTOR_JOIN_SESSION_MUTATION,
    },
  },
  dontTouchTheColor: {
    title: 'dontTouchTheColor',
    description: '',
    comingSoon: true,
  },
  waveLength: {
    title: 'waveLength',
    description: '',
    comingSoon: true,
  },
}
