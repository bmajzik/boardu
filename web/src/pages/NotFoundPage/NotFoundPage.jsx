import React from 'react'

import { Box, Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'

import { navigate, routes } from '@redwoodjs/router'

import Dialog from 'src/components/Dialog/Dialog'
import Button from 'src/ui/Button/Button'

export default function NotFoundPage() {
  const { t } = useTranslation()

  return (
    <Dialog
      open={true}
      onClose={() => {}}
      closeOnBackdropClick={false}
      disableEscapeKeyDown={true}
      labelledBy="not-found-dialog-title"
      describedBy="not-found-dialog-desc"
    >
      <Box sx={{ textAlign: 'center' }}>
        <Typography id="not-found-dialog-title" variant="h1" sx={{ mb: 2 }}>
          404
        </Typography>
        <Typography variant="h3" sx={{ mb: 3 }}>
          {t('pageNotFound')}
        </Typography>

        <Typography id="not-found-dialog-desc" variant="body1" sx={{ mb: 4 }}>
          {t('pageNotFoundDescription')}
        </Typography>
        <Box sx={{ display: 'flex', justifyContent: 'center' }}>
          <Button onClick={() => navigate(routes.home())}>
            {t('backToHome')}
          </Button>
        </Box>
      </Box>
    </Dialog>
  )
}
