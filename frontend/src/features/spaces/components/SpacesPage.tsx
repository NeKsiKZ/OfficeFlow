import { useMemo, useState } from 'react'
import { PageHeader } from '../../../components/ui/PageHeader'
import { LoadingBlock, StatusBlock } from '../../../components/ui/StatusBlock'
import { useSpaces } from '../hooks/useSpaces'
import type { SpaceFilters } from '../spacesApi'
import type { Space } from '../types'
import { OfficeMap } from './OfficeMap'
import { SpaceDetailsPanel } from './SpaceDetailsPanel'
import { SpaceFilterBar } from './SpaceFilterBar'
import { SpaceList } from './SpaceList'
import {
  SpacesViewSwitcher,
  type SpacesViewMode,
} from './SpacesViewSwitcher'

export function SpacesPage() {
  const [view, setView] = useState<SpacesViewMode>('map')
  const [filters, setFilters] = useState<SpaceFilters>({})
  const [selectedSpace, setSelectedSpace] = useState<Space | null>(null)
  const { spaces, isLoading, error, refetch } = useSpaces(filters)

  const listSpaces = useMemo(
    () => spaces.filter((space) => space.isActive),
    [spaces],
  )

  const showWorkspace =
    !isLoading &&
    !error &&
    ((view === 'map' && spaces.length > 0) ||
      (view === 'list' && listSpaces.length > 0))

  function handleViewChange(next: SpacesViewMode) {
    setView(next)
    setSelectedSpace(null)
  }

  return (
    <section className="space-y-0">
      <PageHeader
        index="[ PLAN / 01 ]"
        title="Space catalog"
        description={
          view === 'map'
            ? 'CAD floor plan (−2…2). Select a desk, room, or parking bay — details open in the right drawer.'
            : 'Catalog sheets with sector code, rate, capacity, and availability stamps.'
        }
        action={
          <SpacesViewSwitcher value={view} onChange={handleViewChange} />
        }
      />

      <div className="of-enter-delayed pt-6">
        <SpaceFilterBar filters={filters} onChange={setFilters} />
      </div>

      <div className="pt-6">
        {isLoading ? (
          <LoadingBlock
            label={
              view === 'map' ? 'Loading office map...' : 'Loading spaces...'
            }
          />
        ) : null}

        {error ? (
          <StatusBlock
            tone="error"
            title="Could not load spaces"
            action={
              <button type="button" onClick={refetch} className="of-btn-primary">
                Try again
              </button>
            }
          >
            {error}
          </StatusBlock>
        ) : null}

        {!isLoading && !error && view === 'map' && spaces.length === 0 ? (
          <StatusBlock>No spaces match the selected filters.</StatusBlock>
        ) : null}

        {!isLoading && !error && view === 'list' && listSpaces.length === 0 ? (
          <StatusBlock>
            No available spaces match the selected filters.
          </StatusBlock>
        ) : null}

        {showWorkspace ? (
          <div className="of-enter-delayed border border-[color:var(--of-separator)] bg-[color:var(--of-bg-solid)] p-4 sm:p-5">
            {view === 'map' ? (
              <OfficeMap
                spaces={spaces}
                selectedSpace={selectedSpace}
                onSelect={setSelectedSpace}
              />
            ) : (
              <SpaceList
                spaces={listSpaces}
                selectedSpaceId={selectedSpace?.id}
                onSelect={setSelectedSpace}
              />
            )}
          </div>
        ) : null}
      </div>

      <SpaceDetailsPanel
        space={selectedSpace}
        onClose={() => setSelectedSpace(null)}
      />
    </section>
  )
}
