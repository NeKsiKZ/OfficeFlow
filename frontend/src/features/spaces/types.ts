import i18n from '../../i18n/i18n'

export const SpaceType = {
  Desk: 1,
  Room: 2,
  ParkingSpace: 3,
} as const

export type SpaceType = (typeof SpaceType)[keyof typeof SpaceType]

export interface Space {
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
  floor: string | null
  zone: string | null
  level: string | null
  /** Campus map floor index (−2 … 2). */
  floorNumber: number
  locationId: string
  locationNameEn?: string | null
  locationNamePl?: string | null
  locationCode?: string | null
}

export function getSpaceTypeLabel(type: SpaceType): string {
  switch (type) {
    case SpaceType.Desk:
      return i18n.t('spaceTypes.desk')
    case SpaceType.Room:
      return i18n.t('spaceTypes.room')
    case SpaceType.ParkingSpace:
      return i18n.t('spaceTypes.parking')
    default:
      return i18n.t('spaceTypes.unknown')
  }
}

export function formatSpaceRate(space: Space): string {
  const currency = space.currency ?? 'PLN'

  if (space.type === SpaceType.Room && space.monthlySubscriptionRate != null) {
    return i18n.t('spaceRate.perMonth', {
      amount: space.monthlySubscriptionRate.toFixed(2),
      currency,
    })
  }

  if (space.hourlyRate != null) {
    return i18n.t('spaceRate.perHour', {
      amount: space.hourlyRate.toFixed(2),
      currency,
    })
  }

  return i18n.t('spaceRate.unavailable')
}
