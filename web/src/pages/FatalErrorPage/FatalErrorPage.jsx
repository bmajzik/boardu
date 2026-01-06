import React from 'react'

import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline'
import { Box, Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'

import { DevFatalErrorPage } from '@redwoodjs/web/dist/components/DevFatalErrorPage'

import Dialog from 'src/components/Dialog/Dialog'
import Button from 'src/ui/Button/Button'

function FatalErrorPageComponent() {
  const { t } = useTranslation()

  const handleReload = () => {
    if (window.location.reload) {
      window.location.reload()
    }
  }

  return (
    <Dialog
      open={true}
      onClose={() => {}}
      closeOnBackdropClick={false}
      disableEscapeKeyDown={true}
      labelledBy="fatal-error-dialog-title"
      describedBy="fatal-error-dialog-desc"
    >
      <Box sx={{ textAlign: 'center' }}>
        <ErrorOutlineIcon sx={{ fontSize: 80, mb: 2 }} />
        <Typography id="fatal-error-dialog-title" variant="h2" sx={{ mb: 3 }}>
          {t('somethingWentWrong')}
        </Typography>

        <Typography id="fatal-error-dialog-desc" variant="body1" sx={{ mb: 4 }}>
          {t('fatalErrorDescription')}
        </Typography>

        <Box sx={{ display: 'flex', justifyContent: 'center' }}>
          <Button onClick={handleReload}>{t('reloadPage')}</Button>
        </Box>
      </Box>
    </Dialog>
  )
}

export default DevFatalErrorPage || FatalErrorPageComponent
