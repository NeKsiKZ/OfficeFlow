import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react'
import { useTranslation } from 'react-i18next'
import { resolveLocalized } from '../../../i18n/localizedContent'
import { resolveLocationImageUrl } from '../locationsApi'
import type { Location } from '../types'

interface LocationSelectProps {
  locations: Location[]
  value: string
  onChange: (locationId: string) => void
  disabled?: boolean
  className?: string
}

function locationLabel(location: Location, language: string): string {
  const name = resolveLocalized(location.nameEn, location.namePl, language)
  return name ? `${location.code} — ${name}` : location.code
}

function LocationThumb({ location }: { location: Location | null }) {
  const { t } = useTranslation()

  if (!location) {
    return (
      <span
        className="of-hatch block h-20 w-28 shrink-0 border border-[color:var(--of-separator)]"
        aria-hidden="true"
      />
    )
  }

  if (location.imageUrl) {
    return (
      <img
        src={resolveLocationImageUrl(location.imageUrl)}
        alt=""
        className="h-20 w-28 shrink-0 border border-[color:var(--of-separator)] object-cover"
      />
    )
  }

  return (
    <span
      className="of-hatch flex h-20 w-28 shrink-0 items-center justify-center border border-[color:var(--of-separator)]"
      title={t('locations.noAerialImage')}
      aria-hidden="true"
    >
      <span className="font-mono text-[0.5rem] uppercase tracking-[0.12em] text-[color:var(--of-ink-secondary)]">
        {location.code.slice(0, 3)}
      </span>
    </span>
  )
}

export function LocationSelect({
  locations,
  value,
  onChange,
  disabled = false,
  className = '',
}: LocationSelectProps) {
  const { t, i18n } = useTranslation()
  const listId = useId()
  const rootRef = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)

  const selected = useMemo(
    () => locations.find((location) => location.id === value) ?? null,
    [locations, value],
  )

  useEffect(() => {
    if (!open) {
      return
    }

    const onPointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false)
      }
    }

    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
      }
    }

    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  useEffect(() => {
    if (!open) {
      return
    }
    const index = Math.max(
      0,
      locations.findIndex((location) => location.id === value),
    )
    setActiveIndex(index)
  }, [open, locations, value])

  const selectAt = (index: number) => {
    const location = locations[index]
    if (!location) {
      return
    }
    onChange(location.id)
    setOpen(false)
  }

  const onTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (disabled || locations.length === 0) {
      return
    }

    if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      setOpen(true)
      return
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault()
      setOpen(true)
    }
  }

  const onListKeyDown = (event: KeyboardEvent<HTMLUListElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActiveIndex((index) => (index + 1) % locations.length)
      return
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveIndex((index) => (index - 1 + locations.length) % locations.length)
      return
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      selectAt(activeIndex)
      return
    }
    if (event.key === 'Escape') {
      event.preventDefault()
      setOpen(false)
      return
    }
    if (event.key === 'Home') {
      event.preventDefault()
      setActiveIndex(0)
      return
    }
    if (event.key === 'End') {
      event.preventDefault()
      setActiveIndex(locations.length - 1)
    }
  }

  const empty = locations.length === 0
  const triggerLabel = empty
    ? t('common.noLocations')
    : selected
      ? locationLabel(selected, i18n.language)
      : t('common.location')

  return (
    <div ref={rootRef} className={`relative ${className}`.trim()}>
      <button
        type="button"
        disabled={disabled || empty}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((current) => !current)}
        onKeyDown={onTriggerKeyDown}
        className="of-field flex min-h-[5.5rem] w-full cursor-pointer items-center gap-3 py-1.5 text-left disabled:cursor-not-allowed disabled:opacity-40"
      >
        <span className="min-w-0 flex-1 truncate font-mono text-[0.875rem] tabular-nums text-ink-900">
          {triggerLabel}
        </span>
        <LocationThumb location={selected} />
        <span
          className="shrink-0 border-l border-[color:var(--of-separator)] pl-3 font-mono text-[0.65rem] text-ink-600"
          aria-hidden="true"
        >
          {open ? '▲' : '▼'}
        </span>
      </button>

      {open && !empty ? (
        <ul
          id={listId}
          role="listbox"
          tabIndex={-1}
          aria-activedescendant={`${listId}-option-${activeIndex}`}
          onKeyDown={onListKeyDown}
          className="absolute z-30 mt-px max-h-64 w-full overflow-auto border border-[color:var(--of-separator)] bg-[color:var(--of-bg-solid)] outline-none"
        >
          {locations.map((location, index) => {
            const isSelected = location.id === value
            const isActive = index === activeIndex
            return (
              <li
                key={location.id}
                id={`${listId}-option-${index}`}
                role="option"
                aria-selected={isSelected}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => selectAt(index)}
                className={[
                  'flex cursor-pointer items-center gap-3 border-b border-[color:var(--of-separator-soft)] px-3.5 py-2.5 last:border-b-0',
                  isActive ? 'bg-[color:var(--of-fill)]' : '',
                  isSelected ? 'text-ink-900' : 'text-ink-700',
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                <span className="min-w-0 flex-1 truncate font-mono text-[0.8125rem] tabular-nums">
                  {locationLabel(location, i18n.language)}
                </span>
                <LocationThumb location={location} />
              </li>
            )
          })}
        </ul>
      ) : null}
    </div>
  )
}
