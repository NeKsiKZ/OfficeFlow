import axios from 'axios'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import {
  resolveLocalized,
  resolveLocalizedOptional,
} from '../../../i18n/localizedContent'
import {
  buildMonthlyPeriodIso,
  defaultHourlyEndValue,
  defaultHourlyStartValue,
  defaultRoomStartDateValue,
  estimateHourlySpaceCost,
  estimateMonthlySpaceCost,
  formatUtcDateLabel,
  isMonthlySpace,
  monthOptions,
  ROOM_MAX_MONTHS,
  toDateInputValue,
  validateHourlyPeriod,
  validateMonthlyPeriod,
} from '../../reservations/period'
import {
  MockPaymentCard,
  toMockPaymentTarget,
} from '../../reservations/components/MockPaymentCard'
import { createReservation } from '../../reservations/reservationsApi'
import {
  canPayReservation,
  PaymentStatus,
  type CreateReservationResult,
  type Reservation,
  type ReservationStatus,
} from '../../reservations/types'
import { fetchServices } from '../../services/servicesApi'
import {
  formatServicePrice,
  serviceAppliesToSpace,
  type AdditionalService,
} from '../../services/types'
import { getTenants } from '../../tenants/tenantsApi'
import { getTenantDisplayName, type Tenant } from '../../tenants/types'
import { formatFloorLabel } from '../floors'
import { formatSpaceRate, getSpaceTypeLabel, type Space } from '../types'

function normalizeCreateResult(
  raw: CreateReservationResult & Record<string, unknown>,
): CreateReservationResult {
  const reservationId =
    raw.reservationId ??
    (typeof raw.ReservationId === 'string' ? raw.ReservationId : undefined)
  const paymentStatusRaw =
    raw.paymentStatus ?? raw.PaymentStatus ?? PaymentStatus.Unpaid
  const paymentDueAtUtc =
    raw.paymentDueAtUtc ??
    (typeof raw.PaymentDueAtUtc === 'string' ? raw.PaymentDueAtUtc : undefined)
  const paidAtUtc =
    raw.paidAtUtc ??
    (typeof raw.PaidAtUtc === 'string' ? raw.PaidAtUtc : null) ??
    null

  return {
    ...raw,
    reservationId: reservationId ?? raw.reservationId,
    paymentStatus: Number(paymentStatusRaw) as PaymentStatus,
    paymentDueAtUtc: paymentDueAtUtc ?? new Date().toISOString(),
    paidAtUtc: paidAtUtc as string | null,
  }
}

interface SpaceDetailsPanelProps {
  space: Space | null
  onClose: () => void
  onReservationCreated?: (result: CreateReservationResult) => void
}

type PanelMode = 'details' | 'form'

function getApiErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as
      | { message?: string; errors?: string[] }
      | undefined

    if (data?.errors?.length) {
      return data.errors.join(' ')
    }

    if (data?.message) {
      return data.message
    }

    return error.message
  }

  if (error instanceof Error) {
    return error.message
  }

  return ''
}

export function SpaceDetailsPanel({
  space,
  onClose,
  onReservationCreated,
}: SpaceDetailsPanelProps) {
  const { t, i18n } = useTranslation()
  const isOpen = space != null
  const monthly = space ? isMonthlySpace(space) : false

  const [mode, setMode] = useState<PanelMode>('details')
  const [tenants, setTenants] = useState<Tenant[]>([])
  const [tenantsError, setTenantsError] = useState<string | null>(null)
  const [isLoadingTenants, setIsLoadingTenants] = useState(false)
  const [services, setServices] = useState<AdditionalService[]>([])
  const [servicesError, setServicesError] = useState<string | null>(null)
  const [isLoadingServices, setIsLoadingServices] = useState(false)
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([])
  const [tenantId, setTenantId] = useState('')
  const [startTime, setStartTime] = useState(defaultHourlyStartValue)
  const [endTime, setEndTime] = useState(defaultHourlyEndValue)
  const [roomStartDate, setRoomStartDate] = useState(defaultRoomStartDateValue)
  const [monthCount, setMonthCount] = useState(1)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [createdReservation, setCreatedReservation] =
    useState<CreateReservationResult | null>(null)
  const [showPaymentCard, setShowPaymentCard] = useState(false)
  const [paySuccessMessage, setPaySuccessMessage] = useState<string | null>(
    null,
  )

  useEffect(() => {
    setMode('details')
    setTenantId('')
    setStartTime(defaultHourlyStartValue())
    setEndTime(defaultHourlyEndValue())
    setRoomStartDate(defaultRoomStartDateValue())
    setMonthCount(1)
    setSelectedServiceIds([])
    setSubmitError(null)
    setSuccessMessage(null)
    setCreatedReservation(null)
    setShowPaymentCard(false)
    setPaySuccessMessage(null)
    setTenantsError(null)
    setServicesError(null)
  }, [space?.id])

  useEffect(() => {
    if (!isOpen || mode !== 'form') {
      return
    }

    let isActive = true

    async function loadFormData() {
      setIsLoadingTenants(true)
      setIsLoadingServices(true)
      setTenantsError(null)
      setServicesError(null)

      try {
        const [tenantData, serviceData] = await Promise.all([
          getTenants(),
          fetchServices(),
        ])

        if (!isActive) {
          return
        }

        const activeTenants = tenantData.filter((tenant) => tenant.isActive)
        setTenants(activeTenants)
        setServices(serviceData)

        if (activeTenants.length > 0) {
          setTenantId((current) => current || activeTenants[0].id)
        }
      } catch (error) {
        if (isActive) {
          const message =
            getApiErrorMessage(error) || t('spaces.createFailedReservation')
          setTenantsError(message)
          setServicesError(message)
          setTenants([])
          setServices([])
        }
      } finally {
        if (isActive) {
          setIsLoadingTenants(false)
          setIsLoadingServices(false)
        }
      }
    }

    void loadFormData()

    return () => {
      isActive = false
    }
  }, [isOpen, mode, t])

  const monthlyPeriodPreview = useMemo(() => {
    if (!monthly) {
      return null
    }

    try {
      return buildMonthlyPeriodIso(roomStartDate, monthCount)
    } catch {
      return null
    }
  }, [monthly, roomStartDate, monthCount])

  const availableServices = space
    ? services.filter((service) => serviceAppliesToSpace(service, space.type))
    : []

  const serviceUnitTotal = availableServices
    .filter((service) => selectedServiceIds.includes(service.id))
    .reduce((sum, service) => sum + service.price, 0)

  // Rooms: add-on prices are monthly; hourly bookings charge once per reservation.
  const selectedServicesTotal = monthly
    ? serviceUnitTotal * monthCount
    : serviceUnitTotal

  const estimatedSpaceCost = useMemo(() => {
    if (!space) {
      return null
    }

    if (monthly) {
      return estimateMonthlySpaceCost(space, monthCount)
    }

    return estimateHourlySpaceCost(space, startTime, endTime)
  }, [space, monthly, monthCount, startTime, endTime])

  const estimatedTotal =
    estimatedSpaceCost == null
      ? null
      : estimatedSpaceCost + selectedServicesTotal

  function toggleService(serviceId: string) {
    setSelectedServiceIds((current) =>
      current.includes(serviceId)
        ? current.filter((id) => id !== serviceId)
        : [...current, serviceId],
    )
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!space) {
      return
    }

    setIsSubmitting(true)
    setSubmitError(null)
    setSuccessMessage(null)

    try {
      let startIso: string
      let endIso: string

      if (isMonthlySpace(space)) {
        const validationError = validateMonthlyPeriod(roomStartDate, monthCount)
        if (validationError) {
          setSubmitError(validationError)
          return
        }

        const period = buildMonthlyPeriodIso(roomStartDate, monthCount)
        startIso = period.startTime
        endIso = period.endTime
      } else {
        const validationError = validateHourlyPeriod(startTime, endTime)
        if (validationError) {
          setSubmitError(validationError)
          return
        }

        startIso = new Date(startTime).toISOString()
        endIso = new Date(endTime).toISOString()
      }

      const created = normalizeCreateResult(
        (await createReservation({
          spaceId: space.id,
          tenantId,
          startTime: startIso,
          endTime: endIso,
          serviceIds: selectedServiceIds,
        })) as CreateReservationResult & Record<string, unknown>,
      )

      setCreatedReservation(created)
      setShowPaymentCard(false)
      setPaySuccessMessage(null)
      setSuccessMessage(t('spaces.createdPayNow'))
      setMode('details')
      setTenantId('')
      setSelectedServiceIds([])
      setStartTime(defaultHourlyStartValue())
      setEndTime(defaultHourlyEndValue())
      setRoomStartDate(defaultRoomStartDateValue())
      setMonthCount(1)
      onReservationCreated?.(created)
    } catch (error) {
      setSubmitError(
        getApiErrorMessage(error) || t('spaces.createFailedReservation'),
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  function handlePaymentPaid(paid: Reservation) {
    if (!createdReservation) {
      return
    }

    setCreatedReservation({
      ...createdReservation,
      paymentStatus: paid.paymentStatus,
      paymentDueAtUtc: paid.paymentDueAtUtc,
      paidAtUtc: paid.paidAtUtc,
      status: paid.status,
    })
    setPaySuccessMessage(t('spaces.paymentCompleted'))
    setSuccessMessage(t('spaces.createdAndPaid'))
    setShowPaymentCard(false)
  }

  function handleClose() {
    setMode('details')
    setSuccessMessage(null)
    setSubmitError(null)
    setCreatedReservation(null)
    setShowPaymentCard(false)
    setPaySuccessMessage(null)
    onClose()
  }

  if (!isOpen) {
    return null
  }

  return (
    <>
      <button
        type="button"
        className="of-scrim"
        aria-label={t('spaces.detailCloseAria')}
        onClick={handleClose}
      />
      <aside
        className="of-drawer of-enter"
        aria-label={t('spaces.detailSummaryAria')}
        role="dialog"
        aria-modal="true"
      >
        <div className="flex items-start justify-between gap-3 border-b border-[color:var(--of-separator)] px-5 py-4">
          <div className="min-w-0">
            <p className="of-section-index">[ DRAWING / DETAIL ]</p>
            <h2 className="of-title mt-1 truncate">
              {mode === 'form' ? t('spaces.newReservation') : space.name}
            </h2>
            <p className="mt-1 font-mono text-[0.6875rem] uppercase tracking-[0.12em] text-ink-400">
              {space.code}
              {space.areaSquareMeters != null
                ? ` // ${space.areaSquareMeters}m²`
                : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="of-btn-ghost shrink-0 px-2.5 py-1.5 text-[0.8125rem]"
          >
            {t('common.close')}
          </button>
        </div>

        <>
          <div className="of-sheet-body flex-1 space-y-4 px-5 py-4">
            {successMessage ? (
              <div className="of-alert-success" role="status">
                {successMessage}
              </div>
            ) : null}

            {createdReservation &&
            canPayReservation({
              status: createdReservation.status as ReservationStatus,
              paymentStatus: createdReservation.paymentStatus,
              paymentDueAtUtc: createdReservation.paymentDueAtUtc,
            }) ? (
              <div className="of-grid-frame grid-cols-1">
                <div className="of-grid-cell space-y-2 p-4">
                  <p className="of-caption">
                    {t('spaces.paymentDueBy', {
                      date: new Intl.DateTimeFormat(undefined, {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      }).format(new Date(createdReservation.paymentDueAtUtc)),
                    })}
                  </p>
                  <p className="font-mono text-base font-semibold tracking-[-0.01em] text-brand-600">
                    {createdReservation.totalCostAmount.toFixed(2)}{' '}
                    {createdReservation.currency}
                  </p>
                </div>
              </div>
            ) : null}

            {paySuccessMessage ? (
              <div className="of-alert-success" role="status">
                {paySuccessMessage}
              </div>
            ) : null}

            <div className="flex flex-wrap gap-2">
              {space.isActive ? (
                <span className="of-stamp">■ AVAILABLE</span>
              ) : (
                <span className="of-stamp-danger">OCCUPIED</span>
              )}
              <span className="of-stamp-brand">
                {getSpaceTypeLabel(space.type).toUpperCase()}
              </span>
            </div>

            <div className="space-y-3 border-t border-[color:var(--of-separator)] pt-4">
              <DetailRow
                label={t('common.type')}
                value={getSpaceTypeLabel(space.type)}
              />
              <DetailRow label={t('common.code')} value={space.code} />
              <DetailRow
                label={t('common.floor')}
                value={formatFloorLabel(space.floorNumber)}
              />
              <DetailRow
                label={t('spaces.rate')}
                value={formatSpaceRate(space)}
                emphasis
              />
            </div>

            {mode === 'details' ? (
              <div className="space-y-3 border-t border-[color:var(--of-separator)] pt-4">
                {space.description ? (
                  <DetailRow
                    label={t('common.description')}
                    value={space.description}
                  />
                ) : null}
                {space.capacity != null ? (
                  <DetailRow
                    label={t('spaces.capacity')}
                    value={t('spaces.people', { count: space.capacity })}
                  />
                ) : null}
                {space.areaSquareMeters != null ? (
                  <DetailRow
                    label={t('spaces.area')}
                    value={`${space.areaSquareMeters} m²`}
                  />
                ) : null}
                {space.spotNumber ? (
                  <DetailRow label={t('spaces.spot')} value={space.spotNumber} />
                ) : null}
                <DetailRow
                  label={t('common.status')}
                  value={
                    space.isActive ? t('common.available') : t('common.inactive')
                  }
                />
              </div>
            ) : (
              <form
                id="reservation-form"
                className="space-y-4 border-t border-[color:var(--of-separator)] pt-4"
                onSubmit={handleSubmit}
              >
                <label className="block space-y-1.5">
                  <span className="of-label">{t('spaces.tenant')}</span>
                  <select
                    required
                    value={tenantId}
                    onChange={(event) => setTenantId(event.target.value)}
                    disabled={isLoadingTenants || tenants.length === 0}
                    className="of-field"
                  >
                    {isLoadingTenants ? (
                      <option value="">{t('spaces.loadingTenants')}</option>
                    ) : null}
                    {!isLoadingTenants && tenants.length === 0 ? (
                      <option value="">{t('spaces.noTenants')}</option>
                    ) : null}
                    {tenants.map((tenant) => (
                      <option key={tenant.id} value={tenant.id}>
                        {getTenantDisplayName(tenant)} — {tenant.email}
                      </option>
                    ))}
                  </select>
                </label>

                {tenantsError ? (
                  <p className="of-alert-error">{tenantsError}</p>
                ) : null}

                {monthly ? (
                  <>
                    <p className="of-caption">{t('spaces.roomBillingHint')}</p>

                    <label className="block space-y-1.5">
                      <span className="of-label">{t('spaces.startDate')}</span>
                      <input
                        required
                        type="date"
                        value={roomStartDate}
                        min={toDateInputValue(new Date())}
                        onChange={(event) =>
                          setRoomStartDate(event.target.value)
                        }
                        className="of-field"
                      />
                    </label>

                    <label className="block space-y-1.5">
                      <span className="of-label">{t('spaces.duration')}</span>
                      <select
                        required
                        value={monthCount}
                        onChange={(event) =>
                          setMonthCount(Number(event.target.value))
                        }
                        className="of-field"
                      >
                        {monthOptions(ROOM_MAX_MONTHS).map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </label>

                    {monthlyPeriodPreview ? (
                      <div className="of-alert-info space-y-1">
                        <p>
                          {t('spaces.endsUtc', {
                            date: formatUtcDateLabel(
                              monthlyPeriodPreview.endTime,
                            ),
                          })}
                        </p>
                        {estimatedTotal != null ? (
                          <p>
                            {t('spaces.estimatedTotal', {
                              amount: estimatedTotal.toFixed(2),
                              currency: space.currency ?? 'PLN',
                            })}
                          </p>
                        ) : null}
                      </div>
                    ) : null}
                  </>
                ) : (
                  <>
                    <p className="of-caption">{t('spaces.hourlyBillingHint')}</p>

                    <label className="block space-y-1.5">
                      <span className="of-label">{t('spaces.start')}</span>
                      <input
                        required
                        type="datetime-local"
                        value={startTime}
                        onChange={(event) => setStartTime(event.target.value)}
                        className="of-field"
                      />
                    </label>

                    <label className="block space-y-1.5">
                      <span className="of-label">{t('spaces.end')}</span>
                      <input
                        required
                        type="datetime-local"
                        value={endTime}
                        min={startTime}
                        onChange={(event) => setEndTime(event.target.value)}
                        className="of-field"
                      />
                    </label>

                    {estimatedTotal != null ? (
                      <div className="of-alert-info">
                        {t('spaces.estimatedTotal', {
                          amount: estimatedTotal.toFixed(2),
                          currency: space.currency ?? 'PLN',
                        })}
                      </div>
                    ) : null}
                  </>
                )}

                <fieldset className="space-y-2">
                  <legend className="of-label">
                    {t('spaces.additionalServices')}
                  </legend>
                  {isLoadingServices ? (
                    <p className="of-caption">{t('spaces.loadingServices')}</p>
                  ) : null}
                  {servicesError ? (
                    <p className="of-alert-error">{servicesError}</p>
                  ) : null}
                  {!isLoadingServices &&
                  !servicesError &&
                  availableServices.length === 0 ? (
                    <p className="of-caption">
                      {t('spaces.noOptionalServices')}
                    </p>
                  ) : null}
                  {!isLoadingServices && availableServices.length > 0 ? (
                    <div className="space-y-2">
                      {availableServices.map((service) => {
                        const checked = selectedServiceIds.includes(service.id)
                        return (
                          <label
                            key={service.id}
                            className="flex cursor-pointer items-start gap-3 border border-[color:var(--of-separator)] bg-[color:var(--of-bg)] px-3 py-2.5"
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleService(service.id)}
                              className="mt-1 h-4 w-4 accent-brand-600"
                            />
                            <span className="min-w-0 flex-1">
                              <span className="block text-[0.9375rem] font-medium tracking-[-0.01em] text-ink-900">
                                {resolveLocalized(
                                  service.nameEn,
                                  service.namePl,
                                  i18n.language,
                                )}{' '}
                                —{' '}
                                {formatServicePrice(service, {
                                  perMonth: monthly,
                                })}
                              </span>
                              {resolveLocalizedOptional(
                                service.descriptionEn,
                                service.descriptionPl,
                                i18n.language,
                              ) ? (
                                <span className="of-caption mt-0.5 block">
                                  {resolveLocalizedOptional(
                                    service.descriptionEn,
                                    service.descriptionPl,
                                    i18n.language,
                                  )}
                                </span>
                              ) : null}
                            </span>
                          </label>
                        )
                      })}
                      {selectedServiceIds.length > 0 ? (
                        <p className="of-caption pt-1">
                          {t('spaces.selectedAddons', {
                            amount: selectedServicesTotal.toFixed(2),
                            currency: 'PLN',
                          })}
                          {monthly ? (
                            <span>
                              {' '}
                              ({serviceUnitTotal.toFixed(2)}
                              {t('spaces.monthsShort', { count: monthCount })})
                            </span>
                          ) : null}
                        </p>
                      ) : null}
                    </div>
                  ) : null}
                </fieldset>

                {submitError ? (
                  <p className="of-alert-error">{submitError}</p>
                ) : null}
              </form>
            )}
          </div>

          <div className="space-y-2 border-t border-[color:var(--of-separator)] px-5 py-4">
            {mode === 'details' &&
            createdReservation &&
            canPayReservation({
              status: createdReservation.status as ReservationStatus,
              paymentStatus: createdReservation.paymentStatus,
              paymentDueAtUtc: createdReservation.paymentDueAtUtc,
            }) ? (
              <>
                <button
                  type="button"
                  className="of-btn-accent w-full py-3.5"
                  disabled={!createdReservation.reservationId}
                  onClick={() => setShowPaymentCard(true)}
                >
                  {t('spaces.payNowAmount', {
                    amount: createdReservation.totalCostAmount.toFixed(2),
                    currency: createdReservation.currency,
                  })}
                </button>
                <p className="of-caption text-center">
                  {t('spaces.dueBy', {
                    date: new Intl.DateTimeFormat(undefined, {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    }).format(new Date(createdReservation.paymentDueAtUtc)),
                  })}
                </p>
                <button
                  type="button"
                  disabled={!space.isActive}
                  onClick={() => {
                    setSuccessMessage(null)
                    setSubmitError(null)
                    setMode('form')
                  }}
                  className="of-btn-secondary w-full"
                >
                  {t('spaces.reserveAnother')}
                </button>
              </>
            ) : mode === 'details' ? (
              <button
                type="button"
                disabled={!space.isActive}
                onClick={() => {
                  setSuccessMessage(null)
                  setSubmitError(null)
                  setCreatedReservation(null)
                  setShowPaymentCard(false)
                  setPaySuccessMessage(null)
                  setMode('form')
                }}
                className="of-btn-accent w-full py-3.5"
              >
                {t('spaces.reserve')}
              </button>
            ) : (
              <>
                <button
                  type="submit"
                  form="reservation-form"
                  disabled={
                    isSubmitting ||
                    isLoadingTenants ||
                    !tenantId ||
                    tenants.length === 0
                  }
                  className="of-btn-accent w-full py-3.5"
                >
                  {isSubmitting
                    ? t('common.saving')
                    : t('spaces.confirmReservation')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('details')
                    setSubmitError(null)
                  }}
                  className="of-btn-secondary w-full"
                >
                  {t('common.cancel')}
                </button>
              </>
            )}
          </div>
        </>
      </aside>

      {showPaymentCard && createdReservation ? (
        <MockPaymentCard
          target={toMockPaymentTarget({
            reservationId: createdReservation.reservationId,
            spaceName: space.name,
            totalCostAmount: createdReservation.totalCostAmount,
            currency: createdReservation.currency,
            paymentDueAtUtc: createdReservation.paymentDueAtUtc,
          })}
          onClose={() => setShowPaymentCard(false)}
          onPaid={handlePaymentPaid}
        />
      ) : null}
    </>
  )
}

function DetailRow({
  label,
  value,
  emphasis = false,
}: {
  label: string
  value: string
  emphasis?: boolean
}) {
  return (
    <div>
      <p className="of-caption">{label}</p>
      <p
        className={
          emphasis
            ? 'mt-1 text-lg font-semibold tracking-[-0.015em] text-brand-600'
            : 'mt-1 text-[0.9375rem] text-ink-900'
        }
      >
        {value}
      </p>
    </div>
  )
}
