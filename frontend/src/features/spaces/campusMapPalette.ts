import type { ResolvedTheme } from '../../theme/theme'
import { SpaceType } from './types'

export interface CampusMapPalette {
  floor: string
  floorAlt: string
  floorGrid: string
  outdoor: string
  buildingFill: string
  buildingFillBottom: string
  buildingStroke: string
  buildingHighlight: string
  buildingShadow: string
  parkingLotFill: string
  parkingLotStroke: string
  label: string
  mutedLabel: string
  ink: string
  deskFill: string
  deskStroke: string
  deskHover: string
  roomFill: string
  roomStroke: string
  roomHover: string
  parkingFill: string
  parkingStroke: string
  parkingHover: string
  selectedRing: string
  selectedGlow: string
  inactiveAlpha: number
  emptyInk: string
}

export function getCampusMapPalette(theme: ResolvedTheme): CampusMapPalette {
  if (theme === 'dark') {
    return {
      floor: '#0e0f11',
      floorAlt: '#141517',
      floorGrid: 'rgba(250, 249, 246, 0.1)',
      outdoor: '#0a0b0d',
      buildingFill: '#1a1b1e',
      buildingFillBottom: '#16171a',
      buildingStroke: 'rgba(250, 249, 246, 0.85)',
      buildingHighlight: 'transparent',
      buildingShadow: 'transparent',
      parkingLotFill: 'rgba(0, 68, 255, 0.1)',
      parkingLotStroke: 'rgba(250, 249, 246, 0.5)',
      label: 'rgba(250, 249, 246, 0.95)',
      mutedLabel: 'rgba(161, 161, 170, 0.92)',
      ink: '#faf9f6',
      deskFill: '#1a1b1e',
      deskStroke: '#faf9f6',
      deskHover: 'rgba(0, 68, 255, 0.22)',
      roomFill: '#12182a',
      roomStroke: '#0044ff',
      roomHover: 'rgba(0, 68, 255, 0.3)',
      parkingFill: '#16171a',
      parkingStroke: '#faf9f6',
      parkingHover: 'rgba(0, 68, 255, 0.16)',
      selectedRing: '#0044ff',
      selectedGlow: 'rgba(0, 68, 255, 0.35)',
      inactiveAlpha: 0.38,
      emptyInk: 'rgba(161, 161, 170, 0.9)',
    }
  }

  return {
    floor: '#e8e5dc',
    floorAlt: '#dedad0',
    floorGrid: 'rgba(24, 24, 27, 0.14)',
    outdoor: '#d8d4c8',
    buildingFill: '#faf9f6',
    buildingFillBottom: '#f2f0ea',
    buildingStroke: '#121212',
    buildingHighlight: 'transparent',
    buildingShadow: 'transparent',
    parkingLotFill: 'rgba(0, 68, 255, 0.06)',
    parkingLotStroke: 'rgba(24, 24, 27, 0.45)',
    label: 'rgba(18, 18, 18, 0.92)',
    mutedLabel: 'rgba(63, 63, 70, 0.9)',
    ink: '#121212',
    deskFill: '#faf9f6',
    deskStroke: '#121212',
    deskHover: 'rgba(0, 68, 255, 0.1)',
    roomFill: '#eef1ff',
    roomStroke: '#0044ff',
    roomHover: 'rgba(0, 68, 255, 0.14)',
    parkingFill: '#f2f0ea',
    parkingStroke: '#121212',
    parkingHover: 'rgba(0, 68, 255, 0.08)',
    selectedRing: '#0044ff',
    selectedGlow: 'rgba(0, 68, 255, 0.2)',
    inactiveAlpha: 0.4,
    emptyInk: 'rgba(113, 113, 122, 0.9)',
  }
}

export function colorsForSpaceType(
  type: SpaceType,
  palette: CampusMapPalette,
): { fill: string; stroke: string; hover: string } {
  switch (type) {
    case SpaceType.Desk:
      return {
        fill: palette.deskFill,
        stroke: palette.deskStroke,
        hover: palette.deskHover,
      }
    case SpaceType.Room:
      return {
        fill: palette.roomFill,
        stroke: palette.roomStroke,
        hover: palette.roomHover,
      }
    case SpaceType.ParkingSpace:
      return {
        fill: palette.parkingFill,
        stroke: palette.parkingStroke,
        hover: palette.parkingHover,
      }
    default:
      return {
        fill: palette.buildingFill,
        stroke: palette.buildingStroke,
        hover: palette.deskHover,
      }
  }
}
