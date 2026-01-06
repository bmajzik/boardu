import React from 'react'

import EmailIcon from '@mui/icons-material/Email'
import { Box, Typography, Link } from '@mui/material'
import { useTranslation } from 'react-i18next'

export default function SettingsContact() {
  const { t } = useTranslation()
  const email = 'majzikbence@icloud.com'

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 2,
        py: 2,
      }}
    >
      <EmailIcon
        sx={{
          fontSize: 48,
          color: 'primary.main',
        }}
      />
      <Typography variant="body1" sx={{ textAlign: 'center' }}>
        {t('contactDescription')}
      </Typography>
      <Link
        href={`mailto:${email}`}
        sx={{
          color: 'primary.main',
          textDecoration: 'none',
          fontSize: 18,
          fontWeight: 500,
          '&:hover': {
            textDecoration: 'underline',
          },
        }}
      >
        {email}
      </Link>
    </Box>
  )
}
