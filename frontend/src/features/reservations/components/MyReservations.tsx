import axios from 'axios'
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type CSSProperties,
} from 'react'
import { useTranslation } from 'react-i18next'
import { PageHeader } from '../../../components/ui/PageHeader'
import { PaginationBar } from '../../../components/ui/PaginationBar'
import { ReservationTableSkeleton } from '../../../components/ui/Skeletons'
import { SortableTh } from '../../../components/ui/SortableTh'
import { StatusBlock } from '../../../components/ui/StatusBlock'
import { useClientPagination } from '../../../hooks/useClientPagination'
import { useConfirmDialog } from '../../../hooks/useConfirmDialog'
import { useTableSort } from '../../../hooks/useTableSort'
import { getAuthUser } from '../../auth/auth'
import {
  filterReservations,
  type ReservationFilters,
} from '../filterReservations'
import {
  cancelReservation,
  fetchReservationsByTenant,
} from '../reservationsApi'
import {
  canCancelReservation,
  canPayReservation,
  getPaymentStatusLabel,
  getReservationStatusLabel,
  PaymentStatus,
  type Reservation,
} from '../types'
import { MockPaymentCard, toMockPaymentTarget } from './MockPaymentCard'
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

export function MyReservations() {
  const { t } = useTranslation()
  const { confirm, dialog } = useConfirmDialog()
  const user = getAuthUser()
  const [reservations, setReservations] = useState<Reservation[]>([])
  const [filters, setFilters] = useState<ReservationFilters>({})
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [cancellingId, setCancellingId] = useState<string | null>(null)
  const [paymentTarget, setPaymentTarget] = useState<Reservation | null>(null)
  const [staggerRows, setStaggerRows] = useState(true)

  const filteredReservations = useMemo(
    () => filterReservations(reservations, filters),
    [reservations, filters],
  )
  const reservationSortAccessors = useMemo(
    () => ({
      space: (reservation: Reservation) => reservation.spaceName,
      from: (reservation: Reservation) => reservation.startTimeUtc,
      to: (reservation: Reservation) => reservation.endTimeUtc,
      cost: (reservation: Reservation) => reservation.totalCostAmount,
      status: (reservation: Reservation) => reservation.status,
      payment: (reservation: Reservation) => reservation.paymentStatus,
    }),
    [],
  )
  const { sortedItems: sortedReservations, sortKey, direction, requestSort } =
    useTableSort(filteredReservations, reservationSortAccessors)
  const pagination = useClientPagination(sortedReservations)

  const loadReservations = useCallback(async () => {
    if (!user?.tenantId) {
      setError(t('reservations.tenantRequired'))
      setIsLoading(false)
      return
    }

    setIsLoading(true)
    setError(null)

    try {
      const data = await fetchReservationsByTenant(user.tenantId)
      setReservations(data)
    } catch (err) {
      setError(getApiErrorMessage(err, t('reservations.loadFailed')))
      setReservations([])
    } finally {
      setIsLoading(false)
    }
  }, [user?.tenantId, t])

  useEffect(() => {
    void loadReservations()
  }, [loadReservations])

  useEffect(() => {
    if (!isLoading && filteredReservations.length > 0 && staggerRows) {
      const timer = window.setTimeout(() => setStaggerRows(false), 900)
      return () => window.clearTimeout(timer)
    }
  }, [isLoading, filteredReservations.length, staggerRows])

  async function handleCancel(reservation: Reservation) {
    const confirmed = await confirm({
      title: t('common.confirmCancelTitle'),
      message: t('reservations.cancelConfirm', { name: reservation.spaceName }),
      confirmLabel: t('reservations.cancel'),
      tone: 'danger',
    })
    if (!confirmed) {
      return
    }

    setActionError(null)
    setCancellingId(reservation.id)

    try {
      await cancelReservation(reservation.id)
      await loadReservations()
    } catch (err) {
      setActionError(getApiErrorMessage(err, t('reservations.cancelFailed')))
    } finally {
      setCancellingId(null)
    }
  }

  function handleOpenPayment(reservation: Reservation) {
    setActionError(null)
    setPaymentTarget(reservation)
  }

  async function handlePaymentPaid() {
    setPaymentTarget(null)
    await loadReservations()
  }

  return (
    <section className="space-y-6">
      <PageHeader
        index="[05]"
        title={t('reservations.mineTitle')}
        description={t('reservations.mineDescription')}
      />

      {!error ? (
        <ReservationFilterBar filters={filters} onChange={setFilters} />
      ) : null}

      {isLoading ? <ReservationTableSkeleton columns={7} /> : null}

      {error ? (
        <StatusBlock tone="error" title={t('reservations.loadErrorTitle')}>
          {error}
        </StatusBlock>
      ) : null}

      {actionError ? (
        <StatusBlock tone="error">{actionError}</StatusBlock>
      ) : null}

      {!isLoading && !error && reservations.length === 0 ? (
        <StatusBlock>{t('reservations.emptyMine')}</StatusBlock>
      ) : null}

      {!isLoading &&
      !error &&
      reservations.length > 0 &&
      filteredReservations.length === 0 ? (
        <StatusBlock>{t('reservations.noMatchFilters')}</StatusBlock>
      ) : null}

      {!isLoading && !error && filteredReservations.length > 0 ? (
        <div className="space-y-3">
          <div className="of-surface hidden overflow-hidden md:block">
            <table className="min-w-full divide-y divide-[color:var(--of-separator)] text-left text-[0.875rem]">
              <thead className="bg-[color:var(--of-bg)] text-ink-400">
                <tr>
                  <SortableTh
                    label={t('reservations.space')}
                    active={sortKey === 'space'}
                    direction={direction}
                    onClick={() => requestSort('space')}
                  />
                  <SortableTh
                    label={t('reservations.from')}
                    active={sortKey === 'from'}
                    direction={direction}
                    onClick={() => requestSort('from')}
                  />
                  <SortableTh
                    label={t('reservations.to')}
                    active={sortKey === 'to'}
                    direction={direction}
                    onClick={() => requestSort('to')}
                  />
                  <SortableTh
                    label={t('reservations.cost')}
                    active={sortKey === 'cost'}
                    direction={direction}
                    onClick={() => requestSort('cost')}
                  />
                  <SortableTh
                    label={t('common.status')}
                    active={sortKey === 'status'}
                    direction={direction}
                    onClick={() => requestSort('status')}
                  />
                  <SortableTh
                    label={t('reservations.payment')}
                    active={sortKey === 'payment'}
                    direction={direction}
                    onClick={() => requestSort('payment')}
                  />
                  <th className="px-4 py-3 text-right font-mono text-[0.625rem] font-medium uppercase tracking-[0.14em]">
                    {t('common.actions')}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[color:var(--of-separator)]">
                {pagination.items.map((reservation, index) => (
                  <tr
                    key={reservation.id}
                    className={['of-row', staggerRows ? 'of-stagger' : '']
                      .filter(Boolean)
                      .join(' ')}
                    style={
                      staggerRows
                        ? ({ '--of-stagger-i': index } as CSSProperties)
                        : undefined
                    }
                  >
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
                      <PaymentBadge reservation={reservation} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex flex-wrap items-center justify-end gap-2">
                        {canPayReservation(reservation) ? (
                          <button
                            type="button"
                            onClick={() => handleOpenPayment(reservation)}
                            className="of-btn-accent"
                          >
                            {t('reservations.pay')}
                          </button>
                        ) : null}
                        {canCancelReservation(reservation.status) ? (
                          <button
                            type="button"
                            onClick={() => void handleCancel(reservation)}
                            disabled={cancellingId === reservation.id}
                            className="of-btn-danger"
                          >
                            {cancellingId === reservation.id
                              ? t('reservations.cancelling')
                              : t('reservations.cancel')}
                          </button>
                        ) : null}
                        {!canPayReservation(reservation) &&
                        !canCancelReservation(reservation.status) ? (
                          <span className="of-caption">—</span>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-1 gap-3 md:hidden">
            {pagination.items.map((reservation, index) => (
              <article
                key={reservation.id}
                className={[
                  'of-surface space-y-3 p-4',
                  staggerRows ? 'of-stagger' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                style={
                  staggerRows
                    ? ({ '--of-stagger-i': index } as CSSProperties)
                    : undefined
                }
              >
                <div className="flex items-start justify-between gap-3">
                  <h2 className="font-semibold tracking-[-0.01em] text-ink-900">
                    {reservation.spaceName}
                  </h2>
                  <div className="flex flex-col items-end gap-1">
                    <StatusBadge status={reservation.status} />
                    <PaymentBadge reservation={reservation} />
                  </div>
                </div>
                <p className="of-body">
                  {formatDateTime(reservation.startTimeUtc)} —{' '}
                  {formatDateTime(reservation.endTimeUtc)}
                </p>
                <p className="font-mono text-base font-semibold tracking-[-0.01em] text-brand-600">
                  {reservation.totalCostAmount.toFixed(2)} {reservation.currency}
                </p>
                {canPayReservation(reservation) ? (
                  <button
                    type="button"
                    onClick={() => handleOpenPayment(reservation)}
                    className="of-btn-accent w-full"
                  >
                    {t('reservations.payNow')}
                  </button>
                ) : null}
                {canCancelReservation(reservation.status) ? (
                  <button
                    type="button"
                    onClick={() => void handleCancel(reservation)}
                    disabled={cancellingId === reservation.id}
                    className="of-btn-danger w-full"
                  >
                    {cancellingId === reservation.id
                      ? t('reservations.cancelling')
                      : t('reservations.cancel')}
                  </button>
                ) : null}
              </article>
            ))}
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

      {paymentTarget ? (
        <MockPaymentCard
          target={toMockPaymentTarget({
            id: paymentTarget.id,
            spaceName: paymentTarget.spaceName,
            totalCostAmount: paymentTarget.totalCostAmount,
            currency: paymentTarget.currency,
            paymentDueAtUtc: paymentTarget.paymentDueAtUtc,
          })}
          onClose={() => setPaymentTarget(null)}
          onPaid={() => void handlePaymentPaid()}
        />
      ) : null}

      {dialog}
    </section>
  )
}

function StatusBadge({ status }: { status: Reservation['status'] }) {
  const label = getReservationStatusLabel(status).toUpperCase()
  return <span className="of-stamp">{label}</span>
}

function PaymentBadge({ reservation }: { reservation: Reservation }) {
  const status =
    reservation.paymentStatus == null
      ? PaymentStatus.Unpaid
      : Number(reservation.paymentStatus)
  const label = getPaymentStatusLabel(status as Reservation['paymentStatus']).toUpperCase()
  return (
    <span
      className={
        status === PaymentStatus.Unpaid ? 'of-stamp-danger' : 'of-stamp-brand'
      }
    >
      {label}
    </span>
  )
}
