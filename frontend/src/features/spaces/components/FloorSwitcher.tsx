import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { formatFloorLabel } from '../floors'

interface FloorSwitcherProps {
  floors: number[]
  value: number
  onChange: (floor: number) => void
  occupiedFloors?: number[]
  /** Extra controls rendered in the same strip (e.g. preview from/to). */
  trailing?: ReactNode
}

export function FloorSwitcher({
  floors,
  value,
  onChange,
  occupiedFloors = [],
  trailing,
}: FloorSwitcherProps) {
  const { t } = useTranslation()
  const occupied = new Set(occupiedFloors)

  return (
    <div
      className="flex flex-wrap items-stretch border border-[color:var(--of-separator)] bg-[color:var(--of-bg-solid)]"
      role="group"
      aria-label={t('floors.selection')}
    >
      <div className="min-w-0 border-r border-[color:var(--of-separator)] px-4 py-3">
        <p className="of-label">{t('floors.floorLabel')}</p>
        <p className="mt-1 font-mono text-[0.8125rem] text-ink-900">
          {formatFloorLabel(value)}
        </p>
      </div>

      <div className="flex flex-wrap">
        {floors.map((floor, i) => {
          const isActive = value === floor
          const hasSpaces = occupied.has(floor)
          const label = formatFloorLabel(floor)

          return (
            <button
              key={floor}
              type="button"
              onClick={() => onChange(floor)}
              className={[
                'of-btn relative min-w-[2.75rem] border-0 px-3 py-3 text-[0.75rem]',
                i > 0 ? 'border-l border-[color:var(--of-separator)]' : '',
                isActive
                  ? 'bg-brand-600 text-[color:var(--of-on-brand)]'
                  : 'text-ink-500',
              ].join(' ')}
              aria-pressed={isActive}
              title={
                hasSpaces
                  ? label
                  : t('floors.emptySuffix', { label })
              }
            >
              {floor}
              {hasSpaces ? (
                <span
                  className={[
                    'absolute right-1.5 top-1.5 h-1.5 w-1.5',
                    isActive ? 'bg-[color:var(--of-on-brand)]' : 'bg-brand-600',
                  ].join(' ')}
                  aria-hidden
                />
              ) : null}
            </button>
          )
        })}
      </div>

      {trailing ? (
        <div className="ml-auto flex min-w-0 flex-wrap items-stretch border-l border-[color:var(--of-separator)] bg-[color:var(--of-bg-solid)]">
          {trailing}
        </div>
      ) : null}
    </div>
  )
}
