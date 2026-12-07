function prefersPolish(language?: string | null): boolean {
  return (language ?? '').trim().toLowerCase().startsWith('pl')
}

export function resolveLocalized(
  en?: string | null,
  pl?: string | null,
  language?: string,
): string {
  const usePl = prefersPolish(language)
  const primary = usePl ? pl : en
  const fallback = usePl ? en : pl
  const chosen = primary?.trim() || fallback?.trim()
  return chosen ?? ''
}

export function resolveLocalizedOptional(
  en?: string | null,
  pl?: string | null,
  language?: string,
): string | null {
  const resolved = resolveLocalized(en, pl, language)
  return resolved.length > 0 ? resolved : null
}

export function localizedFieldsMatchQuery(
  query: string,
  en?: string | null,
  pl?: string | null,
): boolean {
  const normalized = query.trim().toLowerCase()
  if (!normalized) {
    return true
  }

  return (
    (en?.toLowerCase().includes(normalized) ?? false) ||
    (pl?.toLowerCase().includes(normalized) ?? false)
  )
}