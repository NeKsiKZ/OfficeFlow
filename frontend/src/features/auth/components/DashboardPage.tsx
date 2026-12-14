import { useMemo, useState, type CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import i18n from '../../../i18n/i18n'
import { PageHeader } from '../../../components/ui/PageHeader'
import { LedgerSkeleton } from '../../../components/ui/Skeletons'
import { StatusBlock } from '../../../components/ui/StatusBlock'
import { useManagerStats } from '../../reports/hooks/useManagerStats'
import {
  MANAGER_STATS_DAILY_SERIES_MAX_DAYS,
  MANAGER_STATS_MAX_RANGE_MONTHS,
  type ManagerStats,
  type ManagerStatsFilters,
} from '../../reports/types'

type RangePreset = 'all' | '30d' | 'month' | 'custom'

function toIsoDateStart(date: Date): string {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  ).toISOString()
}

function toIsoDateEnd(date: Date): string {
  return new Date(
    Date.UTC(
      date.getUTCFullYear(),
      date.getUTCMonth(),
      date.getUTCDate(),
      23,
      59,
      59,
      999,
    ),
  ).toISOString()
}

function toDateInputValue(isoOrDate: Date): string {
  const pad = (value: number) => value.toString().padStart(2, '0')
  return `${isoOrDate.getUTCFullYear()}-${pad(isoOrDate.getUTCMonth() + 1)}-${pad(isoOrDate.getUTCDate())}`
}

function parseDateInput(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null
  }

  const [year, month, day] = value.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day))
}

function inclusiveMonthSpan(from: Date, to: Date): number {
  return (
    (to.getUTCFullYear() - from.getUTCFullYear()) * 12 +
    to.getUTCMonth() -
    from.getUTCMonth() +
    1
  )
}

function buildPresetRange(preset: Exclude<RangePreset, 'custom'>): {
  filters: ManagerStatsFilters
  fromDate: string
  toDate: string
} {
  const now = new Date()
  const toDate = toDateInputValue(now)

  if (preset === 'all') {
    const from = new Date(
      Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth() - (MANAGER_STATS_MAX_RANGE_MONTHS - 1),
        1,
      ),
    )
    return {
      filters: {
        fromUtc: toIsoDateStart(from),
        toUtc: now.toISOString(),
      },
      fromDate: toDateInputValue(from),
      toDate,
    }
  }

  if (preset === 'month') {
    const from = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1))
    return {
      filters: {
        fromUtc: toIsoDateStart(from),
        toUtc: now.toISOString(),
      },
      fromDate: toDateInputValue(from),
      toDate,
    }
  }

  const from = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
  return {
    filters: {
      fromUtc: from.toISOString(),
      toUtc: now.toISOString(),
    },
    fromDate: toDateInputValue(from),
    toDate,
  }
}

function formatMoney(amount: number, currency: string): string {
  return `${amount.toFixed(2)} ${currency}`
}

function formatCompactAmount(amount: number): string {
  if (amount >= 1_000_000) {
    return `${(amount / 1_000_000).toFixed(1)}M`
  }
  if (amount >= 10_000) {
    return `${Math.round(amount / 1000)}k`
  }
  if (amount >= 1000) {
    return `${(amount / 1000).toFixed(1)}k`
  }
  return amount.toFixed(0)
}

function seriesStats(values: number[]): {
  max: number
  avg: number
  median: number
  min: number
} {
  if (values.length === 0) {
    return { max: 0, avg: 0, median: 0, min: 0 }
  }

  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  const median =
    sorted.length % 2 === 0
      ? (sorted[mid - 1] + sorted[mid]) / 2
      : sorted[mid]

  return {
    max: sorted[sorted.length - 1],
    avg: values.reduce((sum, value) => sum + value, 0) / values.length,
    median,
    min: sorted[0],
  }
}

function formatDelta(current: number, previous: number): string {
  if (previous <= 0) {
    return current > 0 ? i18n.t('ledger.deltaNew') : '[ 0.0% ]'
  }
  const pct = ((current - previous) / previous) * 100
  const sign = pct >= 0 ? '+' : ''
  return `[ ${sign}${pct.toFixed(1)}% ]`
}

function chartAxisLabel(label: string, granularity: string): string {
  if (granularity === 'day') {
    // yyyy-MM-dd → DD
    return label.slice(8)
  }

  // yyyy-MM → MM'YY
  const [year, month] = label.split('-')
  return `${month}'${year.slice(2)}`
}

export function DashboardPage() {
  const { t } = useTranslation()
  const initial = useMemo(() => buildPresetRange('month'), [])

  const [preset, setPreset] = useState<RangePreset>('month')
  const [fromDate, setFromDate] = useState(initial.fromDate)
  const [toDate, setToDate] = useState(initial.toDate)
  const [rangeError, setRangeError] = useState<string | null>(null)
  const [appliedFilters, setAppliedFilters] = useState<ManagerStatsFilters>(
    initial.filters,
  )

  const { stats, isLoading, error, refetch } = useManagerStats(appliedFilters)

  const rangePresets = useMemo(
    () =>
      [
        ['month', t('ledger.thisMonth')] as const,
        ['30d', t('ledger.days30')] as const,
        ['all', t('ledger.allTime')] as const,
      ],
    [t],
  )

  function applyPreset(next: Exclude<RangePreset, 'custom'>) {
    const built = buildPresetRange(next)
    setPreset(next)
    setRangeError(null)
    setFromDate(built.fromDate)
    setToDate(built.toDate)
    setAppliedFilters(built.filters)
  }

  function applyCustomRange() {
    const from = parseDateInput(fromDate)
    const to = parseDateInput(toDate)

    if (!from || !to || from > to) {
      setRangeError(t('ledger.rangeInvalid'))
      return
    }

    const span = inclusiveMonthSpan(from, to)
    if (span > MANAGER_STATS_MAX_RANGE_MONTHS) {
      setRangeError(
        t('ledger.rangeTooLong', { months: MANAGER_STATS_MAX_RANGE_MONTHS }),
      )
      return
    }

    setRangeError(null)
    setPreset('custom')
    setAppliedFilters({
      fromUtc: toIsoDateStart(from),
      toUtc: toIsoDateEnd(to),
    })
  }

  return (
    <section className="space-y-0">
      <PageHeader
        index="[ LEDGER / 05 ]"
        title={t('ledger.title')}
        description={t('ledger.description')}
      />

      <div className="of-enter-delayed -mt-px flex min-h-12 items-stretch border border-[color:var(--of-separator)] bg-[color:var(--of-bg-solid)]">
        <div
          className="flex shrink-0 items-stretch"
          role="group"
          aria-label={t('ledger.reportPeriod')}
        >
          {rangePresets.map(([value, label], i) => (
            <button
              key={value}
              type="button"
              onClick={() => applyPreset(value)}
              className={[
                'of-nav-pill h-auto min-h-12 border-0 px-3 text-[0.6875rem]',
                i > 0 ? 'border-l border-[color:var(--of-separator)]' : '',
                preset === value ? 'of-nav-active' : '',
              ].join(' ')}
            >
              {label}
            </button>
          ))}
        </div>

        <label className="flex min-h-12 items-center gap-2 border-l border-[color:var(--of-separator)] px-3">
          <span className="of-caption shrink-0">{t('ledger.from')}</span>
          <input
            type="date"
            value={fromDate}
            onChange={(event) => {
              setFromDate(event.target.value)
              setPreset('custom')
            }}
            className="of-field min-w-[9.5rem] border-0 bg-transparent py-1.5 shadow-none focus:shadow-none"
          />
        </label>

        <label className="flex min-h-12 items-center gap-2 border-l border-[color:var(--of-separator)] px-3">
          <span className="of-caption shrink-0">{t('ledger.to')}</span>
          <input
            type="date"
            value={toDate}
            onChange={(event) => {
              setToDate(event.target.value)
              setPreset('custom')
            }}
            className="of-field min-w-[9.5rem] border-0 bg-transparent py-1.5 shadow-none focus:shadow-none"
          />
        </label>

        <button
          type="button"
          onClick={applyCustomRange}
          className="of-btn-secondary min-h-12 shrink-0 rounded-none border-0 border-l border-[color:var(--of-separator)]"
        >
          {t('ledger.applyRange')}
        </button>

        <p className="flex min-h-12 flex-1 items-center border-l border-[color:var(--of-separator)] px-3 font-mono text-[0.625rem] uppercase tracking-[0.12em] text-ink-400">
          {t('ledger.maxRangeHint', {
            months: MANAGER_STATS_MAX_RANGE_MONTHS,
            days: MANAGER_STATS_DAILY_SERIES_MAX_DAYS,
          })}
        </p>
      </div>

      {rangeError ? (
        <p
          className="of-alert-error border border-t-0 border-[color:var(--of-separator)]"
          role="alert"
        >
          {rangeError}
        </p>
      ) : null}

      <div className="pt-6">
        {isLoading ? <LedgerSkeleton /> : null}

        {error ? (
          <StatusBlock
            tone="error"
            title={t('ledger.loadErrorTitle')}
            action={
              <button
                type="button"
                onClick={() => void refetch()}
                className="of-btn-primary"
              >
                {t('common.tryAgain')}
              </button>
            }
          >
            {error}
          </StatusBlock>
        ) : null}

        {stats && !isLoading && !error ? (
          <StatsContent
            key={`${stats.fromUtc ?? 'all'}-${stats.toUtc ?? 'now'}-${stats.chartGranularity}`}
            stats={stats}
          />
        ) : null}
      </div>
    </section>
  )
}

function StatsContent({ stats }: { stats: ManagerStats }) {
  const { t } = useTranslation()
  const { currency, revenue, counts, occupancy, monthlyRevenue, chartGranularity } =
    stats
  const bucketAmounts = monthlyRevenue.map((row) => row.recognizedAmount)
  const chartStats = seriesStats(bucketAmounts)
  const maxBucket = Math.max(chartStats.max, 1)

  const yTicks = [1, 0.75, 0.5, 0.25].map((ratio) => ({
    ratio,
    label: formatCompactAmount(maxBucket * ratio),
  }))

  const summaryStats = [
    { key: 'max', label: 'max', value: chartStats.max },
    { key: 'avg', label: 'avg', value: chartStats.avg },
    { key: 'median', label: 'med', value: chartStats.median },
    { key: 'min', label: 'min', value: chartStats.min },
  ] as const

  const last = monthlyRevenue[monthlyRevenue.length - 1]
  const prev = monthlyRevenue[monthlyRevenue.length - 2]
  const revenueDelta = formatDelta(
    last?.recognizedAmount ?? revenue.recognizedAmount,
    prev?.recognizedAmount ?? 0,
  )

  const seriesTitle =
    chartGranularity === 'day'
      ? t('ledger.dailyRevenue')
      : t('ledger.monthlyRevenue')

  const barCount = monthlyRevenue.length
  const showValueOnBar = chartGranularity === 'month' || barCount <= 31
  const labelStep =
    chartGranularity === 'month'
      ? barCount <= 12
        ? 1
        : 2
      : barCount <= 14
        ? 1
        : barCount <= 31
          ? 2
          : 5

  return (
    <div className="space-y-0">
      <div className="of-grid-frame grid grid-cols-1 sm:grid-cols-3">
        <div
          className="of-grid-cell of-stagger p-5 sm:p-6"
          style={{ '--of-stagger-i': 0 } as CSSProperties}
        >
          <p className="of-caption">{t('ledger.revenue')}</p>
          <p className="of-ledger-num mt-3 font-display text-[clamp(1.75rem,4vw,2.5rem)] font-semibold tracking-[-0.03em] text-ink-900">
            {formatMoney(revenue.recognizedAmount, currency)}
          </p>
          <p className="mt-2 font-mono text-[0.6875rem] uppercase tracking-[0.12em] text-brand-600">
            {revenueDelta}
          </p>
          <p className="of-caption mt-3 normal-case tracking-[0.04em]">
            {t('ledger.confirmedCompleted')}
          </p>
        </div>

        <Link
          to="/reservations"
          className="of-grid-cell of-surface-pressable of-stagger block p-5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-brand-600 sm:p-6"
          style={{ '--of-stagger-i': 1 } as CSSProperties}
        >
          <p className="of-caption">{t('ledger.awaiting')}</p>
          <p className="of-ledger-num mt-3 font-mono text-[2.25rem] font-semibold leading-none text-brand-600">
            {String(counts.pending).padStart(2, '0')}
          </p>
          <p className="mt-2 font-mono text-[0.6875rem] uppercase tracking-[0.12em] text-ink-400">
            {t('ledger.queue')}
          </p>
          <p className="of-caption mt-3 normal-case tracking-[0.04em]">
            {counts.pending === 0
              ? t('ledger.noPending')
              : t('ledger.openReservations')}
          </p>
        </Link>

        <div
          className="of-grid-cell of-stagger p-5 sm:p-6"
          style={{ '--of-stagger-i': 2 } as CSSProperties}
        >
          <p className="of-caption">{t('ledger.occupancy')}</p>
          <p className="of-ledger-num mt-3 font-mono text-[2.25rem] font-semibold leading-none text-ink-900">
            {occupancy.occupancyPercent.toFixed(1)}%
          </p>
          <p className="mt-2 font-mono text-[0.6875rem] uppercase tracking-[0.12em] text-ink-400">
            [ {occupancy.currentlyOccupiedSpaces}/{occupancy.activeSpaces} ]
          </p>
          <p className="of-caption mt-3 normal-case tracking-[0.04em]">
            {t('ledger.activeBookedNow')}
          </p>
        </div>
      </div>

      <div className="of-grid-frame mt-px grid grid-cols-1">
        <div
          className="of-grid-cell of-stagger p-5 sm:p-6"
          style={{ '--of-stagger-i': 3 } as CSSProperties}
        >
          <div className="flex items-end justify-between gap-4 border-b border-[color:var(--of-separator)] pb-4">
            <div>
              <p className="of-caption">{seriesTitle}</p>
              <p className="mt-1 font-display text-lg font-semibold tracking-[-0.02em] text-ink-900">
                {t('ledger.earningsPlot')}
              </p>
            </div>
            <p className="of-caption flex shrink-0 flex-wrap items-center justify-end gap-x-3 gap-y-1 normal-case tracking-[0.04em]">
              {summaryStats.map((stat) => (
                <span key={stat.key} className="of-ledger-num tabular-nums">
                  {stat.label} {formatCompactAmount(stat.value)}
                </span>
              ))}
            </p>
          </div>

          <div className="mt-6 flex gap-2">
            <div
              className="relative flex w-10 shrink-0 flex-col justify-between pb-5 pt-1"
              aria-hidden
            >
              {yTicks.map((tick) => (
                <span
                  key={tick.ratio}
                  className="of-ledger-num block text-right font-mono text-[0.5625rem] tabular-nums text-ink-400"
                >
                  {tick.label}
                </span>
              ))}
              <span className="of-ledger-num block text-right font-mono text-[0.5625rem] tabular-nums text-ink-400">
                0
              </span>
            </div>

            <div className="min-w-0 flex-1">
              <div className="of-chart-grid relative h-56 border border-[color:var(--of-separator-soft)]">
                {/* Label band (top) + plot band (below). Dashed line = series max. */}
                <div className="absolute inset-x-0 bottom-0 top-6">
                  <div
                    className="pointer-events-none absolute inset-x-0 top-0 z-[1] border-t border-dashed border-brand-600/70"
                    title={t('ledger.targetLine')}
                  />
                  <div className="absolute inset-0 flex items-end gap-px px-1">
                    {monthlyRevenue.map((row, index) => {
                      const heightPct =
                        row.recognizedAmount > 0
                          ? Math.max(
                              3,
                              (row.recognizedAmount / maxBucket) * 100,
                            )
                          : 0

                      return (
                        <div
                          key={row.label}
                          className="of-stagger-fast relative h-full min-w-0 flex-1"
                          style={
                            {
                              '--of-stagger-i': index,
                            } as CSSProperties
                          }
                          title={`${row.label}: ${formatMoney(row.recognizedAmount, currency)}`}
                        >
                          {showValueOnBar && row.recognizedAmount > 0 ? (
                            <span
                              className="pointer-events-none absolute left-1/2 z-[2] -translate-x-1/2 font-mono text-[0.5625rem] tabular-nums text-ink-500"
                              style={{
                                bottom: `calc(${heightPct}% + 3px)`,
                              }}
                            >
                              {formatCompactAmount(row.recognizedAmount)}
                            </span>
                          ) : null}
                          <div
                            className="absolute bottom-0 left-[12%] right-[12%] bg-brand-600"
                            style={{ height: `${heightPct}%` }}
                          />
                        </div>
                      )
                    })}
                  </div>
                </div>
              </div>

              <div className="mt-2 flex px-1">
                {monthlyRevenue.map((row, index) => {
                  const showLabel =
                    index === 0 ||
                    index === monthlyRevenue.length - 1 ||
                    index % labelStep === 0

                  return (
                    <div
                      key={`${row.label}-lbl`}
                      className="min-w-0 flex-1 text-center"
                    >
                      <span className="of-ledger-num block truncate font-mono text-[0.625rem] text-ink-500">
                        {showLabel
                          ? chartAxisLabel(row.label, chartGranularity)
                          : '\u00a0'}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
