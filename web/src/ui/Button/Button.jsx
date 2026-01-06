import React from 'react'

import MuiButton from '@mui/material/Button'
import MuiIconButton from '@mui/material/IconButton'

import { Link } from '@redwoodjs/router'

export default function Button({
  type,
  to,
  icon,
  sx,
  color,
  variant,
  children,
  ...rest
}) {
  if (type === 'icon') {
    return (
      <MuiIconButton
        color={color || 'primary'}
        sx={{
          width: 36,
          height: 36,
          minWidth: 36,
          minHeight: 36,
          boxShadow: 7,
          ...sx,
        }}
        {...rest}
      >
        {icon}
      </MuiIconButton>
    )
  }

  const shouldHaveShadow = !variant || variant === 'contained'

  return (
    <MuiButton
      component={to ? Link : undefined}
      to={to}
      color={color || 'primary'}
      variant={variant}
      sx={{
        height: 36,
        minHeight: 36,
        px: 2,
        ...(shouldHaveShadow && { boxShadow: 7 }),
        ...sx,
      }}
      {...rest}
    >
      {children}
    </MuiButton>
  )
}
