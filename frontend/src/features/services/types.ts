import i18n from '../../i18n/i18n'
import { getSpaceTypeLabel, SpaceType } from '../spaces/types'

export interface AdditionalService {
  id: string
  nameEn: string
  namePl: string
  descriptionEn: string | null
  descriptionPl: string | null
  price: number
  currency: string
  applicableSpaceTypes: SpaceType[]
}

export interface CreateServicePayload {
  nameEn: string
  namePl: string
  price: number
  applicableSpaceTypes: SpaceType[]
  descriptionEn?: string | null
  descriptionPl?: string | null
  currency?: string
}

export interface CreateServiceResult {
  serviceId: string
  nameEn: string
  namePl: string
  price: number
  currency: string
  applicableSpaceTypes: SpaceType[]
}

export const ALL_SPACE_TYPES: SpaceType[] = [
  SpaceType.Desk,
  SpaceType.Room,
  SpaceType.ParkingSpace,
]

export function formatServicePrice(
  service: AdditionalService,
  options?: { perMonth?: boolean },
): string {
  const base = `${service.price.toFixed(2)} ${service.currency}`
  return options?.perMonth ? `${base}${i18n.t('services.perMonth')}` : base
}

export function formatApplicableSpaceTypes(service: AdditionalService): string {
  if (!service.applicableSpaceTypes?.length) {
    return '—'
  }

  return service.applicableSpaceTypes
    .map((type) => getSpaceTypeLabel(type))
    .join(', ')
}

export function serviceAppliesToSpace(
  service: AdditionalService,
  spaceType: SpaceType,
): boolean {
  return service.applicableSpaceTypes.includes(spaceType)
}