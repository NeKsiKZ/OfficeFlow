import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { PageHeader } from '../../../components/ui/PageHeader'
import { LoadingBlock, StatusBlock } from '../../../components/ui/StatusBlock'
import { fetchLocationById } from '../../locations/locationsApi'
import type { Location } from '../../locations/types'
import type { CreateReservationResult } from '../../reservations/types'
import { useSpaces } from '../hooks/useSpaces'
import type { SpaceFilters } from '../spacesApi'
import type { Space } from '../types'
import { OfficeMap } from './OfficeMap'
import { SpaceDetailsPanel } from './SpaceDetailsPanel'
import { SpaceFilterBar } from './SpaceFilterBar'
import { SpaceList } from './SpaceList'
import {
  SpacesViewSwitcher,
  type SpacesViewMode,
} from './SpacesViewSwitcher'

export function SpacesPage() {
  const { locationId = '' } = useParams<{ locationId: string }>()
  const routeLocation = useLocation()
  const selectedSpaceIdFromNav = (
    routeLocation.state as { selectedSpaceId?: string } | null
  )?.selectedSpaceId

  const [location, setLocation] = useState<Location | null>(null)
  const [locationError, setLocationError] = useState<string | null>(null)
  const [view, setView] = useState<SpacesViewMode>('map')
  const [filters, setFilters] = useState<SpaceFilters>({ locationId })
  const [selectedSpace, setSelectedSpace] = useState<Space | null>(null)
  const [mapReloadToken, setMapReloadToken] = useState(0)
  const [mapPreviewRangeUtc, setMapPreviewRangeUtc] = useState<{
    fromUtc: string
    toUtc: string
  } | null>(null)

  useEffect(() => {
    setFilters({ locationId })
    setSelectedSpace(null)
  }, [locationId])

  useEffect(() => {
    let active = true

    async function loadLocation() {
      setLocationError(null)
      try {
        const data = await fetchLocationById(locationId)
        if (active) {
          setLocation(data)
        }
      } catch {
        if (active) {
          setLocation(null)
          setLocationError('Could not load this location.')
        }
      }
    }

    if (locationId) {
      void loadLocation()
    }

    return () => {
      active = false
    }
  }, [locationId])

  const scopedFilters = useMemo(
    () => ({ ...filters, locationId }),
    [filters, locationId],
  )

  const { spaces, isLoading, error, refetch } = useSpaces(scopedFilters)

  useEffect(() => {
    if (!selectedSpaceIdFromNav || spaces.length === 0) {
      return
    }

    const match = spaces.find((space) => space.id === selectedSpaceIdFromNav)
    if (match) {
      setSelectedSpace(match)
    }
  }, [selectedSpaceIdFromNav, spaces])

  const listSpaces = useMemo(
    () => spaces.filter((space) => space.isActive),
    [spaces],
  )

  const showWorkspace =
    !isLoading &&
    !error &&
    ((view === 'map' && spaces.length > 0) ||
      (view === 'list' && listSpaces.length > 0))

  function handleViewChange(next: SpacesViewMode) {
    setView(next)
    setSelectedSpace(null)
  }

  function handleReservationCreated(result: CreateReservationResult) {
    setMapPreviewRangeUtc({
      fromUtc: result.startTimeUtc,
      toUtc: result.endTimeUtc,
    })
    setMapReloadToken((token) => token + 1)
  }

  if (!locationId) {
    return (
      <StatusBlock tone="error" title="Missing location">
        Choose a building from the locations list.
      </StatusBlock>
    )
  }

  return (
    <section className="space-y-0">
      <PageHeader
        index="[ PLAN / 01 ]"
        title={location?.name ?? 'Space catalog'}
        description={
          location
            ? `${location.code}${location.address ? ` · ${location.address}` : ''} · floors ${location.minFloorNumber}…${location.maxFloorNumber}${location.autoConfirmReservations ? ' · auto-confirm ON' : ''}`
            : view === 'map'
              ? 'CAD floor plan. Select a desk, room, or parking bay — details open in the right drawer.'
              : 'Catalog sheets with sector code, rate, capacity, and availability stamps.'
        }
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Link to="/" className="of-btn-ghost">
              ← Locations
            </Link>
            <SpacesViewSwitcher value={view} onChange={handleViewChange} />
          </div>
        }
      />

      {locationError ? (
        <div className="pt-6">
          <StatusBlock tone="error" title="Location unavailable">
            {locationError}
          </StatusBlock>
        </div>
      ) : null}

      <div className="of-enter-delayed pt-6">
        <SpaceFilterBar
          filters={scopedFilters}
          onChange={(next) => setFilters({ ...next, locationId })}
        />
      </div>

      <div className="pt-6">
        {isLoading ? (
          <LoadingBlock
            label={
              view === 'map' ? 'Loading office map...' : 'Loading spaces...'
            }
          />
        ) : null}

        {error ? (
          <StatusBlock
            tone="error"
            title="Could not load spaces"
            action={
              <button type="button" onClick={refetch} className="of-btn-primary">
                Try again
              </button>
            }
          >
            {error}
          </StatusBlock>
        ) : null}

        {!isLoading && !error && view === 'map' && spaces.length === 0 ? (
          <StatusBlock>No spaces match the selected filters.</StatusBlock>
        ) : null}

        {!isLoading && !error && view === 'list' && listSpaces.length === 0 ? (
          <StatusBlock>
            No available spaces match the selected filters.
          </StatusBlock>
        ) : null}

        {showWorkspace ? (
          <div className="of-enter-delayed border border-[color:var(--of-separator)] bg-[color:var(--of-bg-solid)] p-4 sm:p-5">
            {view === 'map' ? (
              <OfficeMap
                locationId={locationId}
                minFloorNumber={location?.minFloorNumber}
                maxFloorNumber={location?.maxFloorNumber}
                spaces={spaces}
                selectedSpace={selectedSpace}
                onSelect={setSelectedSpace}
                reloadToken={mapReloadToken}
                previewRangeUtc={mapPreviewRangeUtc}
              />
            ) : (
              <SpaceList
                spaces={listSpaces}
                selectedSpaceId={selectedSpace?.id}
                onSelect={setSelectedSpace}
              />
            )}
          </div>
        ) : null}
      </div>

      <SpaceDetailsPanel
        space={selectedSpace}
        onClose={() => setSelectedSpace(null)}
        onReservationCreated={handleReservationCreated}
      />
    </section>
  )
}
