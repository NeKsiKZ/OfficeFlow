import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import {
  applyDocumentLocale,
  persistLocale,
  resolveInitialLocale,
  type AppLocale,
} from './locale'
import en from './locales/en'
import pl from './locales/pl'

const initialLocale = resolveInitialLocale()

void i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    pl: { translation: pl },
  },
  lng: initialLocale,
  fallbackLng: 'en',
  supportedLngs: ['en', 'pl'],
  interpolation: {
    escapeValue: false,
  },
})

applyDocumentLocale(initialLocale)

i18n.on('languageChanged', (lng) => {
  if (lng === 'pl' || lng === 'en') {
    const locale = lng as AppLocale
    persistLocale(locale)
    applyDocumentLocale(locale)
  }
})

export default i18n
