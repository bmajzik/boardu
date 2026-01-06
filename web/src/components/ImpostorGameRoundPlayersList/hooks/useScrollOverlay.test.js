import { renderHook, act } from '@testing-library/react'

// ------- Import hook under test -------
import { useScrollOverlay } from './useScrollOverlay'

describe('useScrollOverlay', () => {
  let setShowTopOverlay
  let setShowBottomOverlay
  let players

  beforeEach(() => {
    jest.clearAllMocks()
    setShowTopOverlay = jest.fn()
    setShowBottomOverlay = jest.fn()
    players = [{ id: 'p1' }, { id: 'p2' }]

    // Mock timers
    jest.useFakeTimers()
  })

  afterEach(() => {
    jest.runOnlyPendingTimers()
    jest.useRealTimers()
  })

  // ========== 1. BASIC FUNCTIONALITY ==========
  describe('Basic Functionality', () => {
    it('should return scrollContainerRef and handleScroll', () => {
      const { result } = renderHook(() =>
        useScrollOverlay(setShowTopOverlay, setShowBottomOverlay, players)
      )

      expect(result.current.scrollContainerRef).toBeDefined()
      expect(result.current.scrollContainerRef.current).toBeNull()
      expect(typeof result.current.handleScroll).toBe('function')
    })

    it('should initialize ref as null', () => {
      const { result } = renderHook(() =>
        useScrollOverlay(setShowTopOverlay, setShowBottomOverlay, players)
      )

      expect(result.current.scrollContainerRef.current).toBeNull()
    })
  })

  // ========== 2. HANDLE SCROLL EVENT ==========
  describe('handleScroll', () => {
    it('should set top overlay to false when scrollTop is 0', () => {
      const { result } = renderHook(() =>
        useScrollOverlay(setShowTopOverlay, setShowBottomOverlay, players)
      )

      const mockEvent = {
        target: {
          scrollTop: 0,
          scrollHeight: 500,
          clientHeight: 300,
        },
      }

      act(() => {
        result.current.handleScroll(mockEvent)
      })

      expect(setShowTopOverlay).toHaveBeenCalledWith(false)
      // scrollTop(0) + clientHeight(300) < scrollHeight(500) - threshold(5) = 495
      // 300 < 495 = true
      expect(setShowBottomOverlay).toHaveBeenCalledWith(true)
    })

    it('should set top overlay to false when scrollTop is at threshold (5px)', () => {
      const { result } = renderHook(() =>
        useScrollOverlay(setShowTopOverlay, setShowBottomOverlay, players)
      )

      const mockEvent = {
        target: {
          scrollTop: 5,
          scrollHeight: 500,
          clientHeight: 300,
        },
      }

      act(() => {
        result.current.handleScroll(mockEvent)
      })

      expect(setShowTopOverlay).toHaveBeenCalledWith(false) // 5 is not > 5
    })

    it('should set top overlay to true when scrollTop is above threshold (6px)', () => {
      const { result } = renderHook(() =>
        useScrollOverlay(setShowTopOverlay, setShowBottomOverlay, players)
      )

      const mockEvent = {
        target: {
          scrollTop: 6,
          scrollHeight: 500,
          clientHeight: 300,
        },
      }

      act(() => {
        result.current.handleScroll(mockEvent)
      })

      expect(setShowTopOverlay).toHaveBeenCalledWith(true) // 6 > 5
    })

    it('should set bottom overlay to false when scrolled to bottom', () => {
      const { result } = renderHook(() =>
        useScrollOverlay(setShowTopOverlay, setShowBottomOverlay, players)
      )

      const mockEvent = {
        target: {
          scrollTop: 195, // 195 + 300 = 495 (at threshold)
          scrollHeight: 500,
          clientHeight: 300,
        },
      }

      act(() => {
        result.current.handleScroll(mockEvent)
      })

      // scrollTop(195) + clientHeight(300) < scrollHeight(500) - threshold(5) = 495
      // 495 < 495 = false
      expect(setShowBottomOverlay).toHaveBeenCalledWith(false)
    })

    it('should set bottom overlay to false when scrolled past bottom', () => {
      const { result } = renderHook(() =>
        useScrollOverlay(setShowTopOverlay, setShowBottomOverlay, players)
      )

      const mockEvent = {
        target: {
          scrollTop: 200, // Scrolled to absolute bottom
          scrollHeight: 500,
          clientHeight: 300,
        },
      }

      act(() => {
        result.current.handleScroll(mockEvent)
      })

      // scrollTop(200) + clientHeight(300) = 500, which is >= 495
      expect(setShowBottomOverlay).toHaveBeenCalledWith(false)
    })

    it('should set bottom overlay to true when not at bottom', () => {
      const { result } = renderHook(() =>
        useScrollOverlay(setShowTopOverlay, setShowBottomOverlay, players)
      )

      const mockEvent = {
        target: {
          scrollTop: 100,
          scrollHeight: 500,
          clientHeight: 300,
        },
      }

      act(() => {
        result.current.handleScroll(mockEvent)
      })

      // scrollTop(100) + clientHeight(300) < scrollHeight(500) - threshold(5) = 495
      // 400 < 495 = true
      expect(setShowBottomOverlay).toHaveBeenCalledWith(true)
    })

    it('should handle both overlays visible when scrolled in middle', () => {
      const { result } = renderHook(() =>
        useScrollOverlay(setShowTopOverlay, setShowBottomOverlay, players)
      )

      const mockEvent = {
        target: {
          scrollTop: 100, // scrolled down > 5
          scrollHeight: 500,
          clientHeight: 300,
        },
      }

      act(() => {
        result.current.handleScroll(mockEvent)
      })

      expect(setShowTopOverlay).toHaveBeenCalledWith(true) // 100 > 5
      expect(setShowBottomOverlay).toHaveBeenCalledWith(true) // 400 < 495
    })

    it('should handle no overlays when content fits in viewport', () => {
      const { result } = renderHook(() =>
        useScrollOverlay(setShowTopOverlay, setShowBottomOverlay, players)
      )

      const mockEvent = {
        target: {
          scrollTop: 0,
          scrollHeight: 300, // Same as clientHeight
          clientHeight: 300,
        },
      }

      act(() => {
        result.current.handleScroll(mockEvent)
      })

      expect(setShowTopOverlay).toHaveBeenCalledWith(false) // 0 <= 5
      expect(setShowBottomOverlay).toHaveBeenCalledWith(false) // 300 >= 295
    })
  })

  // ========== 3. CALLBACK MEMOIZATION ==========
  describe('handleScroll memoization', () => {
    it('should memoize handleScroll when setters do not change', () => {
      const { result, rerender } = renderHook(() =>
        useScrollOverlay(setShowTopOverlay, setShowBottomOverlay, players)
      )

      const firstHandleScroll = result.current.handleScroll

      rerender()

      expect(result.current.handleScroll).toBe(firstHandleScroll)
    })

    it('should recreate handleScroll when setShowTopOverlay changes', () => {
      const { result, rerender } = renderHook(
        ({ setter1, setter2, p }) => useScrollOverlay(setter1, setter2, p),
        {
          initialProps: {
            setter1: setShowTopOverlay,
            setter2: setShowBottomOverlay,
            p: players,
          },
        }
      )

      const firstHandleScroll = result.current.handleScroll

      const newSetShowTopOverlay = jest.fn()
      rerender({
        setter1: newSetShowTopOverlay,
        setter2: setShowBottomOverlay,
        p: players,
      })

      expect(result.current.handleScroll).not.toBe(firstHandleScroll)
    })

    it('should recreate handleScroll when setShowBottomOverlay changes', () => {
      const { result, rerender } = renderHook(
        ({ setter1, setter2, p }) => useScrollOverlay(setter1, setter2, p),
        {
          initialProps: {
            setter1: setShowTopOverlay,
            setter2: setShowBottomOverlay,
            p: players,
          },
        }
      )

      const firstHandleScroll = result.current.handleScroll

      const newSetShowBottomOverlay = jest.fn()
      rerender({
        setter1: setShowTopOverlay,
        setter2: newSetShowBottomOverlay,
        p: players,
      })

      expect(result.current.handleScroll).not.toBe(firstHandleScroll)
    })
  })

  // ========== 4. USE EFFECT - INITIAL CHECK ==========
  describe('useEffect - Initial scroll state check', () => {
    it('should not call setters immediately if ref is null', () => {
      renderHook(() =>
        useScrollOverlay(setShowTopOverlay, setShowBottomOverlay, players)
      )

      // Setters should not be called if scrollContainerRef.current is null
      expect(setShowTopOverlay).not.toHaveBeenCalled()
      expect(setShowBottomOverlay).not.toHaveBeenCalled()
    })

    it('should check scroll state after 100ms if ref is null', () => {
      renderHook(() =>
        useScrollOverlay(setShowTopOverlay, setShowBottomOverlay, players)
      )

      act(() => {
        jest.advanceTimersByTime(100)
      })

      // Even with timeout, setters won't be called if ref.current is still null
      expect(setShowTopOverlay).not.toHaveBeenCalled()
      expect(setShowBottomOverlay).not.toHaveBeenCalled()
    })

    it('should check scroll state immediately if ref is set', () => {
      const mockElement = {
        scrollTop: 0,
        scrollHeight: 500,
        clientHeight: 300,
      }

      const { result, rerender } = renderHook(
        ({ p }) => useScrollOverlay(setShowTopOverlay, setShowBottomOverlay, p),
        { initialProps: { p: players } }
      )

      // Set the ref
      act(() => {
        result.current.scrollContainerRef.current = mockElement
      })

      // Clear previous calls
      jest.clearAllMocks()

      // Force effect to run by changing players
      const newPlayers = [{ id: 'p1' }, { id: 'p2' }, { id: 'p3' }]

      act(() => {
        rerender({ p: newPlayers })
      })

      // Setters should be called immediately
      expect(setShowTopOverlay).toHaveBeenCalledWith(false) // scrollTop = 0
      expect(setShowBottomOverlay).toHaveBeenCalledWith(true) // has more content
    })

    it('should check scroll state after timeout if ref is set', () => {
      const { result } = renderHook(() =>
        useScrollOverlay(setShowTopOverlay, setShowBottomOverlay, players)
      )

      const mockElement = {
        scrollTop: 50,
        scrollHeight: 500,
        clientHeight: 300,
      }

      act(() => {
        result.current.scrollContainerRef.current = mockElement
      })

      jest.clearAllMocks()

      // Force re-render to trigger effect
      const { rerender } = renderHook(
        ({ p }) => useScrollOverlay(setShowTopOverlay, setShowBottomOverlay, p),
        { initialProps: { p: players } }
      )

      result.current.scrollContainerRef.current = mockElement

      act(() => {
        rerender({ p: [{ id: 'p1' }] })
      })

      // Clear calls from immediate check
      jest.clearAllMocks()

      act(() => {
        jest.advanceTimersByTime(100)
      })

      // Setters should be called after timeout
      expect(setShowTopOverlay).toHaveBeenCalledWith(true) // scrollTop = 50 > 5
      expect(setShowBottomOverlay).toHaveBeenCalledWith(true) // 350 < 495
    })

    it('should clear timeout on unmount', () => {
      const { unmount } = renderHook(() =>
        useScrollOverlay(setShowTopOverlay, setShowBottomOverlay, players)
      )

      const clearTimeoutSpy = jest.spyOn(global, 'clearTimeout')

      act(() => {
        unmount()
      })

      expect(clearTimeoutSpy).toHaveBeenCalled()

      clearTimeoutSpy.mockRestore()
    })

    it('should clear timeout on players change', () => {
      const { rerender } = renderHook(
        ({ p }) => useScrollOverlay(setShowTopOverlay, setShowBottomOverlay, p),
        { initialProps: { p: players } }
      )

      const clearTimeoutSpy = jest.spyOn(global, 'clearTimeout')

      act(() => {
        rerender({ p: [{ id: 'p3' }] })
      })

      expect(clearTimeoutSpy).toHaveBeenCalled()

      clearTimeoutSpy.mockRestore()
    })
  })

  // ========== 5. EFFECT DEPENDENCIES ==========
  describe('useEffect dependencies', () => {
    it('should trigger effect when players change', () => {
      const { result, rerender } = renderHook(
        ({ p }) => useScrollOverlay(setShowTopOverlay, setShowBottomOverlay, p),
        { initialProps: { p: players } }
      )

      const mockElement = {
        scrollTop: 10,
        scrollHeight: 500,
        clientHeight: 300,
      }

      result.current.scrollContainerRef.current = mockElement

      jest.clearAllMocks()

      act(() => {
        rerender({ p: [{ id: 'p3' }] })
      })

      // Effect should run again
      expect(setShowTopOverlay).toHaveBeenCalledWith(true)
      expect(setShowBottomOverlay).toHaveBeenCalledWith(true)
    })

    it('should trigger effect when setShowTopOverlay changes', () => {
      const { result, rerender } = renderHook(
        ({ setter1, setter2, p }) => useScrollOverlay(setter1, setter2, p),
        {
          initialProps: {
            setter1: setShowTopOverlay,
            setter2: setShowBottomOverlay,
            p: players,
          },
        }
      )

      const mockElement = {
        scrollTop: 10,
        scrollHeight: 500,
        clientHeight: 300,
      }

      result.current.scrollContainerRef.current = mockElement

      const newSetShowTopOverlay = jest.fn()

      act(() => {
        rerender({
          setter1: newSetShowTopOverlay,
          setter2: setShowBottomOverlay,
          p: players,
        })
      })

      // New setter should be called
      expect(newSetShowTopOverlay).toHaveBeenCalledWith(true)
    })

    it('should trigger effect when setShowBottomOverlay changes', () => {
      const { result, rerender } = renderHook(
        ({ setter1, setter2, p }) => useScrollOverlay(setter1, setter2, p),
        {
          initialProps: {
            setter1: setShowTopOverlay,
            setter2: setShowBottomOverlay,
            p: players,
          },
        }
      )

      const mockElement = {
        scrollTop: 10,
        scrollHeight: 500,
        clientHeight: 300,
      }

      result.current.scrollContainerRef.current = mockElement

      const newSetShowBottomOverlay = jest.fn()

      act(() => {
        rerender({
          setter1: setShowTopOverlay,
          setter2: newSetShowBottomOverlay,
          p: players,
        })
      })

      // New setter should be called
      expect(newSetShowBottomOverlay).toHaveBeenCalledWith(true)
    })
  })

  // ========== 6. EDGE CASES ==========
  describe('Edge Cases', () => {
    it('should handle scrollHeight equal to clientHeight', () => {
      const { result } = renderHook(() =>
        useScrollOverlay(setShowTopOverlay, setShowBottomOverlay, players)
      )

      const mockEvent = {
        target: {
          scrollTop: 0,
          scrollHeight: 300,
          clientHeight: 300,
        },
      }

      act(() => {
        result.current.handleScroll(mockEvent)
      })

      expect(setShowTopOverlay).toHaveBeenCalledWith(false)
      expect(setShowBottomOverlay).toHaveBeenCalledWith(false) // 300 >= 295
    })

    it('should handle very small scrollHeight', () => {
      const { result } = renderHook(() =>
        useScrollOverlay(setShowTopOverlay, setShowBottomOverlay, players)
      )

      const mockEvent = {
        target: {
          scrollTop: 0,
          scrollHeight: 10,
          clientHeight: 100,
        },
      }

      act(() => {
        result.current.handleScroll(mockEvent)
      })

      expect(setShowTopOverlay).toHaveBeenCalledWith(false)
      expect(setShowBottomOverlay).toHaveBeenCalledWith(false) // 100 >= 5
    })

    it('should handle empty players array', () => {
      const { result } = renderHook(() =>
        useScrollOverlay(setShowTopOverlay, setShowBottomOverlay, [])
      )

      expect(result.current.scrollContainerRef).toBeDefined()
      expect(result.current.handleScroll).toBeDefined()
    })

    it('should handle null players', () => {
      const { result } = renderHook(() =>
        useScrollOverlay(setShowTopOverlay, setShowBottomOverlay, null)
      )

      expect(result.current.scrollContainerRef).toBeDefined()
      expect(result.current.handleScroll).toBeDefined()
    })

    it('should handle fractional scroll values', () => {
      const { result } = renderHook(() =>
        useScrollOverlay(setShowTopOverlay, setShowBottomOverlay, players)
      )

      const mockEvent = {
        target: {
          scrollTop: 5.5, // Fractional scroll
          scrollHeight: 500.7,
          clientHeight: 300.3,
        },
      }

      act(() => {
        result.current.handleScroll(mockEvent)
      })

      expect(setShowTopOverlay).toHaveBeenCalledWith(true) // 5.5 > 5
      // 5.5 + 300.3 = 305.8 < 500.7 - 5 = 495.7
      expect(setShowBottomOverlay).toHaveBeenCalledWith(true)
    })
  })

  // ========== 7. RETURN VALUE STRUCTURE ==========
  describe('Return Value Structure', () => {
    it('should return object with scrollContainerRef and handleScroll', () => {
      const { result } = renderHook(() =>
        useScrollOverlay(setShowTopOverlay, setShowBottomOverlay, players)
      )

      expect(result.current).toHaveProperty('scrollContainerRef')
      expect(result.current).toHaveProperty('handleScroll')
      expect(Object.keys(result.current)).toHaveLength(2)
    })

    it('should return ref with current property', () => {
      const { result } = renderHook(() =>
        useScrollOverlay(setShowTopOverlay, setShowBottomOverlay, players)
      )

      expect(result.current.scrollContainerRef).toHaveProperty('current')
    })
  })
})
