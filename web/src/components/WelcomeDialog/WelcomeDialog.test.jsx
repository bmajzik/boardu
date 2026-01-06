// Mock react-i18next to avoid warnings
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key) => key,
    i18n: { language: 'en' },
  }),
}))

// Mock Dialog
jest.mock('src/components/Dialog/Dialog', () => {
  const React = require('react')
  return {
    __esModule: true,
    default: function MockDialog({ open, children, onClose }) {
      // Store onClose in a way we can call it for testing
      if (open && onClose) {
        // Add a test button to trigger onClose for coverage
        return React.createElement(
          'div',
          { 'data-testid': 'mock-dialog' },
          children,
          React.createElement('button', {
            'data-testid': 'dialog-onclose-trigger',
            onClick: onClose,
          })
        )
      }
      return open
        ? React.createElement('div', { 'data-testid': 'mock-dialog' }, children)
        : null
    },
  }
})

// Mock Button
jest.mock('src/ui/Button/Button', () => {
  const React = require('react')
  return {
    __esModule: true,
    default: function MockButton({ children, onClick, disabled, ...props }) {
      // For testing: don't actually disable the button, just mark it with data-disabled
      // This allows us to test onClick handlers even when button "should" be disabled
      return React.createElement(
        'button',
        {
          'data-testid': 'mock-button',
          'data-disabled': String(!!disabled),
          // Don't set disabled attribute so onClick always works in tests
          onClick: onClick,
          ...props,
        },
        children
      )
    },
  }
})

import { render, screen, fireEvent } from '@redwoodjs/testing/web'

import WelcomeDialog from './WelcomeDialog'

describe('WelcomeDialog', () => {
  it('renders successfully when closed', () => {
    expect(() => {
      render(<WelcomeDialog open={false} onClose={jest.fn()} />)
    }).not.toThrow()
  })

  it('renders successfully when open', () => {
    expect(() => {
      render(<WelcomeDialog open={true} onClose={jest.fn()} />)
    }).not.toThrow()
  })

  it('button is disabled when consent is not checked', () => {
    const onClose = jest.fn()
    render(<WelcomeDialog open={true} onClose={onClose} />)

    const button = screen.getByTestId('mock-button')
    expect(button).toHaveAttribute('data-disabled', 'true')
  })

  it('button is enabled when consent is checked', () => {
    const onClose = jest.fn()
    render(<WelcomeDialog open={true} onClose={onClose} />)

    const checkbox = screen.getByRole('checkbox')
    fireEvent.click(checkbox)

    const button = screen.getByTestId('mock-button')
    expect(button).toHaveAttribute('data-disabled', 'false')
  })

  it('calls onClose with true when consent is checked and button is clicked', () => {
    const onClose = jest.fn()
    render(<WelcomeDialog open={true} onClose={onClose} />)

    // Check the consent checkbox
    const checkbox = screen.getByRole('checkbox')
    fireEvent.click(checkbox)

    // Click the button
    const button = screen.getByTestId('mock-button')
    fireEvent.click(button)

    expect(onClose).toHaveBeenCalledWith(true)
  })

  it('does not call onClose when consent is not checked and button is clicked', () => {
    const onClose = jest.fn()
    render(<WelcomeDialog open={true} onClose={onClose} />)

    // Button should be disabled (data-disabled=true) because consent is not checked
    const button = screen.getByTestId('mock-button')
    expect(button).toHaveAttribute('data-disabled', 'true')

    // Click the button - our mock allows this even when "disabled"
    // This will call handleClose() with consentChecked=false
    fireEvent.click(button)

    // onClose should NOT be called because consentChecked is false (line 20 false branch)
    expect(onClose).not.toHaveBeenCalled()
  })

  it('checkbox onChange handler updates checked state', () => {
    const onClose = jest.fn()
    render(<WelcomeDialog open={true} onClose={onClose} />)

    const checkbox = screen.getByRole('checkbox')
    expect(checkbox).not.toBeChecked()

    // Check the checkbox
    fireEvent.click(checkbox)
    expect(checkbox).toBeChecked()

    // Uncheck the checkbox
    fireEvent.click(checkbox)
    expect(checkbox).not.toBeChecked()
  })



  it('callback inside onChange is called (line 55)', () => {
    const onClose = jest.fn()
    render(<WelcomeDialog open={true} onClose={onClose} />)

    const checkbox = screen.getByRole('checkbox')

    // This calls the onChange callback with e.target.checked = true
    fireEvent.click(checkbox)
    expect(checkbox).toBeChecked()

    // This calls the onChange callback with e.target.checked = false
    fireEvent.click(checkbox)
    expect(checkbox).not.toBeChecked()
  })

  it('Dialog onClose prop is an empty function that does nothing (line 28)', () => {
    // The Dialog's onClose is set to an empty function () => {} on line 28
    // We need to actually call this function to get function coverage
    const userOnClose = jest.fn()
    render(<WelcomeDialog open={true} onClose={userOnClose} />)

    // The Dialog is rendered with onClose={() => {}}
    expect(screen.getByTestId('mock-dialog')).toBeInTheDocument()

    // Click the dialog-onclose-trigger button to invoke the empty function
    const trigger = screen.getByTestId('dialog-onclose-trigger')
    fireEvent.click(trigger)

    // The empty function was called (line 28) but does nothing
    // userOnClose should NOT be called because the WelcomeDialog's Dialog has onClose={() => {}}
    expect(userOnClose).not.toHaveBeenCalled()
  })

})
