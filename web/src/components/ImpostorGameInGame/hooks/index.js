/**
 * HOOKS BARREL EXPORT
 * ====================
 *
 * Ez a fájl központosítja a custom hook export-okat,
 * hogy könnyebb legyen importálni őket a komponensekből.
 *
 * ELŐNY:
 * Ahelyett, hogy ezt írnánk:
 *   import { useGameStatus } from './hooks/useGameStatus'
 *
 * Ezt írhatjuk:
 *   import { useGameStatus } from './hooks'
 *
 * Ez tisztább kódot eredményez és könnyebb karbantartani.
 */

export { useGameStatus } from './useGameStatus'
