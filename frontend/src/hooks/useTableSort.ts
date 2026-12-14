import { useMemo, useState } from 'react'
import {
  sortByAccessor,
  type SortDirection,
  type SortValue,
} from '../lib/tableSort'

export function useTableSort<T, K extends string>(
  items: readonly T[],
  accessors: Record<K, (item: T) => SortValue>,
) {
  const [sortKey, setSortKey] = useState<K | null>(null)
  const [direction, setDirection] = useState<SortDirection>('asc')

  function requestSort(key: K) {
    if (sortKey === key) {
      setDirection((current) => (current === 'asc' ? 'desc' : 'asc'))
      return
    }

    setSortKey(key)
    setDirection('asc')
  }

  const sortedItems = useMemo(() => {
    if (!sortKey) {
      return items
    }

    return sortByAccessor(items, accessors[sortKey], direction)
  }, [accessors, direction, items, sortKey])

  return {
    sortedItems,
    sortKey,
    direction,
    requestSort,
  }
}
