import React from 'react'

import { render, screen } from '@testing-library/react'
import '@testing-library/jest-dom'

jest.mock('@mui/material/SvgIcon', () => {
  const React = require('react')
  return {
    __esModule: true,
    default: function MockSvgIcon({ children, ...props }) {
      return React.createElement(
        'svg',
        { 'data-testid': props['data-testid'] || 'svg-icon', ...props },
        children
      )
    },
  }
})

import CardIcon from './CardIcon'

describe('CardIcon', () => {
  it('Renders with SVGIcon wrapper, correct viewBox and rect', () => {
    const { container } = render(<CardIcon data-testid="card-icon" />)

    const svg = screen.getByTestId('card-icon')
    expect(svg).toBeInTheDocument()
    expect(svg.tagName.toLowerCase()).toBe('svg')
    expect(svg).toHaveAttribute('viewBox', '0 0 12 18')

    const rect = container.querySelector('rect')
    expect(rect).not.toBeNull()
    expect(rect).toHaveAttribute('width', '12')
    expect(rect).toHaveAttribute('height', '18')
    expect(rect).toHaveAttribute('rx', '2')
    expect(rect).toHaveAttribute('fill', 'currentColor')
  })

  it('pass extra props to SvgIcon', () => {
    render(
      <CardIcon
        data-testid="card-icon"
        aria-label="card-rect"
        className="test-class"
      />
    )

    const svg = screen.getByTestId('card-icon')
    expect(svg).toHaveAttribute('aria-label', 'card-rect')
    expect(svg).toHaveClass('test-class')
  })
})
