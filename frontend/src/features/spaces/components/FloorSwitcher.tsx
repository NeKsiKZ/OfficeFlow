import {
  CAMPUS_FLOORS,
  formatFloorLabel,
  type CampusFloor,
} from '../floors'

interface FloorSwitcherProps {
  value: CampusFloor
  onChange: (floor: CampusFloor) => void
  occupiedFloors?: number[]
}

export function FloorSwitcher({
  value,
  onChange,
  occupiedFloors = [],
}: FloorSwitcherProps) {
  const occupied = new Set(occupiedFloors)

  return (
    <div
      className="flex flex-wrap items-stretch border border-[color:var(--of-separator)] bg-[color:var(--of-bg-solid)]"
      role="group"
      aria-label="Floor selection"
    >
      <div className="min-w-0 border-r border-[color:var(--of-separator)] px-4 py-3">
        <p className="of-label">Floor</p>
        <p className="mt-1 font-mono text-[0.8125rem] text-ink-900">
          {formatFloorLabel(value)}
        </p>
      </div>

      <div className="ml-auto flex flex-wrap">
        {CAMPUS_FLOORS.map((floor, i) => {
          const isActive = value === floor
          const hasSpaces = occupied.has(floor)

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
                  ? formatFloorLabel(floor)
                  : `${formatFloorLabel(floor)} (empty — ready for future layout)`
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
    </div>
  )
}
