import type { SortDirection } from '../../lib/tableSort'

interface SortableThProps {
  label: string
  active: boolean
  direction: SortDirection
  onClick: () => void
  align?: 'left' | 'center' | 'right'
}

export function SortableTh({
  label,
  active,
  direction,
  onClick,
  align = 'left',
}: SortableThProps) {
  const alignClass =
    align === 'center'
      ? 'justify-center text-center'
      : align === 'right'
        ? 'justify-end text-right'
        : 'justify-start text-left'

  return (
    <th className="px-4 py-3 font-mono text-[0.625rem] font-medium uppercase tracking-[0.14em]">
      <button
        type="button"
        onClick={onClick}
        className={[
          'inline-flex w-full items-center gap-1.5 font-mono text-[0.625rem] font-medium uppercase tracking-[0.14em] text-inherit',
          alignClass,
          active ? 'text-ink-900' : 'text-ink-400 hover:text-ink-900',
        ].join(' ')}
        aria-sort={
          active ? (direction === 'asc' ? 'ascending' : 'descending') : 'none'
        }
      >
        <span>{label}</span>
        <span className="tabular-nums" aria-hidden>
          {active ? (direction === 'asc' ? '▲' : '▼') : '↕'}
        </span>
      </button>
    </th>
  )
}
