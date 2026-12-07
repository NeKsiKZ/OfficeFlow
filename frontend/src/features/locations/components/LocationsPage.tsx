import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { PageHeader } from '../../../components/ui/PageHeader'
import { LoadingBlock, StatusBlock } from '../../../components/ui/StatusBlock'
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

  const buildingsLoading = isLoading || (filtering && searchLoading)
  const buildingsError = error ?? (filtering ? searchError : null)

  return (
    <section className="space-y-0">
      <PageHeader
        index="[ SITE / 00 ]"
        title="Locations"
        description="Filter by space type, size, capacity, or price — only buildings with matching spaces stay visible."
        action={
          user?.role === 'Manager' ? (
            <Link to="/manage-locations" className="of-btn-primary">
              Manage locations
            </Link>
          ) : null
        }
      />

      <div className="of-enter-delayed pt-6">
        <p className="mb-3 font-mono text-[0.625rem] uppercase tracking-[0.18em] text-[color:var(--of-ink-secondary)]">
          Filter buildings by spaces
        </p>
        <SpaceFilterBar filters={searchFilters} onChange={setSearchFilters} />
      </div>

      <div className="pt-8">
        <p className="mb-3 font-mono text-[0.625rem] uppercase tracking-[0.18em] text-[color:var(--of-ink-secondary)]">
          Buildings
          {filtering && !buildingsLoading && !buildingsError
            ? ` · ${visibleLocations.length} match${visibleLocations.length === 1 ? '' : 'es'}`
            : null}
        </p>

        {buildingsLoading ? (
          <LoadingBlock
            label={
              filtering
                ? 'Filtering buildings by spaces...'
                : 'Loading locations...'
            }
          />
        ) : null}

        {buildingsError ? (
          <StatusBlock
            tone="error"
            title="Could not load buildings"
            action={
              <button type="button" onClick={refetch} className="of-btn-primary">
                Try again
              </button>
            }
          >
            {buildingsError}
          </StatusBlock>
        ) : null}

        {!buildingsLoading &&
        !buildingsError &&
        locations.length === 0 ? (
          <StatusBlock title="No locations yet">
            Ask a manager to add the first building.
          </StatusBlock>
        ) : null}

        {!buildingsLoading &&
        !buildingsError &&
        locations.length > 0 &&
        visibleLocations.length === 0 ? (
          <StatusBlock title="No buildings match">
            No location has spaces that fit these filters. Clear filters or
            broaden the criteria.
          </StatusBlock>
        ) : null}

        {!buildingsLoading &&
        !buildingsError &&
        visibleLocations.length > 0 ? (
          <div className="of-grid-frame grid grid-cols-1 md:grid-cols-3">
            {visibleLocations.map((location, index) => {
              const matchCount = matchCounts?.get(location.id)
              return (
                <Link
                  key={location.id}
                  to={`/locations/${location.id}`}
                  className="of-grid-cell of-enter group flex flex-col no-underline transition-colors"
                  style={{ animationDelay: `${index * 40}ms` }}
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-[color:var(--of-separator)] bg-[color:var(--of-map-floor)]">
                    {location.imageUrl ? (
                      <img
                        src={resolveLocationImageUrl(location.imageUrl)}
                        alt={location.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="of-hatch flex h-full w-full flex-col items-center justify-center gap-2 px-4 text-center">
                        <span className="font-mono text-[0.625rem] uppercase tracking-[0.18em] text-[color:var(--of-ink-secondary)]">
                          No aerial image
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
                          {location.name}
                        </h2>
                      </div>
                      <span className="of-stamp shrink-0">
                        {matchCount != null
                          ? `${matchCount} MATCH`
                          : `${location.spaceCount} SPACES`}
                      </span>
                    </div>
                    <p className="mt-2 font-mono text-[0.625rem] uppercase tracking-[0.12em] text-[color:var(--of-ink-secondary)]">
                      Floors {location.minFloorNumber}…{location.maxFloorNumber}
                      {location.autoConfirmReservations
                        ? ' · Auto-confirm'
                        : ''}
                    </p>
                    {location.address ? (
                      <p className="mt-2 font-mono text-xs text-[color:var(--of-ink-secondary)]">
                        {location.address}
                      </p>
                    ) : null}
                    {location.description ? (
                      <p className="mt-2 text-sm text-[color:var(--of-ink-secondary)]">
                        {location.description}
                      </p>
                    ) : null}
                    <p className="mt-auto pt-4 font-mono text-[0.625rem] uppercase tracking-[0.14em] text-brand-600 group-hover:underline">
                      Open floor plan →
                    </p>
                  </div>
                </Link>
              )
            })}
          </div>
        ) : null}
      </div>
    </section>
  )
}
