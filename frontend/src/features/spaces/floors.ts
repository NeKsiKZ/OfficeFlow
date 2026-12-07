import i18n from '../../i18n/i18n'

/** Absolute system bounds for floor numbers (matches backend Space limits). */
export const SYSTEM_MIN_FLOOR = -10
export const SYSTEM_MAX_FLOOR = 50

export const DEFAULT_MIN_FLOOR = 0
export const DEFAULT_MAX_FLOOR = 2
export const DEFAULT_CAMPUS_FLOOR = 1

/** @deprecated Prefer buildFloorRange from the selected location. */
export const CAMPUS_FLOORS = buildFloorRange(DEFAULT_MIN_FLOOR, DEFAULT_MAX_FLOOR)

export type CampusFloor = number

export function buildFloorRange(minFloor: number, maxFloor: number): number[] {
  const from = Math.min(minFloor, maxFloor)
  const to = Math.max(minFloor, maxFloor)
  const floors: number[] = []
  for (let floor = from; floor <= to; floor += 1) {
    floors.push(floor)
  }
  return floors
}

export function clampFloor(
  floor: number,
  minFloor: number,
  maxFloor: number,
): number {
  return Math.min(Math.max(floor, minFloor), maxFloor)
}

export function formatFloorLabel(floor: number): string {
  if (floor === 0) {
    return i18n.t('floors.ground')
  }

  if (floor < 0) {
    return i18n.t('floors.basement', { floor })
  }

  return i18n.t('floors.floor', { floor })
}

export function isFloorInRange(
  value: number,
  minFloor: number,
  maxFloor: number,
): boolean {
  return value >= minFloor && value <= maxFloor
}
