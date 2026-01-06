import { renderHook } from '@testing-library/react'

import { useViewportHeight } from './useViewportHeight'

describe('useViewportHeight', () => {
  let setPropertySpy
  let addEventListenerSpy
  let removeEventListenerSpy

  beforeEach(() => {
    jest.useFakeTimers()

    setPropertySpy = jest.fn()
    addEventListenerSpy = jest.fn()
    removeEventListenerSpy = jest.fn()

    Object.defineProperty(document.documentElement.style, 'setProperty', {
      value: setPropertySpy,
      writable: true,
      configurable: true,
    })

    Object.defineProperty(window, 'innerHeight', {
      value: 1000,
      writable: true,
      configurable: true,
    })

    window.addEventListener = addEventListenerSpy
    window.removeEventListener = removeEventListenerSpy
  })

  afterEach(() => {
    jest.useRealTimers()
    jest.restoreAllMocks()
  })

  it('should set --vh property on mount', () => {
    renderHook(() => useViewportHeight())

    // vh = innerHeight * 0.01 = 1000 * 0.01 = 10
    expect(setPropertySpy).toHaveBeenCalledWith('--vh', '10px')
  })

  it('should add resize event listener on mount', () => {
    renderHook(() => useViewportHeight())

    expect(addEventListenerSpy).toHaveBeenCalledWith(
      'resize',
      expect.any(Function)
    )
  })

  it('should add orientationchange event listener on mount', () => {
    renderHook(() => useViewportHeight())

    expect(addEventListenerSpy).toHaveBeenCalledWith(
      'orientationchange',
      expect.any(Function)
    )
  })

  it('should update --vh property on window resize after debounce', () => {
    renderHook(() => useViewportHeight())

    setPropertySpy.mockClear()

    // Get the resize handler
    const resizeHandler = addEventListenerSpy.mock.calls.find(
      (call) => call[0] === 'resize'
    )[1]

    // Change window height
    Object.defineProperty(window, 'innerHeight', {
      value: 800,
      writable: true,
      configurable: true,
    })

    // Trigger resize
    resizeHandler()

    // Should not update immediately due to debounce
    expect(setPropertySpy).not.toHaveBeenCalled()

    // Fast-forward debounce timer
    jest.advanceTimersByTime(100)

    // Should update now with new height: 800 * 0.01 = 8
    expect(setPropertySpy).toHaveBeenCalledWith('--vh', '8px')
  })

  it('should debounce multiple resize events', () => {
    renderHook(() => useViewportHeight())

    setPropertySpy.mockClear()

    const resizeHandler = addEventListenerSpy.mock.calls.find(
      (call) => call[0] === 'resize'
    )[1]

    // Trigger multiple resize events
    resizeHandler()
    jest.advanceTimersByTime(50)
    resizeHandler()
    jest.advanceTimersByTime(50)
    resizeHandler()

    // Should still not have called setProperty
    expect(setPropertySpy).not.toHaveBeenCalled()

    // Fast-forward past debounce
    jest.advanceTimersByTime(100)

    // Should only update once
    expect(setPropertySpy).toHaveBeenCalledTimes(1)
  })

  it('should update --vh property on orientationchange without debounce', () => {
    renderHook(() => useViewportHeight())

    setPropertySpy.mockClear()

    const orientationHandler = addEventListenerSpy.mock.calls.find(
      (call) => call[0] === 'orientationchange'
    )[1]

    // Change window height
    Object.defineProperty(window, 'innerHeight', {
      value: 600,
      writable: true,
      configurable: true,
    })

    // Trigger orientationchange
    orientationHandler()

    // Should update immediately without debounce: 600 * 0.01 = 6
    expect(setPropertySpy).toHaveBeenCalledWith('--vh', '6px')
  })

  it('should remove event listeners on unmount', () => {
    const { unmount } = renderHook(() => useViewportHeight())

    const resizeHandler = addEventListenerSpy.mock.calls.find(
      (call) => call[0] === 'resize'
    )[1]
    const orientationHandler = addEventListenerSpy.mock.calls.find(
      (call) => call[0] === 'orientationchange'
    )[1]

    unmount()

    expect(removeEventListenerSpy).toHaveBeenCalledWith('resize', resizeHandler)
    expect(removeEventListenerSpy).toHaveBeenCalledWith(
      'orientationchange',
      orientationHandler
    )
  })

  it('should clear timeout on unmount', () => {
    const { unmount } = renderHook(() => useViewportHeight())

    const resizeHandler = addEventListenerSpy.mock.calls.find(
      (call) => call[0] === 'resize'
    )[1]

    // Trigger resize to start timeout
    resizeHandler()

    // Unmount before timeout completes
    unmount()

    // Fast-forward time
    jest.advanceTimersByTime(100)

    // setProperty should only have been called once (on mount), not again
    expect(setPropertySpy).toHaveBeenCalledTimes(1)
  })

  it('should handle different viewport heights correctly', () => {
    const testCases = [
      { height: 500, expected: '5px' },
      { height: 1200, expected: '12px' },
      { height: 768, expected: '7.68px' },
      { height: 1920, expected: '19.2px' },
    ]

    testCases.forEach(({ height, expected }) => {
      setPropertySpy.mockClear()

      Object.defineProperty(window, 'innerHeight', {
        value: height,
        writable: true,
        configurable: true,
      })

      renderHook(() => useViewportHeight())

      expect(setPropertySpy).toHaveBeenCalledWith('--vh', expected)
    })
  })
})
