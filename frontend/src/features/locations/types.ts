export interface Location {
  id: string
  name: string
  code: string
  address: string | null
  description: string | null
  imageUrl: string | null
  minFloorNumber: number
  maxFloorNumber: number
  autoConfirmReservations: boolean
  isActive: boolean
  createdAtUtc: string
  spaceCount: number
}
