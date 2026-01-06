import React from 'react'

import AppleIcon from '@mui/icons-material/Apple'
import ShopIcon from '@mui/icons-material/Shop'
import { Box, Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'

import Button from 'src/ui/Button/Button'

import { OverlayContainer, ContentCard } from './DownloadAppMessage.styles'

export default function DownloadAppMessage({ forceShow = false }) {
  const { t } = useTranslation()

  return (
    <OverlayContainer forceShow={forceShow} data-testid="download-app-message">
      <ContentCard>
        <Typography variant="h2" align="center" sx={{ mb: 3 }}>
          {t('downloadAppTitle')}
        </Typography>
        <Typography variant="h5" align="center" sx={{ mb: 4 }}>
          {t('downloadAppMessage')}
        </Typography>

        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            gap: 2,
            alignItems: 'center',
            mt: 4,
          }}
        >
          <Button
            component="a"
            href="https://apps.apple.com"
            target="_blank"
            rel="noopener noreferrer"
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 2,
              width: '100%',
              maxWidth: '320px',
            }}
          >
            <AppleIcon sx={{ fontSize: 24 }} />
            <span>{t('downloadFromAppStore')}</span>
          </Button>

          <Button
            component="a"
            href="https://play.google.com"
            target="_blank"
            rel="noopener noreferrer"
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 2,
              width: '100%',
              maxWidth: '320px',
            }}
          >
            <ShopIcon sx={{ fontSize: 24 }} />
            <span>{t('downloadFromPlayStore')}</span>
          </Button>
        </Box>
      </ContentCard>
    </OverlayContainer>
  )
}
