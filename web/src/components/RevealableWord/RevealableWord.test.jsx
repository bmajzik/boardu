import React from 'react'

import { render, screen, fireEvent, act } from '@testing-library/react'
import '@testing-library/jest-dom'

// ---- Mock MUI components ----
jest.mock('@mui/material', () => {
  const React = require('react')
  return {
    Box: ({ children, sx, ...props }) =>
      React.createElement(
        'div',
        {
          'data-testid': 'mui-box',
          'data-sx': JSON.stringify(sx),
          ...props,
        },
        children
      ),
    Typography: ({ children, variant, sx, ...props }) =>
      React.createElement(
        'span',
        {
          'data-testid': 'mui-typography',
          'data-variant': variant,
          'data-sx': JSON.stringify(sx),
          ...props,
        },
        children
      ),
  }
})

// ---- Mock react-i18next ----
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key) => {
      const translations = {
        tapToReveal: 'Érintsd meg a felfedéshez',
        receivedWord: 'Kapott szó',
      }
      return translations[key] || key
    },
  }),
}))

// ---- Component under test ----
import RevealableWord from './RevealableWord'
import { overlaySx, hintTextSx } from './RevealableWord.styles'

// ========== 1. SNAPSHOT TESTS ==========
describe('RevealableWord — Snapshots', () => {
  it('snapshot: happy path (initially hidden)', () => {
    const { container } = render(<RevealableWord word="IMPOSTOR" />)
    expect(container.firstChild).toMatchSnapshot('happy-initial-hidden')
  })

  it('snapshot: revealed state after click', () => {
    const { container } = render(<RevealableWord word="IMPOSTOR" />)
    const button = screen.getByRole('button')
    fireEvent.click(button)
    expect(container.firstChild).toMatchSnapshot('revealed-after-click')
  })

  it('snapshot: with custom sx prop', () => {
    const { container } = render(
      <RevealableWord word="Test" sx={{ fontSize: 50, color: 'red' }} />
    )
    expect(container.firstChild).toMatchSnapshot('custom-sx')
  })

  it('snapshot: different words render correctly', () => {
    const words = ['Short', 'VeryLongWordThatShouldBreak', 'Alma', 'IMPOSTOR']
    words.forEach((word, i) => {
      const { container } = render(<RevealableWord word={word} />)
      expect(container.firstChild).toMatchSnapshot('word-variant-' + i)
    })
  })
})

// ========== 2. BEHAVIOR TESTS ==========
describe('RevealableWord — Behavior', () => {
  it('renders with word initially hidden (blur)', () => {
    render(<RevealableWord word="IMPOSTOR" />)

    // Check hint text is visible
    expect(screen.getByText('Érintsd meg a felfedéshez')).toBeInTheDocument()

    // Check word is rendered (even if blurred)
    expect(screen.getByText('IMPOSTOR')).toBeInTheDocument()
  })

  it('reveals word on click', () => {
    render(<RevealableWord word="IMPOSTOR" />)

    const button = screen.getByRole('button')

    // Initially hidden - hint should be visible
    expect(screen.getByText('Érintsd meg a felfedéshez')).toBeInTheDocument()

    // Click to reveal
    fireEvent.click(button)

    // After click, hint should be gone
    expect(
      screen.queryByText('Érintsd meg a felfedéshez')
    ).not.toBeInTheDocument()

    // Word should still be visible (now without blur)
    expect(screen.getByText('IMPOSTOR')).toBeInTheDocument()
  })

  it('toggles word visibility on multiple clicks', () => {
    render(<RevealableWord word="Test" />)

    const button = screen.getByRole('button')

    // Initial state: hidden
    expect(screen.getByText('Érintsd meg a felfedéshez')).toBeInTheDocument()

    // First click: reveal
    fireEvent.click(button)
    expect(
      screen.queryByText('Érintsd meg a felfedéshez')
    ).not.toBeInTheDocument()

    // Second click: hide again
    fireEvent.click(button)
    expect(screen.getByText('Érintsd meg a felfedéshez')).toBeInTheDocument()

    // Third click: reveal
    fireEvent.click(button)
    expect(
      screen.queryByText('Érintsd meg a felfedéshez')
    ).not.toBeInTheDocument()
  })

  it('reveals word on Enter key press', () => {
    render(<RevealableWord word="Keyboard" />)

    const button = screen.getByRole('button')

    // Initially hidden
    expect(screen.getByText('Érintsd meg a felfedéshez')).toBeInTheDocument()

    // Press Enter
    fireEvent.keyDown(button, { key: 'Enter', code: 'Enter' })

    // Should be revealed
    expect(
      screen.queryByText('Érintsd meg a felfedéshez')
    ).not.toBeInTheDocument()
  })

  it('reveals word on Space key press', () => {
    render(<RevealableWord word="Space" />)

    const button = screen.getByRole('button')

    // Initially hidden
    expect(screen.getByText('Érintsd meg a felfedéshez')).toBeInTheDocument()

    // Press Space
    fireEvent.keyDown(button, { key: ' ', code: 'Space' })

    // Should be revealed
    expect(
      screen.queryByText('Érintsd meg a felfedéshez')
    ).not.toBeInTheDocument()
  })

  it('prevents default on Space key to avoid scroll', () => {
    render(<RevealableWord word="Test" />)

    const button = screen.getByRole('button')
    const event = new KeyboardEvent('keydown', { key: ' ', bubbles: true })
    const preventDefaultSpy = jest.spyOn(event, 'preventDefault')

    act(() => {
      button.dispatchEvent(event)
    })

    expect(preventDefaultSpy).toHaveBeenCalled()
  })

  it('prevents default on Enter key', () => {
    render(<RevealableWord word="Test" />)

    const button = screen.getByRole('button')
    const event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })
    const preventDefaultSpy = jest.spyOn(event, 'preventDefault')

    act(() => {
      button.dispatchEvent(event)
    })

    expect(preventDefaultSpy).toHaveBeenCalled()
  })

  it('does not toggle on other key presses', () => {
    render(<RevealableWord word="Test" />)

    const button = screen.getByRole('button')

    // Initially hidden
    expect(screen.getByText('Érintsd meg a felfedéshez')).toBeInTheDocument()

    // Press other keys (should not toggle)
    fireEvent.keyDown(button, { key: 'a', code: 'KeyA' })
    fireEvent.keyDown(button, { key: 'Escape', code: 'Escape' })
    fireEvent.keyDown(button, { key: 'Tab', code: 'Tab' })

    // Should still be hidden
    expect(screen.getByText('Érintsd meg a felfedéshez')).toBeInTheDocument()
  })
})

// ========== 3. ACCESSIBILITY TESTS ==========
describe('RevealableWord — Accessibility', () => {
  it('has role="button"', () => {
    render(<RevealableWord word="Test" />)
    expect(screen.getByRole('button')).toBeInTheDocument()
  })

  it('has tabIndex={0} for keyboard navigation', () => {
    render(<RevealableWord word="Test" />)
    const button = screen.getByRole('button')
    expect(button).toHaveAttribute('tabindex', '0')
  })

  it('has correct aria-label when hidden', () => {
    render(<RevealableWord word="IMPOSTOR" />)
    const button = screen.getByRole('button')
    expect(button).toHaveAttribute(
      'aria-label',
      'Érintsd meg a felfedéshez Kapott szó'
    )
  })

  it('has correct aria-label when revealed', () => {
    render(<RevealableWord word="IMPOSTOR" />)
    const button = screen.getByRole('button')

    // Reveal
    fireEvent.click(button)

    expect(button).toHaveAttribute('aria-label', 'Kapott szó: IMPOSTOR')
  })

  it('has aria-pressed="false" when hidden', () => {
    render(<RevealableWord word="Test" />)
    const button = screen.getByRole('button')
    expect(button).toHaveAttribute('aria-pressed', 'false')
  })

  it('has aria-pressed="true" when revealed', () => {
    render(<RevealableWord word="Test" />)
    const button = screen.getByRole('button')

    fireEvent.click(button)

    expect(button).toHaveAttribute('aria-pressed', 'true')
  })
})

// ========== 4. EDGE CASES ==========
describe('RevealableWord — Edge cases', () => {
  it('renders with empty string word', () => {
    render(<RevealableWord word="" />)
    expect(screen.getByRole('button')).toBeInTheDocument()
  })

  it('renders with very long word', () => {
    const longWord = 'A'.repeat(100)
    render(<RevealableWord word={longWord} />)
    expect(screen.getByText(longWord)).toBeInTheDocument()
  })

  it('renders with special characters', () => {
    render(<RevealableWord word="🎮💀👻" />)
    expect(screen.getByText('🎮💀👻')).toBeInTheDocument()
  })

  it('renders with numbers', () => {
    render(<RevealableWord word="12345" />)
    expect(screen.getByText('12345')).toBeInTheDocument()
  })

  it('renders with undefined sx prop', () => {
    render(<RevealableWord word="Test" sx={undefined} />)
    expect(screen.getByText('Test')).toBeInTheDocument()
  })

  it('renders with empty sx object', () => {
    render(<RevealableWord word="Test" sx={{}} />)
    expect(screen.getByText('Test')).toBeInTheDocument()
  })

  it('renders with complex sx object', () => {
    const complexSx = {
      fontSize: 50,
      color: 'blue',
      '@media (min-width: 600px)': { fontSize: 80 },
    }
    render(<RevealableWord word="Test" sx={complexSx} />)
    expect(screen.getByText('Test')).toBeInTheDocument()
  })

  it('rapid clicks maintain state correctly', () => {
    render(<RevealableWord word="Test" />)
    const button = screen.getByRole('button')

    // Rapid clicks
    fireEvent.click(button) // reveal
    fireEvent.click(button) // hide
    fireEvent.click(button) // reveal
    fireEvent.click(button) // hide
    fireEvent.click(button) // reveal

    // Should be revealed after 5 clicks (odd number)
    expect(
      screen.queryByText('Érintsd meg a felfedéshez')
    ).not.toBeInTheDocument()
  })

  it('mixed keyboard and mouse events work correctly', () => {
    render(<RevealableWord word="Test" />)
    const button = screen.getByRole('button')

    fireEvent.click(button) // reveal with mouse
    fireEvent.keyDown(button, { key: 'Enter' }) // hide with keyboard
    fireEvent.keyDown(button, { key: ' ' }) // reveal with keyboard
    fireEvent.click(button) // hide with mouse

    // Should be hidden after 4 toggles (even number)
    expect(screen.getByText('Érintsd meg a felfedéshez')).toBeInTheDocument()
  })
})

// ========== 5. STYLE TESTS ==========
describe('RevealableWord — Styles', () => {
  it('container has correct sx props', () => {
    render(<RevealableWord word="Test" />)
    const boxes = screen.getAllByTestId('mui-box')
    const container = boxes[0]

    const sx = JSON.parse(container.getAttribute('data-sx'))

    expect(sx).toMatchObject({
      position: 'relative',
      width: '100%',
      height: '100%',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      cursor: 'pointer',
      userSelect: 'none',
    })
  })

  it('word Typography has correct variant', () => {
    render(<RevealableWord word="Test" />)
    const typographies = screen.getAllByTestId('mui-typography')
    const wordTypography = typographies.find((el) =>
      el.textContent.includes('Test')
    )

    expect(wordTypography).toHaveAttribute('data-variant', 'h2')
  })

  it('word has blur filter when hidden', () => {
    render(<RevealableWord word="Test" />)
    const typographies = screen.getAllByTestId('mui-typography')
    const wordTypography = typographies.find((el) =>
      el.textContent.includes('Test')
    )

    const sx = JSON.parse(wordTypography.getAttribute('data-sx'))
    const wordSx = Array.isArray(sx) ? sx[0] : sx

    expect(wordSx.filter).toBe('blur(20px)')
  })

  it('word has no filter when revealed', () => {
    render(<RevealableWord word="Test" />)
    const button = screen.getByRole('button')

    fireEvent.click(button)

    const typographies = screen.getAllByTestId('mui-typography')
    const wordTypography = typographies.find((el) =>
      el.textContent.includes('Test')
    )

    const sx = JSON.parse(wordTypography.getAttribute('data-sx'))
    const wordSx = Array.isArray(sx) ? sx[0] : sx

    expect(wordSx.filter).toBe('none')
  })

  it('custom sx is applied to Typography', () => {
    render(<RevealableWord word="Test" sx={{ color: 'red', fontSize: 100 }} />)
    const typographies = screen.getAllByTestId('mui-typography')
    const wordTypography = typographies.find((el) =>
      el.textContent.includes('Test')
    )

    const sx = JSON.parse(wordTypography.getAttribute('data-sx'))
    // Custom sx should be in the array
    expect(sx).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ color: 'red', fontSize: 100 }),
      ])
    )
  })

  it('overlay is not rendered when revealed', () => {
    render(<RevealableWord word="Test" />)
    const button = screen.getByRole('button')

    fireEvent.click(button)

    // Check that overlay Box is not present
    const boxes = screen.getAllByTestId('mui-box')
    // Should only have container Box, not overlay Box
    expect(boxes.length).toBe(1)
  })

  it('overlay is rendered when hidden', () => {
    render(<RevealableWord word="Test" />)

    // Check that overlay Box is present
    const boxes = screen.getAllByTestId('mui-box')
    // Should have container Box + overlay Box
    expect(boxes.length).toBeGreaterThan(1)
  })
})

// ========== 6. THEME FUNCTION COVERAGE ==========
describe('RevealableWord — Theme functions', () => {
  it('overlaySx backgroundColor works for dark mode', () => {
    const darkTheme = { palette: { mode: 'dark' } }
    const result = overlaySx.backgroundColor(darkTheme)
    expect(result).toBe('rgba(85, 69, 58, 0.4)')
  })

  it('overlaySx backgroundColor works for light mode', () => {
    const lightTheme = { palette: { mode: 'light' } }
    const result = overlaySx.backgroundColor(lightTheme)
    expect(result).toBe('rgba(198, 157, 121, 0.4)')
  })

  it('hintTextSx textShadow works for dark mode', () => {
    const darkTheme = { palette: { mode: 'dark' } }
    const result = hintTextSx.textShadow(darkTheme)
    expect(result).toBe('0 2px 8px rgba(0,0,0,0.6)')
  })

  it('hintTextSx textShadow works for light mode', () => {
    const lightTheme = { palette: { mode: 'light' } }
    const result = hintTextSx.textShadow(lightTheme)
    expect(result).toBe('0 2px 8px rgba(0,0,0,0.3)')
  })
})

// ========== 7. QUALITY CHECKS ==========
describe('RevealableWord — Quality checks', () => {
  it('multiple instances render independently', () => {
    render(
      <div>
        <RevealableWord word="Word1" />
        <RevealableWord word="Word2" />
      </div>
    )

    expect(screen.getByText('Word1')).toBeInTheDocument()
    expect(screen.getByText('Word2')).toBeInTheDocument()
  })

  it('unmount does not throw', () => {
    const { unmount } = render(<RevealableWord word="Test" />)
    expect(() => unmount()).not.toThrow()
  })

  it('re-mount after unmount works correctly', () => {
    const { unmount } = render(<RevealableWord word="First" />)
    unmount()
    render(<RevealableWord word="Second" />)
    expect(screen.getByText('Second')).toBeInTheDocument()
    expect(screen.queryByText('First')).not.toBeInTheDocument()
  })

  it('state resets on re-mount', () => {
    const { unmount } = render(<RevealableWord word="Test" />)
    const button = screen.getByRole('button')

    // Reveal the word
    fireEvent.click(button)
    expect(
      screen.queryByText('Érintsd meg a felfedéshez')
    ).not.toBeInTheDocument()

    // Unmount and remount
    unmount()
    render(<RevealableWord word="Test" />)

    // Should be hidden again (state reset)
    expect(screen.getByText('Érintsd meg a felfedéshez')).toBeInTheDocument()
  })
})
