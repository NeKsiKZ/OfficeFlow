import type { Space } from '../spaces/types'
import type { Location } from './types'

export function hasActiveSpaceFilters(filters: {
  type?: unknown
  minPrice?: unknown
  maxPrice?: unknown
  minArea?: unknown
  maxArea?: unknown
  minCapacity?: unknown
  maxCapacity?: unknown
}): boolean {
  return (
    filters.type != null ||
    filters.minPrice != null ||
    filters.maxPrice != null ||
    filters.minArea != null ||
    filters.maxArea != null ||
    filters.minCapacity != null ||
    filters.maxCapacity != null
  )
}

export function filterLocationsByMatchingSpaces(
  locations: Location[],
  matchingSpaces: Space[],
): Location[] {
  const locationIds = new Set(matchingSpaces.map((space) => space.locationId))
  return locations.filter((location) => locationIds.has(location.id))
}
