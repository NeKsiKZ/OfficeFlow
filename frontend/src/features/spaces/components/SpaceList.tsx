import type { CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { PaginationBar } from '../../../components/ui/PaginationBar'
import { useClientPagination } from '../../../hooks/useClientPagination'
import i18n from '../../../i18n/i18n'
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
  /** Stagger rows on mount (filters remount parent — keep true). */
  stagger?: boolean
}

function metaLabel(space: Space): string {
  if (space.type === SpaceType.Room) {
    const parts = [
      space.areaSquareMeters != null ? `${space.areaSquareMeters} m²` : null,
      space.capacity != null
        ? i18n.t('spaces.seats', { count: space.capacity })
        : null,
    ].filter(Boolean)
    return parts.length > 0 ? parts.join(' · ') : `F${space.floorNumber}`
  }

  return `F${space.floorNumber}`
}

export function SpaceList({
  spaces,
  selectedSpaceId,
  onSelect,
  stagger = true,
}: SpaceListProps) {
  const { t } = useTranslation()
  const pagination = useClientPagination(spaces)

  return (
    <div className="space-y-3">
      <div className="of-grid-frame grid grid-cols-1">
        {pagination.items.map((space, index) => {
          const isSelected = selectedSpaceId === space.id
          const occupied = !space.isActive

          return (
            <article
              key={space.id}
              className={[
                'of-grid-cell flex flex-wrap items-center gap-x-4 gap-y-2 px-3 py-2.5 sm:flex-nowrap',
                stagger ? 'of-stagger' : '',
                occupied ? 'of-hatch' : '',
                isSelected
                  ? 'outline outline-2 outline-offset-[-2px] outline-brand-600'
                  : '',
              ].join(' ')}
              style={
                stagger
                  ? ({ '--of-stagger-i': index } as CSSProperties)
                  : undefined
              }
            >
              {space.isActive ? (
                <span className="of-stamp inline-flex w-[7.5rem] shrink-0 justify-center">
                  ■ AVAILABLE
                </span>
              ) : (
                <span className="of-stamp-danger inline-flex w-[7.5rem] shrink-0 justify-center">
                  OCCUPIED
                </span>
              )}

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="font-mono text-[0.625rem] uppercase tracking-[0.14em] text-[color:var(--of-ink-secondary)]">
                    {getSpaceTypeLabel(space.type)}
                  </span>
                  <span className="font-mono text-[0.625rem] text-[color:var(--of-ink-secondary)]">
                    {space.code}
                  </span>
                </div>
                <h2 className="mt-0.5 truncate font-display text-base font-semibold tracking-[-0.02em] text-ink-900">
                  {space.name}
                </h2>
              </div>

              <div className="flex w-28 shrink-0 flex-col items-end">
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
                className="of-btn-accent w-[7.5rem] shrink-0 justify-center px-3 py-2"
                disabled={!space.isActive}
              >
                {isSelected ? t('spaces.selected') : t('spaces.reserve')}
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
        pageSize={pagination.pageSize}
        canGoPrev={pagination.canGoPrev}
        canGoNext={pagination.canGoNext}
        onPrev={pagination.goPrev}
        onNext={pagination.goNext}
        onPageSizeChange={pagination.setPageSize}
      />
    </div>
  )
}
