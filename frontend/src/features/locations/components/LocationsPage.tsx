import { useMemo, useState, type CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import {
  resolveLocalized,
  resolveLocalizedOptional,
} from '../../../i18n/localizedContent'
import { PageHeader } from '../../../components/ui/PageHeader'
import { PaginationBar } from '../../../components/ui/PaginationBar'
import { StatusBlock } from '../../../components/ui/StatusBlock'
import { useClientPagination } from '../../../hooks/useClientPagination'
import { getAuthUser } from '../../auth/auth'
import { SpaceFilterBar } from '../../spaces/components/SpaceFilterBar'
import { useSpaces } from '../../spaces/hooks/useSpaces'
import type { SpaceFilters } from '../../spaces/spacesApi'
import type { Space } from '../../spaces/types'
import {
  filterLocationsByMatchingSpaces,
  hasActiveSpaceFilters,
} from '../filterLocationsBySpaces'
import { useLocations } from '../hooks/useLocations'
import { resolveLocationImageUrl } from '../locationsApi'

function countMatchesByLocation(spaces: Space[]): Map<string, number> {
  const counts = new Map<string, number>()
  for (const space of spaces) {
    counts.set(space.locationId, (counts.get(space.locationId) ?? 0) + 1)
  }
  return counts
}

export function LocationsPage() {
  const { t, i18n } = useTranslation()
  const user = getAuthUser()
  const { locations, isLoading, error, refetch } = useLocations(true)
  const [searchFilters, setSearchFilters] = useState<SpaceFilters>({})

  const filtering = hasActiveSpaceFilters(searchFilters)

  const {
    spaces: matchingSpaces,
    isLoading: searchLoading,
    error: searchError,
  } = useSpaces(filtering ? searchFilters : {})

  const matchCounts = useMemo(
    () => (filtering ? countMatchesByLocation(matchingSpaces) : null),
    [filtering, matchingSpaces],
  )

  const visibleLocations = useMemo(() => {
    if (!filtering) {
      return locations
    }

    return filterLocationsByMatchingSpaces(locations, matchingSpaces)
  }, [filtering, locations, matchingSpaces])

  const pagination = useClientPagination(visibleLocations)

  const buildingsLoading = isLoading || (filtering && searchLoading)
  const buildingsError = error ?? (filtering ? searchError : null)

  return (
    <section className="space-y-0">
      <PageHeader
        index="[ SITE / 00 ]"
        title={t('locations.catalogTitle')}
        description={t('locations.catalogDescription')}
        action={
          user?.role === 'Manager' ? (
            <Link to="/manage-locations" className="of-btn-primary">
              {t('locations.manageLocations')}
            </Link>
          ) : null
        }
      />

      <div className="of-enter-delayed pt-6">
        <p className="mb-3 font-mono text-[0.625rem] uppercase tracking-[0.18em] text-[color:var(--of-ink-secondary)]">
          {t('locations.filterBySpaces')}
        </p>
        <SpaceFilterBar filters={searchFilters} onChange={setSearchFilters} />
      </div>

      <div className="pt-8">
        <p className="mb-3 font-mono text-[0.625rem] uppercase tracking-[0.18em] text-[color:var(--of-ink-secondary)]">
          {t('locations.buildings')}
          {filtering && !buildingsLoading && !buildingsError
            ? t(
                visibleLocations.length === 1
                  ? 'locations.buildingsMatch'
                  : 'locations.buildingsMatches',
                { count: visibleLocations.length },
              )
            : null}
        </p>

        {buildingsLoading ? (
          <div
            className="of-grid-frame grid grid-cols-1 md:grid-cols-3"
            aria-busy="true"
            aria-label={
              filtering
                ? t('locations.filtering')
                : t('locations.loading')
            }
          >
            {Array.from({ length: 6 }, (_, index) => (
              <BuildingCardSkeleton key={index} index={index} />
            ))}
          </div>
        ) : null}

        {buildingsError ? (
          <StatusBlock
            tone="error"
            title={t('locations.loadErrorTitle')}
            action={
              <button type="button" onClick={refetch} className="of-btn-primary">
                {t('common.tryAgain')}
              </button>
            }
          >
            {buildingsError}
          </StatusBlock>
        ) : null}

        {!buildingsLoading &&
        !buildingsError &&
        locations.length === 0 ? (
          <StatusBlock title={t('locations.emptyTitle')}>
            {t('locations.emptyBody')}
          </StatusBlock>
        ) : null}

        {!buildingsLoading &&
        !buildingsError &&
        locations.length > 0 &&
        visibleLocations.length === 0 ? (
          <StatusBlock title={t('locations.noMatchTitle')}>
            {t('locations.noMatchBody')}
          </StatusBlock>
        ) : null}

        {!buildingsLoading &&
        !buildingsError &&
        visibleLocations.length > 0 ? (
          <div className="space-y-4">
          <div className="of-grid-frame grid grid-cols-1 md:grid-cols-3">
            {pagination.items.map((location, index) => {
              const matchCount = matchCounts?.get(location.id)
              return (
                <Link
                  key={location.id}
                  to={`/locations/${location.id}`}
                  className="of-grid-cell of-stagger group flex flex-col no-underline transition-colors"
                  style={{ '--of-stagger-i': index } as CSSProperties}
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-[color:var(--of-separator)] bg-[color:var(--of-map-floor)]">
                    {location.imageUrl ? (
                      <img
                        src={resolveLocationImageUrl(location.imageUrl)}
                        alt={resolveLocalized(
                          location.nameEn,
                          location.namePl,
                          i18n.language,
                        )}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="of-hatch flex h-full w-full flex-col items-center justify-center gap-2 px-4 text-center">
                        <span className="font-mono text-[0.625rem] uppercase tracking-[0.18em] text-[color:var(--of-ink-secondary)]">
                          {t('locations.noAerialImage')}
                        </span>
                        <span className="font-mono text-[0.625rem] uppercase tracking-[0.14em] text-brand-600">
                          {location.code}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-mono text-[0.625rem] uppercase tracking-[0.16em] text-brand-600">
                          {location.code}
                        </p>
                        <h2 className="mt-1 font-display text-xl font-semibold tracking-[-0.03em] text-ink-900">
                          {resolveLocalized(
                            location.nameEn,
                            location.namePl,
                            i18n.language,
                          )}
                        </h2>
                      </div>
                      <span className="of-stamp shrink-0">
                        {matchCount != null
                          ? `${matchCount} MATCH`
                          : `${location.spaceCount} SPACES`}
                      </span>
                    </div>
                    <p className="mt-2 font-mono text-[0.625rem] uppercase tracking-[0.12em] text-[color:var(--of-ink-secondary)]">
                      {t('locations.floorsRange', {
                        min: location.minFloorNumber,
                        max: location.maxFloorNumber,
                      })}
                      {location.autoConfirmReservations
                        ? t('locations.autoConfirm')
                        : ''}
                    </p>
                    {location.address ? (
                      <p className="mt-2 font-mono text-xs text-[color:var(--of-ink-secondary)]">
                        {location.address}
                      </p>
                    ) : null}
                    {resolveLocalizedOptional(
                      location.descriptionEn,
                      location.descriptionPl,
                      i18n.language,
                    ) ? (
                      <p className="mt-2 text-sm text-[color:var(--of-ink-secondary)]">
                        {resolveLocalizedOptional(
                          location.descriptionEn,
                          location.descriptionPl,
                          i18n.language,
                        )}
                      </p>
                    ) : null}
                    <p className="mt-auto pt-4 font-mono text-[0.625rem] uppercase tracking-[0.14em] text-brand-600 group-hover:underline">
                      {t('locations.openFloorPlan')}
                    </p>
                  </div>
                </Link>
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
        ) : null}
      </div>
    </section>
  )
}

function BuildingCardSkeleton({ index }: { index: number }) {
  return (
    <div
      className="of-grid-cell of-stagger flex flex-col"
      style={{ '--of-stagger-i': index } as CSSProperties}
      aria-hidden
    >
      <div className="of-skeleton aspect-[4/3] w-full border-b border-[color:var(--of-separator)]" />
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="of-skeleton-line max-w-[4.5rem]" />
        <div className="of-skeleton-line h-5 max-w-[85%]" />
        <div className="of-skeleton-line max-w-[60%]" />
        <div className="of-skeleton-line mt-2 max-w-[95%]" />
        <div className="of-skeleton-line max-w-[70%]" />
        <div className="of-skeleton-line mt-auto max-w-[8rem]" />
      </div>
    </div>
  )
}