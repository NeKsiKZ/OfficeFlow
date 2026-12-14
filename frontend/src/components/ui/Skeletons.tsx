import type { CSSProperties } from 'react'

function staggerStyle(index: number): CSSProperties {
  return { '--of-stagger-i': index } as CSSProperties
}

export function SpaceListSkeleton({ rows = 8 }: { rows?: number }) {
  return (
    <div
      className="of-grid-frame grid grid-cols-1"
      aria-busy="true"
      aria-hidden
    >
      {Array.from({ length: rows }, (_, index) => (
        <div
          key={index}
          className="of-grid-cell of-stagger flex flex-wrap items-center gap-x-4 gap-y-2 px-3 py-2.5"
          style={staggerStyle(index)}
        >
          <div className="of-skeleton h-7 w-[7.5rem] shrink-0" />
          <div className="min-w-0 flex-1 space-y-2">
            <div className="of-skeleton-line max-w-[5rem]" />
            <div className="of-skeleton-line h-4 max-w-[70%]" />
          </div>
          <div className="flex w-28 shrink-0 flex-col items-end gap-2">
            <div className="of-skeleton-line h-4 w-16" />
            <div className="of-skeleton-line w-10" />
          </div>
          <div className="of-skeleton h-9 w-[7.5rem] shrink-0" />
        </div>
      ))}
    </div>
  )
}

export function ReservationTableSkeleton({
  rows = 8,
  columns = 7,
}: {
  rows?: number
  columns?: number
}) {
  return (
    <div className="space-y-3" aria-busy="true" aria-hidden>
      <div className="of-surface hidden overflow-hidden md:block">
        <div className="divide-y divide-[color:var(--of-separator)]">
          <div className="flex gap-4 bg-[color:var(--of-bg)] px-4 py-3">
            {Array.from({ length: columns }, (_, index) => (
              <div
                key={`h-${index}`}
                className="of-skeleton-line h-2.5 flex-1"
              />
            ))}
          </div>
          {Array.from({ length: rows }, (_, row) => (
            <div
              key={row}
              className="of-stagger flex gap-4 px-4 py-3"
              style={staggerStyle(row)}
            >
              {Array.from({ length: columns }, (_, col) => (
                <div
                  key={col}
                  className={[
                    'of-skeleton-line flex-1',
                    col === 0 ? 'max-w-[9rem]' : '',
                    col === columns - 1 ? 'max-w-[6rem]' : '',
                  ].join(' ')}
                />
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 md:hidden">
        {Array.from({ length: Math.min(rows, 5) }, (_, index) => (
          <div
            key={index}
            className="of-surface of-stagger space-y-3 p-4"
            style={staggerStyle(index)}
          >
            <div className="of-skeleton-line h-4 max-w-[70%]" />
            <div className="of-skeleton-line max-w-[90%]" />
            <div className="of-skeleton-line h-4 max-w-[40%]" />
            <div className="of-skeleton h-9 w-full" />
          </div>
        ))}
      </div>
    </div>
  )
}

export function LedgerSkeleton() {
  return (
    <div className="space-y-0" aria-busy="true" aria-hidden>
      <div className="of-grid-frame grid grid-cols-1 sm:grid-cols-3">
        {Array.from({ length: 3 }, (_, index) => (
          <div
            key={index}
            className="of-grid-cell of-stagger space-y-3 p-5 sm:p-6"
            style={staggerStyle(index)}
          >
            <div className="of-skeleton-line max-w-[6rem]" />
            <div className="of-skeleton-line h-8 max-w-[70%]" />
            <div className="of-skeleton-line max-w-[5rem]" />
            <div className="of-skeleton-line mt-2 max-w-[9rem]" />
          </div>
        ))}
      </div>
      <div className="of-grid-frame mt-px grid grid-cols-1">
        <div className="of-grid-cell of-stagger p-5 sm:p-6" style={staggerStyle(3)}>
          <div className="space-y-3 border-b border-[color:var(--of-separator)] pb-4">
            <div className="of-skeleton-line max-w-[8rem]" />
            <div className="of-skeleton-line h-5 max-w-[12rem]" />
          </div>
          <div className="of-skeleton of-hatch mt-6 h-56 w-full border border-[color:var(--of-separator-soft)]" />
        </div>
      </div>
    </div>
  )
}
