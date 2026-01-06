import React from 'react'

import { Box } from '@mui/material'

export default function ButtonBar({ left, right, sx }) {
  const hasLeft = Boolean(left)

  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: hasLeft ? 'space-between' : 'flex-end',
        minHeight: 36,
        gap: 1,
        ...sx,
      }}
    >
      {hasLeft ? (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>{left}</Box>
      ) : null}

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>{right}</Box>
    </Box>
  )
}
