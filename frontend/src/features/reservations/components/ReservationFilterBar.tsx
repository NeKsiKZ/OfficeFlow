import { useTranslation } from 'react-i18next'
import { ReservationStatus } from '../types'
import type { ReservationFilters } from '../filterReservations'

interface ReservationFilterBarProps {
  filters: ReservationFilters
  onChange: (filters: ReservationFilters) => void
}

export function ReservationFilterBar({
  filters,
  onChange,
}: ReservationFilterBarProps) {
  const { t } = useTranslation()

  return (
    <div className="grid grid-cols-1 gap-4 border border-[color:var(--of-separator)] bg-[color:var(--of-bg-solid)] p-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 [&>*]:min-w-0">
      <label className="block space-y-1.5">
        <span className="of-label">{t('reservations.filterName')}</span>
        <input
          type="search"
          placeholder={t('reservations.spaceNamePlaceholder')}
          value={filters.name ?? ''}
          onChange={(event) => {
            const value = event.target.value
            onChange({
              ...filters,
              name: value === '' ? undefined : value,
            })
          }}
          className="of-field"
        />
      </label>

      <label className="block space-y-1.5">
        <span className="of-label">{t('reservations.fromDate')}</span>
        <input
          type="date"
          value={filters.dateFrom ?? ''}
          onChange={(event) => {
            const value = event.target.value
            onChange({
              ...filters,
              dateFrom: value === '' ? undefined : value,
            })
          }}
          className="of-field"
        />
      </label>

      <label className="block space-y-1.5">
        <span className="of-label">{t('reservations.toDate')}</span>
        <input
          type="date"
          value={filters.dateTo ?? ''}
          onChange={(event) => {
            const value = event.target.value
            onChange({
              ...filters,
              dateTo: value === '' ? undefined : value,
            })
          }}
          className="of-field"
        />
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
          value={filters.status ?? ''}
          onChange={(event) => {
            const value = event.target.value
            onChange({
              ...filters,
              status:
                value === ''
                  ? undefined
                  : (Number(value) as ReservationStatus),
            })
          }}
          className="of-field"
        >
          <option value="">{t('common.allStatuses')}</option>
          <option value={ReservationStatus.Pending}>
            {t('reservations.statusPending')}
          </option>
          <option value={ReservationStatus.Confirmed}>
            {t('reservations.statusConfirmed')}
          </option>
          <option value={ReservationStatus.Cancelled}>
            {t('reservations.statusCancelled')}
          </option>
          <option value={ReservationStatus.Completed}>
            {t('reservations.statusCompleted')}
          </option>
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