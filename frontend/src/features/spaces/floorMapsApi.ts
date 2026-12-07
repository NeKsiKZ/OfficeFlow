import axiosClient from '../../api/axiosClient'
import type { FloorMap, FloorPlanInfo, MapPoint } from './floorMapTypes'

function getApiOrigin(): string {
  const base = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:5154/api'
  return base.replace(/\/api\/?$/, '')
}

export function resolveFloorPlanImageUrl(imageUrl: string): string {
  if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
    return imageUrl
  }

  const origin = getApiOrigin()
  return `${origin}${imageUrl.startsWith('/') ? imageUrl : `/${imageUrl}`}`
}

export async function fetchFloorMap(
  locationId: string,
  floorNumber: number,
  fromUtc?: string | null,
  toUtc?: string | null,
): Promise<FloorMap> {
  const response = await axiosClient.get<FloorMap>(
    `/locations/${locationId}/floor-maps/${floorNumber}`,
    {
      params: {
        fromUtc: fromUtc || undefined,
        toUtc: toUtc || undefined,
      },
    },
  )

  return response.data
}

export async function uploadFloorPlan(
  locationId: string,
  floorNumber: number,
  file: File,
  widthPx: number,
  heightPx: number,
): Promise<FloorPlanInfo> {
  const form = new FormData()
  form.append('file', file)
  form.append('widthPx', String(widthPx))
  form.append('heightPx', String(heightPx))

  const response = await axiosClient.post<FloorPlanInfo>(
    `/locations/${locationId}/floor-plans/${floorNumber}`,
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

export async function setSpaceMapPolygon(
  spaceId: string,
  points: MapPoint[],
): Promise<void> {
  await axiosClient.put(`/spaces/${spaceId}/map-polygon`, { points })
}

export async function clearSpaceMapPolygon(spaceId: string): Promise<void> {
  await axiosClient.delete(`/spaces/${spaceId}/map-polygon`)
}
