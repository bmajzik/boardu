import React from 'react'

import {
  Box,
  Typography,
  Checkbox,
  FormControlLabel,
  Link,
} from '@mui/material'
import { useTranslation } from 'react-i18next'

import Dialog from 'src/components/Dialog'
import Button from 'src/ui/Button/Button'

export default function WelcomeDialog({ open, onClose }) {
  const { t } = useTranslation()
  const [consentChecked, setConsentChecked] = React.useState(false)

  const handleClose = () => {
    if (consentChecked) {
      onClose(true)
    }
  }

  return (
    <Dialog
      open={open}
      onClose={() => {}}
      closeOnBackdropClick={false}
      disableEscapeKeyDown={true}
      labelledBy="welcome-dialog-title"
      describedBy="welcome-dialog-desc"
    >
      <Typography
        id="welcome-dialog-title"
        variant="h2"
        align="center"
        sx={{ mb: 3, fontWeight: 600 }}
      >
        {t('welcomeTitle')}
      </Typography>
      <Typography
        id="welcome-dialog-desc"
        variant="body1"
        align="center"
        sx={{ whiteSpace: 'pre-line' }}
      >
        {t('welcomeMessage')}
      </Typography>
      <Box sx={{ mt: 3 }}>
        <FormControlLabel
          control={
            <Checkbox
              checked={consentChecked}
              onChange={(e) => setConsentChecked(e.target.checked)}
              sx={{
                color: 'primary.main',
                '&.Mui-checked': {
                  color: 'primary.main',
                },
              }}
            />
          }
          label={
            <Typography variant="body1">
              {t('welcomeConsentBefore')}
              <Link
                href="/privacy-policy"
                target="_blank"
                rel="noopener noreferrer"
                sx={{
                  color: 'primary.main',
                  textDecoration: 'underline',
                  cursor: 'pointer',
                  '&:hover': {
                    textDecoration: 'underline',
                    opacity: 0.8,
                  },
                }}
              >
                {t('privacyPolicyLink')}
              </Link>
            </Typography>
          }
        />
      </Box>
      <Box
        sx={{
          mt: 3,
          display: 'flex',
          justifyContent: 'center',
        }}
      >
        <Button onClick={handleClose} disabled={!consentChecked}>
          {t('welcomeButton')}
        </Button>
      </Box>
    </Dialog>
  )
}
