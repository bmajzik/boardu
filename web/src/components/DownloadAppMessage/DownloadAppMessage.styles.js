import React from 'react'

import { Box } from '@mui/material'
import { styled } from '@mui/material/styles'

// Wrapper to consume forceShow prop without passing it to DOM
const OverlayBase = ({ forceShow: _forceShow, ...props }) => <Box {...props} />

export const OverlayContainer = styled(OverlayBase)(({ theme, forceShow }) => ({
  display: forceShow ? 'flex' : 'none',
  position: 'fixed',
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  backgroundColor: 'rgba(255,255,255,0.08)',
  backdropFilter: 'blur(12px)',
  WebkitBackdropFilter: 'blur(12px)',
  zIndex: 9999,
  justifyContent: 'center',
  alignItems: 'center',
  padding: theme.spacing(3),
  pointerEvents: 'none',
  ...(!forceShow && {
    [theme.breakpoints.up('xl')]: {
      display: 'flex',
    },
    '@media (min-width: 1367px)': {
      display: 'flex',
    },
  }),
}))

export const ContentCard = styled(Box)(({ theme }) => ({
  maxWidth: '600px',
  width: '100%',
  textAlign: 'center',
  backgroundColor: theme.palette.card.primary,
  color: theme.palette.text.primary,
  borderRadius: theme.shape.borderRadius * 3,
  border: `2px solid ${theme.palette.border.primary}`,
  padding: theme.spacing(6),
  boxShadow: theme.shadows[24],
  pointerEvents: 'auto',
}))
