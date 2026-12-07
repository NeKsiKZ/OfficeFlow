import { useTranslation } from 'react-i18next'
import {
  LOCALE_LABELS,
  toggleLocale,
  type AppLocale,
} from './locale'

export function LanguageToggle({ className = '' }: { className?: string }) {
  const { i18n, t } = useTranslation()
  const current: AppLocale = i18n.language.startsWith('pl') ? 'pl' : 'en'
  const next = toggleLocale(current)

  function handleToggle() {
    void i18n.changeLanguage(next)
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      className={['of-btn-ghost shrink-0 px-3 font-mono uppercase tracking-[0.12em]', className]
        .filter(Boolean)
        .join(' ')}
      aria-label={t('chrome.languageSwitchTo', { locale: LOCALE_LABELS[next] })}
      title={`${t('chrome.language')}: ${LOCALE_LABELS[current]}`}
    >
      <span className="inline-grid place-items-center">
        <span className="invisible col-start-1 row-start-1" aria-hidden>
          {LOCALE_LABELS.en}
        </span>
        <span className="col-start-1 row-start-1">{LOCALE_LABELS[current]}</span>
      </span>
    </button>
  )
}
