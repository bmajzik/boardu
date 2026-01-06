import React from 'react'

import ArrowBackIosNewIcon from '@mui/icons-material/ArrowBackIosNew'
import { Box, Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'

import Button from 'src/ui/Button/Button'

export default function SettingsCardTitle({ title, showBack, goBack }) {
  const { t } = useTranslation()

  return (
    <Box
      sx={{
        width: '100%',
        display: 'grid',
        gridTemplateColumns: '40px 1fr 40px',
        alignItems: 'center',
        mb: 1,
      }}
    >
      <Box>
        {showBack ? (
          <Button
            type="icon"
            aria-label={t('back')}
            onClick={goBack}
            icon={<ArrowBackIosNewIcon />}
          />
        ) : null}
      </Box>
      <Typography
        id="settings-title"
        variant="h2"
        sx={{ fontWeight: 700, textAlign: 'center' }}
      >
        {title}
      </Typography>
      <Box />
    </Box>
  )
}
