import axios from 'axios'
import { useEffect, useState } from 'react'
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
      return 'Cannot reach the API. Make sure the backend is running on http://localhost:5154.'
    }

    return error.response?.data?.message ?? error.message
  }

  if (error instanceof Error) {
    return error.message
  }

  return 'Failed to load locations from the API.'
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
