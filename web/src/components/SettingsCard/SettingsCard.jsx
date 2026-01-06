import React, { useState } from 'react'

import { Modal, Box } from '@mui/material'
import { useTranslation } from 'react-i18next'

import SettingsCardTitle from 'src/components/SettingsCardTitle'
import SettingsContact from 'src/components/SettingsContact'
import SettingsLanguageSelector from 'src/components/SettingsLanguageSelector'
import SettingsList from 'src/components/SettingsList'
import SettingsThemeSelector from 'src/components/SettingsThemeSelector'
import Button from 'src/ui/Button/Button'

import { BlurLayer, BottomSheet } from './SettingsCard.styles'

export default function SettingsCard({ open, onClose }) {
  const { t } = useTranslation()
  const [view, setView] = useState('root')
  const [isAnimating, setIsAnimating] = React.useState(false)

  React.useEffect(() => {
    if (open) {
      const timer = setTimeout(() => setIsAnimating(true), 10)
      return () => clearTimeout(timer)
    } else {
      setIsAnimating(false)
    }
  }, [open])

  const goRoot = () => setView('root')
  const openLanguage = () => setView('language')
  const openTheme = () => setView('theme')
  const openContact = () => setView('contact')

  const handleModalClose = (event, reason) => {
    if (reason === 'backdropClick') return

    setIsAnimating(false)

    setTimeout(() => {
      setView('root')
      onClose?.()
    }, 400)
  }

  const VIEW_META = {
    root: { title: t('settings'), back: false },
    language: { title: t('settingsLanguage'), back: true },
    theme: { title: t('settingsTheme'), back: true },
    contact: { title: t('settingsContact'), back: true },
  }

  let content = null
  switch (view) {
    case 'root':
      content = (
        <SettingsList
          t={t}
          onOpenLanguage={openLanguage}
          onOpenTheme={openTheme}
          onOpenContact={openContact}
        />
      )
      break
    case 'language':
      content = <SettingsLanguageSelector onClose={goRoot} />
      break
    case 'theme':
      content = <SettingsThemeSelector onClose={goRoot} />
      break
    case 'contact':
      content = <SettingsContact />
      break
    default:
      content = null
  }

  const viewConfig = VIEW_META[view]

  return (
    <Modal
      open={open}
      onClose={handleModalClose}
      BackdropProps={{ invisible: true }}
      aria-labelledby="settings-title"
    >
      <Box sx={{ position: 'fixed', inset: 0 }}>
        <BlurLayer sx={{ opacity: isAnimating ? 1 : 0 }} />
        <BottomSheet
          sx={{
            transform: isAnimating ? 'translateY(0)' : 'translateY(100%)',
          }}
        >
          <SettingsCardTitle
            title={viewConfig.title}
            showBack={viewConfig.back}
            goBack={goRoot}
          />
          <Box sx={{ width: '100%', overflow: 'auto', flex: '1 1 auto' }}>
            {content}
          </Box>
          <Box
            sx={{
              mt: 2,
              width: '100%',
              display: 'flex',
              justifyContent: 'center',
              flex: '0 0 auto',
            }}
          >
            <Button onClick={handleModalClose}>{t('close')}</Button>
          </Box>
        </BottomSheet>
      </Box>
    </Modal>
  )
}
