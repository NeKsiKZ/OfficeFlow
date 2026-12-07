export interface Location {
  id: string
  nameEn: string
  namePl: string
  code: string
  address: string | null
  descriptionEn: string | null
  descriptionPl: string | null
  imageUrl: string | null
  minFloorNumber: number
  maxFloorNumber: number
  autoConfirmReservations: boolean
  isActive: boolean
  createdAtUtc: string
  spaceCount: number
}