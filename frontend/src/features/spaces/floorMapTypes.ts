import type { SpaceType } from './types'

export const SpaceMapAvailabilityStatus = {
  Available: 0,
  Pending: 1,
  Occupied: 2,
} as const

export type SpaceMapAvailabilityStatus =
  (typeof SpaceMapAvailabilityStatus)[keyof typeof SpaceMapAvailabilityStatus]

export interface MapPoint {
  x: number
  y: number
}

export interface FloorPlanInfo {
  floorNumber: number
  imageUrl: string
  contentType: string
  widthPx: number
  heightPx: number
  updatedAtUtc: string
}

export interface FloorMapSpace {
  id: string
  name: string
  code: string
  type: SpaceType
  isActive: boolean
  description: string | null
  hourlyRate: number | null
  monthlySubscriptionRate: number | null
  currency: string | null
  areaSquareMeters: number | null
  capacity: number | null
  spotNumber: string | null
  floorNumber: number
  polygon: MapPoint[]
  availabilityStatus: SpaceMapAvailabilityStatus
}

export interface FloorMap {
  floorNumber: number
  floorPlan: FloorPlanInfo | null
  previewFromUtc: string
  previewToUtc: string
  spaces: FloorMapSpace[]
}

export function getAvailabilityLabel(status: SpaceMapAvailabilityStatus): string {
  switch (status) {
    case SpaceMapAvailabilityStatus.Pending:
      return 'PENDING'
    case SpaceMapAvailabilityStatus.Occupied:
      return 'OCCUPIED'
    default:
      return 'AVAILABLE'
  }
}
