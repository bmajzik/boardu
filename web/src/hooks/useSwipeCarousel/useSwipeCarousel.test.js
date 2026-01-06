// web/src/hooks/useSwipeCarousel/useSwipeCarousel.test.js
import React from 'react'

import { render, screen, fireEvent, act } from '@testing-library/react'
import '@testing-library/jest-dom'

import { useSwipeCarousel } from './useSwipeCarousel'

// Globális változók, hogy a hook által adott containerProps-hoz és ref-hez hozzáférjünk
let lastContainerProps = null
let lastContainerRef = null

// Közös tesztkomponens
function TestCarousel({ config = {}, targetIndex = 0 }) {
  const {
    idx,
    slideW,
    gap,
    containerProps,
    trackStyle,
    overscrollSide,
    overscrollBeyond,
    next,
    prev,
    goTo,
  } = useSwipeCarousel(config)

  // eltesszük a legutóbbi containerProps-ot és ref-et
  lastContainerProps = containerProps
  lastContainerRef = containerProps.ref

  return (
    <div>
      <div
        data-testid="carousel-container"
        {...containerProps}
        style={{ width: 300, height: 100 }}
      >
        <div data-testid="carousel-track" style={trackStyle} />
      </div>

      <div
        data-testid="carousel-state"
        data-idx={idx}
        data-slidew={slideW}
        data-gap={gap}
        data-overscroll-side={overscrollSide || ''}
        data-overscroll-beyond={overscrollBeyond ? 'true' : 'false'}
      />

      <button data-testid="btn-next" onClick={next}>
        Next
      </button>
      <button data-testid="btn-prev" onClick={prev}>
        Prev
      </button>
      <button data-testid="btn-goto" onClick={() => goTo(targetIndex)}>
        GoTo
      </button>
    </div>
  )
}

// HookOnly: arra, hogy az early-return ág fusson, amikor nincs ref.current
function HookOnly({ config = {} }) {
  useSwipeCarousel(config)
  return null
}

// KÜLÖN komponens a default paraméter (= {}) ág teszteléséhez
function NoConfigComponent() {
  // Itt NEM adunk át semmilyen argumentumot → a = {} default ág fut
  useSwipeCarousel()
  return <div data-testid="no-config" />
}

describe('useSwipeCarousel hook', () => {
  afterEach(() => {
    jest.restoreAllMocks()
    delete global.ResizeObserver
    lastContainerProps = null
    lastContainerRef = null
  })

  function setClientWidthAndTriggerResize(container, width) {
    Object.defineProperty(container, 'clientWidth', {
      configurable: true,
      value: width,
    })
    act(() => {
      window.dispatchEvent(new Event('resize'))
    })
  }

  it('ResizeObserver-es ág: beállítja a szélességet és a track stílusát', () => {
    const roInstances = []
    global.ResizeObserver = jest.fn(function (cb) {
      const inst = {
        cb,
        observe: jest.fn(),
        disconnect: jest.fn(),
      }
      roInstances.push(inst)
      return inst
    })

    render(<TestCarousel config={{ length: 3 }} />)

    const container = screen.getByTestId('carousel-container')
    Object.defineProperty(container, 'clientWidth', {
      configurable: true,
      value: 300,
    })

    act(() => {
      roInstances[0].cb()
    })

    const state = screen.getByTestId('carousel-state')
    expect(state).toHaveAttribute('data-gap', '32')
    expect(state).toHaveAttribute('data-slidew', String(300 - 32))
    expect(state).toHaveAttribute('data-idx', '0')
    expect(state).toHaveAttribute('data-overscroll-side', '')
    expect(state).toHaveAttribute('data-overscroll-beyond', 'false')

    const track = screen.getByTestId('carousel-track')
    expect(track).toHaveStyle({ transform: 'translateX(0px)' })
    expect(track.style.transition).toContain('transform 260ms ease')
  })

  it('fallback ág: ResizeObserver nélkül window.resize-t használ, és early return, ha nincs elem', () => {
    // 1) early return, ha nincs el (HookOnly)
    render(<HookOnly config={{ length: 2 }} />)

    // 2) window.resize path
    const addSpy = jest.spyOn(window, 'addEventListener')
    const removeSpy = jest.spyOn(window, 'removeEventListener')

    const { unmount } = render(<TestCarousel config={{ length: 2 }} />)
    const container = screen.getByTestId('carousel-container')

    setClientWidthAndTriggerResize(container, 400)

    const state = screen.getByTestId('carousel-state')
    expect(state).toHaveAttribute('data-slidew', String(400 - 32))

    expect(addSpy).toHaveBeenCalledWith('resize', expect.any(Function))

    unmount()
    expect(removeSpy).toHaveBeenCalledWith('resize', expect.any(Function))
  })

  it('goTo / next / prev helyesen wrap-el az indexek között, és a nyilak is működnek', () => {
    render(<TestCarousel config={{ length: 3 }} targetIndex={-1} />)

    const state = screen.getByTestId('carousel-state')
    const nextBtn = screen.getByTestId('btn-next')
    const prevBtn = screen.getByTestId('btn-prev')
    const gotoBtn = screen.getByTestId('btn-goto')
    const container = screen.getByTestId('carousel-container')

    // kezdeti index
    expect(state).toHaveAttribute('data-idx', '0')

    // next: 0 -> 1 -> 2 -> 0
    fireEvent.click(nextBtn)
    expect(state).toHaveAttribute('data-idx', '1')
    fireEvent.click(nextBtn)
    expect(state).toHaveAttribute('data-idx', '2')
    fireEvent.click(nextBtn)
    expect(state).toHaveAttribute('data-idx', '0')

    // prev: 0 -> 2
    fireEvent.click(prevBtn)
    expect(state).toHaveAttribute('data-idx', '2')

    // goTo(-1) → wrap → 2
    fireEvent.click(gotoBtn)
    expect(state).toHaveAttribute('data-idx', '2')

    // billentyűk: ArrowRight / ArrowLeft
    fireEvent.keyDown(container, { key: 'ArrowRight' })
    expect(state).toHaveAttribute('data-idx', '0')

    fireEvent.keyDown(container, { key: 'ArrowLeft' })
    expect(state).toHaveAttribute('data-idx', '2')
  })

  it('pointerMove nem csinál semmit, ha nem dragging, és onPointerDown ignorálja a nem-bal egér gombot', () => {
    render(<TestCarousel config={{ length: 3 }} />)

    const state = screen.getByTestId('carousel-state')

    // 1) pointerMove, amikor dragging = false
    act(() => {
      lastContainerProps.onPointerMove({
        pointerId: 1,
        clientX: 100,
      })
    })
    // nincs hiba, idx marad 0
    expect(state).toHaveAttribute('data-idx', '0')

    // 2) non-left mouse button → early return
    const el = lastContainerRef.current
    el.setPointerCapture = jest.fn()

    act(() => {
      lastContainerProps.onPointerDown({
        pointerType: 'mouse',
        button: 1, // nem bal
        pointerId: 42,
        clientX: 50,
      })
    })

    expect(el.setPointerCapture).not.toHaveBeenCalled()
    expect(state).toHaveAttribute('data-idx', '0')
  })

  it('pointer drag küszöb alatt nem léptet, pointer capture és releasePointerCapture hívódik', () => {
    render(<TestCarousel config={{ length: 3 }} />)

    const el = lastContainerRef.current
    const state = screen.getByTestId('carousel-state')

    el.setPointerCapture = jest.fn()
    el.releasePointerCapture = jest.fn()

    // pointerDown: touch → elindul a drag
    act(() => {
      lastContainerProps.onPointerDown({
        pointerType: 'touch',
        pointerId: 1,
        clientX: 100,
      })
    })

    expect(el.setPointerCapture).toHaveBeenCalledTimes(1)

    // kis elmozdulás (küszöb alatt)
    act(() => {
      lastContainerProps.onPointerMove({
        pointerId: 1,
        clientX: 130, // deltaX = 30 < minThreshold (60)
      })
    })

    // pointerUp → endDrag, de nem léptet indexet
    act(() => {
      lastContainerProps.onPointerUp({
        pointerId: 1,
      })
    })

    expect(el.releasePointerCapture).toHaveBeenCalledTimes(1)
    expect(state).toHaveAttribute('data-idx', '0')
  })

  it('balra húzás (negatív delta) küszöb felett next()-et hív', () => {
    render(<TestCarousel config={{ length: 3 }} />)

    const state = screen.getByTestId('carousel-state')

    act(() => {
      lastContainerProps.onPointerDown({
        pointerType: 'touch',
        pointerId: 1,
        clientX: 200,
      })
    })

    // nagy balra húzás: deltaX = -150 → abs(deltaX) >= threshold (60)
    act(() => {
      lastContainerProps.onPointerMove({
        pointerId: 1,
        clientX: 50,
      })
    })

    act(() => {
      lastContainerProps.onPointerUp({
        pointerId: 1,
      })
    })

    expect(state).toHaveAttribute('data-idx', '1')
  })

  it('jobbra húzás (pozitív delta) küszöb felett prev()-et hív', () => {
    render(<TestCarousel config={{ length: 3 }} />)

    const state = screen.getByTestId('carousel-state')
    const nextBtn = screen.getByTestId('btn-next')

    // menjünk idx = 1-re
    fireEvent.click(nextBtn)
    expect(state).toHaveAttribute('data-idx', '1')

    act(() => {
      lastContainerProps.onPointerDown({
        pointerType: 'touch',
        pointerId: 1,
        clientX: 100,
      })
    })

    // nagy jobbra húzás: deltaX = +100
    act(() => {
      lastContainerProps.onPointerMove({
        pointerId: 1,
        clientX: 200,
      })
    })

    act(() => {
      lastContainerProps.onPointerUp({
        pointerId: 1,
      })
    })

    expect(state).toHaveAttribute('data-idx', '0')
  })

  it('overscroll START oldalon: overscrollSide és overscrollBeyond (true/false) helyesen számolódik', () => {
    const roInstances = []
    global.ResizeObserver = jest.fn(function (cb) {
      const inst = {
        cb,
        observe: jest.fn(),
        disconnect: jest.fn(),
      }
      roInstances.push(inst)
      return inst
    })

    render(<TestCarousel config={{ length: 3 }} />)

    const container = screen.getByTestId('carousel-container')
    const state = screen.getByTestId('carousel-state')

    Object.defineProperty(container, 'clientWidth', {
      configurable: true,
      value: 300,
    })
    act(() => {
      roInstances[0].cb()
    })

    // idx = 0, START overscroll
    act(() => {
      lastContainerProps.onPointerDown({
        pointerType: 'touch',
        pointerId: 1,
        clientX: 100,
      })
    })

    // kis jobbra húzás → overscrollSide='start', beyond=false
    act(() => {
      lastContainerProps.onPointerMove({
        pointerId: 1,
        clientX: 150, // deltaX = 50
      })
    })

    expect(state).toHaveAttribute('data-overscroll-side', 'start')
    expect(state).toHaveAttribute('data-overscroll-beyond', 'false')

    // nagy jobbra húzás → beyond=true
    act(() => {
      lastContainerProps.onPointerMove({
        pointerId: 1,
        clientX: 600, // nagyon nagy deltaX
      })
    })

    expect(state).toHaveAttribute('data-overscroll-side', 'start')
    expect(state).toHaveAttribute('data-overscroll-beyond', 'true')

    act(() => {
      lastContainerProps.onPointerUp({
        pointerId: 1,
      })
    })
  })

  it('overscroll END oldalon is jól működik, és pointerMove pointerId mismatch nem mozdítja el', () => {
    const roInstances = []
    global.ResizeObserver = jest.fn(function (cb) {
      const inst = {
        cb,
        observe: jest.fn(),
        disconnect: jest.fn(),
      }
      roInstances.push(inst)
      return inst
    })

    render(<TestCarousel config={{ length: 3 }} targetIndex={2} />)

    const container = screen.getByTestId('carousel-container')
    const state = screen.getByTestId('carousel-state')
    const gotoBtn = screen.getByTestId('btn-goto')

    Object.defineProperty(container, 'clientWidth', {
      configurable: true,
      value: 300,
    })
    act(() => {
      roInstances[0].cb()
    })

    // idx = 2 (utolsó)
    fireEvent.click(gotoBtn)
    expect(state).toHaveAttribute('data-idx', '2')

    act(() => {
      lastContainerProps.onPointerDown({
        pointerType: 'touch',
        pointerId: 1,
        clientX: 200,
      })
    })

    // pointerMove más pointerId-val → nem állít deltaX-et
    act(() => {
      lastContainerProps.onPointerMove({
        pointerId: 999,
        clientX: 0,
      })
    })
    expect(state).toHaveAttribute('data-overscroll-side', '')

    // kis balra húzás → overscroll end, beyond=false
    act(() => {
      lastContainerProps.onPointerMove({
        pointerId: 1,
        clientX: 150, // deltaX = -50
      })
    })

    expect(state).toHaveAttribute('data-overscroll-side', 'end')
    expect(state).toHaveAttribute('data-overscroll-beyond', 'false')

    // nagy balra húzás → beyond=true
    act(() => {
      lastContainerProps.onPointerMove({
        pointerId: 1,
        clientX: -400,
      })
    })

    expect(state).toHaveAttribute('data-overscroll-side', 'end')
    expect(state).toHaveAttribute('data-overscroll-beyond', 'true')

    act(() => {
      lastContainerProps.onPointerUp({
        pointerId: 1,
      })
    })
  })

  it('endDrag, ha nem dragging, azonnal visszatér, és try/catch ágak lefutnak setPointerCapture / releasePointerCapture hibánál is', () => {
    render(<TestCarousel config={{ length: 2 }} />)
    const el = lastContainerRef.current
    const state = screen.getByTestId('carousel-state')

    // 1) endDrag, amikor nem dragging
    act(() => {
      lastContainerProps.onPointerUp({
        pointerId: 1,
      })
    })
    expect(state).toHaveAttribute('data-idx', '0')

    // 2) setPointerCapture dob → catch ág
    el.setPointerCapture = jest.fn(() => {
      throw new Error('setPointerCapture fail')
    })

    act(() => {
      lastContainerProps.onPointerDown({
        pointerType: 'touch',
        pointerId: 2,
        clientX: 100,
      })
    })
    expect(el.setPointerCapture).toHaveBeenCalled()

    // 3) releasePointerCapture dob → catch ág
    el.releasePointerCapture = jest.fn(() => {
      throw new Error('releasePointerCapture fail')
    })

    act(() => {
      lastContainerProps.onPointerMove({
        pointerId: 2,
        clientX: 200,
      })
    })

    act(() => {
      lastContainerProps.onPointerUp({
        pointerId: 2,
      })
    })
    expect(el.releasePointerCapture).toHaveBeenCalled()
  })

  // *** ÚJ TESZT: default paraméter (= {}) lefedése, amikor nem adunk config-et ***
  it('alapértelmezett paraméterek lefutnak, ha nem adunk config-et', () => {
    render(<NoConfigComponent />)

    // csak azt ellenőrizzük, hogy a komponens rendben renderel,
    // ezzel a useSwipeCarousel() hívás a default paraméter ágon futott.
    expect(screen.getByTestId('no-config')).toBeInTheDocument()
  })
})
