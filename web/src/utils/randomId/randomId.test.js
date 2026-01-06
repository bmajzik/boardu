jest.mock('nanoid', () => ({
  customAlphabet: (alphabet, size) => {
    return () => {
      let result = ''
      for (let i = 0; i < size; i++) {
        result += alphabet[Math.floor(Math.random() * alphabet.length)]
      }
      return result
    }
  },
}))

import { generateShortId } from './randomId'

describe('randomId utils', () => {
  describe('generateShortId', () => {
    it('should generate a 6-character ID', () => {
      const id = generateShortId()
      expect(id).toHaveLength(6)
    })

    it('should only use characters from the custom alphabet', () => {
      const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
      const id = generateShortId()

      for (const char of id) {
        expect(ALPHABET).toContain(char)
      }
    })

    it('should not include ambiguous characters (I, O, 0, 1)', () => {
      const ambiguousChars = ['I', 'O', '0', '1']
      const id = generateShortId()

      for (const char of ambiguousChars) {
        expect(id).not.toContain(char)
      }
    })

    it('should generate different IDs on subsequent calls', () => {
      const ids = new Set()
      const iterations = 100

      for (let i = 0; i < iterations; i++) {
        ids.add(generateShortId())
      }

      // With 100 calls, we should have close to 100 unique IDs
      // (probability of collision is extremely low)
      expect(ids.size).toBeGreaterThan(95)
    })

    it('should generate uppercase IDs only', () => {
      const id = generateShortId()
      expect(id).toBe(id.toUpperCase())
    })

    it('should be callable as a function', () => {
      expect(typeof generateShortId).toBe('function')
      expect(() => generateShortId()).not.toThrow()
    })
  })
})
