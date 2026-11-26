import type { CampusMapPalette } from './campusMapPalette'
import {
  SpaceMapAvailabilityStatus,
  type FloorMapSpace,
  type MapPoint,
} from './floorMapTypes'
import { formatFloorLabel, type CampusFloor } from './floors'

export interface FloorMapDrawState {
  width: number
  height: number
  floor: CampusFloor
  image: HTMLImageElement | null
  spaces: FloorMapSpace[]
  palette: CampusMapPalette
  hoveredId: string | null
  selectedId: string | null
  pressedId: string | null
  contentOpacity: number
  hoverAmount: number
  pressAmount: number
  reduceMotion: boolean
  emptyMessage: string | null
}

function colorsForAvailability(
  status: SpaceMapAvailabilityStatus,
): { fill: string; stroke: string } {
  switch (status) {
    case SpaceMapAvailabilityStatus.Pending:
      return {
        fill: 'rgba(234, 179, 8, 0.35)',
        stroke: '#ca8a04',
      }
    case SpaceMapAvailabilityStatus.Occupied:
      return {
        fill: 'rgba(230, 57, 0, 0.32)',
        stroke: '#E63900',
      }
    default:
      return {
        fill: 'rgba(22, 163, 74, 0.32)',
        stroke: '#16a34a',
      }
  }
}

function toCanvasPoint(
  point: MapPoint,
  width: number,
  height: number,
): { x: number; y: number } {
  return {
    x: point.x * width,
    y: point.y * height,
  }
}

export function buildPolygonPath(
  ctx: CanvasRenderingContext2D,
  polygon: MapPoint[],
  width: number,
  height: number,
): void {
  if (polygon.length < 3) {
    return
  }

  const first = toCanvasPoint(polygon[0], width, height)
  ctx.beginPath()
  ctx.moveTo(first.x, first.y)
  for (let i = 1; i < polygon.length; i += 1) {
    const next = toCanvasPoint(polygon[i], width, height)
    ctx.lineTo(next.x, next.y)
  }
  ctx.closePath()
}

export function polygonCentroid(polygon: MapPoint[]): MapPoint {
  let x = 0
  let y = 0
  for (const point of polygon) {
    x += point.x
    y += point.y
  }
  return {
    x: x / polygon.length,
    y: y / polygon.length,
  }
}

function drawFallbackBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  palette: CampusMapPalette,
): void {
  ctx.fillStyle = palette.floor
  ctx.fillRect(0, 0, width, height)

  ctx.save()
  ctx.strokeStyle = palette.floorGrid
  ctx.lineWidth = 1
  const step = Math.max(20, Math.round(width / 44))
  for (let x = step; x < width; x += step) {
    ctx.beginPath()
    ctx.moveTo(x + 0.5, 0)
    ctx.lineTo(x + 0.5, height)
    ctx.stroke()
  }
  for (let y = step; y < height; y += step) {
    ctx.beginPath()
    ctx.moveTo(0, y + 0.5)
    ctx.lineTo(width, y + 0.5)
    ctx.stroke()
  }
  ctx.restore()
}

function drawSpacePolygon(
  ctx: CanvasRenderingContext2D,
  space: FloorMapSpace,
  width: number,
  height: number,
  palette: CampusMapPalette,
  hoveredId: string | null,
  selectedId: string | null,
  pressedId: string | null,
  hoverAmount: number,
  pressAmount: number,
): void {
  const colors = colorsForAvailability(space.availabilityStatus)
  const isHovered = hoveredId === space.id
  const isSelected = selectedId === space.id
  const isPressed = pressedId === space.id

  buildPolygonPath(ctx, space.polygon, width, height)

  ctx.save()
  ctx.globalAlpha = space.isActive ? 1 : palette.inactiveAlpha
  ctx.fillStyle = colors.fill
  ctx.fill()

  if (isHovered || isPressed) {
    ctx.fillStyle = isPressed
      ? 'rgba(0, 68, 255, 0.18)'
      : `rgba(0, 68, 255, ${0.12 * hoverAmount})`
    ctx.fill()
  }

  ctx.lineWidth = isSelected ? 3 : isHovered ? 2.5 : 2
  ctx.strokeStyle = isSelected ? palette.selectedRing : colors.stroke
  ctx.stroke()

  if (isSelected) {
    ctx.lineWidth = 1
    ctx.strokeStyle = palette.selectedGlow
    ctx.stroke()
  }

  const centroid = polygonCentroid(space.polygon)
  const labelX = centroid.x * width
  const labelY = centroid.y * height + (isPressed ? 1 * pressAmount : 0)

  ctx.fillStyle = palette.ink
  ctx.font = '600 11px "IBM Plex Mono", ui-monospace, monospace'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(space.name, labelX, labelY)
  ctx.restore()
}

export function drawFloorMap(
  ctx: CanvasRenderingContext2D,
  state: FloorMapDrawState,
): void {
  const {
    width,
    height,
    floor,
    image,
    spaces,
    palette,
    hoveredId,
    selectedId,
    pressedId,
    contentOpacity,
    hoverAmount,
    pressAmount,
    emptyMessage,
  } = state

  ctx.clearRect(0, 0, width, height)

  if (image) {
    ctx.drawImage(image, 0, 0, width, height)
  } else {
    drawFallbackBackground(ctx, width, height, palette)
  }

  ctx.save()
  ctx.globalAlpha = contentOpacity

  for (const space of spaces) {
    drawSpacePolygon(
      ctx,
      space,
      width,
      height,
      palette,
      hoveredId,
      selectedId,
      pressedId,
      hoverAmount,
      pressAmount,
    )
  }

  if (emptyMessage) {
    ctx.fillStyle = palette.emptyInk
    ctx.font = '500 13px "IBM Plex Mono", ui-monospace, monospace'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(emptyMessage, width / 2, height / 2 - 10)
    ctx.font = '400 11px "IBM Plex Mono", ui-monospace, monospace'
    ctx.fillText(formatFloorLabel(floor), width / 2, height / 2 + 12)
  }

  ctx.restore()
}

export function hitTestFloorSpace(
  spaces: FloorMapSpace[],
  width: number,
  height: number,
  x: number,
  y: number,
): FloorMapSpace | null {
  for (let i = spaces.length - 1; i >= 0; i -= 1) {
    const space = spaces[i]
    if (isPointInPolygon(space.polygon, x / width, y / height)) {
      return space
    }
  }

  return null
}

/** Ray-casting in normalized coordinates. */
export function isPointInPolygon(
  polygon: MapPoint[],
  x: number,
  y: number,
): boolean {
  let inside = false
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].x
    const yi = polygon[i].y
    const xj = polygon[j].x
    const yj = polygon[j].y

    const intersect =
      yi > y !== yj > y &&
      x < ((xj - xi) * (y - yi)) / (yj - yi + Number.EPSILON) + xi

    if (intersect) {
      inside = !inside
    }
  }

  return inside
}
