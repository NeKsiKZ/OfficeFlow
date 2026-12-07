import axios from 'axios'
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import { useTranslation } from 'react-i18next'
import { PageHeader } from '../../../components/ui/PageHeader'
import { LoadingBlock, StatusBlock } from '../../../components/ui/StatusBlock'
import { useTheme } from '../../../theme/ThemeProvider'
import { getCampusMapPalette } from '../campusMapPalette'
import {
  constrainAxisAligned,
  DEFAULT_EDITOR_VIEW,
  offsetPolygon,
  screenToNormalized,
  translatePolygon,
  zoomAtScreenPoint,
  type EditorView,
} from '../editorView'
import {
  buildPolygonPath,
  drawFloorMap,
  hitTestFloorSpace,
} from '../floorMapDraw'
import {
  clearSpaceMapPolygon,
  fetchFloorMap,
  resolveFloorPlanImageUrl,
  setSpaceMapPolygon,
  uploadFloorPlan,
} from '../floorMapsApi'
import type { FloorMap, FloorMapSpace, MapPoint } from '../floorMapTypes'
import {
  buildFloorRange,
  clampFloor,
  formatFloorLabel,
} from '../floors'
import { LocationSelect } from '../../locations/components/LocationSelect'
import { useLocations } from '../../locations/hooks/useLocations'
import { useSpaces } from '../hooks/useSpaces'
import { rasterizePdfFirstPage, readImageDimensions } from '../pdfToImage'
import { createSpace, updateSpace } from '../spacesApi'
import {
  SpaceType,
  getSpaceTypeLabel,
  type Space,
  type SpaceType as SpaceTypeValue,
} from '../types'

type EditorTool = 'draw' | 'select'

interface SpaceClipboard {
  name: string
  type: SpaceTypeValue
  hourlyRate: number | null
  monthlySubscriptionRate: number | null
  areaSquareMeters: number | null
  capacity: number | null
  polygon: MapPoint[]
}

type EditorUndoEntry =
  | { kind: 'move'; spaceId: string; polygon: MapPoint[] }
  | { kind: 'remove'; spaceId: string; polygon: MapPoint[] }

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false
  }
  const tag = target.tagName
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable
  )
}

function getApiErrorMessage(
  error: unknown,
  fallback: string,
  networkError: string,
): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as
      | { message?: string; errors?: string[] }
      | undefined
    if (data?.errors?.length) {
      return data.errors.join(' ')
    }
    if (data?.message) {
      return data.message
    }
    if (error.code === 'ERR_NETWORK') {
      return networkError
    }
    return error.message
  }
  if (error instanceof Error) {
    return error.message
  }
  return fallback
}

function buildSpaceCode(name: string, type: SpaceTypeValue): string {
  const prefix =
    type === SpaceType.Desk ? 'DSK' : type === SpaceType.Room ? 'RM' : 'PRK'
  const slug = name
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 12)
  const suffix = Date.now().toString(36).slice(-4).toUpperCase()
  return `${prefix}-${slug || 'SPACE'}-${suffix}`
}

function spaceRateValue(space: FloorMapSpace): string {
  if (space.type === SpaceType.Room) {
    return String(space.monthlySubscriptionRate ?? '')
  }
  return String(space.hourlyRate ?? '')
}

export function FloorPlanEditorPage() {
  const { t } = useTranslation()
  const tRef = useRef(t)
  tRef.current = t
  const mapEmptyMessageRef = useRef(t('floorPlan.uploadToStart'))
  mapEmptyMessageRef.current = t('floorPlan.uploadToStart')

  const { resolved } = useTheme()
  const { locations } = useLocations(true)
  const [locationId, setLocationId] = useState('')
  const { spaces, refetch } = useSpaces(
    locationId ? { locationId } : {},
  )
  const [floor, setFloor] = useState(1)
  const [floorMap, setFloorMap] = useState<FloorMap | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [activityLog, setActivityLog] = useState<string[]>([])
  const [tool, setTool] = useState<EditorTool>('draw')
  const [draftPoints, setDraftPoints] = useState<MapPoint[]>([])
  const [pendingPolygon, setPendingPolygon] = useState<MapPoint[] | null>(null)
  const [selectedSpaceId, setSelectedSpaceId] = useState<string | null>(null)
  const [bindMode, setBindMode] = useState<'create' | 'link'>('create')
  const [name, setName] = useState('')
  const [type, setType] = useState<SpaceTypeValue>(SpaceType.Room)
  const [price, setPrice] = useState('')
  const [area, setArea] = useState('25')
  const [capacity, setCapacity] = useState('4')
  const [spotNumber, setSpotNumber] = useState('')
  const [linkSpaceId, setLinkSpaceId] = useState('')
  const [busy, setBusy] = useState(false)
  const [view, setView] = useState<EditorView>(DEFAULT_EDITOR_VIEW)
  const [cursorPreview, setCursorPreview] = useState<MapPoint | null>(null)
  const [clipboard, setClipboard] = useState<SpaceClipboard | null>(null)

  const containerRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const imageRef = useRef<HTMLImageElement | null>(null)
  const sizeRef = useRef({ width: 0, height: 0 })
  const draftRef = useRef<MapPoint[]>([])
  const spacesRef = useRef<FloorMapSpace[]>([])
  const pendingRef = useRef<MapPoint[] | null>(null)
  const viewRef = useRef(view)
  const cursorPreviewRef = useRef<MapPoint | null>(null)
  const clipboardRef = useRef<SpaceClipboard | null>(null)
  const selectedSpaceRef = useRef<FloorMapSpace | null>(null)
  const busyRef = useRef(false)
  const panDragRef = useRef<{
    startX: number
    startY: number
    panX: number
    panY: number
  } | null>(null)
  const moveDragRef = useRef<{
    spaceId: string
    origin: MapPoint
    originalPolygon: MapPoint[]
    currentPolygon: MapPoint[]
  } | null>(null)
  const editorUndoStackRef = useRef<EditorUndoEntry[]>([])

  draftRef.current = draftPoints
  spacesRef.current = floorMap?.spaces ?? []
  pendingRef.current = pendingPolygon
  viewRef.current = view
  cursorPreviewRef.current = cursorPreview
  clipboardRef.current = clipboard
  busyRef.current = busy

  function pushLog(message: string) {
    setActivityLog((current) => [...current.slice(-7), message])
  }

  const selectedSpace = useMemo(
    () => floorMap?.spaces.find((space) => space.id === selectedSpaceId) ?? null,
    [floorMap, selectedSpaceId],
  )
  selectedSpaceRef.current = selectedSpace

  const linkableSpaces = useMemo(
    () =>
      spaces.filter(
        (space) =>
          space.floorNumber === floor &&
          !floorMap?.spaces.some((mapped) => mapped.id === space.id),
      ),
    [spaces, floor, floorMap],
  )

  useEffect(() => {
    if (!locationId && locations.length > 0) {
      setLocationId(locations[0].id)
    }
  }, [locationId, locations])

  const selectedLocation = useMemo(
    () => locations.find((location) => location.id === locationId) ?? null,
    [locations, locationId],
  )

  const floorOptions = useMemo(
    () =>
      selectedLocation
        ? buildFloorRange(
            selectedLocation.minFloorNumber,
            selectedLocation.maxFloorNumber,
          )
        : [0, 1],
    [selectedLocation],
  )

  useEffect(() => {
    if (!selectedLocation) {
      return
    }

    setFloor((current) =>
      clampFloor(
        current,
        selectedLocation.minFloorNumber,
        selectedLocation.maxFloorNumber,
      ),
    )
  }, [selectedLocation])

  async function reloadMap() {
    if (!locationId) {
      setFloorMap(null)
      setLoading(false)
      return
    }

    setLoading(true)
    setError(null)
    try {
      const data = await fetchFloorMap(locationId, floor)
      setFloorMap(data)
    } catch (err) {
      setError(
        getApiErrorMessage(
          err,
          t('floorPlan.mapLoadFailed'),
          t('common.networkError'),
        ),
      )
      setFloorMap(null)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void reloadMap()
    setDraftPoints([])
    setPendingPolygon(null)
    setSelectedSpaceId(null)
    setView(DEFAULT_EDITOR_VIEW)
    setCursorPreview(null)
    setActivityLog([])
    editorUndoStackRef.current = []
    moveDragRef.current = null
  }, [floor, locationId])

  useEffect(() => {
    if (!selectedSpace || pendingPolygon) {
      return
    }

    setName(selectedSpace.name)
    setType(selectedSpace.type)
    setPrice(spaceRateValue(selectedSpace))
    setArea(String(selectedSpace.areaSquareMeters ?? 25))
    setCapacity(String(selectedSpace.capacity ?? 4))
    setSpotNumber(selectedSpace.spotNumber ?? selectedSpace.code)
  }, [selectedSpace, pendingPolygon])

  useEffect(() => {
    const imageUrl = floorMap?.floorPlan
      ? resolveFloorPlanImageUrl(floorMap.floorPlan.imageUrl)
      : null

    if (!imageUrl) {
      imageRef.current = null
      return
    }

    let cancelled = false
    const img = new Image()
    img.onload = () => {
      if (!cancelled) {
        imageRef.current = img
      }
    }
    img.onerror = () => {
      if (!cancelled) {
        imageRef.current = null
      }
    }
    img.src = imageUrl
    return () => {
      cancelled = true
    }
  }, [floorMap?.floorPlan?.imageUrl])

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

    let raf = 0
    const loop = () => {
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
          const currentView = viewRef.current
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
          ctx.clearRect(0, 0, width, height)
          ctx.save()
          ctx.translate(currentView.panX, currentView.panY)
          ctx.scale(currentView.scale, currentView.scale)

          drawFloorMap(ctx, {
            width,
            height,
            floor,
            image: imageRef.current,
            spaces: spacesRef.current,
            palette: getCampusMapPalette(resolved),
            hoveredId: null,
            selectedId: selectedSpaceId,
            pressedId: null,
            contentOpacity: 1,
            hoverAmount: 0,
            pressAmount: 0,
            reduceMotion: true,
            emptyMessage: floorMap?.floorPlan
              ? null
              : mapEmptyMessageRef.current,
          })

          const draft = draftRef.current
          const preview = cursorPreviewRef.current
          const draftWithPreview =
            draft.length > 0 && preview ? [...draft, preview] : draft

          if (draftWithPreview.length > 0) {
            ctx.save()
            buildPolygonPath(ctx, draftWithPreview, width, height)
            ctx.strokeStyle = '#0044FF'
            ctx.lineWidth = 2 / currentView.scale
            ctx.setLineDash([6 / currentView.scale, 4 / currentView.scale])
            ctx.stroke()
            ctx.setLineDash([])
            for (const point of draft) {
              const size = 6 / currentView.scale
              ctx.fillStyle = '#0044FF'
              ctx.fillRect(
                point.x * width - size / 2,
                point.y * height - size / 2,
                size,
                size,
              )
            }
            ctx.restore()
          }

          const pending = pendingRef.current
          if (pending && pending.length >= 3) {
            ctx.save()
            buildPolygonPath(ctx, pending, width, height)
            ctx.fillStyle = 'rgba(0, 68, 255, 0.2)'
            ctx.fill()
            ctx.strokeStyle = '#0044FF'
            ctx.lineWidth = 2 / currentView.scale
            ctx.stroke()
            ctx.restore()
          }

          ctx.restore()
        }
      }
      raf = requestAnimationFrame(loop)
    }

    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [floor, floorMap, resolved, selectedSpaceId])

  function pointerToScreen(event: ReactPointerEvent<HTMLCanvasElement>): {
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

  function pointerToNormalizedPoint(
    event: ReactPointerEvent<HTMLCanvasElement>,
  ): MapPoint {
    const { width, height } = sizeRef.current
    const screen = pointerToScreen(event)
    return screenToNormalized(screen.x, screen.y, viewRef.current, width, height)
  }

  function closeDraft(points: MapPoint[]) {
    if (points.length < 3) {
      setError(t('floorPlan.needThreePoints'))
      return
    }
    setPendingPolygon(points)
    setDraftPoints([])
    setCursorPreview(null)
    setSelectedSpaceId(null)
    setBindMode('create')
    setError(null)
    pushLog(t('floorPlan.polygonClosed'))
  }

  function applyLocalPolygon(spaceId: string, polygon: MapPoint[]) {
    setFloorMap((current) => {
      if (!current) {
        return current
      }
      return {
        ...current,
        spaces: current.spaces.map((space) =>
          space.id === spaceId ? { ...space, polygon } : space,
        ),
      }
    })
  }

  function handleCanvasPointerDown(event: ReactPointerEvent<HTMLCanvasElement>) {
    if (!floorMap?.floorPlan || pendingPolygon) {
      return
    }

    const { width, height } = sizeRef.current
    const screen = pointerToScreen(event)
    const wantPan =
      event.button === 1 || event.altKey || event.button === 2

    if (wantPan) {
      event.preventDefault()
      panDragRef.current = {
        startX: screen.x,
        startY: screen.y,
        panX: view.panX,
        panY: view.panY,
      }
      event.currentTarget.setPointerCapture(event.pointerId)
      return
    }

    if (event.button !== 0) {
      return
    }

    const raw = pointerToNormalizedPoint(event)

    if (tool === 'select') {
      const worldX = (screen.x - view.panX) / view.scale
      const worldY = (screen.y - view.panY) / view.scale
      const hit = hitTestFloorSpace(floorMap.spaces, width, height, worldX, worldY)
      setDraftPoints([])
      setCursorPreview(null)

      if (!hit) {
        // Empty drag pans; click clears selection.
        setSelectedSpaceId(null)
        panDragRef.current = {
          startX: screen.x,
          startY: screen.y,
          panX: view.panX,
          panY: view.panY,
        }
        event.currentTarget.setPointerCapture(event.pointerId)
        return
      }

      // Hit: select + drag to move the zone.
      setSelectedSpaceId(hit.id)
      moveDragRef.current = {
        spaceId: hit.id,
        origin: raw,
        originalPolygon: hit.polygon.map((point) => ({ ...point })),
        currentPolygon: hit.polygon.map((point) => ({ ...point })),
      }
      event.currentTarget.setPointerCapture(event.pointerId)
      return
    }

    if (tool !== 'draw') {
      return
    }

    if (event.detail >= 2) {
      closeDraft(draftPoints)
      return
    }

    const previous = draftPoints[draftPoints.length - 1] ?? null
    const point = constrainAxisAligned(previous, raw, event.shiftKey)
    setDraftPoints((current) => [...current, point])
    setCursorPreview(null)
  }

  function handleCanvasPointerMove(event: ReactPointerEvent<HTMLCanvasElement>) {
    if (panDragRef.current) {
      const screen = pointerToScreen(event)
      const drag = panDragRef.current
      setView({
        scale: viewRef.current.scale,
        panX: drag.panX + (screen.x - drag.startX),
        panY: drag.panY + (screen.y - drag.startY),
      })
      return
    }

    if (moveDragRef.current) {
      const drag = moveDragRef.current
      const raw = pointerToNormalizedPoint(event)
      let dx = raw.x - drag.origin.x
      let dy = raw.y - drag.origin.y
      if (event.shiftKey) {
        if (Math.abs(dx) >= Math.abs(dy)) {
          dy = 0
        } else {
          dx = 0
        }
      }
      const nextPolygon = translatePolygon(drag.originalPolygon, dx, dy)
      drag.currentPolygon = nextPolygon
      applyLocalPolygon(drag.spaceId, nextPolygon)
      return
    }

    if (tool !== 'draw' || draftPoints.length === 0 || pendingPolygon) {
      setCursorPreview(null)
      return
    }

    const raw = pointerToNormalizedPoint(event)
    const previous = draftPoints[draftPoints.length - 1] ?? null
    setCursorPreview(constrainAxisAligned(previous, raw, event.shiftKey))
  }

  function handleCanvasPointerUp(event: ReactPointerEvent<HTMLCanvasElement>) {
    if (panDragRef.current) {
      panDragRef.current = null
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId)
      }
    }

    const moveDrag = moveDragRef.current
    if (moveDrag) {
      moveDragRef.current = null
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId)
      }
      void persistMovedPolygon(
        moveDrag.spaceId,
        moveDrag.originalPolygon,
        moveDrag.currentPolygon,
      )
    }
  }

  function polygonsEqual(a: MapPoint[], b: MapPoint[]): boolean {
    if (a.length !== b.length) {
      return false
    }
    for (let i = 0; i < a.length; i += 1) {
      if (a[i].x !== b[i].x || a[i].y !== b[i].y) {
        return false
      }
    }
    return true
  }

  async function persistMovedPolygon(
    spaceId: string,
    previousPolygon: MapPoint[],
    polygon: MapPoint[],
  ) {
    if (polygonsEqual(previousPolygon, polygon)) {
      return
    }

    setBusy(true)
    setError(null)
    try {
      await setSpaceMapPolygon(spaceId, polygon)
      editorUndoStackRef.current.push({
        kind: 'move',
        spaceId,
        polygon: previousPolygon.map((point) => ({ ...point })),
      })
      pushLog(t('floorPlan.movedUndo'))
    } catch (err) {
      setError(
        getApiErrorMessage(
          err,
          t('floorPlan.savePositionFailed'),
          t('common.networkError'),
        ),
      )
      await reloadMap()
    } finally {
      setBusy(false)
    }
  }

  async function undoLastEditorAction() {
    if (busyRef.current) {
      return false
    }

    const entry = editorUndoStackRef.current.pop()
    if (!entry) {
      return false
    }

    setBusy(true)
    setError(null)
    try {
      await setSpaceMapPolygon(entry.spaceId, entry.polygon)
      await reloadMap()
      setSelectedSpaceId(entry.spaceId)
      setTool('select')
      pushLog(
        entry.kind === 'remove'
          ? t('floorPlan.removalUndone')
          : t('floorPlan.moveUndone'),
      )
      return true
    } catch (err) {
      editorUndoStackRef.current.push(entry)
      setError(
        getApiErrorMessage(
          err,
          t('floorPlan.undoFailed'),
          t('common.networkError'),
        ),
      )
      await reloadMap()
      return true
    } finally {
      setBusy(false)
    }
  }

  // React's onWheel is passive — attach a non-passive listener so the page
  // does not scroll while zooming the floor plan.
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) {
      return
    }

    function onWheel(event: WheelEvent) {
      event.preventDefault()
      event.stopPropagation()
      const target = canvasRef.current
      if (!target) {
        return
      }
      const rect = target.getBoundingClientRect()
      const screenX = event.clientX - rect.left
      const screenY = event.clientY - rect.top
      const factor = event.deltaY < 0 ? 1.12 : 1 / 1.12
      setView((current) => zoomAtScreenPoint(current, screenX, screenY, factor))
    }

    canvas.addEventListener('wheel', onWheel, { passive: false })
    return () => canvas.removeEventListener('wheel', onWheel)
  }, [])

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (isTypingTarget(event.target)) {
        return
      }

      const mod = event.ctrlKey || event.metaKey

      if (mod && (event.key === 'c' || event.key === 'C')) {
        event.preventDefault()
        copySelectedToClipboard()
        return
      }

      if (mod && (event.key === 'v' || event.key === 'V')) {
        event.preventDefault()
        void pasteFromClipboard()
        return
      }

      if (event.key === 'Enter') {
        setDraftPoints((current) => {
          if (current.length < 3) {
            setError(tRef.current('floorPlan.needThreePoints'))
            return current
          }
          setPendingPolygon(current)
          setCursorPreview(null)
          setSelectedSpaceId(null)
          setBindMode('create')
          setError(null)
          pushLog(tRef.current('floorPlan.polygonClosed'))
          return []
        })
      }
      if (event.key === 'Escape') {
        const activeMove = moveDragRef.current
        if (activeMove) {
          applyLocalPolygon(activeMove.spaceId, activeMove.originalPolygon)
          moveDragRef.current = null
          pushLog(tRef.current('floorPlan.moveCancelled'))
          return
        }
        setDraftPoints([])
        setPendingPolygon(null)
        setCursorPreview(null)
      }

      if ((event.key === 'z' || event.key === 'Z') && mod) {
        event.preventDefault()
        void (async () => {
          const undid = await undoLastEditorAction()
          if (!undid) {
            setDraftPoints((current) => current.slice(0, -1))
          }
        })()
        return
      }

      if (event.key === 'Delete' || event.key === 'Backspace') {
        if (!selectedSpaceRef.current) {
          return
        }
        event.preventDefault()
        void handleDeleteSelected()
        return
      }

      if (event.key === '0' && mod) {
        event.preventDefault()
        setView(DEFAULT_EDITOR_VIEW)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  async function handleUpload(fileList: FileList | null) {
    if (!fileList?.[0] || !locationId) {
      return
    }

    setBusy(true)
    setError(null)

    try {
      let file = fileList[0]
      if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
        pushLog(t('floorPlan.rasterizing'))
        file = await rasterizePdfFirstPage(file)
      }

      const dims = await readImageDimensions(file)
      await uploadFloorPlan(locationId, floor, file, dims.width, dims.height)
      pushLog(t('floorPlan.uploaded'))
      await reloadMap()
    } catch (err) {
      setError(
        getApiErrorMessage(
          err,
          t('floorPlan.uploadFailed'),
          t('common.networkError'),
        ),
      )
    } finally {
      setBusy(false)
    }
  }

  async function handleBindCreate(event: FormEvent) {
    event.preventDefault()
    if (!pendingPolygon) {
      return
    }

    setBusy(true)
    setError(null)
    try {
      const parsedPrice = Number(price)
      if (!name.trim() || !Number.isFinite(parsedPrice) || parsedPrice <= 0) {
        setError(t('floorPlan.namePriceRequired'))
        setBusy(false)
        return
      }

      if (!locationId) {
        setError(t('floorPlan.selectLocationFirst'))
        setBusy(false)
        return
      }

      const created = await createSpace({
        locationId,
        name: name.trim(),
        code: buildSpaceCode(name, type),
        type,
        hourlyRate:
          type === SpaceType.Desk || type === SpaceType.ParkingSpace
            ? parsedPrice
            : null,
        monthlySubscriptionRate: type === SpaceType.Room ? parsedPrice : null,
        areaSquareMeters: type === SpaceType.Room ? Number(area) || 25 : null,
        capacity: type === SpaceType.Room ? Number(capacity) || 4 : null,
        spotNumber:
          type === SpaceType.ParkingSpace
            ? spotNumber.trim() || buildSpaceCode(name, type)
            : null,
        floorNumber: floor,
      })

      await setSpaceMapPolygon(created.spaceId, pendingPolygon)
      setPendingPolygon(null)
      setSelectedSpaceId(created.spaceId)
      setTool('select')
      pushLog(t('floorPlan.created', { name: name.trim() }))
      await refetch()
      await reloadMap()
    } catch (err) {
      setError(
        getApiErrorMessage(
          err,
          t('floorPlan.createFailed'),
          t('common.networkError'),
        ),
      )
    } finally {
      setBusy(false)
    }
  }

  async function handleBindLink(event: FormEvent) {
    event.preventDefault()
    if (!pendingPolygon || !linkSpaceId) {
      return
    }

    setBusy(true)
    setError(null)
    try {
      await setSpaceMapPolygon(linkSpaceId, pendingPolygon)
      setPendingPolygon(null)
      setSelectedSpaceId(linkSpaceId)
      setLinkSpaceId('')
      setTool('select')
      pushLog(t('floorPlan.linked'))
      await reloadMap()
    } catch (err) {
      setError(
        getApiErrorMessage(
          err,
          t('floorPlan.linkFailed'),
          t('common.networkError'),
        ),
      )
    } finally {
      setBusy(false)
    }
  }

  async function handleUpdateSelected(event: FormEvent) {
    event.preventDefault()
    if (!selectedSpace) {
      return
    }

    setBusy(true)
    setError(null)
    try {
      const parsedPrice = Number(price)
      if (!name.trim() || !Number.isFinite(parsedPrice) || parsedPrice <= 0) {
        setError(t('floorPlan.namePriceRequired'))
        setBusy(false)
        return
      }

      await updateSpace(selectedSpace.id, {
        name: name.trim(),
        hourlyRate:
          selectedSpace.type === SpaceType.Desk ||
          selectedSpace.type === SpaceType.ParkingSpace
            ? parsedPrice
            : null,
        monthlySubscriptionRate:
          selectedSpace.type === SpaceType.Room ? parsedPrice : null,
        areaSquareMeters:
          selectedSpace.type === SpaceType.Room ? Number(area) || 25 : null,
        capacity:
          selectedSpace.type === SpaceType.Room ? Number(capacity) || 4 : null,
        spotNumber:
          selectedSpace.type === SpaceType.ParkingSpace
            ? spotNumber.trim() || selectedSpace.spotNumber
            : null,
      })

      pushLog(t('floorPlan.updated', { name: name.trim() }))
      await refetch()
      await reloadMap()
    } catch (err) {
      setError(
        getApiErrorMessage(
          err,
          t('floorPlan.updateFailed'),
          t('common.networkError'),
        ),
      )
    } finally {
      setBusy(false)
    }
  }

  function copySelectedToClipboard() {
    const space = selectedSpaceRef.current
    if (!space) {
      setError(t('floorPlan.selectToCopy'))
      return
    }

    const payload: SpaceClipboard = {
      name: space.name,
      type: space.type,
      hourlyRate: space.hourlyRate,
      monthlySubscriptionRate: space.monthlySubscriptionRate,
      areaSquareMeters: space.areaSquareMeters,
      capacity: space.capacity,
      polygon: space.polygon.map((point) => ({ ...point })),
    }

    clipboardRef.current = payload
    setClipboard(payload)
    setError(null)
    pushLog(t('floorPlan.copied', { name: space.name }))
  }

  async function pasteFromClipboard() {
    const payload = clipboardRef.current
    if (!payload) {
      setError(t('floorPlan.clipboardEmpty'))
      return
    }
    if (busyRef.current) {
      return
    }

    const rate =
      payload.type === SpaceType.Room
        ? payload.monthlySubscriptionRate
        : payload.hourlyRate

    if (rate == null || rate <= 0) {
      setError(t('floorPlan.clipboardNoRate'))
      return
    }

    setBusy(true)
    setError(null)
    try {
      const copyName = `${payload.name}${t('floorPlan.copySuffix')}`
      if (!locationId) {
        setError(t('floorPlan.selectLocationFirst'))
        return
      }

      const created = await createSpace({
        locationId,
        name: copyName,
        code: buildSpaceCode(copyName, payload.type),
        type: payload.type,
        hourlyRate:
          payload.type === SpaceType.Desk ||
          payload.type === SpaceType.ParkingSpace
            ? rate
            : null,
        monthlySubscriptionRate:
          payload.type === SpaceType.Room ? rate : null,
        areaSquareMeters:
          payload.type === SpaceType.Room
            ? payload.areaSquareMeters ?? 25
            : null,
        capacity:
          payload.type === SpaceType.Room ? payload.capacity ?? 4 : null,
        spotNumber:
          payload.type === SpaceType.ParkingSpace
            ? buildSpaceCode(copyName, payload.type)
            : null,
        floorNumber: floor,
      })

      const polygon = offsetPolygon(payload.polygon)
      await setSpaceMapPolygon(created.spaceId, polygon)

      // Next paste offsets further from the last pasted polygon.
      const nextClipboard: SpaceClipboard = {
        ...payload,
        polygon,
      }
      clipboardRef.current = nextClipboard
      setClipboard(nextClipboard)

      setPendingPolygon(null)
      setSelectedSpaceId(created.spaceId)
      setTool('select')
      pushLog(t('floorPlan.pasted', { name: copyName }))
      await refetch()
      await reloadMap()
    } catch (err) {
      setError(
        getApiErrorMessage(
          err,
          t('floorPlan.pasteFailed'),
          t('common.networkError'),
        ),
      )
    } finally {
      setBusy(false)
    }
  }

  async function handleCopySelected() {
    copySelectedToClipboard()
  }

  async function handleDeleteSelected() {
    const space = selectedSpaceRef.current
    const spaceId = space?.id ?? selectedSpaceId
    if (!spaceId || !space || busyRef.current) {
      return
    }

    const removedPolygon = space.polygon.map((point) => ({ ...point }))

    setBusy(true)
    setError(null)
    try {
      await clearSpaceMapPolygon(spaceId)
      editorUndoStackRef.current.push({
        kind: 'remove',
        spaceId,
        polygon: removedPolygon,
      })
      setSelectedSpaceId(null)
      pushLog(t('floorPlan.removed', { name: space.name }))
      await reloadMap()
    } catch (err) {
      setError(
        getApiErrorMessage(
          err,
          t('floorPlan.clearFailed'),
          t('common.networkError'),
        ),
      )
    } finally {
      setBusy(false)
    }
  }

  const cursor = panDragRef.current
    ? 'grabbing'
    : moveDragRef.current
      ? 'move'
      : tool === 'draw'
        ? 'crosshair'
        : 'default'

  return (
    <div className="space-y-5">
      <PageHeader
        index="[03B]"
        title={t('floorPlan.title')}
        description={t('floorPlan.description')}
      />

      <label className="block max-w-md space-y-1.5">
        <span className="of-label">{t('common.location')}</span>
        <LocationSelect
          locations={locations}
          value={locationId}
          onChange={setLocationId}
        />
      </label>

      <div className="of-grid-frame grid-cols-1 lg:grid-cols-[minmax(0,1fr)_17rem]">
        <div className="of-grid-cell min-w-0 space-y-3 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <div
              className="flex flex-wrap items-stretch border border-[color:var(--of-separator)] bg-[color:var(--of-bg-solid)]"
              role="group"
              aria-label={t('floors.selection')}
            >
              {floorOptions.map((value, index) => {
                const isActive = floor === value
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setFloor(value)}
                    aria-pressed={isActive}
                    title={formatFloorLabel(value)}
                    className={[
                      'of-btn min-w-[2.25rem] justify-center border-0 px-2.5 py-2.5 text-center text-[0.75rem] tabular-nums tracking-normal',
                      index > 0
                        ? 'border-l border-[color:var(--of-separator)]'
                        : '',
                      isActive
                        ? 'bg-brand-600 text-[color:var(--of-on-brand)]'
                        : 'text-ink-500',
                    ].join(' ')}
                  >
                    {value === 0 ? 'G' : value}
                  </button>
                )
              })}
            </div>
            <label className="of-btn-secondary cursor-pointer">
              {t('floorPlan.upload')}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,application/pdf"
                className="hidden"
                disabled={busy}
                onChange={(event) => {
                  void handleUpload(event.target.files)
                  event.target.value = ''
                }}
              />
            </label>
            <button
              type="button"
              className={tool === 'draw' ? 'of-btn-accent' : 'of-btn-ghost'}
              onClick={() => setTool('draw')}
            >
              {t('floorPlan.draw')}
            </button>
            <button
              type="button"
              className={tool === 'select' ? 'of-btn-accent' : 'of-btn-ghost'}
              onClick={() => setTool('select')}
              title={t('floorPlan.selectHint')}
            >
              {t('floorPlan.select')}
            </button>
            <button
              type="button"
              className="of-btn-ghost"
              onClick={() =>
                setView((current) => ({
                  ...current,
                  scale: Math.min(6, current.scale * 1.2),
                }))
              }
            >
              {t('floorPlan.zoomIn')}
            </button>
            <button
              type="button"
              className="of-btn-ghost"
              onClick={() =>
                setView((current) => ({
                  ...current,
                  scale: Math.max(0.5, current.scale / 1.2),
                }))
              }
            >
              {t('floorPlan.zoomOut')}
            </button>
            <button
              type="button"
              className="of-btn-ghost"
              onClick={() => setView(DEFAULT_EDITOR_VIEW)}
            >
              {t('floorPlan.resetView')}
            </button>
            <button
              type="button"
              className="of-btn-ghost"
              disabled={draftPoints.length === 0}
              onClick={() => setDraftPoints((current) => current.slice(0, -1))}
            >
              {t('floorPlan.undoPoint')}
            </button>
            <button
              type="button"
              className="of-btn-ghost"
              disabled={draftPoints.length < 3}
              onClick={() => closeDraft(draftPoints)}
            >
              {t('floorPlan.closePolygon')}
            </button>
            <button
              type="button"
              className="of-btn-secondary"
              disabled={!selectedSpace || busy || !!pendingPolygon}
              onClick={() => handleCopySelected()}
            >
              {t('floorPlan.copy')}
            </button>
            <button
              type="button"
              className="of-btn-secondary"
              disabled={!clipboard || busy || !!pendingPolygon}
              onClick={() => void pasteFromClipboard()}
            >
              {t('floorPlan.paste')}
            </button>
            <button
              type="button"
              className="of-btn-danger"
              disabled={!selectedSpaceId || busy}
              onClick={() => void handleDeleteSelected()}
            >
              {t('floorPlan.removeSelected')}
            </button>
          </div>

          <p className="of-caption">{t('floorPlan.shortcuts')}</p>

          {loading ? <LoadingBlock label={t('floorPlan.loading')} /> : null}
          {error ? <StatusBlock tone="error">{error}</StatusBlock> : null}

          <div
            ref={containerRef}
            className="relative aspect-[16/10] w-full overscroll-none"
          >
            <div className="absolute inset-0 border border-[color:var(--of-separator)] overscroll-none">
              <canvas
                ref={canvasRef}
                className="block h-full w-full touch-manipulation overscroll-none"
                style={{
                  cursor,
                  touchAction: 'none',
                }}
                onContextMenu={(event) => event.preventDefault()}
                onPointerDown={handleCanvasPointerDown}
                onPointerMove={handleCanvasPointerMove}
                onPointerUp={handleCanvasPointerUp}
                onPointerCancel={handleCanvasPointerUp}
              />
            </div>
            <span className="of-caption pointer-events-none absolute bottom-2 right-2 bg-[color:var(--of-bg)] px-2 py-1 border border-[color:var(--of-separator)]">
              {Math.round(view.scale * 100)}%
            </span>
          </div>

          <div
            className="max-h-24 overflow-y-auto border border-[color:var(--of-separator-soft)] bg-[color:var(--of-bg-solid)] px-3 py-2"
            aria-live="polite"
          >
            {activityLog.length === 0 ? (
              <p className="of-caption text-ink-500">{t('floorPlan.activityLog')}</p>
            ) : (
              <ul className="space-y-0.5">
                {activityLog.map((entry, index) => (
                  <li
                    key={`${index}-${entry}`}
                    className="of-caption font-mono text-[0.6875rem] text-ink-600"
                  >
                    › {entry}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <aside className="of-grid-cell flex min-w-0 flex-col gap-3 p-3">
          {pendingPolygon ? (
            <>
              <div className="flex items-center justify-between gap-2 border-b border-[color:var(--of-separator-soft)] pb-2">
                <p className="font-mono text-[0.625rem] uppercase tracking-[0.16em] text-brand-600">
                  {t('floorPlan.assignZone')}
                </p>
                <span className="of-stamp">{pendingPolygon.length} PTS</span>
              </div>

              <div className="of-grid-frame grid grid-cols-2">
                <button
                  type="button"
                  className={[
                    'of-grid-cell px-2 py-2 font-mono text-[0.625rem] uppercase tracking-[0.12em]',
                    bindMode === 'create'
                      ? 'bg-brand-600 text-[color:var(--of-on-brand)]'
                      : 'bg-[color:var(--of-bg-solid)] text-ink-500',
                  ].join(' ')}
                  onClick={() => setBindMode('create')}
                >
                  {t('floorPlan.create')}
                </button>
                <button
                  type="button"
                  className={[
                    'of-grid-cell px-2 py-2 font-mono text-[0.625rem] uppercase tracking-[0.12em]',
                    bindMode === 'link'
                      ? 'bg-brand-600 text-[color:var(--of-on-brand)]'
                      : 'bg-[color:var(--of-bg-solid)] text-ink-500',
                  ].join(' ')}
                  onClick={() => setBindMode('link')}
                >
                  {t('floorPlan.link')}
                </button>
              </div>

              {bindMode === 'create' ? (
                <form
                  className="flex flex-col gap-2"
                  onSubmit={(e) => void handleBindCreate(e)}
                >
                  <SpaceFields
                    name={name}
                    setName={setName}
                    type={type}
                    setType={setType}
                    typeLocked={false}
                    price={price}
                    setPrice={setPrice}
                    area={area}
                    setArea={setArea}
                    capacity={capacity}
                    setCapacity={setCapacity}
                    spotNumber={spotNumber}
                    setSpotNumber={setSpotNumber}
                  />
                  <button
                    type="submit"
                    className="of-btn-accent w-full py-2"
                    disabled={busy}
                  >
                    {t('floorPlan.createAndBind')}
                  </button>
                </form>
              ) : (
                <form
                  className="flex flex-col gap-2"
                  onSubmit={(e) => void handleBindLink(e)}
                >
                  <label className="block space-y-1">
                    <span className="of-label">{t('floorPlan.unmappedSpace')}</span>
                    <select
                      className="of-field py-2"
                      value={linkSpaceId}
                      onChange={(e) => setLinkSpaceId(e.target.value)}
                      required
                    >
                      <option value="">{t('floorPlan.selectEllipsis')}</option>
                      {linkableSpaces.map((space: Space) => (
                        <option key={space.id} value={space.id}>
                          {getSpaceTypeLabel(space.type)} · {space.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  {linkableSpaces.length === 0 ? (
                    <p className="of-caption">
                      {t('floorPlan.noneOnFloor')}
                    </p>
                  ) : null}
                  <button
                    type="submit"
                    className="of-btn-accent w-full py-2"
                    disabled={busy || !linkSpaceId}
                  >
                    {t('floorPlan.linkPolygon')}
                  </button>
                </form>
              )}

              <button
                type="button"
                className="of-btn-ghost w-full py-2"
                onClick={() => setPendingPolygon(null)}
              >
                {t('floorPlan.discard')}
              </button>
            </>
          ) : selectedSpace ? (
            <>
              <div className="flex items-start justify-between gap-2 border-b border-[color:var(--of-separator-soft)] pb-2">
                <div className="min-w-0">
                  <p className="font-mono text-[0.625rem] uppercase tracking-[0.16em] text-brand-600">
                    {t('floorPlan.editType', {
                      type: getSpaceTypeLabel(selectedSpace.type),
                    })}
                  </p>
                  <p className="mt-0.5 truncate font-display text-sm font-semibold tracking-[-0.02em] text-ink-900">
                    {selectedSpace.name}
                  </p>
                </div>
                <span className="of-stamp shrink-0">
                  F{floor}
                </span>
              </div>

              <form
                className="flex flex-col gap-2"
                onSubmit={(e) => void handleUpdateSelected(e)}
              >
                <SpaceFields
                  name={name}
                  setName={setName}
                  type={type}
                  setType={setType}
                  typeLocked
                  price={price}
                  setPrice={setPrice}
                  area={area}
                  setArea={setArea}
                  capacity={capacity}
                  setCapacity={setCapacity}
                  spotNumber={spotNumber}
                  setSpotNumber={setSpotNumber}
                />
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="submit"
                    className="of-btn-accent w-full py-2"
                    disabled={busy}
                  >
                    {t('common.save')}
                  </button>
                  <button
                    type="button"
                    className="of-btn-secondary w-full py-2"
                    disabled={busy}
                    onClick={() => handleCopySelected()}
                  >
                    {t('floorPlan.copy')}
                  </button>
                </div>
              </form>
              <p className="of-caption">{t('floorPlan.dragHint')}</p>
            </>
          ) : (
            <div className="flex flex-1 flex-col gap-3">
              <div className="border-b border-[color:var(--of-separator-soft)] pb-2">
                <p className="font-mono text-[0.625rem] uppercase tracking-[0.16em] text-brand-600">
                  {t('floorPlan.inspector')}
                </p>
                <p className="mt-1 font-mono text-[0.6875rem] uppercase tracking-[0.1em] text-[color:var(--of-ink-secondary)]">
                  {tool === 'draw' ? t('floorPlan.draw') : t('floorPlan.select')}{' '}
                  · {formatFloorLabel(floor)}
                </p>
              </div>

              <ol className="space-y-1.5 font-mono text-[0.625rem] uppercase tracking-[0.1em] text-[color:var(--of-ink-secondary)]">
                <li>{t('floorPlan.step1')}</li>
                <li>{t('floorPlan.step2')}</li>
                <li>{t('floorPlan.step3')}</li>
              </ol>
            </div>
          )}
        </aside>
      </div>
    </div>
  )
}

function SpaceFields({
  name,
  setName,
  type,
  setType,
  typeLocked,
  price,
  setPrice,
  area,
  setArea,
  capacity,
  setCapacity,
  spotNumber,
  setSpotNumber,
}: {
  name: string
  setName: (value: string) => void
  type: SpaceTypeValue
  setType: (value: SpaceTypeValue) => void
  typeLocked: boolean
  price: string
  setPrice: (value: string) => void
  area: string
  setArea: (value: string) => void
  capacity: string
  setCapacity: (value: string) => void
  spotNumber: string
  setSpotNumber: (value: string) => void
}) {
  const { t } = useTranslation()

  return (
    <div className="grid grid-cols-2 gap-2">
      <label className="col-span-2 block space-y-1">
        <span className="of-label">{t('common.name')}</span>
        <input
          className="of-field py-2"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
      </label>
      <label className="block space-y-1">
        <span className="of-label">{t('common.type')}</span>
        <select
          className="of-field py-2"
          value={type}
          disabled={typeLocked}
          onChange={(e) => setType(Number(e.target.value) as SpaceTypeValue)}
        >
          <option value={SpaceType.Desk}>{t('common.desk')}</option>
          <option value={SpaceType.Room}>{t('common.room')}</option>
          <option value={SpaceType.ParkingSpace}>{t('common.parking')}</option>
        </select>
      </label>
      <label className="block space-y-1">
        <span className="of-label">
          {type === SpaceType.Room ? t('floorPlan.plnMo') : t('floorPlan.plnH')}
        </span>
        <input
          className="of-field py-2"
          type="number"
          min="0.01"
          step="0.01"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          required
        />
      </label>
      {type === SpaceType.Room ? (
        <>
          <label className="block space-y-1">
            <span className="of-label">{t('floorPlan.areaM2')}</span>
            <input
              className="of-field py-2"
              type="number"
              min="1"
              step="0.01"
              value={area}
              onChange={(e) => setArea(e.target.value)}
            />
          </label>
          <label className="block space-y-1">
            <span className="of-label">{t('floorPlan.seats')}</span>
            <input
              className="of-field py-2"
              type="number"
              min="1"
              value={capacity}
              onChange={(e) => setCapacity(e.target.value)}
            />
          </label>
        </>
      ) : null}
      {type === SpaceType.ParkingSpace ? (
        <label className="col-span-2 block space-y-1">
          <span className="of-label">{t('floorPlan.spotNumber')}</span>
          <input
            className="of-field py-2"
            value={spotNumber}
            onChange={(e) => setSpotNumber(e.target.value)}
          />
        </label>
      ) : null}
    </div>
  )
}
