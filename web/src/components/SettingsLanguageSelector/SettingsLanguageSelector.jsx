import React from 'react'

import {
  ListItem,
  ListItemText,
  Typography,
  Box,
  Select,
  MenuItem,
} from '@mui/material'
import { useTranslation } from 'react-i18next'

import * as storage from 'src/utils/storage'

export default function SettingsLanguageSelector() {
  const { i18n, t } = useTranslation()

  const SUPPORTED = (i18n.options.supportedLngs || []).filter(
    (l) => l && l !== 'cimode'
  )
  const currLang =
    i18n.resolvedLanguage?.split('-')[0] || i18n.language?.split('-')[0] || 'hu'

  const handleLangChange = async (e) => {
    const newLang = e.target.value
    i18n.changeLanguage(newLang)
    await storage.setItem('app_lng', newLang)
    await storage.setItem('app_lng_user_selected', 'true')
  }

  const langLabel = (code) =>
    t(`languages.${code}`, { defaultValue: code.toUpperCase() })

  return (
    <ListItem disableGutters sx={{ alignItems: 'center' }}>
      <ListItemText
        primary={<Typography variant="h7">{t('settingsLanguage')}</Typography>}
      />
      <Box>
        <Select
          size="small"
          value={currLang}
          onChange={handleLangChange}
          sx={{
            width: '150px',
            bgcolor: 'background.default',
            '& .MuiSelect-select': { py: 0.75 },
          }}
        >
          {SUPPORTED.map((lng) => (
            <MenuItem key={lng} value={lng}>
              {langLabel(lng)}
            </MenuItem>
          ))}
        </Select>
      </Box>
    </ListItem>
  )
}
