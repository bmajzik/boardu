import React from 'react'

import { Box, Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'

import { Metadata } from '@redwoodjs/web'

export default function PrivacyPolicyPage() {
  const { t } = useTranslation()

  return (
    <>
      <Metadata title="Privacy Policy" description="Privacy Policy" />
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          height: '100%',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <Typography variant="h1">{t('privacyPolicyTitle')}</Typography>

        <Box
          sx={{
            flex: 1,
            overflowY: 'auto',
            px: 3,
            py: 2,
          }}
        >
          <Typography
            variant="body1"
            sx={{
              whiteSpace: 'pre-line',
              lineHeight: 1.8,
            }}
          >
            {t('privacyPolicyContent')}
          </Typography>
        </Box>
      </Box>
    </>
  )
}
