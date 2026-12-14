import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  fetchFloorMap,
  resolveFloorPlanImageUrl,
} from '../floorMapsApi'
import type { FloorMap, FloorMapSpace } from '../floorMapTypes'
import {
  DEFAULT_CAMPUS_FLOOR,
  DEFAULT_MAX_FLOOR,
  DEFAULT_MIN_FLOOR,
  buildFloorRange,
  clampFloor,
  formatFloorLabel,
} from '../floors'
import type { Space } from '../types'
import { CampusMapCanvas } from './CampusMapCanvas'
import { FloorSwitcher } from './FloorSwitcher'

interface OfficeMapProps {
  locationId: string
  minFloorNumber?: number
  maxFloorNumber?: number
  spaces: Space[]
  selectedSpace: Space | null
  onSelect: (space: Space | null) => void
  /** Bump to force refetch (e.g. after creating a reservation). */
  reloadToken?: number
  /** When set, map preview window follows this UTC range. */
  previewRangeUtc?: { fromUtc: string; toUtc: string } | null
}

function toLocalInputValue(iso: string | null): string {
  if (!iso) {
    return ''
  }

  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) {
    return ''
  }

  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function localInputToIso(value: string): string | null {
  if (!value) {
    return null
  }

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return null
  }

  return date.toISOString()
}

export function OfficeMap({
  locationId,
  minFloorNumber = DEFAULT_MIN_FLOOR,
  maxFloorNumber = DEFAULT_MAX_FLOOR,
  spaces,
  selectedSpace,
  onSelect,
  reloadToken = 0,
  previewRangeUtc = null,
}: OfficeMapProps) {
  const { t } = useTranslation()
  const floors = useMemo(
    () => buildFloorRange(minFloorNumber, maxFloorNumber),
    [minFloorNumber, maxFloorNumber],
  )
  const [floor, setFloor] = useState(() =>
    clampFloor(DEFAULT_CAMPUS_FLOOR, minFloorNumber, maxFloorNumber),
  )
  const [floorMap, setFloorMap] = useState<FloorMap | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [previewFromLocal, setPreviewFromLocal] = useState('')
  const [previewToLocal, setPreviewToLocal] = useState('')

  useEffect(() => {
    setFloor(clampFloor(0, minFloorNumber, maxFloorNumber))
    setFloorMap(null)
  }, [locationId, minFloorNumber, maxFloorNumber])

  useEffect(() => {
    if (!previewRangeUtc) {
      return
    }

    setPreviewFromLocal(toLocalInputValue(previewRangeUtc.fromUtc))
    setPreviewToLocal(toLocalInputValue(previewRangeUtc.toUtc))
  }, [previewRangeUtc])

  const filteredSpaceIds = useMemo(
    () => new Set(spaces.map((space) => space.id)),
    [spaces],
  )

  const occupiedFloors = useMemo(
    () => [...new Set(spaces.map((space) => space.floorNumber))],
    [spaces],
  )

  /** Floor-plan zones limited to spaces that match the catalog filters. */
  const visibleMapSpaces = useMemo(() => {
    if (!floorMap) {
      return []
    }

    return floorMap.spaces.filter(
      (space) =>
        filteredSpaceIds.has(space.id) && space.floorNumber === floor,
    )
  }, [floorMap, filteredSpaceIds, floor])

  const previewFromUtc = localInputToIso(previewFromLocal)
  const previewToUtc = localInputToIso(previewToLocal)

  useEffect(() => {
    if (selectedSpace && !filteredSpaceIds.has(selectedSpace.id)) {
      onSelect(null)
    }
  }, [filteredSpaceIds, selectedSpace, onSelect])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)

    async function load() {
      try {
        const data = await fetchFloorMap(
          locationId,
          floor,
          previewFromUtc,
          previewToUtc,
        )
        if (!cancelled) {
          setFloorMap(data)
        }
      } catch {
        if (!cancelled) {
          setError(t('spaces.mapLoadFailed'))
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    void load()
    return () => {
      cancelled = true
    }
    // `t` omitted on purpose — identity churn was clearing the canvas mid-filter.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- stable request key only
  }, [locationId, floor, previewFromUtc, previewToUtc, reloadToken])

  function handleFloorChange(next: number) {
    setFloor(next)
    // Clear only on explicit floor switch so previous floor zones never linger.
    setFloorMap(null)
    onSelect(null)
  }

  function handleSelectMapSpace(mapSpace: FloorMapSpace) {
    if (!filteredSpaceIds.has(mapSpace.id)) {
      return
    }

    const match = spaces.find((space) => space.id === mapSpace.id)
    if (match) {
      onSelect(match)
      return
    }

    onSelect({
      id: mapSpace.id,
      name: mapSpace.name,
      code: mapSpace.code,
      type: mapSpace.type,
      isActive: mapSpace.isActive,
      description: mapSpace.description,
      hourlyRate: mapSpace.hourlyRate,
      monthlySubscriptionRate: mapSpace.monthlySubscriptionRate,
      currency: mapSpace.currency,
      areaSquareMeters: mapSpace.areaSquareMeters,
      capacity: mapSpace.capacity,
      spotNumber: mapSpace.spotNumber,
      floor: null,
      zone: null,
      level: null,
      floorNumber: mapSpace.floorNumber,
      locationId,
    })
  }

  const imageUrl = floorMap?.floorPlan
    ? resolveFloorPlanImageUrl(floorMap.floorPlan.imageUrl)
    : null

  const emptyMessage = !floorMap?.floorPlan
    ? t('spaces.noFloorPlan')
    : floorMap.spaces.length === 0
      ? t('spaces.noZones')
      : visibleMapSpaces.length === 0
        ? t('spaces.noZonesMatchFilters')
        : null

  return (
    <div className="space-y-4">
      <FloorSwitcher
        floors={floors}
        value={floor}
        onChange={handleFloorChange}
        occupiedFloors={occupiedFloors}
        trailing={
          <>
            <label className="flex min-h-12 items-center gap-2 px-3">
              <span className="of-caption shrink-0">{t('spaces.previewFrom')}</span>
              <input
                type="datetime-local"
                className="of-field min-w-[11rem] border-0 bg-transparent py-1.5 shadow-none focus:shadow-none"
                value={previewFromLocal}
                onChange={(event) => setPreviewFromLocal(event.target.value)}
              />
            </label>
            <label className="flex min-h-12 items-center gap-2 border-l border-[color:var(--of-separator)] px-3">
              <span className="of-caption shrink-0">{t('spaces.previewTo')}</span>
              <input
                type="datetime-local"
                className="of-field min-w-[11rem] border-0 bg-transparent py-1.5 shadow-none focus:shadow-none"
                value={previewToLocal}
                onChange={(event) => setPreviewToLocal(event.target.value)}
              />
            </label>
            <button
              type="button"
              className="of-btn-secondary min-h-12 shrink-0 rounded-none border-0 border-l border-[color:var(--of-separator)]"
              onClick={() => {
                setPreviewFromLocal('')
                setPreviewToLocal('')
              }}
            >
              {t('spaces.now')}
            </button>
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-3 border border-[color:var(--of-separator)] bg-[color:var(--of-bg-solid)] px-3 py-2">
        <Legend color="#16a34a" label={t('common.available')} />
        <Legend color="#ca8a04" label={t('common.pending')} />
        <Legend color="#E63900" label={t('common.occupied')} />
      </div>

      {error ? (
        <p className="of-caption text-[color:var(--of-danger)]">{error}</p>
      ) : null}
      {loading ? (
        <p className="of-caption">{t('spaces.loadingMapShort')}</p>
      ) : null}
      {floorMap ? (
        <p className="of-caption">
          Preview UTC {toLocalInputValue(floorMap.previewFromUtc)} →{' '}
          {toLocalInputValue(floorMap.previewToUtc)} · {formatFloorLabel(floor)}
        </p>
      ) : null}

      <CampusMapCanvas
        floor={floor}
        imageUrl={imageUrl}
        spaces={visibleMapSpaces}
        selectedSpaceId={selectedSpace?.id ?? null}
        onSelect={handleSelectMapSpace}
        emptyMessage={emptyMessage}
        ariaLabel={t('spaces.mapAria', {
          floor: formatFloorLabel(floor),
        })}
      />
    </div>
  )
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="of-caption inline-flex items-center gap-1.5">
      <span
        className="inline-block h-2.5 w-2.5 border border-[color:var(--of-separator)]"
        style={{ backgroundColor: color }}
      />
      {label}
    </span>
  )
}
