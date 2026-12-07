import axiosClient from '../../api/axiosClient'
import type { Space, SpaceType } from './types'

export interface SpaceFilters {
  locationId?: string
  type?: SpaceType
  minPrice?: number
  maxPrice?: number
  minArea?: number
  maxArea?: number
  minCapacity?: number
  maxCapacity?: number
}

export interface CreateSpacePayload {
  locationId: string
  name: string
  code: string
  type: SpaceType
  hourlyRate?: number | null
  monthlySubscriptionRate?: number | null
  areaSquareMeters?: number | null
  capacity?: number | null
  spotNumber?: string | null
  currency?: string
  floorNumber?: number
}

export interface CreateSpaceResult {
  spaceId: string
  name: string
  code: string
  type: SpaceType
}

export async function fetchSpaces(filters: SpaceFilters = {}): Promise<Space[]> {
  const response = await axiosClient.get<Space[]>('/spaces', {
    params: {
      locationId: filters.locationId,
      type: filters.type,
      minPrice: filters.minPrice,
      maxPrice: filters.maxPrice,
      minArea: filters.minArea,
      maxArea: filters.maxArea,
      minCapacity: filters.minCapacity,
      maxCapacity: filters.maxCapacity,
    },
  })

  return response.data
}

export async function createSpace(
  payload: CreateSpacePayload,
): Promise<CreateSpaceResult> {
  const response = await axiosClient.post<CreateSpaceResult>('/spaces', payload)
  return response.data
}

export interface UpdateSpacePayload {
  name: string
  hourlyRate?: number | null
  monthlySubscriptionRate?: number | null
  areaSquareMeters?: number | null
  capacity?: number | null
  spotNumber?: string | null
  description?: string | null
  currency?: string
}

export async function updateSpace(
  id: string,
  payload: UpdateSpacePayload,
): Promise<Space> {
  const response = await axiosClient.put<Space>(`/spaces/${id}`, payload)
  return response.data
}

export async function deleteSpace(id: string): Promise<void> {
  await axiosClient.delete(`/spaces/${id}`)
}
