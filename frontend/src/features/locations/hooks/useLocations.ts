import axios from 'axios'
import { useEffect, useState } from 'react'
import i18n from '../../../i18n/i18n'
import { fetchLocations } from '../locationsApi'
import type { Location } from '../types'

interface UseLocationsResult {
  locations: Location[]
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

  return i18n.t('locations.loadError')
}

export function useLocations(isActive?: boolean): UseLocationsResult {
  const [locations, setLocations] = useState<Location[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadToken, setReloadToken] = useState(0)

  useEffect(() => {
    let isActiveRequest = true

    async function load() {
      setIsLoading(true)
      setError(null)

      try {
        const data = await fetchLocations(isActive)
        if (isActiveRequest) {
          setLocations(data)
        }
      } catch (err) {
        if (isActiveRequest) {
          setError(getErrorMessage(err))
          setLocations([])
        }
      } finally {
        if (isActiveRequest) {
          setIsLoading(false)
        }
      }
    }

    void load()

    return () => {
      isActiveRequest = false
    }
  }, [isActive, reloadToken])

  return {
    locations,
    isLoading,
    error,
    refetch: () => setReloadToken((token) => token + 1),
  }
}
