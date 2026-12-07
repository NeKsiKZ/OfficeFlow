import { useTranslation } from 'react-i18next'
import { useTheme } from './ThemeProvider'
import type { ThemePreference } from './theme'

function preferenceLabel(
  preference: ThemePreference,
  t: (key: string) => string,
): string {
  switch (preference) {
    case 'light':
      return t('chrome.themeLight')
    case 'dark':
      return t('chrome.themeDark')
    case 'system':
      return t('chrome.themeSystem')
  }
}

export function ThemeToggle({ className = '' }: { className?: string }) {
  const { t } = useTranslation()
  const { preference, cyclePreference } = useTheme()
  const label = preferenceLabel(preference, t)

  return (
    <button
      type="button"
      onClick={cyclePreference}
      className={['of-btn-ghost shrink-0 px-3', className].filter(Boolean).join(' ')}
      aria-label={t('chrome.themeAria', { preference: label })}
      title={t('chrome.themeTitle', { preference: label })}
    >
      <ThemeIcon preference={preference} />
      <span className="hidden sm:inline">{label}</span>
    </button>
  )
}

function ThemeIcon({ preference }: { preference: ThemePreference }) {
  if (preference === 'dark') {
    return (
      <svg
        viewBox="0 0 20 20"
        className="h-4 w-4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        aria-hidden
      >
        <path d="M14.5 12.5A6.5 6.5 0 017.5 5.5 6.5 6.5 0 1014.5 12.5z" />
      </svg>
    )
  }

  if (preference === 'system') {
    return (
      <svg
        viewBox="0 0 20 20"
        className="h-4 w-4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        aria-hidden
      >
        <rect x="3" y="4" width="14" height="10" />
        <path d="M7 16h6" />
      </svg>
    )
  }

  return (
    <svg
      viewBox="0 0 20 20"
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden
    >
      <circle cx="10" cy="10" r="3" />
      <path d="M10 3v1.5M10 15.5V17M3 10h1.5M15.5 10H17M5.05 5.05l1.06 1.06M13.89 13.89l1.06 1.06M5.05 14.95l1.06-1.06M13.89 6.11l1.06-1.06" />
    </svg>
  )
}
