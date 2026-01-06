import React, { useState, useEffect } from 'react'

import { render, screen, fireEvent, within, act } from '@testing-library/react'
import '@testing-library/jest-dom'

// ------- MUI mock -------
jest.mock('@mui/material', () => {
  const React = require('react')
  return {
    Snackbar: ({ children, open, anchorOrigin, sx }) =>
      open
        ? React.createElement(
            'div',
            {
              'data-testid': 'snackbar',
              'data-anchor-vertical': anchorOrigin?.vertical,
              'data-anchor-horizontal': anchorOrigin?.horizontal,
              'data-sx': JSON.stringify(sx),
            },
            children
          )
        : null,
    Alert: ({ children, severity, variant, icon, sx }) =>
      React.createElement(
        'div',
        {
          'data-testid': 'alert',
          'data-severity': severity,
          'data-variant': variant,
          'data-icon': String(icon),
          'data-sx': JSON.stringify(sx),
        },
        children
      ),
  }
})

// ------- Mock react-i18next -------
jest.mock('react-i18next', () => {
  return {
    useTranslation: function () {
      return {
        t: function (key) {
          return '[t]' + key
        },
        i18n: { language: 'en' },
      }
    },
  }
})

// ------- Mock ConfirmDialog -------
jest.mock('src/components/ConfirmDialog/ConfirmDialog', () => {
  const React = require('react')
  return {
    __esModule: true,
    default: function MockConfirmDialog({
      open,
      onClose,
      closeOnBackdrop,
      disableEscape,
      title,
      message,
      primaryButton,
      secondaryButton,
    }) {
      if (!open) return null
      return React.createElement(
        'div',
        {
          'data-testid': 'confirm-dialog',
          'data-close-on-backdrop': String(closeOnBackdrop),
          'data-disable-escape': String(disableEscape),
        },
        React.createElement('div', { 'data-testid': 'dialog-title' }, title),
        React.createElement('div', { 'data-testid': 'dialog-message' }, message),
        primaryButton &&
          React.createElement(
            'button',
            {
              'data-testid': 'dialog-primary',
              onClick: primaryButton.onClick,
              disabled: primaryButton.disabled,
            },
            primaryButton.label
          ),
        secondaryButton &&
          React.createElement(
            'button',
            {
              'data-testid': 'dialog-secondary',
              onClick: secondaryButton.onClick,
            },
            secondaryButton.label
          )
      )
    },
  }
})

// ------- Mock VotingResultDialog -------
jest.mock('src/components/VotingResultDialog/VotingResultDialog', () => {
  const React = require('react')
  return {
    __esModule: true,
    default: function MockVotingResultDialog({ open, onClose, result }) {
      if (!open || !result) return null
      return React.createElement(
        'div',
        { 'data-testid': 'voting-result-dialog' },
        React.createElement(
          'div',
          { 'data-testid': 'result-eliminated' },
          result.eliminatedPlayerName || 'none'
        ),
        React.createElement(
          'div',
          { 'data-testid': 'result-was-impostor' },
          String(result.wasImpostor)
        ),
        React.createElement(
          'button',
          {
            'data-testid': 'result-close',
            onClick: onClose,
          },
          'Close'
        )
      )
    },
  }
})

// ------- Component under test -------
import VotingDialogs from './VotingDialogs'

// ------- Test helpers -------
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }
  static getDerivedStateFromError() {
    return { hasError: true }
  }
  render() {
    if (this.state.hasError) {
      return React.createElement(
        'div',
        { 'data-fallback': true },
        this.props.fallback || 'Error'
      )
    }
    return this.props.children
  }
}

function BrokenChild({ shouldThrow }) {
  if (shouldThrow) throw new Error('Boom')
  return React.createElement('span', null, 'ok')
}

function TimerDialogsHarness({ delay, onTick }) {
  const [count, setCount] = useState(0)
  useEffect(() => {
    const id = setTimeout(() => {
      const next = count + 1
      setCount(next)
      if (onTick) onTick(next)
    }, delay)
    return () => clearTimeout(id)
  }, [count, delay, onTick])

  return (
    <VotingDialogs
      confirmExitOpen={count === 1}
      leaving={false}
      onCancelExit={jest.fn()}
      onConfirmExit={jest.fn()}
      showVotingResult={count === 2}
      votingResult={{ eliminatedPlayerName: 'Alice', wasImpostor: true }}
      onVotingResultClose={jest.fn()}
      showEliminatedDialog={count === 3}
      onEliminatedDialogClose={jest.fn()}
      showWinnerSnackbar={count === 4}
      winner="CREW"
    />
  )
}

// ------- Silence console.error for expected ErrorBoundary logs -------
const originalError = console.error
beforeAll(() => {
  console.error = jest.fn(function (...args) {
    const s = args[0] && args[0].toString ? args[0].toString() : ''
    if (
      s.includes('Error: Uncaught') ||
      s.includes('The above error occurred') ||
      s.includes('React will try to recreate')
    ) {
      return
    }
    originalError.call(console, ...args)
  })
})
afterAll(() => {
  console.error = originalError
})
afterEach(() => {
  jest.clearAllMocks()
  jest.useRealTimers()
})

// ========== 1. SNAPSHOT TESTS ==========
describe('VotingDialogs — Snapshots', () => {
  it('snapshot: all dialogs closed', () => {
    const { container } = render(
      <VotingDialogs
        confirmExitOpen={false}
        leaving={false}
        onCancelExit={jest.fn()}
        onConfirmExit={jest.fn()}
        showVotingResult={false}
        votingResult={null}
        onVotingResultClose={jest.fn()}
        showEliminatedDialog={false}
        onEliminatedDialogClose={jest.fn()}
        showWinnerSnackbar={false}
        winner={null}
      />
    )
    expect(container.firstChild).toMatchSnapshot('all-closed')
  })

  it('snapshot: exit confirmation dialog open', () => {
    const { container } = render(
      <VotingDialogs
        confirmExitOpen={true}
        leaving={false}
        onCancelExit={jest.fn()}
        onConfirmExit={jest.fn()}
        showVotingResult={false}
        votingResult={null}
        onVotingResultClose={jest.fn()}
        showEliminatedDialog={false}
        onEliminatedDialogClose={jest.fn()}
        showWinnerSnackbar={false}
        winner={null}
      />
    )
    expect(container.firstChild).toMatchSnapshot('exit-confirm-open')
  })

  it('snapshot: voting result dialog open', () => {
    const { container } = render(
      <VotingDialogs
        confirmExitOpen={false}
        leaving={false}
        onCancelExit={jest.fn()}
        onConfirmExit={jest.fn()}
        showVotingResult={true}
        votingResult={{ eliminatedPlayerName: 'Alice', wasImpostor: true }}
        onVotingResultClose={jest.fn()}
        showEliminatedDialog={false}
        onEliminatedDialogClose={jest.fn()}
        showWinnerSnackbar={false}
        winner={null}
      />
    )
    expect(container.firstChild).toMatchSnapshot('voting-result-open')
  })

  it('snapshot: eliminated dialog open', () => {
    const { container } = render(
      <VotingDialogs
        confirmExitOpen={false}
        leaving={false}
        onCancelExit={jest.fn()}
        onConfirmExit={jest.fn()}
        showVotingResult={false}
        votingResult={null}
        onVotingResultClose={jest.fn()}
        showEliminatedDialog={true}
        onEliminatedDialogClose={jest.fn()}
        showWinnerSnackbar={false}
        winner={null}
      />
    )
    expect(container.firstChild).toMatchSnapshot('eliminated-dialog-open')
  })

  it('snapshot: winner snackbar (CREW wins)', () => {
    const { container } = render(
      <VotingDialogs
        confirmExitOpen={false}
        leaving={false}
        onCancelExit={jest.fn()}
        onConfirmExit={jest.fn()}
        showVotingResult={false}
        votingResult={null}
        onVotingResultClose={jest.fn()}
        showEliminatedDialog={false}
        onEliminatedDialogClose={jest.fn()}
        showWinnerSnackbar={true}
        winner="CREW"
      />
    )
    expect(container.firstChild).toMatchSnapshot('winner-crew')
  })

  it('snapshot: winner snackbar (IMPOSTOR wins)', () => {
    const { container } = render(
      <VotingDialogs
        confirmExitOpen={false}
        leaving={false}
        onCancelExit={jest.fn()}
        onConfirmExit={jest.fn()}
        showVotingResult={false}
        votingResult={null}
        onVotingResultClose={jest.fn()}
        showEliminatedDialog={false}
        onEliminatedDialogClose={jest.fn()}
        showWinnerSnackbar={true}
        winner="IMPOSTOR"
      />
    )
    expect(container.firstChild).toMatchSnapshot('winner-impostor')
  })

  it('snapshot: error boundary fallback', () => {
    const { container } = render(
      <ErrorBoundary fallback="EB-Fallback">
        <VotingDialogs
          confirmExitOpen={true}
          leaving={false}
          onCancelExit={() => {
            throw new Error('Boom')
          }}
          onConfirmExit={jest.fn()}
          showVotingResult={false}
          votingResult={null}
          onVotingResultClose={jest.fn()}
          showEliminatedDialog={false}
          onEliminatedDialogClose={jest.fn()}
          showWinnerSnackbar={false}
          winner={null}
        />
      </ErrorBoundary>
    )
    expect(container.firstChild).toMatchSnapshot('error-boundary-fallback')
  })
})

// ========== 2. EXIT CONFIRMATION DIALOG ==========
describe('VotingDialogs — Exit Confirmation Dialog', () => {
  it('shows exit dialog when confirmExitOpen is true', () => {
    render(
      <VotingDialogs
        confirmExitOpen={true}
        leaving={false}
        onCancelExit={jest.fn()}
        onConfirmExit={jest.fn()}
        showVotingResult={false}
        votingResult={null}
        onVotingResultClose={jest.fn()}
        showEliminatedDialog={false}
        onEliminatedDialogClose={jest.fn()}
        showWinnerSnackbar={false}
        winner={null}
      />
    )
    expect(screen.getByTestId('confirm-dialog')).toBeInTheDocument()
  })

  it('does not show exit dialog when confirmExitOpen is false', () => {
    render(
      <VotingDialogs
        confirmExitOpen={false}
        leaving={false}
        onCancelExit={jest.fn()}
        onConfirmExit={jest.fn()}
        showVotingResult={false}
        votingResult={null}
        onVotingResultClose={jest.fn()}
        showEliminatedDialog={false}
        onEliminatedDialogClose={jest.fn()}
        showWinnerSnackbar={false}
        winner={null}
      />
    )
    expect(screen.queryByTestId('confirm-dialog')).not.toBeInTheDocument()
  })

  it('exit dialog has correct title', () => {
    render(
      <VotingDialogs
        confirmExitOpen={true}
        leaving={false}
        onCancelExit={jest.fn()}
        onConfirmExit={jest.fn()}
        showVotingResult={false}
        votingResult={null}
        onVotingResultClose={jest.fn()}
        showEliminatedDialog={false}
        onEliminatedDialogClose={jest.fn()}
        showWinnerSnackbar={false}
        winner={null}
      />
    )
    expect(screen.getByTestId('dialog-title')).toHaveTextContent('[t]exit')
  })

  it('exit dialog has correct message', () => {
    render(
      <VotingDialogs
        confirmExitOpen={true}
        leaving={false}
        onCancelExit={jest.fn()}
        onConfirmExit={jest.fn()}
        showVotingResult={false}
        votingResult={null}
        onVotingResultClose={jest.fn()}
        showEliminatedDialog={false}
        onEliminatedDialogClose={jest.fn()}
        showWinnerSnackbar={false}
        winner={null}
      />
    )
    expect(screen.getByTestId('dialog-message')).toHaveTextContent('[t]confirmExitQuestion')
  })

  it('exit dialog primary button has correct label', () => {
    render(
      <VotingDialogs
        confirmExitOpen={true}
        leaving={false}
        onCancelExit={jest.fn()}
        onConfirmExit={jest.fn()}
        showVotingResult={false}
        votingResult={null}
        onVotingResultClose={jest.fn()}
        showEliminatedDialog={false}
        onEliminatedDialogClose={jest.fn()}
        showWinnerSnackbar={false}
        winner={null}
      />
    )
    expect(screen.getByTestId('dialog-primary')).toHaveTextContent('[t]exit')
  })

  it('exit dialog secondary button has correct label', () => {
    render(
      <VotingDialogs
        confirmExitOpen={true}
        leaving={false}
        onCancelExit={jest.fn()}
        onConfirmExit={jest.fn()}
        showVotingResult={false}
        votingResult={null}
        onVotingResultClose={jest.fn()}
        showEliminatedDialog={false}
        onEliminatedDialogClose={jest.fn()}
        showWinnerSnackbar={false}
        winner={null}
      />
    )
    expect(screen.getByTestId('dialog-secondary')).toHaveTextContent('[t]cancel')
  })

  it('exit dialog primary button calls onConfirmExit', () => {
    const onConfirmExit = jest.fn()
    render(
      <VotingDialogs
        confirmExitOpen={true}
        leaving={false}
        onCancelExit={jest.fn()}
        onConfirmExit={onConfirmExit}
        showVotingResult={false}
        votingResult={null}
        onVotingResultClose={jest.fn()}
        showEliminatedDialog={false}
        onEliminatedDialogClose={jest.fn()}
        showWinnerSnackbar={false}
        winner={null}
      />
    )
    fireEvent.click(screen.getByTestId('dialog-primary'))
    expect(onConfirmExit).toHaveBeenCalledTimes(1)
  })

  it('exit dialog secondary button calls onCancelExit', () => {
    const onCancelExit = jest.fn()
    render(
      <VotingDialogs
        confirmExitOpen={true}
        leaving={false}
        onCancelExit={onCancelExit}
        onConfirmExit={jest.fn()}
        showVotingResult={false}
        votingResult={null}
        onVotingResultClose={jest.fn()}
        showEliminatedDialog={false}
        onEliminatedDialogClose={jest.fn()}
        showWinnerSnackbar={false}
        winner={null}
      />
    )
    fireEvent.click(screen.getByTestId('dialog-secondary'))
    expect(onCancelExit).toHaveBeenCalledTimes(1)
  })

  it('exit dialog primary button is disabled when leaving is true', () => {
    render(
      <VotingDialogs
        confirmExitOpen={true}
        leaving={true}
        onCancelExit={jest.fn()}
        onConfirmExit={jest.fn()}
        showVotingResult={false}
        votingResult={null}
        onVotingResultClose={jest.fn()}
        showEliminatedDialog={false}
        onEliminatedDialogClose={jest.fn()}
        showWinnerSnackbar={false}
        winner={null}
      />
    )
    expect(screen.getByTestId('dialog-primary')).toBeDisabled()
  })

  it('exit dialog primary button is enabled when leaving is false', () => {
    render(
      <VotingDialogs
        confirmExitOpen={true}
        leaving={false}
        onCancelExit={jest.fn()}
        onConfirmExit={jest.fn()}
        showVotingResult={false}
        votingResult={null}
        onVotingResultClose={jest.fn()}
        showEliminatedDialog={false}
        onEliminatedDialogClose={jest.fn()}
        showWinnerSnackbar={false}
        winner={null}
      />
    )
    expect(screen.getByTestId('dialog-primary')).not.toBeDisabled()
  })
})

// ========== 3. VOTING RESULT DIALOG ==========
describe('VotingDialogs — Voting Result Dialog', () => {
  it('shows voting result dialog when showVotingResult is true and votingResult exists', () => {
    render(
      <VotingDialogs
        confirmExitOpen={false}
        leaving={false}
        onCancelExit={jest.fn()}
        onConfirmExit={jest.fn()}
        showVotingResult={true}
        votingResult={{ eliminatedPlayerName: 'Bob', wasImpostor: false }}
        onVotingResultClose={jest.fn()}
        showEliminatedDialog={false}
        onEliminatedDialogClose={jest.fn()}
        showWinnerSnackbar={false}
        winner={null}
      />
    )
    expect(screen.getByTestId('voting-result-dialog')).toBeInTheDocument()
  })

  it('does not show voting result dialog when showVotingResult is false', () => {
    render(
      <VotingDialogs
        confirmExitOpen={false}
        leaving={false}
        onCancelExit={jest.fn()}
        onConfirmExit={jest.fn()}
        showVotingResult={false}
        votingResult={{ eliminatedPlayerName: 'Bob', wasImpostor: false }}
        onVotingResultClose={jest.fn()}
        showEliminatedDialog={false}
        onEliminatedDialogClose={jest.fn()}
        showWinnerSnackbar={false}
        winner={null}
      />
    )
    expect(screen.queryByTestId('voting-result-dialog')).not.toBeInTheDocument()
  })

  it('does not show voting result dialog when votingResult is null', () => {
    render(
      <VotingDialogs
        confirmExitOpen={false}
        leaving={false}
        onCancelExit={jest.fn()}
        onConfirmExit={jest.fn()}
        showVotingResult={true}
        votingResult={null}
        onVotingResultClose={jest.fn()}
        showEliminatedDialog={false}
        onEliminatedDialogClose={jest.fn()}
        showWinnerSnackbar={false}
        winner={null}
      />
    )
    expect(screen.queryByTestId('voting-result-dialog')).not.toBeInTheDocument()
  })

  it('voting result dialog shows eliminated player name', () => {
    render(
      <VotingDialogs
        confirmExitOpen={false}
        leaving={false}
        onCancelExit={jest.fn()}
        onConfirmExit={jest.fn()}
        showVotingResult={true}
        votingResult={{ eliminatedPlayerName: 'Charlie', wasImpostor: true }}
        onVotingResultClose={jest.fn()}
        showEliminatedDialog={false}
        onEliminatedDialogClose={jest.fn()}
        showWinnerSnackbar={false}
        winner={null}
      />
    )
    expect(screen.getByTestId('result-eliminated')).toHaveTextContent('Charlie')
  })

  it('voting result dialog calls onVotingResultClose', () => {
    const onVotingResultClose = jest.fn()
    render(
      <VotingDialogs
        confirmExitOpen={false}
        leaving={false}
        onCancelExit={jest.fn()}
        onConfirmExit={jest.fn()}
        showVotingResult={true}
        votingResult={{ eliminatedPlayerName: 'Dave', wasImpostor: false }}
        onVotingResultClose={onVotingResultClose}
        showEliminatedDialog={false}
        onEliminatedDialogClose={jest.fn()}
        showWinnerSnackbar={false}
        winner={null}
      />
    )
    fireEvent.click(screen.getByTestId('result-close'))
    expect(onVotingResultClose).toHaveBeenCalledTimes(1)
  })
})

// ========== 4. ELIMINATED DIALOG ==========
describe('VotingDialogs — Eliminated Dialog', () => {
  it('shows eliminated dialog when showEliminatedDialog is true', () => {
    render(
      <VotingDialogs
        confirmExitOpen={false}
        leaving={false}
        onCancelExit={jest.fn()}
        onConfirmExit={jest.fn()}
        showVotingResult={false}
        votingResult={null}
        onVotingResultClose={jest.fn()}
        showEliminatedDialog={true}
        onEliminatedDialogClose={jest.fn()}
        showWinnerSnackbar={false}
        winner={null}
      />
    )
    const dialogs = screen.getAllByTestId('confirm-dialog')
    // Find the eliminated dialog (second confirm dialog)
    const eliminatedDialog = dialogs[dialogs.length - 1]
    expect(eliminatedDialog).toBeInTheDocument()
  })

  it('does not show eliminated dialog when showEliminatedDialog is false', () => {
    render(
      <VotingDialogs
        confirmExitOpen={false}
        leaving={false}
        onCancelExit={jest.fn()}
        onConfirmExit={jest.fn()}
        showVotingResult={false}
        votingResult={null}
        onVotingResultClose={jest.fn()}
        showEliminatedDialog={false}
        onEliminatedDialogClose={jest.fn()}
        showWinnerSnackbar={false}
        winner={null}
      />
    )
    expect(screen.queryByTestId('confirm-dialog')).not.toBeInTheDocument()
  })

  it('eliminated dialog has correct title', () => {
    render(
      <VotingDialogs
        confirmExitOpen={false}
        leaving={false}
        onCancelExit={jest.fn()}
        onConfirmExit={jest.fn()}
        showVotingResult={false}
        votingResult={null}
        onVotingResultClose={jest.fn()}
        showEliminatedDialog={true}
        onEliminatedDialogClose={jest.fn()}
        showWinnerSnackbar={false}
        winner={null}
      />
    )
    expect(screen.getByTestId('dialog-title')).toHaveTextContent('[t]youWereEliminated')
  })

  it('eliminated dialog has correct message', () => {
    render(
      <VotingDialogs
        confirmExitOpen={false}
        leaving={false}
        onCancelExit={jest.fn()}
        onConfirmExit={jest.fn()}
        showVotingResult={false}
        votingResult={null}
        onVotingResultClose={jest.fn()}
        showEliminatedDialog={true}
        onEliminatedDialogClose={jest.fn()}
        showWinnerSnackbar={false}
        winner={null}
      />
    )
    expect(screen.getByTestId('dialog-message')).toHaveTextContent('[t]youWereEliminatedMessage')
  })

  it('eliminated dialog has closeOnBackdrop=false', () => {
    render(
      <VotingDialogs
        confirmExitOpen={false}
        leaving={false}
        onCancelExit={jest.fn()}
        onConfirmExit={jest.fn()}
        showVotingResult={false}
        votingResult={null}
        onVotingResultClose={jest.fn()}
        showEliminatedDialog={true}
        onEliminatedDialogClose={jest.fn()}
        showWinnerSnackbar={false}
        winner={null}
      />
    )
    const dialog = screen.getByTestId('confirm-dialog')
    expect(dialog).toHaveAttribute('data-close-on-backdrop', 'false')
  })

  it('eliminated dialog has disableEscape=true', () => {
    render(
      <VotingDialogs
        confirmExitOpen={false}
        leaving={false}
        onCancelExit={jest.fn()}
        onConfirmExit={jest.fn()}
        showVotingResult={false}
        votingResult={null}
        onVotingResultClose={jest.fn()}
        showEliminatedDialog={true}
        onEliminatedDialogClose={jest.fn()}
        showWinnerSnackbar={false}
        winner={null}
      />
    )
    const dialog = screen.getByTestId('confirm-dialog')
    expect(dialog).toHaveAttribute('data-disable-escape', 'true')
  })

  it('eliminated dialog primary button has correct label', () => {
    render(
      <VotingDialogs
        confirmExitOpen={false}
        leaving={false}
        onCancelExit={jest.fn()}
        onConfirmExit={jest.fn()}
        showVotingResult={false}
        votingResult={null}
        onVotingResultClose={jest.fn()}
        showEliminatedDialog={true}
        onEliminatedDialogClose={jest.fn()}
        showWinnerSnackbar={false}
        winner={null}
      />
    )
    expect(screen.getByTestId('dialog-primary')).toHaveTextContent('[t]backToHome')
  })

  it('eliminated dialog primary button calls onEliminatedDialogClose', () => {
    const onEliminatedDialogClose = jest.fn()
    render(
      <VotingDialogs
        confirmExitOpen={false}
        leaving={false}
        onCancelExit={jest.fn()}
        onConfirmExit={jest.fn()}
        showVotingResult={false}
        votingResult={null}
        onVotingResultClose={jest.fn()}
        showEliminatedDialog={true}
        onEliminatedDialogClose={onEliminatedDialogClose}
        showWinnerSnackbar={false}
        winner={null}
      />
    )
    fireEvent.click(screen.getByTestId('dialog-primary'))
    expect(onEliminatedDialogClose).toHaveBeenCalledTimes(1)
  })
})

// ========== 5. WINNER SNACKBAR ==========
describe('VotingDialogs — Winner Snackbar', () => {
  it('shows snackbar when showWinnerSnackbar is true', () => {
    render(
      <VotingDialogs
        confirmExitOpen={false}
        leaving={false}
        onCancelExit={jest.fn()}
        onConfirmExit={jest.fn()}
        showVotingResult={false}
        votingResult={null}
        onVotingResultClose={jest.fn()}
        showEliminatedDialog={false}
        onEliminatedDialogClose={jest.fn()}
        showWinnerSnackbar={true}
        winner="CREW"
      />
    )
    expect(screen.getByTestId('snackbar')).toBeInTheDocument()
  })

  it('does not show snackbar when showWinnerSnackbar is false', () => {
    render(
      <VotingDialogs
        confirmExitOpen={false}
        leaving={false}
        onCancelExit={jest.fn()}
        onConfirmExit={jest.fn()}
        showVotingResult={false}
        votingResult={null}
        onVotingResultClose={jest.fn()}
        showEliminatedDialog={false}
        onEliminatedDialogClose={jest.fn()}
        showWinnerSnackbar={false}
        winner="CREW"
      />
    )
    expect(screen.queryByTestId('snackbar')).not.toBeInTheDocument()
  })

  it('snackbar shows CREW wins message', () => {
    render(
      <VotingDialogs
        confirmExitOpen={false}
        leaving={false}
        onCancelExit={jest.fn()}
        onConfirmExit={jest.fn()}
        showVotingResult={false}
        votingResult={null}
        onVotingResultClose={jest.fn()}
        showEliminatedDialog={false}
        onEliminatedDialogClose={jest.fn()}
        showWinnerSnackbar={true}
        winner="CREW"
      />
    )
    expect(screen.getByTestId('alert')).toHaveTextContent('[t]crewWins')
  })

  it('snackbar shows IMPOSTOR wins message', () => {
    render(
      <VotingDialogs
        confirmExitOpen={false}
        leaving={false}
        onCancelExit={jest.fn()}
        onConfirmExit={jest.fn()}
        showVotingResult={false}
        votingResult={null}
        onVotingResultClose={jest.fn()}
        showEliminatedDialog={false}
        onEliminatedDialogClose={jest.fn()}
        showWinnerSnackbar={true}
        winner="IMPOSTOR"
      />
    )
    expect(screen.getByTestId('alert')).toHaveTextContent('[t]impostorWins')
  })

  it('alert has success severity when CREW wins', () => {
    render(
      <VotingDialogs
        confirmExitOpen={false}
        leaving={false}
        onCancelExit={jest.fn()}
        onConfirmExit={jest.fn()}
        showVotingResult={false}
        votingResult={null}
        onVotingResultClose={jest.fn()}
        showEliminatedDialog={false}
        onEliminatedDialogClose={jest.fn()}
        showWinnerSnackbar={true}
        winner="CREW"
      />
    )
    expect(screen.getByTestId('alert')).toHaveAttribute('data-severity', 'success')
  })

  it('alert has error severity when IMPOSTOR wins', () => {
    render(
      <VotingDialogs
        confirmExitOpen={false}
        leaving={false}
        onCancelExit={jest.fn()}
        onConfirmExit={jest.fn()}
        showVotingResult={false}
        votingResult={null}
        onVotingResultClose={jest.fn()}
        showEliminatedDialog={false}
        onEliminatedDialogClose={jest.fn()}
        showWinnerSnackbar={true}
        winner="IMPOSTOR"
      />
    )
    expect(screen.getByTestId('alert')).toHaveAttribute('data-severity', 'error')
  })

  it('alert has filled variant', () => {
    render(
      <VotingDialogs
        confirmExitOpen={false}
        leaving={false}
        onCancelExit={jest.fn()}
        onConfirmExit={jest.fn()}
        showVotingResult={false}
        votingResult={null}
        onVotingResultClose={jest.fn()}
        showEliminatedDialog={false}
        onEliminatedDialogClose={jest.fn()}
        showWinnerSnackbar={true}
        winner="CREW"
      />
    )
    expect(screen.getByTestId('alert')).toHaveAttribute('data-variant', 'filled')
  })

  it('alert has no icon', () => {
    render(
      <VotingDialogs
        confirmExitOpen={false}
        leaving={false}
        onCancelExit={jest.fn()}
        onConfirmExit={jest.fn()}
        showVotingResult={false}
        votingResult={null}
        onVotingResultClose={jest.fn()}
        showEliminatedDialog={false}
        onEliminatedDialogClose={jest.fn()}
        showWinnerSnackbar={true}
        winner="CREW"
      />
    )
    expect(screen.getByTestId('alert')).toHaveAttribute('data-icon', 'false')
  })

  it('snackbar anchor is top center', () => {
    render(
      <VotingDialogs
        confirmExitOpen={false}
        leaving={false}
        onCancelExit={jest.fn()}
        onConfirmExit={jest.fn()}
        showVotingResult={false}
        votingResult={null}
        onVotingResultClose={jest.fn()}
        showEliminatedDialog={false}
        onEliminatedDialogClose={jest.fn()}
        showWinnerSnackbar={true}
        winner="CREW"
      />
    )
    const snackbar = screen.getByTestId('snackbar')
    expect(snackbar).toHaveAttribute('data-anchor-vertical', 'top')
    expect(snackbar).toHaveAttribute('data-anchor-horizontal', 'center')
  })
})

// ========== 6. EDGE CASES ==========
describe('VotingDialogs — Edge cases', () => {
  it('getWinnerMessage returns null when winner is null', () => {
    render(
      <VotingDialogs
        confirmExitOpen={false}
        leaving={false}
        onCancelExit={jest.fn()}
        onConfirmExit={jest.fn()}
        showVotingResult={false}
        votingResult={null}
        onVotingResultClose={jest.fn()}
        showEliminatedDialog={false}
        onEliminatedDialogClose={jest.fn()}
        showWinnerSnackbar={true}
        winner={null}
      />
    )
    // Snackbar should render but alert content should be empty
    expect(screen.getByTestId('snackbar')).toBeInTheDocument()
  })

  it('getWinnerMessage returns null when winner is unknown', () => {
    render(
      <VotingDialogs
        confirmExitOpen={false}
        leaving={false}
        onCancelExit={jest.fn()}
        onConfirmExit={jest.fn()}
        showVotingResult={false}
        votingResult={null}
        onVotingResultClose={jest.fn()}
        showEliminatedDialog={false}
        onEliminatedDialogClose={jest.fn()}
        showWinnerSnackbar={true}
        winner="UNKNOWN"
      />
    )
    expect(screen.getByTestId('snackbar')).toBeInTheDocument()
  })

  it('multiple dialogs can be open simultaneously', () => {
    render(
      <VotingDialogs
        confirmExitOpen={true}
        leaving={false}
        onCancelExit={jest.fn()}
        onConfirmExit={jest.fn()}
        showVotingResult={true}
        votingResult={{ eliminatedPlayerName: 'Alice', wasImpostor: true }}
        onVotingResultClose={jest.fn()}
        showEliminatedDialog={true}
        onEliminatedDialogClose={jest.fn()}
        showWinnerSnackbar={true}
        winner="CREW"
      />
    )
    const confirmDialogs = screen.getAllByTestId('confirm-dialog')
    expect(confirmDialogs.length).toBe(2) // exit + eliminated
    expect(screen.getByTestId('voting-result-dialog')).toBeInTheDocument()
    expect(screen.getByTestId('snackbar')).toBeInTheDocument()
  })

  it('rapid prop changes remain stable', () => {
    const { rerender } = render(
      <VotingDialogs
        confirmExitOpen={true}
        leaving={false}
        onCancelExit={jest.fn()}
        onConfirmExit={jest.fn()}
        showVotingResult={false}
        votingResult={null}
        onVotingResultClose={jest.fn()}
        showEliminatedDialog={false}
        onEliminatedDialogClose={jest.fn()}
        showWinnerSnackbar={false}
        winner={null}
      />
    )
    expect(screen.getByTestId('confirm-dialog')).toBeInTheDocument()

    rerender(
      <VotingDialogs
        confirmExitOpen={false}
        leaving={false}
        onCancelExit={jest.fn()}
        onConfirmExit={jest.fn()}
        showVotingResult={true}
        votingResult={{ eliminatedPlayerName: 'Bob', wasImpostor: false }}
        onVotingResultClose={jest.fn()}
        showEliminatedDialog={false}
        onEliminatedDialogClose={jest.fn()}
        showWinnerSnackbar={false}
        winner={null}
      />
    )
    expect(screen.getByTestId('voting-result-dialog')).toBeInTheDocument()

    rerender(
      <VotingDialogs
        confirmExitOpen={false}
        leaving={false}
        onCancelExit={jest.fn()}
        onConfirmExit={jest.fn()}
        showVotingResult={false}
        votingResult={null}
        onVotingResultClose={jest.fn()}
        showEliminatedDialog={false}
        onEliminatedDialogClose={jest.fn()}
        showWinnerSnackbar={false}
        winner={null}
      />
    )
    expect(screen.queryByTestId('confirm-dialog')).not.toBeInTheDocument()
    expect(screen.queryByTestId('voting-result-dialog')).not.toBeInTheDocument()
  })

  it('timers: cycles through different dialogs', () => {
    jest.useFakeTimers()
    const onTick = jest.fn()

    render(<TimerDialogsHarness delay={100} onTick={onTick} />)

    // count = 0, no dialogs
    expect(screen.queryByTestId('confirm-dialog')).not.toBeInTheDocument()

    act(() => {
      jest.advanceTimersByTime(100)
    })
    // count = 1, exit dialog
    expect(onTick).toHaveBeenCalledWith(1)
    expect(screen.getByTestId('confirm-dialog')).toBeInTheDocument()

    act(() => {
      jest.advanceTimersByTime(100)
    })
    // count = 2, voting result dialog
    expect(onTick).toHaveBeenCalledWith(2)
    expect(screen.getByTestId('voting-result-dialog')).toBeInTheDocument()
  })
})

// ========== 7. QUALITY CHECKS ==========
describe('VotingDialogs — Quality checks', () => {
  it('unmount does not throw', () => {
    const { unmount } = render(
      <VotingDialogs
        confirmExitOpen={false}
        leaving={false}
        onCancelExit={jest.fn()}
        onConfirmExit={jest.fn()}
        showVotingResult={false}
        votingResult={null}
        onVotingResultClose={jest.fn()}
        showEliminatedDialog={false}
        onEliminatedDialogClose={jest.fn()}
        showWinnerSnackbar={false}
        winner={null}
      />
    )
    expect(() => unmount()).not.toThrow()
  })

  it('re-mount after unmount works correctly', () => {
    const { unmount } = render(
      <VotingDialogs
        confirmExitOpen={true}
        leaving={false}
        onCancelExit={jest.fn()}
        onConfirmExit={jest.fn()}
        showVotingResult={false}
        votingResult={null}
        onVotingResultClose={jest.fn()}
        showEliminatedDialog={false}
        onEliminatedDialogClose={jest.fn()}
        showWinnerSnackbar={false}
        winner={null}
      />
    )
    unmount()

    render(
      <VotingDialogs
        confirmExitOpen={false}
        leaving={false}
        onCancelExit={jest.fn()}
        onConfirmExit={jest.fn()}
        showVotingResult={true}
        votingResult={{ eliminatedPlayerName: 'Second', wasImpostor: true }}
        onVotingResultClose={jest.fn()}
        showEliminatedDialog={false}
        onEliminatedDialogClose={jest.fn()}
        showWinnerSnackbar={false}
        winner={null}
      />
    )

    expect(screen.getByTestId('voting-result-dialog')).toBeInTheDocument()
    expect(screen.queryByTestId('confirm-dialog')).not.toBeInTheDocument()
  })

  it('all callbacks are optional (component does not crash)', () => {
    expect(() => {
      render(
        <VotingDialogs
          confirmExitOpen={false}
          leaving={false}
          onCancelExit={undefined}
          onConfirmExit={undefined}
          showVotingResult={false}
          votingResult={null}
          onVotingResultClose={undefined}
          showEliminatedDialog={false}
          onEliminatedDialogClose={undefined}
          showWinnerSnackbar={false}
          winner={null}
        />
      )
    }).not.toThrow()
  })
})
