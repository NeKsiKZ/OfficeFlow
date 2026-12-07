import axios from 'axios'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { payReservation } from '../reservationsApi'
import type { Reservation } from '../types'

export interface MockPaymentTarget {
  reservationId: string
  spaceName: string
  totalCostAmount: number
  currency: string
  paymentDueAtUtc: string
}

type MockMethod = 'blik' | 'card'

interface MockPaymentCardProps {
  target: MockPaymentTarget
  onClose: () => void
  onPaid: (reservation: Reservation) => void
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

function formatDateTime(value: string): string {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

export function toMockPaymentTarget(input: {
  reservationId?: string
  id?: string
  spaceName?: string
  totalCostAmount: number
  currency: string
  paymentDueAtUtc: string
}): MockPaymentTarget {
  return {
    reservationId: input.reservationId ?? input.id ?? '',
    spaceName: input.spaceName ?? 'Reservation',
    totalCostAmount: input.totalCostAmount,
    currency: input.currency,
    paymentDueAtUtc: input.paymentDueAtUtc,
  }
}

export function MockPaymentCard({
  target,
  onClose,
  onPaid,
}: MockPaymentCardProps) {
  const { t } = useTranslation()
  const [method, setMethod] = useState<MockMethod>('blik')
  const [blikCode, setBlikCode] = useState('')
  const [cardNumber, setCardNumber] = useState('')
  const [cardholderFirstName, setCardholderFirstName] = useState('')
  const [cardholderLastName, setCardholderLastName] = useState('')
  const [cvv, setCvv] = useState('')
  const [isPaying, setIsPaying] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [phase, setPhase] = useState<'form' | 'processing' | 'success'>('form')

  async function handleConfirmPayment() {
    if (method === 'blik' && blikCode.replace(/\D/g, '').length !== 6) {
      setError(t('payments.validationBlik'))
      return
    }

    if (method === 'card') {
      if (cardNumber.replace(/\s/g, '').length < 12) {
        setError(t('payments.validationCard'))
        return
      }

      if (cardholderFirstName.trim().length < 2) {
        setError(t('payments.validationFirstName'))
        return
      }

      if (cardholderLastName.trim().length < 2) {
        setError(t('payments.validationLastName'))
        return
      }

      if (cvv.replace(/\D/g, '').length !== 3) {
        setError(t('payments.validationCvv'))
        return
      }
    }

    setError(null)
    setIsPaying(true)
    setPhase('processing')

    try {
      // Longer mock PSP wait so the simulation feels like a real charge.
      await new Promise((resolve) => window.setTimeout(resolve, 3200))
      const paid = await payReservation(target.reservationId)
      setPhase('success')
      onPaid(paid)
    } catch (err) {
      setPhase('form')
      setError(getApiErrorMessage(err, t('payments.failed')))
    } finally {
      setIsPaying(false)
    }
  }

  return (
    <>
      <button
        type="button"
        className="of-scrim"
        aria-label={t('payments.closeAria')}
        onClick={onClose}
        style={{ zIndex: 60 }}
      />
      <aside
        className="of-drawer of-enter"
        aria-label={t('payments.mockTitle')}
        role="dialog"
        aria-modal="true"
        style={{ zIndex: 61 }}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[color:var(--of-separator)] px-5 py-4">
          <div className="min-w-0">
            <p className="of-section-index">[ LEDGER / PAY ]</p>
            <h2 className="of-title mt-1 truncate">{t('payments.mockTitle')}</h2>
            <p className="mt-1 font-mono text-[0.6875rem] uppercase tracking-[0.12em] text-ink-400">
              {t('payments.mockSubtitle')}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="of-btn-ghost shrink-0 px-2.5 py-1.5 text-[0.8125rem]"
          >
            {t('common.close')}
          </button>
        </div>

        <div className="of-sheet-body flex-1 space-y-4 px-5 py-4">
          <div className="of-grid-frame grid-cols-1">
            <div className="of-grid-cell space-y-2 p-4">
              <p className="of-caption">{t('payments.space')}</p>
              <p className="text-[0.9375rem] font-medium text-ink-900">
                {target.spaceName}
              </p>
              <p className="of-caption pt-2">{t('payments.amountDue')}</p>
              <p className="of-ledger-num font-display text-2xl font-semibold tracking-[-0.02em] text-brand-600">
                {target.totalCostAmount.toFixed(2)} {target.currency}
              </p>
              <p className="of-caption pt-2">
                {t('payments.payBy', {
                  date: formatDateTime(target.paymentDueAtUtc),
                })}
              </p>
            </div>
          </div>

          {phase === 'success' ? (
            <div className="of-alert-success space-y-2" role="status">
              <p className="font-mono text-[0.6875rem] uppercase tracking-[0.14em]">
                ■ PAID
              </p>
              <p>{t('payments.completed')}</p>
            </div>
          ) : null}

          {phase === 'processing' ? (
            <div className="of-grid-cell space-y-2 border border-[color:var(--of-separator)] p-4">
              <p className="of-caption">{t('payments.gateway')}</p>
              <p className="font-mono text-sm uppercase tracking-[0.12em] text-ink-900">
                {t('payments.contacting')}
              </p>
            </div>
          ) : null}

          {phase === 'form' ? (
            <>
              <div className="space-y-2">
                <p className="of-label">{t('payments.method')}</p>
                <div className="of-grid-frame grid-cols-2">
                  <button
                    type="button"
                    className={
                      method === 'blik'
                        ? 'of-grid-cell of-grid-cell-interactive border border-[color:var(--of-accent)] p-3 text-left'
                        : 'of-grid-cell of-grid-cell-interactive p-3 text-left'
                    }
                    onClick={() => setMethod('blik')}
                  >
                    <span className="of-stamp-brand">BLIK</span>
                    <p className="of-caption mt-2">{t('payments.blikHint')}</p>
                  </button>
                  <button
                    type="button"
                    className={
                      method === 'card'
                        ? 'of-grid-cell of-grid-cell-interactive border border-[color:var(--of-accent)] p-3 text-left'
                        : 'of-grid-cell of-grid-cell-interactive p-3 text-left'
                    }
                    onClick={() => setMethod('card')}
                  >
                    <span className="of-stamp">CARD</span>
                    <p className="of-caption mt-2">{t('payments.cardHint')}</p>
                  </button>
                </div>
              </div>

              {method === 'blik' ? (
                <label className="block space-y-1.5">
                  <span className="of-label">{t('payments.blikCode')}</span>
                  <input
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    placeholder="123456"
                    value={blikCode}
                    onChange={(event) =>
                      setBlikCode(event.target.value.replace(/\D/g, '').slice(0, 6))
                    }
                    className="of-field font-mono tracking-[0.2em]"
                  />
                </label>
              ) : (
                <div className="space-y-3">
                  <label className="block space-y-1.5">
                    <span className="of-label">{t('payments.cardNumber')}</span>
                    <input
                      inputMode="numeric"
                      autoComplete="cc-number"
                      placeholder="4111 1111 1111 1111"
                      value={cardNumber}
                      onChange={(event) => {
                        const digits = event.target.value
                          .replace(/\D/g, '')
                          .slice(0, 16)
                        const groups = digits.match(/.{1,4}/g)
                        setCardNumber(groups ? groups.join(' ') : digits)
                      }}
                      className="of-field font-mono tracking-[0.08em]"
                    />
                  </label>

                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <label className="block space-y-1.5">
                        <span className="of-label">{t('payments.firstName')}</span>
                        <input
                          autoComplete="cc-given-name"
                          placeholder="Jan"
                          value={cardholderFirstName}
                          onChange={(event) =>
                            setCardholderFirstName(event.target.value)
                          }
                          className="of-field w-full min-w-0"
                        />
                      </label>
                      <label className="block space-y-1.5">
                        <span className="of-label">{t('payments.lastName')}</span>
                        <input
                          autoComplete="cc-family-name"
                          placeholder="Kowalski"
                          value={cardholderLastName}
                          onChange={(event) =>
                            setCardholderLastName(event.target.value)
                          }
                          className="of-field w-full min-w-0"
                        />
                      </label>
                    </div>
                    <label className="block max-w-[5.5rem] space-y-1.5">
                      <span className="of-label">{t('payments.cvv')}</span>
                      <input
                        inputMode="numeric"
                        autoComplete="cc-csc"
                        maxLength={3}
                        placeholder="123"
                        value={cvv}
                        onChange={(event) =>
                          setCvv(
                            event.target.value.replace(/\D/g, '').slice(0, 3),
                          )
                        }
                        className="of-field w-full font-mono tracking-[0.16em]"
                      />
                    </label>
                  </div>
                </div>
              )}

              <p className="of-caption">{t('payments.hint')}</p>

              {error ? (
                <div className="of-alert-error" role="alert">
                  {error}
                </div>
              ) : null}
            </>
          ) : null}
        </div>

        <div className="space-y-2 border-t border-[color:var(--of-separator)] px-5 py-4">
          {phase === 'success' ? (
            <button
              type="button"
              className="of-btn-primary w-full py-3.5"
              onClick={onClose}
            >
              {t('payments.done')}
            </button>
          ) : (
            <>
              <button
                type="button"
                className="of-btn-accent w-full py-3.5"
                disabled={isPaying || phase === 'processing'}
                onClick={() => void handleConfirmPayment()}
              >
                {isPaying || phase === 'processing'
                  ? t('payments.processing')
                  : t('payments.payAmount', {
                      amount: target.totalCostAmount.toFixed(2),
                      currency: target.currency,
                    })}
              </button>
              <button
                type="button"
                className="of-btn-secondary w-full"
                disabled={isPaying}
                onClick={onClose}
              >
                {t('common.cancel')}
              </button>
            </>
          )}
        </div>
      </aside>
    </>
  )
}
