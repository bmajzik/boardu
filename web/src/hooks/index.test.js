import * as hooks from './index'

describe('hooks index', () => {
  it('should export useSwipeCarousel', () => {
    expect(hooks.useSwipeCarousel).toBeDefined()
  })

  it('should export useGameExit', () => {
    expect(hooks.useGameExit).toBeDefined()
  })

  it('should export useViewportHeight', () => {
    expect(hooks.useViewportHeight).toBeDefined()
  })

  it('should export all expected hooks', () => {
    const exportedKeys = Object.keys(hooks)

    expect(exportedKeys).toContain('useSwipeCarousel')
    expect(exportedKeys).toContain('useGameExit')
    expect(exportedKeys).toContain('useViewportHeight')
  })

  it('should export functions', () => {
    expect(typeof hooks.useSwipeCarousel).toBe('function')
    expect(typeof hooks.useGameExit).toBe('function')
    expect(typeof hooks.useViewportHeight).toBe('function')
  })
})
