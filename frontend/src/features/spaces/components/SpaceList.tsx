import { PaginationBar } from '../../../components/ui/PaginationBar'
import { useClientPagination } from '../../../hooks/useClientPagination'
import {
  formatSpaceRate,
  getSpaceTypeLabel,
  SpaceType,
  type Space,
} from '../types'

interface SpaceListProps {
  spaces: Space[]
  selectedSpaceId?: string | null
  onSelect: (space: Space) => void
}

function sectorCode(space: Space): string {
  const zone = (space.zone ?? space.code.split('-')[0] ?? 'SECTOR').toUpperCase()
  const area =
    space.areaSquareMeters != null ? `${space.areaSquareMeters}m²` : '—'
  return `[ ${zone} // ${area} ]`
}

function rateParts(space: Space): { amount: string; unit: string } | null {
  const currency = space.currency ?? 'PLN'

  if (space.type === SpaceType.Room && space.monthlySubscriptionRate != null) {
    return {
      amount: space.monthlySubscriptionRate.toFixed(2),
      unit: `${currency} / month`,
    }
  }

  if (space.hourlyRate != null) {
    return {
      amount: space.hourlyRate.toFixed(2),
      unit: `${currency} / hour`,
    }
  }

  return null
}

export function SpaceList({
  spaces,
  selectedSpaceId,
  onSelect,
}: SpaceListProps) {
  const pagination = useClientPagination(spaces)

  return (
    <div className="space-y-4">
      <div className="of-grid-frame grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3">
        {pagination.items.map((space) => {
          const isSelected = selectedSpaceId === space.id
          const rate = rateParts(space)
          const occupied = !space.isActive

          return (
            <article
              key={space.id}
              className={[
                'of-grid-cell flex flex-col',
                occupied ? 'of-hatch' : '',
                isSelected ? 'outline outline-2 outline-offset-[-2px] outline-brand-600' : '',
              ].join(' ')}
            >
              <div className="flex items-start justify-between gap-3 border-b border-[color:var(--of-separator)] px-4 py-3">
                <p className="font-mono text-[0.625rem] uppercase tracking-[0.14em] text-brand-600">
                  {sectorCode(space)}
                </p>
                {space.isActive ? (
                  <span className="of-stamp shrink-0">■ AVAILABLE</span>
                ) : (
                  <span className="of-stamp-danger shrink-0">OCCUPIED</span>
                )}
              </div>

              <div className="flex flex-1 flex-col px-4 py-4">
                <p className="of-caption">{getSpaceTypeLabel(space.type)}</p>
                <h2 className="mt-1 font-display text-xl font-semibold tracking-[-0.02em] text-ink-900">
                  {space.name}
                </h2>
                <p className="mt-1 font-mono text-[0.75rem] text-ink-400">
                  {space.code}
                </p>

                <div className="of-grid-frame mt-4 grid grid-cols-2">
                  <div className="of-grid-cell border-0 p-3">
                    <p className="of-caption">Rate</p>
                    {rate ? (
                      <>
                        <p className="of-ledger-num mt-1 font-mono text-sm font-semibold tabular-nums text-ink-900">
                          {rate.amount}
                        </p>
                        <p className="of-caption mt-0.5 normal-case tracking-[0.04em]">
                          {rate.unit}
                        </p>
                      </>
                    ) : (
                      <p className="mt-1 text-ink-400">—</p>
                    )}
                  </div>
                  <div className="of-grid-cell border-0 border-l border-[color:var(--of-separator)] p-3">
                    <p className="of-caption">
                      {space.type === SpaceType.Room ? 'Capacity' : 'Floor'}
                    </p>
                    <p className="of-ledger-num mt-1 font-mono text-sm font-semibold tabular-nums text-ink-900">
                      {space.type === SpaceType.Room && space.capacity != null
                        ? `${space.capacity}`
                        : `F${space.floorNumber}`}
                    </p>
                    <p className="of-caption mt-0.5 normal-case tracking-[0.04em]">
                      {space.type === SpaceType.Room && space.capacity != null
                        ? 'seats'
                        : formatSpaceRate(space).includes('hour')
                          ? 'hourly'
                          : 'level'}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onSelect(space)}
                  className="of-btn-accent mt-4 w-full"
                  disabled={!space.isActive}
                >
                  {isSelected ? 'Selected' : 'Reserve'}
                </button>
              </div>
            </article>
          )
        })}
      </div>

      <PaginationBar
        page={pagination.page}
        totalPages={pagination.totalPages}
        totalItems={pagination.totalItems}
        from={pagination.from}
        to={pagination.to}
        canGoPrev={pagination.canGoPrev}
        canGoNext={pagination.canGoNext}
        onPrev={pagination.goPrev}
        onNext={pagination.goNext}
      />
    </div>
  )
}
