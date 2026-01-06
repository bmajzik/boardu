/**
 * HOOKS INDEX
 * ===========
 *
 * Központi export fájl a ImpostorGameRoundPlayersList komponens custom hook-jaihoz.
 * Ez lehetővé teszi a tisztább importokat:
 *
 * Előtte:
 * import { useVotingState } from './hooks/useVotingState'
 * import { useScrollOverlay } from './hooks/useScrollOverlay'
 *
 * Utána:
 * import { useVotingState, useScrollOverlay } from './hooks'
 */

export { useVotingState } from './useVotingState'
export { useScrollOverlay } from './useScrollOverlay'
export { useVotingFlow } from './useVotingFlow'
export { useVotingMutations } from './useVotingMutations'
