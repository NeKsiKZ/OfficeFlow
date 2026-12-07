import { useTranslation } from 'react-i18next'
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
  const { t } = useTranslation()

  return (
    <div className="of-grid-frame grid grid-cols-1 md:grid-cols-4">
      <div className="of-grid-cell grid grid-cols-1 gap-4 p-4 md:col-span-4 md:grid-cols-4 lg:grid-cols-8">
        <label className="block space-y-1.5">
          <span className="of-label">{t('spaces.spaceType')}</span>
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
            <option value="">{t('common.allTypes')}</option>
            <option value={SpaceType.Desk}>{t('common.desk')}</option>
            <option value={SpaceType.Room}>{t('common.room')}</option>
            <option value={SpaceType.ParkingSpace}>{t('common.parking')}</option>
          </select>
        </label>

        <label className="block space-y-1.5">
          <span className="of-label">{t('common.minPrice')}</span>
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
          <span className="of-label">{t('common.maxPrice')}</span>
          <input
            type="number"
            min={0}
            step="0.01"
            placeholder={t('common.any')}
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
              <span className="of-label">{t('spaces.minArea')}</span>
              <input
                type="number"
                min={0}
                step="0.1"
                placeholder={t('common.any')}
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
              <span className="of-label">{t('spaces.maxArea')}</span>
              <input
                type="number"
                min={0}
                step="0.1"
                placeholder={t('common.any')}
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
              <span className="of-label">{t('spaces.minCapacity')}</span>
              <input
                type="number"
                min={0}
                step="1"
                placeholder={t('common.any')}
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
              <span className="of-label">{t('spaces.maxCapacity')}</span>
              <input
                type="number"
                min={0}
                step="1"
                placeholder={t('common.any')}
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
            {t('common.clear')}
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
            {t('common.clearFilters')}
          </button>
        </div>
      </div>
    </div>
  )
}