import { PlayerFields, RoundFields } from './fragments'

describe('GraphQL Fragments', () => {
  describe('PlayerFields', () => {
    it('should export PlayerFields fragment', () => {
      expect(PlayerFields).toBeDefined()
      expect(PlayerFields.kind).toBe('Document')
    })

    it('should contain fragment definition for SessionPlayer', () => {
      expect(PlayerFields.loc.source.body).toContain(
        'fragment PlayerFields on SessionPlayer'
      )
    })

    it('should include all required player fields', () => {
      const source = PlayerFields.loc.source.body

      expect(source).toContain('id')
      expect(source).toContain('name')
      expect(source).toContain('isEliminated')
      expect(source).toContain('isHost')
      expect(source).toContain('playerStatus')
    })
  })

  describe('RoundFields', () => {
    it('should export RoundFields fragment', () => {
      expect(RoundFields).toBeDefined()
      expect(RoundFields.kind).toBe('Document')
    })

    it('should contain fragment definition for Round', () => {
      expect(RoundFields.loc.source.body).toContain(
        'fragment RoundFields on Round'
      )
    })

    it('should include all required round fields', () => {
      const source = RoundFields.loc.source.body

      expect(source).toContain('id')
      expect(source).toContain('index')
      expect(source).toContain('status')
    })
  })
})
