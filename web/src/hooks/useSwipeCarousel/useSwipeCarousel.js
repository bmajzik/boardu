import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

export function useSwipeCarousel({
  length = 0,
  gap = 32,
  thresholdRatio = 0.2,
  minThreshold = 60,
  duration = 260,
  visibilityMargin = 1.5,
} = {}) {
  const n = Math.max(length, 1)

  const [idx, setIdx] = useState(0)
  const [dragging, setDragging] = useState(false)
  const [deltaX, setDeltaX] = useState(0)
  const [containerW, setContainerW] = useState(0)

  const containerRef = useRef(null)
  const startXRef = useRef(0)
  const pointerIdRef = useRef(null)
  const lastDragDistanceRef = useRef(0)

  const clampIndex = useCallback((i) => ((i % n) + n) % n, [n])
  const goTo = useCallback(
    (i) => setIdx((prev) => clampIndex(typeof i === 'function' ? i(prev) : i)),
    [clampIndex]
  )
  const next = useCallback(() => goTo((i) => i + 1), [goTo])
  const prev = useCallback(() => goTo((i) => i - 1), [goTo])

  useEffect(() => {
    const el = containerRef.current
    if (!el) return

    const setW = () => setContainerW(el.clientWidth || 0)
    setW()

    let ro
    if (typeof ResizeObserver === 'function') {
      ro = new ResizeObserver(setW)
      ro.observe(el)
    } else {
      window.addEventListener('resize', setW)
    }

    return () => {
      if (ro) ro.disconnect()
      else window.removeEventListener('resize', setW)
    }
  }, [length])

  const slideW = Math.max(0, containerW - gap)
  const unit = slideW + gap
  const threshold = Math.max(minThreshold, slideW * thresholdRatio)

  const onPointerDown = useCallback((e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    pointerIdRef.current = e.pointerId
    startXRef.current = e.clientX
    setDragging(true)
    setDeltaX(0)

    const el = containerRef.current
    if (el?.setPointerCapture) {
      try {
        el.setPointerCapture(e.pointerId)
      } catch (err) {
        void err
      }
    }
  }, [])

  const onPointerMove = useCallback(
    (e) => {
      if (!dragging || pointerIdRef.current !== e.pointerId) return
      setDeltaX(e.clientX - startXRef.current)
    },
    [dragging]
  )

  const endDrag = useCallback(() => {
    if (!dragging) return
    const finalDx = deltaX

    setDragging(false)
    setDeltaX(0)
    lastDragDistanceRef.current = Math.abs(finalDx)

    const el = containerRef.current
    if (el && pointerIdRef.current != null && el.releasePointerCapture) {
      try {
        el.releasePointerCapture(pointerIdRef.current)
      } catch (err) {
        void err
      }
    }
    pointerIdRef.current = null

    if (Math.abs(finalDx) >= threshold) {
      if (finalDx < 0) next()
      else prev()
    }
  }, [dragging, deltaX, threshold, next, prev])

  const onKeyDown = useCallback(
    (e) => {
      if (e.key === 'ArrowRight') next()
      if (e.key === 'ArrowLeft') prev()
    },
    [next, prev]
  )

  const baseX = -(idx * unit)
  const x = baseX + (dragging ? deltaX : 0)

  const trackStyle = useMemo(
    () => ({
      display: 'flex',
      gap: `${gap}px`,
      willChange: 'transform',
      transform: `translateX(${x}px)`,
      transition: dragging ? 'none' : `transform ${duration}ms ease`,
      height: '100%',
    }),
    [gap, x, dragging, duration]
  )

  const containerProps = useMemo(
    () => ({
      ref: containerRef,
      tabIndex: 0,
      onKeyDown,
      onPointerDown,
      onPointerMove,
      onPointerUp: endDrag,
      onPointerCancel: endDrag,
    }),
    [onKeyDown, onPointerDown, onPointerMove, endDrag]
  )

  let overscrollSide = null
  if (dragging && slideW > 0) {
    if (idx === 0 && deltaX > 0) overscrollSide = 'start'
    else if (idx === n - 1 && deltaX < 0) overscrollSide = 'end'
  }

  const overscrollBeyond =
    overscrollSide === 'start'
      ? deltaX >= slideW * visibilityMargin
      : overscrollSide === 'end'
        ? -deltaX >= slideW * visibilityMargin
        : false

  return {
    idx,
    goTo,
    next,
    prev,
    slideW,
    gap,
    containerProps,
    trackStyle,
    overscrollBeyond,
    overscrollSide,
    lastDragDistanceRef,
  }
}
