import { useEffect, useMemo, useState } from 'react'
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
    setFloor((current) =>
      clampFloor(current, minFloorNumber, maxFloorNumber),
    )
  }, [minFloorNumber, maxFloorNumber])

  useEffect(() => {
    if (!previewRangeUtc) {
      return
    }

    setPreviewFromLocal(toLocalInputValue(previewRangeUtc.fromUtc))
    setPreviewToLocal(toLocalInputValue(previewRangeUtc.toUtc))
  }, [previewRangeUtc])

  const occupiedFloors = useMemo(
    () => [...new Set(spaces.map((space) => space.floorNumber))],
    [spaces],
  )

  const previewFromUtc = localInputToIso(previewFromLocal)
  const previewToUtc = localInputToIso(previewToLocal)

  useEffect(() => {
    let cancelled = false

    // Drop previous floor zones immediately so they never flash on the next floor.
    setFloorMap(null)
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
          setFloorMap(null)
          setError('Failed to load floor map.')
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
  }, [locationId, floor, previewFromUtc, previewToUtc, reloadToken])

  function handleFloorChange(next: number) {
    setFloor(next)
    setFloorMap(null)
    onSelect(null)
  }

  function handleSelectMapSpace(mapSpace: FloorMapSpace) {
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
    ? 'No floor plan uploaded'
    : floorMap.spaces.length === 0
      ? 'No zones drawn on this floor'
      : null

  return (
    <div className="space-y-4">
      <FloorSwitcher
        floors={floors}
        value={floor}
        onChange={handleFloorChange}
        occupiedFloors={occupiedFloors}
      />

      <div className="of-grid-frame grid-cols-1 md:grid-cols-[1fr_auto]">
        <div className="of-grid-cell flex flex-wrap items-end gap-3 p-3">
          <label className="flex min-w-[11rem] flex-1 flex-col gap-1">
            <span className="of-caption">Preview from (local)</span>
            <input
              type="datetime-local"
              className="of-field"
              value={previewFromLocal}
              onChange={(event) => setPreviewFromLocal(event.target.value)}
            />
          </label>
          <label className="flex min-w-[11rem] flex-1 flex-col gap-1">
            <span className="of-caption">Preview to (local)</span>
            <input
              type="datetime-local"
              className="of-field"
              value={previewToLocal}
              onChange={(event) => setPreviewToLocal(event.target.value)}
            />
          </label>
          <button
            type="button"
            className="of-btn-ghost"
            onClick={() => {
              setPreviewFromLocal('')
              setPreviewToLocal('')
            }}
          >
            Now
          </button>
        </div>
        <div className="of-grid-cell flex flex-wrap items-center gap-3 p-3">
          <Legend color="#16a34a" label="Available" />
          <Legend color="#ca8a04" label="Pending" />
          <Legend color="#E63900" label="Occupied" />
        </div>
      </div>

      {error ? (
        <p className="of-caption text-[color:var(--of-danger)]">{error}</p>
      ) : null}
      {loading ? (
        <p className="of-caption">Loading map…</p>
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
        spaces={floorMap?.spaces ?? []}
        selectedSpaceId={selectedSpace?.id ?? null}
        onSelect={handleSelectMapSpace}
        emptyMessage={emptyMessage}
        ariaLabel={`Interactive office map, ${formatFloorLabel(floor)}`}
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
