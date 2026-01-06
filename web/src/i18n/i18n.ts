import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'

import * as storage from '../utils/storage'

import da from './locales/da/common.json'
import en from './locales/en/common.json'
import hu from './locales/hu/common.json'

const STORAGE_KEY = 'app_lng'
const USER_SELECTED_FLAG = 'app_lng_user_selected'
const SUPPORTED_LANGUAGES = ['hu', 'en', 'da']

const getInitialLanguage = async () => {
  const userSelected = (await storage.getItem(USER_SELECTED_FLAG)) === 'true'
  const storedLang = await storage.getItem(STORAGE_KEY)

  if (userSelected && storedLang && SUPPORTED_LANGUAGES.includes(storedLang)) {
    return storedLang
  }

  const browserLang = navigator.language?.toLowerCase().split('-')[0]
  if (browserLang && SUPPORTED_LANGUAGES.includes(browserLang)) {
    return browserLang
  }

  return 'en'
}

// Initialize with fallback language first
i18n.use(initReactI18next).init({
  resources: {
    hu: { common: hu },
    en: { common: en },
    da: { common: da },
  },
  lng: 'en',
  fallbackLng: 'en',
  supportedLngs: ['hu', 'en', 'da'],
  defaultNS: 'common',
  ns: ['common'],
  debug: false,
  interpolation: {
    escapeValue: false,
  },
})

// Load the user's preferred language asynchronously
getInitialLanguage().then((lang) => {
  i18n.changeLanguage(lang)
})

export default i18n
export {
  getInitialLanguage,
  STORAGE_KEY,
  USER_SELECTED_FLAG,
  SUPPORTED_LANGUAGES,
}
