import type { MapPoint } from './floorMapTypes'

export interface EditorView {
  scale: number
  panX: number
  panY: number
}

export const DEFAULT_EDITOR_VIEW: EditorView = {
  scale: 1,
  panX: 0,
  panY: 0,
}

export const MIN_EDITOR_SCALE = 0.5
export const MAX_EDITOR_SCALE = 6

export function clampEditorScale(scale: number): number {
  return Math.min(MAX_EDITOR_SCALE, Math.max(MIN_EDITOR_SCALE, scale))
}

/** Screen (canvas CSS px) → normalized map point, accounting for pan/zoom. */
export function screenToNormalized(
  screenX: number,
  screenY: number,
  view: EditorView,
  width: number,
  height: number,
): MapPoint {
  const worldX = (screenX - view.panX) / view.scale
  const worldY = (screenY - view.panY) / view.scale
  return {
    x: Math.min(1, Math.max(0, worldX / width)),
    y: Math.min(1, Math.max(0, worldY / height)),
  }
}

/** Constrain next vertex to horizontal or vertical relative to previous (Shift). */
export function constrainAxisAligned(
  previous: MapPoint | null,
  next: MapPoint,
  shiftKey: boolean,
): MapPoint {
  if (!shiftKey || !previous) {
    return next
  }

  const dx = Math.abs(next.x - previous.x)
  const dy = Math.abs(next.y - previous.y)

  if (dx >= dy) {
    return { x: next.x, y: previous.y }
  }

  return { x: previous.x, y: next.y }
}

export function offsetPolygon(
  points: MapPoint[],
  dx = 0.04,
  dy = 0.04,
): MapPoint[] {
  return translatePolygon(points, dx, dy)
}

/** Translate polygon as a rigid body, clamped so every vertex stays in 0–1. */
export function translatePolygon(
  points: MapPoint[],
  dx: number,
  dy: number,
): MapPoint[] {
  if (points.length === 0) {
    return points
  }

  let minX = points[0].x
  let maxX = points[0].x
  let minY = points[0].y
  let maxY = points[0].y

  for (const point of points) {
    minX = Math.min(minX, point.x)
    maxX = Math.max(maxX, point.x)
    minY = Math.min(minY, point.y)
    maxY = Math.max(maxY, point.y)
  }

  const clampedDx = Math.min(1 - maxX, Math.max(-minX, dx))
  const clampedDy = Math.min(1 - maxY, Math.max(-minY, dy))

  return points.map((point) => ({
    x: point.x + clampedDx,
    y: point.y + clampedDy,
  }))
}

export function zoomAtScreenPoint(
  view: EditorView,
  screenX: number,
  screenY: number,
  factor: number,
): EditorView {
  const nextScale = clampEditorScale(view.scale * factor)
  if (nextScale === view.scale) {
    return view
  }

  const worldX = (screenX - view.panX) / view.scale
  const worldY = (screenY - view.panY) / view.scale

  return {
    scale: nextScale,
    panX: screenX - worldX * nextScale,
    panY: screenY - worldY * nextScale,
  }
}
