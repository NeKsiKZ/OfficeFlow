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

function metaLabel(space: Space): string {
  if (space.type === SpaceType.Room) {
    const parts = [
      space.areaSquareMeters != null ? `${space.areaSquareMeters} m²` : null,
      space.capacity != null ? `${space.capacity} seats` : null,
    ].filter(Boolean)
    return parts.length > 0 ? parts.join(' · ') : `F${space.floorNumber}`
  }

  return `F${space.floorNumber}`
}

export function SpaceList({
  spaces,
  selectedSpaceId,
  onSelect,
}: SpaceListProps) {
  const pagination = useClientPagination(spaces)

  return (
    <div className="space-y-3">
      <div className="of-grid-frame grid grid-cols-1">
        {pagination.items.map((space) => {
          const isSelected = selectedSpaceId === space.id
          const occupied = !space.isActive

          return (
            <article
              key={space.id}
              className={[
                'of-grid-cell flex flex-wrap items-center gap-x-4 gap-y-2 px-3 py-2.5 sm:flex-nowrap',
                occupied ? 'of-hatch' : '',
                isSelected
                  ? 'outline outline-2 outline-offset-[-2px] outline-brand-600'
                  : '',
              ].join(' ')}
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="font-mono text-[0.625rem] uppercase tracking-[0.14em] text-[color:var(--of-ink-secondary)]">
                    {getSpaceTypeLabel(space.type)}
                  </span>
                  <span className="font-mono text-[0.625rem] text-[color:var(--of-ink-secondary)]">
                    {space.code}
                  </span>
                  {space.isActive ? (
                    <span className="of-stamp shrink-0">■ AVAILABLE</span>
                  ) : (
                    <span className="of-stamp-danger shrink-0">OCCUPIED</span>
                  )}
                </div>
                <h2 className="mt-0.5 truncate font-display text-base font-semibold tracking-[-0.02em] text-ink-900">
                  {space.name}
                </h2>
              </div>

              <div className="flex shrink-0 flex-col items-start sm:items-end">
                <p className="of-ledger-num font-mono text-sm font-semibold tabular-nums text-ink-900">
                  {formatSpaceRate(space)}
                </p>
                <p className="font-mono text-[0.625rem] uppercase tracking-[0.12em] text-[color:var(--of-ink-secondary)]">
                  {metaLabel(space)}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onSelect(space)}
                className="of-btn-accent shrink-0 px-3 py-2"
                disabled={!space.isActive}
              >
                {isSelected ? 'Selected' : 'Reserve'}
              </button>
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
