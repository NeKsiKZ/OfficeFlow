import axios from 'axios'
import { useEffect, useState } from 'react'
import i18n from '../../../i18n/i18n'
import { fetchSpaces, type SpaceFilters } from '../spacesApi'
import type { Space } from '../types'

interface UseSpacesResult {
  spaces: Space[]
  isLoading: boolean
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
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadToken, setReloadToken] = useState(0)

  useEffect(() => {
    let isActive = true

    async function loadSpaces() {
      setIsLoading(true)
      setError(null)

      try {
        const data = await fetchSpaces(filters)
        if (isActive) {
          setSpaces(data)
        }
      } catch (err) {
        if (isActive) {
          setError(getErrorMessage(err))
          setSpaces([])
        }
      } finally {
        if (isActive) {
          setIsLoading(false)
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
    isLoading,
    error,
    refetch: () => setReloadToken((token) => token + 1),
  }
}
