import axios from 'axios'
import { useEffect, useState } from 'react'
import i18n from '../../../i18n/i18n'
import { fetchSpaces, type SpaceFilters } from '../spacesApi'
import type { Space } from '../types'

interface UseSpacesResult {
  spaces: Space[]
  /** True only before the first successful load for the current location. */
  isLoading: boolean
  /** True while any request is in flight (keeps previous spaces visible). */
  isFetching: boolean
  error: string | null
  refetch: () => void
}

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (error.code === 'ERR_NETWORK') {
      return i18n.t('common.networkErrorLocal')
    }

    return error.response?.data?.message ?? error.message
  }

  if (error instanceof Error) {
    return error.message
  }

  return i18n.t('spaces.loadError')
}

export function useSpaces(filters: SpaceFilters = {}): UseSpacesResult {
  const [spaces, setSpaces] = useState<Space[]>([])
  const [isInitialLoading, setIsInitialLoading] = useState(true)
  const [isFetching, setIsFetching] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadToken, setReloadToken] = useState(0)

  // Location change: drop stale catalog from the previous building.
  useEffect(() => {
    setSpaces([])
    setIsInitialLoading(true)
    setError(null)
  }, [filters.locationId])

  useEffect(() => {
    let isActive = true

    async function loadSpaces() {
      setIsFetching(true)
      setError(null)

      try {
        const data = await fetchSpaces(filters)
        if (isActive) {
          setSpaces(data)
        }
      } catch (err) {
        if (isActive) {
          setError(getErrorMessage(err))
          // Keep previous catalog on soft refetch failure (location reset clears).
        }
      } finally {
        if (isActive) {
          setIsFetching(false)
          setIsInitialLoading(false)
        }
      }
    }

    void loadSpaces()

    return () => {
      isActive = false
    }
  }, [
    filters.locationId,
    filters.type,
    filters.minPrice,
    filters.maxPrice,
    filters.minArea,
    filters.maxArea,
    filters.minCapacity,
    filters.maxCapacity,
    reloadToken,
  ])

  return {
    spaces,
    isLoading: isInitialLoading,
    isFetching,
    error,
    refetch: () => setReloadToken((token) => token + 1),
  }
}
