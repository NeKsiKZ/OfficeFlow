export type SpacesViewMode = 'map' | 'list'

interface SpacesViewSwitcherProps {
  value: SpacesViewMode
  onChange: (view: SpacesViewMode) => void
}

export function SpacesViewSwitcher({
  value,
  onChange,
}: SpacesViewSwitcherProps) {
  return (
    <div
      className="inline-flex border border-[color:var(--of-separator)]"
      role="group"
      aria-label="Spaces view mode"
    >
      <button
        type="button"
        onClick={() => onChange('map')}
        className={[
          'of-nav-pill border-0 px-4 py-2',
          value === 'map' ? 'of-nav-active' : '',
        ].join(' ')}
        aria-pressed={value === 'map'}
      >
        Map
      </button>
      <button
        type="button"
        onClick={() => onChange('list')}
        className={[
          'of-nav-pill border-0 border-l border-[color:var(--of-separator)] px-4 py-2',
          value === 'list' ? 'of-nav-active' : '',
        ].join(' ')}
        aria-pressed={value === 'list'}
      >
        List
      </button>
    </div>
  )
}
