export const SUPPORTED_LOCALES = ['pl', 'en'] as const

export type AppLocale = (typeof SUPPORTED_LOCALES)[number]

export const DEFAULT_LOCALE: AppLocale = 'en'

export const LOCALE_STORAGE_KEY = 'officeflow-locale'

export const LOCALE_LABELS: Record<AppLocale, string> = {
  pl: 'PL',
  en: 'ENG',
}

export function isAppLocale(value: string | null | undefined): value is AppLocale {
  return value === 'pl' || value === 'en'
}

/** Map browser / BCP-47 tags (e.g. pl-PL, en-US) onto supported app locales. */
export function localeFromBrowserTag(tag: string | null | undefined): AppLocale {
  if (!tag) {
    return DEFAULT_LOCALE
  }

  const normalized = tag.trim().toLowerCase()
  if (normalized === 'pl' || normalized.startsWith('pl-')) {
    return 'pl'
  }

  return DEFAULT_LOCALE
}

export function getBrowserLocale(
  languages: readonly string[] | undefined = typeof navigator !== 'undefined'
    ? navigator.languages
    : undefined,
  language: string | undefined = typeof navigator !== 'undefined'
    ? navigator.language
    : undefined,
): AppLocale {
  const candidates = [
    ...(languages ?? []),
    ...(language ? [language] : []),
  ]

  for (const tag of candidates) {
    const locale = localeFromBrowserTag(tag)
    if (locale === 'pl') {
      return 'pl'
    }
  }

  return DEFAULT_LOCALE
}

export function getStoredLocale(): AppLocale | null {
  try {
    const stored = localStorage.getItem(LOCALE_STORAGE_KEY)
    return isAppLocale(stored) ? stored : null
  } catch {
    return null
  }
}

export function resolveInitialLocale(): AppLocale {
  return getStoredLocale() ?? getBrowserLocale()
}

export function toggleLocale(current: AppLocale): AppLocale {
  return current === 'pl' ? 'en' : 'pl'
}

export function persistLocale(locale: AppLocale): void {
  try {
    localStorage.setItem(LOCALE_STORAGE_KEY, locale)
  } catch {
    // ignore private mode / blocked storage
  }
}

export function applyDocumentLocale(locale: AppLocale): void {
  if (typeof document === 'undefined') {
    return
  }

  document.documentElement.lang = locale
}
