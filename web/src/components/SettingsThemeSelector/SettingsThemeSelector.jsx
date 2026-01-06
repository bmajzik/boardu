import React from 'react'

import DarkModeIcon from '@mui/icons-material/DarkMode'
import LightModeIcon from '@mui/icons-material/LightMode'
import { ListItem, ListItemText, Typography, Box, Switch } from '@mui/material'
import { useTranslation } from 'react-i18next'

import { useThemeMode } from 'src/theme/themeMode/themeMode'
import * as storage from 'src/utils/storage'

export default function SettingsThemeSelector() {
  const { t } = useTranslation()
  const { mode, setMode } = useThemeMode()
  const checked = mode === 'dark'

  const handleToggle = async (e) => {
    const newMode = e.target.checked ? 'dark' : 'light'
    setMode(newMode)
    await storage.setItem('themeMode', newMode)
    await storage.setItem('themeMode_user_selected', 'true')
  }

  return (
    <ListItem disableGutters sx={{ alignItems: 'center', minHeight: 56 }}>
      <ListItemText
        primary={<Typography variant="h7">{t('settingsTheme')}</Typography>}
      />
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, ml: 1 }}>
        <LightModeIcon
          sx={{
            fontSize: 22,
            color: checked ? 'text.disabled' : 'lightThemeIcon',
            transition: 'color 150ms ease',
          }}
          aria-hidden
        />
        <Switch
          checked={checked}
          onChange={handleToggle}
          inputProps={{ 'aria-label': t('settingsTheme') }}
        />
        <DarkModeIcon
          sx={{
            fontSize: 22,
            color: checked ? 'primary.contrastText' : 'text.disabled',
            transition: 'color 150ms ease',
          }}
          aria-hidden
        />
      </Box>
    </ListItem>
  )
}
