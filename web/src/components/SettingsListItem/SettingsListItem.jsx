import React from 'react'

import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import { Box, Typography, ListItemButton, Divider } from '@mui/material'

export default function SettingsListItem({ label, onClick }) {
  return (
    <>
      <ListItemButton
        onClick={onClick}
        sx={{
          px: 0,
          minHeight: 56,
          '& .row': { display: 'flex', alignItems: 'center', width: '100%' },
          '&:hover': {
            backgroundColor: 'transparent',
          },
        }}
      >
        <Box className="row">
          <Typography
            variant="subtitle1"
            sx={{ fontWeight: 600, textAlign: 'left', flex: 1 }}
          >
            {label}
          </Typography>
          <ChevronRightIcon sx={{ color: 'text.primary' }} />
        </Box>
      </ListItemButton>
      <Divider sx={{ my: 1, borderColor: 'divider' }} />
    </>
  )
}
