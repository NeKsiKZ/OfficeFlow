export type SortDirection = 'asc' | 'desc'

export type SortValue = string | number | boolean | null | undefined

export function compareSortValues(
  left: SortValue,
  right: SortValue,
  direction: SortDirection,
): number {
  const factor = direction === 'asc' ? 1 : -1

  if (left == null && right == null) {
    return 0
  }

  if (left == null) {
    return 1
  }

  if (right == null) {
    return -1
  }

  if (typeof left === 'number' && typeof right === 'number') {
    return (left - right) * factor
  }

  if (typeof left === 'boolean' && typeof right === 'boolean') {
    return (Number(left) - Number(right)) * factor
  }

  return (
    String(left).localeCompare(String(right), undefined, {
      numeric: true,
      sensitivity: 'base',
    }) * factor
  )
}

export function sortByAccessor<T>(
  items: readonly T[],
  accessor: (item: T) => SortValue,
  direction: SortDirection,
): T[] {
  return [...items].sort((left, right) =>
    compareSortValues(accessor(left), accessor(right), direction),
  )
}

/** Number of floors in an inclusive floor range. */
export function floorCount(minFloorNumber: number, maxFloorNumber: number): number {
  return Math.abs(maxFloorNumber - minFloorNumber) + 1
}
