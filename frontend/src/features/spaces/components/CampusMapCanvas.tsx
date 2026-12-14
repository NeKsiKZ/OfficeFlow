import {
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import { useTranslation } from 'react-i18next'
import { useTheme } from '../../../theme/ThemeProvider'
import { getCampusMapPalette } from '../campusMapPalette'
import {
  drawFloorMap,
  hitTestFloorSpace,
  polygonCentroid,
} from '../floorMapDraw'
import {
  getAvailabilityLabel,
  type FloorMapSpace,
} from '../floorMapTypes'
import type { CampusFloor } from '../floors'
import { formatSpaceRate, getSpaceTypeLabel } from '../types'

interface CampusMapCanvasProps {
  floor: CampusFloor
  imageUrl: string | null
  spaces: FloorMapSpace[]
  selectedSpaceId: string | null
  onSelect: (space: FloorMapSpace) => void
  emptyMessage: string | null
  ariaLabel: string
}

interface DisplaySnapshot {
  floor: CampusFloor
  imageUrl: string | null
  spaces: FloorMapSpace[]
  emptyMessage: string | null
}

function approach(
  current: number,
  target: number,
  dtMs: number,
  responseSec: number,
): number {
  const t = 1 - Math.exp(-dtMs / (responseSec * 1000))
  return current + (target - current) * t
}

export function CampusMapCanvas({
  floor,
  imageUrl,
  spaces,
  selectedSpaceId,
  onSelect,
  emptyMessage,
  ariaLabel,
}: CampusMapCanvasProps) {
  const { resolved } = useTheme()
  const containerRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [hoverTip, setHoverTip] = useState<FloorMapSpace | null>(null)
  const [loadedImage, setLoadedImage] = useState<HTMLImageElement | null>(null)

  const sizeRef = useRef({ width: 0, height: 0 })
  const displayRef = useRef<DisplaySnapshot>({
    floor,
    imageUrl,
    spaces,
    emptyMessage,
  })
  const pendingRef = useRef<DisplaySnapshot | null>(null)
  const selectedIdRef = useRef<string | null>(selectedSpaceId)
  const themeRef = useRef(resolved)
  const imageRef = useRef<HTMLImageElement | null>(null)

  const hoveredIdRef = useRef<string | null>(null)
  const pressedIdRef = useRef<string | null>(null)
  const pressOriginRef = useRef<{ x: number; y: number } | null>(null)
  const hoverAmountRef = useRef(0)
  const pressAmountRef = useRef(0)
  const contentOpacityRef = useRef(1)
  const contentTargetRef = useRef(1)
  const reduceMotionRef = useRef(false)
  const cursorRef = useRef<'default' | 'pointer'>('default')
  const rafRef = useRef(0)
  const lastTsRef = useRef(0)

  useEffect(() => {
    selectedIdRef.current = selectedSpaceId
  }, [selectedSpaceId])

  useEffect(() => {
    themeRef.current = resolved
  }, [resolved])

  useEffect(() => {
    if (!imageUrl) {
      imageRef.current = null
      setLoadedImage(null)
      return
    }

    let cancelled = false
    const img = new Image()
    img.decoding = 'async'
    img.onload = () => {
      if (cancelled) {
        return
      }
      imageRef.current = img
      setLoadedImage(img)
    }
    img.onerror = () => {
      if (cancelled) {
        return
      }
      imageRef.current = null
      setLoadedImage(null)
    }
    img.src = imageUrl

    return () => {
      cancelled = true
    }
  }, [imageUrl])

  useEffect(() => {
    const current = displayRef.current
    const next: DisplaySnapshot = { floor, imageUrl, spaces, emptyMessage }
    const floorChanged = current.floor !== floor
    const imageChanged = current.imageUrl !== imageUrl

    // Same floor — update zones / messages live (filters). Never blank the canvas.
    if (!floorChanged) {
      displayRef.current = next
      // Keep opacity at full when only filter membership changes.
      if (!imageChanged) {
        contentOpacityRef.current = 1
        contentTargetRef.current = 1
      }
      return
    }

    // Floor switch — swap immediately so previous polygons never linger.
    displayRef.current = next
    pendingRef.current = null
    hoveredIdRef.current = null
    pressedIdRef.current = null
    setHoverTip(null)

    if (reduceMotionRef.current) {
      contentOpacityRef.current = 1
      contentTargetRef.current = 1
      return
    }

    // Short fade-in of the new floor only (no fade-out of old zones).
    contentOpacityRef.current = 0
    contentTargetRef.current = 1
  }, [floor, imageUrl, spaces, emptyMessage])

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => {
      reduceMotionRef.current = media.matches
    }
    sync()
    media.addEventListener('change', sync)
    return () => media.removeEventListener('change', sync)
  }, [])

  useEffect(() => {
    const container = containerRef.current
    if (!container) {
      return
    }

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0]
      if (!entry) {
        return
      }

      sizeRef.current = {
        width: Math.max(1, Math.floor(entry.contentRect.width)),
        height: Math.max(1, Math.floor(entry.contentRect.height)),
      }
    })

    observer.observe(container)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) {
      return
    }

    const loop = (ts: number) => {
      const dt = lastTsRef.current ? Math.min(40, ts - lastTsRef.current) : 16
      lastTsRef.current = ts

      const reduceMotion = reduceMotionRef.current
      const hoverTarget = hoveredIdRef.current ? 1 : 0
      const pressTarget = pressedIdRef.current ? 1 : 0

      hoverAmountRef.current = reduceMotion
        ? hoverTarget
        : approach(hoverAmountRef.current, hoverTarget, dt, 0.12)
      pressAmountRef.current = reduceMotion
        ? pressTarget
        : approach(pressAmountRef.current, pressTarget, dt, 0.08)

      contentOpacityRef.current = reduceMotion
        ? contentTargetRef.current
        : approach(
            contentOpacityRef.current,
            contentTargetRef.current,
            dt,
            0.14,
          )

      if (
        pendingRef.current &&
        contentOpacityRef.current < 0.06 &&
        contentTargetRef.current === 0
      ) {
        displayRef.current = pendingRef.current
        pendingRef.current = null
        contentTargetRef.current = 1
        hoveredIdRef.current = null
        pressedIdRef.current = null
      }

      const { width, height } = sizeRef.current
      if (width > 0 && height > 0) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2)
        const pixelW = Math.floor(width * dpr)
        const pixelH = Math.floor(height * dpr)
        if (canvas.width !== pixelW || canvas.height !== pixelH) {
          canvas.width = pixelW
          canvas.height = pixelH
          canvas.style.width = `${width}px`
          canvas.style.height = `${height}px`
        }

        const ctx = canvas.getContext('2d')
        if (ctx) {
          const display = displayRef.current
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
          drawFloorMap(ctx, {
            width,
            height,
            floor: display.floor,
            image: imageRef.current,
            spaces: display.spaces,
            palette: getCampusMapPalette(themeRef.current),
            hoveredId: hoveredIdRef.current,
            selectedId: selectedIdRef.current,
            pressedId: pressedIdRef.current,
            contentOpacity: contentOpacityRef.current,
            hoverAmount: hoverAmountRef.current,
            pressAmount: pressAmountRef.current,
            reduceMotion,
            emptyMessage: display.emptyMessage,
          })
        }
      }

      rafRef.current = requestAnimationFrame(loop)
    }

    rafRef.current = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(rafRef.current)
    }
  }, [loadedImage])

  function pointerToLocal(event: ReactPointerEvent<HTMLCanvasElement>): {
    x: number
    y: number
  } {
    const canvas = canvasRef.current
    if (!canvas) {
      return { x: 0, y: 0 }
    }

    const rect = canvas.getBoundingClientRect()
    return {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    }
  }

  function setCursor(next: 'default' | 'pointer') {
    if (cursorRef.current === next) {
      return
    }
    cursorRef.current = next
    if (canvasRef.current) {
      canvasRef.current.style.cursor = next
    }
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLCanvasElement>) {
    const { width, height } = sizeRef.current
    if (width === 0) {
      return
    }

    const { x, y } = pointerToLocal(event)
    const hit = hitTestFloorSpace(
      displayRef.current.spaces,
      width,
      height,
      x,
      y,
    )

    if (pressedIdRef.current && pressOriginRef.current) {
      const dx = x - pressOriginRef.current.x
      const dy = y - pressOriginRef.current.y
      if (Math.hypot(dx, dy) > 12 || hit?.id !== pressedIdRef.current) {
        pressedIdRef.current = null
      }
    }

    if (event.pointerType === 'mouse') {
      hoveredIdRef.current = hit?.id ?? null
      setHoverTip((current) => (current?.id === hit?.id ? current : hit))
    }

    setCursor(hit ? 'pointer' : 'default')
  }

  function handlePointerDown(event: ReactPointerEvent<HTMLCanvasElement>) {
    const { width, height } = sizeRef.current
    if (width === 0) {
      return
    }

    const { x, y } = pointerToLocal(event)
    const hit = hitTestFloorSpace(
      displayRef.current.spaces,
      width,
      height,
      x,
      y,
    )

    if (hit) {
      pressedIdRef.current = hit.id
      pressOriginRef.current = { x, y }
      hoveredIdRef.current = hit.id
      event.currentTarget.setPointerCapture(event.pointerId)
    } else {
      pressedIdRef.current = null
      pressOriginRef.current = null
    }
  }

  function handlePointerUp(event: ReactPointerEvent<HTMLCanvasElement>) {
    const { width, height } = sizeRef.current
    const pressedId = pressedIdRef.current
    pressedIdRef.current = null
    pressOriginRef.current = null

    if (!pressedId || width === 0) {
      return
    }

    const { x, y } = pointerToLocal(event)
    const hit = hitTestFloorSpace(
      displayRef.current.spaces,
      width,
      height,
      x,
      y,
    )

    if (hit && hit.id === pressedId) {
      onSelect(hit)
    }
  }

  function handlePointerCancel() {
    pressedIdRef.current = null
    pressOriginRef.current = null
  }

  function handlePointerLeave() {
    if (!pressedIdRef.current) {
      hoveredIdRef.current = null
      setHoverTip(null)
      setCursor('default')
    }
  }

  return (
    <div ref={containerRef} className="relative aspect-[16/10] w-full">
      <div className="of-map-floor absolute inset-0 overflow-hidden border border-[color:var(--of-separator)]">
        <canvas
          ref={canvasRef}
          role="application"
          aria-label={ariaLabel}
          className="block h-full w-full touch-manipulation"
          style={{ cursor: 'default', touchAction: 'manipulation' }}
          onPointerMove={handlePointerMove}
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerCancel}
          onPointerLeave={handlePointerLeave}
        />
      </div>

      {hoverTip ? <SpaceHoverTooltip space={hoverTip} /> : null}
    </div>
  )
}

function SpaceHoverTooltip({ space }: { space: FloorMapSpace }) {
  const { t } = useTranslation()
  const centroid = polygonCentroid(space.polygon)
  const area =
    space.areaSquareMeters != null
      ? `${space.areaSquareMeters} m²`
      : t('spaces.areaNa')

  return (
    <div
      role="tooltip"
      className="pointer-events-none absolute z-20 min-w-[10rem] border border-[color:var(--of-separator)] bg-[color:var(--of-bg)] px-3 py-2 shadow-hard"
      style={{
        left: `${centroid.x * 100}%`,
        top: `${centroid.y * 100}%`,
        transform: 'translate(-50%, calc(-100% - 10px))',
      }}
    >
      <p className="text-[0.8125rem] font-semibold tracking-[-0.01em] text-ink-900">
        {space.name}
      </p>
      <p className="of-caption mt-1 text-ink-600">
        {getSpaceTypeLabel(space.type)} ·{' '}
        {formatSpaceRate({
          ...space,
          floor: null,
          zone: null,
          level: null,
          locationId: '',
        })}
      </p>
      <p className="of-caption mt-0.5 text-ink-600">{area}</p>
      <p className="of-caption mt-1">
        <span className="of-stamp">{getAvailabilityLabel(space.availabilityStatus)}</span>
      </p>
    </div>
  )
}
