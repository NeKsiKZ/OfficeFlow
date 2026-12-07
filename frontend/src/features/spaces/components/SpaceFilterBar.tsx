import { SpaceType } from '../types'
import type { SpaceFilters } from '../spacesApi'

interface SpaceFilterBarProps {
  filters: SpaceFilters
  onChange: (filters: SpaceFilters) => void
  showSizeFilters?: boolean
}

export function SpaceFilterBar({
  filters,
  onChange,
  showSizeFilters = true,
}: SpaceFilterBarProps) {
  return (
    <div className="of-grid-frame grid grid-cols-1 md:grid-cols-4">
      <div className="of-grid-cell grid grid-cols-1 gap-4 p-4 md:col-span-4 md:grid-cols-4 lg:grid-cols-8">
        <label className="block space-y-1.5">
          <span className="of-label">Space type</span>
          <select
            value={filters.type ?? ''}
            onChange={(event) => {
              const value = event.target.value
              onChange({
                ...filters,
                type: value === '' ? undefined : (Number(value) as SpaceType),
              })
            }}
            className="of-field"
          >
            <option value="">All types</option>
            <option value={SpaceType.Desk}>Desk</option>
            <option value={SpaceType.Room}>Room</option>
            <option value={SpaceType.ParkingSpace}>Parking</option>
          </select>
        </label>

        <label className="block space-y-1.5">
          <span className="of-label">Min price</span>
          <input
            type="number"
            min={0}
            step="0.01"
            placeholder="0"
            value={filters.minPrice ?? ''}
            onChange={(event) => {
              const value = event.target.value
              onChange({
                ...filters,
                minPrice: value === '' ? undefined : Number(value),
              })
            }}
            className="of-field"
          />
        </label>

        <label className="block space-y-1.5">
          <span className="of-label">Max price</span>
          <input
            type="number"
            min={0}
            step="0.01"
            placeholder="Any"
            value={filters.maxPrice ?? ''}
            onChange={(event) => {
              const value = event.target.value
              onChange({
                ...filters,
                maxPrice: value === '' ? undefined : Number(value),
              })
            }}
            className="of-field"
          />
        </label>

        {showSizeFilters ? (
          <>
            <label className="block space-y-1.5">
              <span className="of-label">Min area m²</span>
              <input
                type="number"
                min={0}
                step="0.1"
                placeholder="Any"
                value={filters.minArea ?? ''}
                onChange={(event) => {
                  const value = event.target.value
                  onChange({
                    ...filters,
                    minArea: value === '' ? undefined : Number(value),
                  })
                }}
                className="of-field"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="of-label">Max area m²</span>
              <input
                type="number"
                min={0}
                step="0.1"
                placeholder="Any"
                value={filters.maxArea ?? ''}
                onChange={(event) => {
                  const value = event.target.value
                  onChange({
                    ...filters,
                    maxArea: value === '' ? undefined : Number(value),
                  })
                }}
                className="of-field"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="of-label">Min capacity</span>
              <input
                type="number"
                min={0}
                step="1"
                placeholder="Any"
                value={filters.minCapacity ?? ''}
                onChange={(event) => {
                  const value = event.target.value
                  onChange({
                    ...filters,
                    minCapacity: value === '' ? undefined : Number(value),
                  })
                }}
                className="of-field"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="of-label">Max capacity</span>
              <input
                type="number"
                min={0}
                step="1"
                placeholder="Any"
                value={filters.maxCapacity ?? ''}
                onChange={(event) => {
                  const value = event.target.value
                  onChange({
                    ...filters,
                    maxCapacity: value === '' ? undefined : Number(value),
                  })
                }}
                className="of-field"
              />
            </label>
          </>
        ) : null}

        <div className="block space-y-1.5">
          <span className="of-label invisible select-none" aria-hidden="true">
            Clear
          </span>
          <button
            type="button"
            onClick={() =>
              onChange(
                filters.locationId ? { locationId: filters.locationId } : {},
              )
            }
            className="of-btn-field"
          >
            Clear filters
          </button>
        </div>
      </div>
    </div>
  )
}
