import axiosClient from '../../api/axiosClient'
import type { Location } from './types'

function getApiOrigin(): string {
  const base = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:5154/api'
  return base.replace(/\/api\/?$/, '')
}

export function resolveLocationImageUrl(imageUrl: string): string {
  if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
    return imageUrl
  }

  const origin = getApiOrigin()
  return `${origin}${imageUrl.startsWith('/') ? imageUrl : `/${imageUrl}`}`
}

export interface CreateLocationPayload {
  nameEn: string
  namePl: string
  code: string
  address?: string | null
  descriptionEn?: string | null
  descriptionPl?: string | null
  minFloorNumber?: number
  maxFloorNumber?: number
  autoConfirmReservations?: boolean
}

export interface UpdateLocationPayload {
  nameEn: string
  namePl: string
  address?: string | null
  descriptionEn?: string | null
  descriptionPl?: string | null
  isActive: boolean
  minFloorNumber?: number
  maxFloorNumber?: number
  autoConfirmReservations?: boolean
}

export async function fetchLocations(isActive?: boolean): Promise<Location[]> {
  const response = await axiosClient.get<Location[]>('/locations', {
    params: { isActive },
  })
  return response.data
}

export async function fetchLocationById(id: string): Promise<Location> {
  const response = await axiosClient.get<Location>(`/locations/${id}`)
  return response.data
}

export async function createLocation(
  payload: CreateLocationPayload,
): Promise<Location> {
  const response = await axiosClient.post<Location>('/locations', payload)
  return response.data
}

export async function updateLocation(
  id: string,
  payload: UpdateLocationPayload,
): Promise<Location> {
  const response = await axiosClient.put<Location>(`/locations/${id}`, payload)
  return response.data
}

export async function deleteLocation(id: string): Promise<void> {
  await axiosClient.delete(`/locations/${id}`)
}

export async function uploadLocationImage(
  id: string,
  file: File,
): Promise<Location> {
  const form = new FormData()
  form.append('file', file)

  const response = await axiosClient.post<Location>(
    `/locations/${id}/image`,
    form,
    {
      headers: { 'Content-Type': 'multipart/form-data' },
      transformRequest: [
        (data, headers) => {
          if (data instanceof FormData) {
            delete headers['Content-Type']
          }
          return data
        },
      ],
    },
  )

  return response.data
}
