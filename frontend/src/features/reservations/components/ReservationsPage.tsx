import axios from 'axios'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate } from 'react-router-dom'
import { PageHeader } from '../../../components/ui/PageHeader'
import { PaginationBar } from '../../../components/ui/PaginationBar'
import { LoadingBlock, StatusBlock } from '../../../components/ui/StatusBlock'
import { useClientPagination } from '../../../hooks/useClientPagination'
import { getAuthUser } from '../../auth/auth'
import {
  filterReservations,
  type ReservationFilters,
} from '../filterReservations'
import {
  cancelReservation,
  confirmReservation,
  fetchAllReservations,
} from '../reservationsApi'
import {
  canCancelReservation,
  canConfirmReservation,
  getReservationStatusLabel,
  type Reservation,
} from '../types'
import { ReservationFilterBar } from './ReservationFilterBar'

function formatDateTime(value: string): string {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

function getApiErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    return error.response?.data?.message ?? error.message
  }

  if (error instanceof Error) {
    return error.message
  }

  return fallback
}

export function ReservationsPage() {
  const user = getAuthUser()

  if (user?.role === 'Tenant') {
    return <Navigate to="/my-reservations" replace />
  }

  if (user?.role !== 'Manager') {
    return <Navigate to="/" replace />
  }

  return <ManagerReservationsPanel />
}

function ManagerReservationsPanel() {
  const { t } = useTranslation()
  const [reservations, setReservations] = useState<Reservation[]>([])
  const [filters, setFilters] = useState<ReservationFilters>({})
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  const filteredReservations = useMemo(
    () => filterReservations(reservations, filters),
    [reservations, filters],
  )
  const pagination = useClientPagination(filteredReservations)

  const loadReservations = useCallback(async () => {
    setIsLoading(true)
    setError(null)

    try {
      const data = await fetchAllReservations()
      setReservations(data)
    } catch (err) {
      setError(getApiErrorMessage(err, t('reservations.loadFailed')))
      setReservations([])
    } finally {
      setIsLoading(false)
    }
  }, [t])

  useEffect(() => {
    void loadReservations()
  }, [loadReservations])

  async function handleConfirm(reservation: Reservation) {
    setActionError(null)
    setBusyId(reservation.id)

    try {
      await confirmReservation(reservation.id)
      await loadReservations()
    } catch (err) {
      setActionError(getApiErrorMessage(err, t('reservations.confirmFailed')))
    } finally {
      setBusyId(null)
    }
  }

  async function handleCancel(reservation: Reservation) {
    const confirmed = window.confirm(
      t('reservations.cancelConfirm', { name: reservation.spaceName }),
    )
    if (!confirmed) {
      return
    }

    setActionError(null)
    setBusyId(reservation.id)

    try {
      await cancelReservation(reservation.id)
      await loadReservations()
    } catch (err) {
      setActionError(getApiErrorMessage(err, t('reservations.cancelFailed')))
    } finally {
      setBusyId(null)
    }
  }

  return (
    <section className="space-y-6">
      <PageHeader
        index="[05]"
        title={t('reservations.managerTitle')}
        description={t('reservations.managerDescription')}
      />

      {!isLoading && !error && reservations.length > 0 ? (
        <ReservationFilterBar filters={filters} onChange={setFilters} />
      ) : null}

      {isLoading ? <LoadingBlock label={t('reservations.loading')} /> : null}

      {error ? (
        <StatusBlock
          tone="error"
          title={t('reservations.loadErrorTitle')}
          action={
            <button
              type="button"
              onClick={() => void loadReservations()}
              className="of-btn-primary"
            >
              {t('common.tryAgain')}
            </button>
          }
        >
          {error}
        </StatusBlock>
      ) : null}

      {actionError ? (
        <StatusBlock tone="error">{actionError}</StatusBlock>
      ) : null}

      {!isLoading && !error && reservations.length === 0 ? (
        <StatusBlock>{t('reservations.emptySystem')}</StatusBlock>
      ) : null}

      {!isLoading &&
      !error &&
      reservations.length > 0 &&
      filteredReservations.length === 0 ? (
        <StatusBlock>{t('reservations.noMatchFilters')}</StatusBlock>
      ) : null}

      {!isLoading && !error && filteredReservations.length > 0 ? (
        <div className="space-y-3">
          <div className="of-surface of-enter-delayed overflow-x-auto">
            <table className="min-w-full divide-y divide-[color:var(--of-separator)] text-left text-[0.875rem]">
              <thead className="bg-[color:var(--of-bg)] text-ink-400">
                <tr>
                  <th className="px-4 py-3 font-mono text-[0.625rem] font-medium uppercase tracking-[0.14em]">{t('reservations.space')}</th>
                  <th className="px-4 py-3 font-mono text-[0.625rem] font-medium uppercase tracking-[0.14em]">{t('reservations.from')}</th>
                  <th className="px-4 py-3 font-mono text-[0.625rem] font-medium uppercase tracking-[0.14em]">{t('reservations.to')}</th>
                  <th className="px-4 py-3 font-mono text-[0.625rem] font-medium uppercase tracking-[0.14em]">{t('reservations.cost')}</th>
                  <th className="px-4 py-3 font-mono text-[0.625rem] font-medium uppercase tracking-[0.14em]">{t('common.status')}</th>
                  <th className="px-4 py-3 text-right font-mono text-[0.625rem] font-medium uppercase tracking-[0.14em]">{t('common.actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[color:var(--of-separator)]">
                {pagination.items.map((reservation) => {
                  const isBusy = busyId === reservation.id
                  return (
                    <tr key={reservation.id} className="of-row">
                      <td className="px-4 py-3 font-medium tracking-[-0.01em] text-ink-900">
                        {reservation.spaceName}
                      </td>
                      <td className="px-4 py-3 text-ink-500">
                        {formatDateTime(reservation.startTimeUtc)}
                      </td>
                      <td className="px-4 py-3 text-ink-500">
                        {formatDateTime(reservation.endTimeUtc)}
                      </td>
                      <td className="px-4 py-3 font-mono font-semibold tracking-[-0.01em] text-brand-600">
                        {reservation.totalCostAmount.toFixed(2)}{' '}
                        {reservation.currency}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={reservation.status} />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap justify-end gap-2">
                          {canConfirmReservation(reservation.status) ? (
                            <button
                              type="button"
                              onClick={() => void handleConfirm(reservation)}
                              disabled={isBusy}
                              className="of-btn-primary"
                            >
                              {isBusy ? t('common.working') : t('reservations.confirm')}
                            </button>
                          ) : null}
                          {canCancelReservation(reservation.status) ? (
                            <button
                              type="button"
                              onClick={() => void handleCancel(reservation)}
                              disabled={isBusy}
                              className="of-btn-danger"
                            >
                              {isBusy ? t('common.working') : t('reservations.cancel')}
                            </button>
                          ) : null}
                          {!canConfirmReservation(reservation.status) &&
                          !canCancelReservation(reservation.status) ? (
                            <span className="of-caption">—</span>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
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
    </section>
  )
}

function StatusBadge({ status }: { status: Reservation['status'] }) {
  const label = getReservationStatusLabel(status).toUpperCase()
  return <span className="of-stamp">{label}</span>
}
