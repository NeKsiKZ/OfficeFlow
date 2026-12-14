import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation, useParams } from 'react-router-dom'
import { resolveLocalized } from '../../../i18n/localizedContent'
import { PageHeader } from '../../../components/ui/PageHeader'
import { SpaceListSkeleton } from '../../../components/ui/Skeletons'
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
  const { t, i18n } = useTranslation()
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
          setLocationError(t('spaces.locationLoadFailed'))
        }
      }
    }

    if (locationId) {
      void loadLocation()
    }

    return () => {
      active = false
    }
  }, [locationId, t])

  const scopedFilters = useMemo(
    () => ({ ...filters, locationId }),
    [filters, locationId],
  )

  const { spaces, isLoading, isFetching, error, refetch } =
    useSpaces(scopedFilters)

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

  // Keep map/list mounted while filters refetch (stale-until-ready).
  const showWorkspace =
    !isLoading &&
    !error &&
    (view === 'map' || listSpaces.length > 0 || isFetching)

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
      <StatusBlock tone="error" title={t('spaces.missingLocationTitle')}>
        {t('spaces.missingLocationBody')}
      </StatusBlock>
    )
  }

  return (
    <section className="space-y-0">
      <PageHeader
        index="[ PLAN / 01 ]"
        title={
          location
            ? resolveLocalized(location.nameEn, location.namePl, i18n.language)
            : t('spaces.catalogTitle')
        }
        description={
          location
            ? `${location.code}${location.address ? ` · ${location.address}` : ''} · ${t('spaces.floorsMeta', { min: location.minFloorNumber, max: location.maxFloorNumber })}${location.autoConfirmReservations ? t('spaces.autoConfirmOn') : ''}`
            : view === 'map'
              ? t('spaces.catalogMapDescription')
              : t('spaces.catalogListDescription')
        }
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Link to="/" className="of-btn-ghost">
              {t('spaces.backToLocations')}
            </Link>
            <SpacesViewSwitcher value={view} onChange={handleViewChange} />
          </div>
        }
      />

      {locationError ? (
        <div className="pt-6">
          <StatusBlock tone="error" title={t('spaces.locationUnavailable')}>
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
          view === 'map' ? (
            <LoadingBlock label={t('spaces.loadingMap')} />
          ) : (
            <div className="border border-[color:var(--of-separator)] bg-[color:var(--of-bg-solid)] p-4 sm:p-5">
              <SpaceListSkeleton />
            </div>
          )
        ) : null}

        {error ? (
          <StatusBlock
            tone="error"
            title={t('spaces.loadErrorTitle')}
            action={
              <button type="button" onClick={refetch} className="of-btn-primary">
                {t('common.tryAgain')}
              </button>
            }
          >
            {error}
          </StatusBlock>
        ) : null}

        {!isLoading &&
        !isFetching &&
        !error &&
        view === 'list' &&
        listSpaces.length === 0 ? (
          <StatusBlock>{t('spaces.noAvailableMatchFilters')}</StatusBlock>
        ) : null}

        {showWorkspace ? (
          <div
            className="border border-[color:var(--of-separator)] bg-[color:var(--of-bg-solid)] p-4 sm:p-5"
            aria-busy={isFetching}
          >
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
                stagger={!isFetching}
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
