import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { PageHeader } from '../../../components/ui/PageHeader'
import { LoadingBlock, StatusBlock } from '../../../components/ui/StatusBlock'
import { useManagerStats } from '../../reports/hooks/useManagerStats'
import type { ManagerStats } from '../../reports/types'

type RangePreset = 'all' | '30d' | 'month'

function toIsoDateStart(date: Date): string {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  ).toISOString()
}

function buildRange(preset: RangePreset): { fromUtc?: string; toUtc?: string } {
  if (preset === 'all') {
    return {}
  }

  const now = new Date()
  const toUtc = now.toISOString()

  if (preset === 'month') {
    return {
      fromUtc: toIsoDateStart(
        new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)),
      ),
      toUtc,
    }
  }

  const from = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
  return { fromUtc: from.toISOString(), toUtc }
}

function formatMoney(amount: number, currency: string): string {
  return `${amount.toFixed(2)} ${currency}`
}

function formatDelta(current: number, previous: number): string {
  if (previous <= 0) {
    return current > 0 ? '[ NEW ]' : '[ 0.0% ]'
  }
  const pct = ((current - previous) / previous) * 100
  const sign = pct >= 0 ? '+' : ''
  return `[ ${sign}${pct.toFixed(1)}% ]`
}

export function DashboardPage() {
  const [preset, setPreset] = useState<RangePreset>('month')
  const filters = useMemo(() => buildRange(preset), [preset])
  const { stats, isLoading, error, refetch } = useManagerStats(filters)

  return (
    <section className="space-y-0">
      <PageHeader
        index="[ LEDGER / 05 ]"
        title="Financial ledger"
        description="Recognized revenue, confirmation queue, and live occupancy — Swiss tape layout."
        action={
          <div
            className="inline-flex border border-[color:var(--of-separator)]"
            role="group"
            aria-label="Report period"
          >
            {(
              [
                ['month', 'This month'],
                ['30d', '30 days'],
                ['all', 'All time'],
              ] as const
            ).map(([value, label], i) => (
              <button
                key={value}
                type="button"
                onClick={() => setPreset(value)}
                className={[
                  'of-nav-pill border-0 px-3 py-2 text-[0.6875rem]',
                  i > 0 ? 'border-l border-[color:var(--of-separator)]' : '',
                  preset === value ? 'of-nav-active' : '',
                ].join(' ')}
              >
                {label}
              </button>
            ))}
          </div>
        }
      />

      <div className="pt-6">
        {isLoading ? <LoadingBlock label="Loading ledger..." /> : null}

        {error ? (
          <StatusBlock
            tone="error"
            title="Could not load statistics"
            action={
              <button
                type="button"
                onClick={() => void refetch()}
                className="of-btn-primary"
              >
                Try again
              </button>
            }
          >
            {error}
          </StatusBlock>
        ) : null}

        {stats && !isLoading && !error ? <StatsContent stats={stats} /> : null}
      </div>
    </section>
  )
}

function StatsContent({ stats }: { stats: ManagerStats }) {
  const { currency, revenue, counts, occupancy, monthlyRevenue } = stats
  const maxMonthly = Math.max(
    ...monthlyRevenue.map((row) => row.recognizedAmount),
    1,
  )

  const last = monthlyRevenue[monthlyRevenue.length - 1]
  const prev = monthlyRevenue[monthlyRevenue.length - 2]
  const revenueDelta = formatDelta(
    last?.recognizedAmount ?? revenue.recognizedAmount,
    prev?.recognizedAmount ?? 0,
  )

  const targetAmount = maxMonthly * 0.85

  return (
    <div className="of-enter-delayed space-y-0">
      {/* Measuring-tape KPI strip */}
      <div className="of-grid-frame grid grid-cols-1 sm:grid-cols-3">
        <div className="of-grid-cell p-5 sm:p-6">
          <p className="of-caption">01 // Revenue</p>
          <p className="of-ledger-num mt-3 font-display text-[clamp(1.75rem,4vw,2.5rem)] font-semibold tracking-[-0.03em] text-ink-900">
            {formatMoney(revenue.recognizedAmount, currency)}
          </p>
          <p className="mt-2 font-mono text-[0.6875rem] uppercase tracking-[0.12em] text-brand-600">
            {revenueDelta}
          </p>
          <p className="of-caption mt-3 normal-case tracking-[0.04em]">
            Confirmed + completed
          </p>
        </div>

        <Link
          to="/reservations"
          className="of-grid-cell of-surface-pressable block p-5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-brand-600 sm:p-6"
        >
          <p className="of-caption">02 // Awaiting</p>
          <p className="of-ledger-num mt-3 font-mono text-[2.25rem] font-semibold leading-none text-brand-600">
            {String(counts.pending).padStart(2, '0')}
          </p>
          <p className="mt-2 font-mono text-[0.6875rem] uppercase tracking-[0.12em] text-ink-400">
            [ QUEUE ]
          </p>
          <p className="of-caption mt-3 normal-case tracking-[0.04em]">
            {counts.pending === 0 ? 'No pending requests' : 'Open reservations →'}
          </p>
        </Link>

        <div className="of-grid-cell p-5 sm:p-6">
          <p className="of-caption">03 // Occupancy</p>
          <p className="of-ledger-num mt-3 font-mono text-[2.25rem] font-semibold leading-none text-ink-900">
            {occupancy.occupancyPercent.toFixed(1)}%
          </p>
          <p className="mt-2 font-mono text-[0.6875rem] uppercase tracking-[0.12em] text-ink-400">
            [ {occupancy.currentlyOccupiedSpaces}/{occupancy.activeSpaces} ]
          </p>
          <p className="of-caption mt-3 normal-case tracking-[0.04em]">
            Active spaces booked now
          </p>
        </div>
      </div>

      {/* Sharp bar chart with coordinate grid + dashed target */}
      <div className="of-grid-frame mt-px grid grid-cols-1">
        <div className="of-grid-cell p-5 sm:p-6">
          <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[color:var(--of-separator)] pb-4">
            <div>
              <p className="of-caption">04 // Monthly revenue</p>
              <p className="mt-1 font-display text-lg font-semibold tracking-[-0.02em] text-ink-900">
                Earnings plot
              </p>
            </div>
            <p className="font-mono text-[0.625rem] uppercase tracking-[0.14em] text-ink-400">
              Target dashed · max {formatMoney(maxMonthly, currency)}
            </p>
          </div>

          <div className="of-chart-grid relative mt-6 h-44 border border-[color:var(--of-separator-soft)] px-2 pt-4 pb-2 sm:h-52">
            <div
              className="pointer-events-none absolute inset-x-0 border-t border-dashed border-brand-600/70"
              style={{
                bottom: `${Math.max(8, (targetAmount / maxMonthly) * 100)}%`,
              }}
              title="Target line"
            />
            <div className="relative z-10 flex h-full items-end gap-[1px] bg-[color:var(--of-bg-grid)]">
              {monthlyRevenue.map((row) => {
                const heightPct = Math.max(
                  2,
                  (row.recognizedAmount / maxMonthly) * 100,
                )
                return (
                  <div
                    key={row.label}
                    className="flex h-full min-w-0 flex-1 flex-col items-center justify-end bg-[color:var(--of-bg-solid)]"
                    title={`${row.label}: ${formatMoney(row.recognizedAmount, currency)}`}
                  >
                    <span className="of-ledger-num mb-1 font-mono text-[0.5625rem] tabular-nums text-ink-400">
                      {row.recognizedAmount > 0
                        ? row.recognizedAmount.toFixed(0)
                        : '—'}
                    </span>
                    <div
                      className="w-full bg-brand-600"
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                )
              })}
            </div>
          </div>

          <div className="mt-2 flex gap-[1px]">
            {monthlyRevenue.map((row) => (
              <div
                key={`${row.label}-lbl`}
                className="min-w-0 flex-1 text-center"
              >
                <span className="of-caption truncate normal-case tracking-[0.04em]">
                  {row.label.slice(5)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
