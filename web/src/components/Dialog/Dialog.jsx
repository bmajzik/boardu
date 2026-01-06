import React from 'react'

import { Modal, Box } from '@mui/material'

import { DialogContent } from './Dialog.styles'

export default function Dialog({
  open,
  onClose,
  labelledBy,
  describedBy,
  closeOnBackdropClick = true,
  disableEscapeKeyDown = false,
  children,
}) {
  const handleClose = (event, reason) => {
    if (!closeOnBackdropClick && reason === 'backdropClick') return
    if (disableEscapeKeyDown && reason === 'escapeKeyDown') return
    onClose?.(event, reason)
  }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      closeAfterTransition
      slotProps={{
        backdrop: {
          sx: {
            backgroundColor: 'rgba(255,255,255,0.08)',
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
          },
        },
      }}
    >
      <Box
        role="dialog"
        tabIndex={-1}
        sx={{
          position: 'fixed',
          inset: 0,
          display: 'grid',
          placeItems: 'center',
          p: 2,
        }}
      >
        <DialogContent>{children}</DialogContent>
      </Box>
    </Modal>
  )
}
