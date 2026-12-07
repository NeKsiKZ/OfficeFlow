import { useTranslation } from 'react-i18next'
import { SpaceType } from '../types'
import type { ManageSpaceFilters } from '../filterSpaces'

interface ManageSpaceFilterBarProps {
  filters: ManageSpaceFilters
  onChange: (filters: ManageSpaceFilters) => void
}

export function ManageSpaceFilterBar({
  filters,
  onChange,
}: ManageSpaceFilterBarProps) {
  const { t } = useTranslation()

  return (
    <div className="grid grid-cols-1 gap-4 border border-[color:var(--of-separator)] bg-[color:var(--of-bg-solid)] p-4 sm:grid-cols-2 lg:grid-cols-5">
      <label className="block space-y-1.5">
        <span className="of-label">{t('common.type')}</span>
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

      <label className="block space-y-1.5">
        <span className="of-label">{t('common.status')}</span>
        <select
          value={
            filters.isActive === undefined
              ? ''
              : filters.isActive
                ? 'active'
                : 'inactive'
          }
          onChange={(event) => {
            const value = event.target.value
            onChange({
              ...filters,
              isActive:
                value === ''
                  ? undefined
                  : value === 'active',
            })
          }}
          className="of-field"
        >
          <option value="">{t('common.allStatuses')}</option>
          <option value="active">{t('common.active')}</option>
          <option value="inactive">{t('common.inactive')}</option>
        </select>
      </label>

      <div className="block space-y-1.5">
        <span className="of-label invisible select-none" aria-hidden="true">
          {t('common.clear')}
        </span>
        <button
          type="button"
          onClick={() => onChange({})}
          className="of-btn-field"
        >
          {t('common.clearFilters')}
        </button>
      </div>
    </div>
  )
}