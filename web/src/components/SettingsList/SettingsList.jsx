import React from 'react'

import { List } from '@mui/material'

import SettingsListItem from 'src/components/SettingsListItem'

export default function SettingsList({
  t,
  onOpenLanguage,
  onOpenTheme,
  onOpenContact,
}) {
  return (
    <List
      sx={{
        width: '100%',
        bgcolor: 'transparent',
        p: 0,
        '& .MuiListItem-root': { px: 0 },
      }}
    >
      <SettingsListItem
        label={t('settingsLanguage')}
        onClick={onOpenLanguage}
      />
      <SettingsListItem label={t('settingsTheme')} onClick={onOpenTheme} />
      <SettingsListItem label={t('settingsContact')} onClick={onOpenContact} />
    </List>
  )
}
