import { useEffect, useMemo, useState } from 'react'
import {
  getPageSlice,
  PAGE_SIZE,
  type PageSlice,
} from '../lib/pagination'

export interface UseClientPaginationResult<T> extends PageSlice<T> {
  setPage: (page: number) => void
  setPageSize: (pageSize: number) => void
  goNext: () => void
  goPrev: () => void
  canGoNext: boolean
  canGoPrev: boolean
}

export function useClientPagination<T>(
  items: readonly T[],
  initialPageSize: number = PAGE_SIZE,
): UseClientPaginationResult<T> {
  const [page, setPage] = useState(1)
  const [pageSize, setPageSizeState] = useState(initialPageSize)

  useEffect(() => {
    setPage(1)
  }, [items, pageSize])

  const slice = useMemo(
    () => getPageSlice(items, page, pageSize),
    [items, page, pageSize],
  )

  useEffect(() => {
    if (slice.page !== page) {
      setPage(slice.page)
    }
  }, [slice.page, page])

  const setPageSize = (nextSize: number) => {
    setPageSizeState(nextSize)
    setPage(1)
  }

  return {
    ...slice,
    setPage,
    setPageSize,
    goNext: () => setPage((current) => current + 1),
    goPrev: () => setPage((current) => current - 1),
    canGoNext: slice.page < slice.totalPages,
    canGoPrev: slice.page > 1,
  }
}
