import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { formatCoord, ROADS, type Road } from '../data/roads'
import { buildLandDots } from '../lib/land'
import { playTick, unlockAudio } from '../lib/sound'
import { formatRoadClock } from '../lib/localTime'
import { GLOBE_THEME, mixGlobeTheme, type ThemeId } from '../lib/theme'
import { useApp } from '../state/AppState'
import { useTheme } from '../state/ThemeState'

const THEME_FADE_MS = 480

interface GlobeViewProps {
  focusedId: string | null
  onFocus: (road: Road) => void
  onEnter: (road: Road) => void
}

interface BeaconHit {
  road: Road
  x: number
  y: number
  z: number
  visible: boolean
}

interface LabelBox {
  left: number
  right: number
  top: number
  bottom: number
}

const MIN_ZOOM = 1
const MAX_ZOOM = 5
const LABEL_ZOOM = 1.5
const DOUBLE_TAP_MS = 360

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

function project(lat: number, lon: number, rotY: number, rotX: number, radius: number, cx: number, cy: number) {
  const phi = (lat * Math.PI) / 180
  const lambda = (lon * Math.PI) / 180 + rotY
  const x = Math.cos(phi) * Math.sin(lambda)
  const y = Math.sin(phi)
  const z = Math.cos(phi) * Math.cos(lambda)
  const y2 = y * Math.cos(rotX) - z * Math.sin(rotX)
  const z2 = y * Math.sin(rotX) + z * Math.cos(rotX)
  return {
    x: cx + x * radius,
    y: cy - y2 * radius,
    z: z2,
    visible: z2 > 0.02,
  }
}

function unproject(sx: number, sy: number, rotY: number, rotX: number, radius: number, cx: number, cy: number) {
  const nx = (sx - cx) / radius
  const ny = -(sy - cy) / radius
  const rr = nx * nx + ny * ny
  if (rr > 1) return null
  const nz = Math.sqrt(Math.max(0, 1 - rr))
  const y = ny * Math.cos(rotX) + nz * Math.sin(rotX)
  const z = -ny * Math.sin(rotX) + nz * Math.cos(rotX)
  const lat = (Math.asin(clamp(y, -1, 1)) * 180) / Math.PI
  let lon = (Math.atan2(nx, z) * 180) / Math.PI - (rotY * 180) / Math.PI
  while (lon > 180) lon -= 360
  while (lon < -180) lon += 360
  return { lat, lon }
}

function wrapAngle(value: number) {
  let next = value
  while (next > Math.PI) next -= Math.PI * 2
  while (next < -Math.PI) next += Math.PI * 2
  return next
}

function boxesOverlap(a: LabelBox, b: LabelBox, pad = 3) {
  return a.left < b.right + pad && a.right > b.left - pad && a.top < b.bottom + pad && a.bottom > b.top - pad
}

export function GlobeView({ focusedId, onFocus, onEnter }: GlobeViewProps) {
  const { theme, clocks } = useTheme()
  const { state } = useApp()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const wrapRef = useRef<HTMLDivElement>(null)
  const coarseDots = useMemo(() => buildLandDots(2.35), [])
  const fineDots = useMemo(() => buildLandDots(1.28), [])
  const rotY = useRef(-2.15)
  const rotX = useRef(0.28)
  const velY = useRef(0.12)
  const velX = useRef(0)
  const zoom = useRef(1)
  const targetZoom = useRef(1)
  const dragging = useRef(false)
  const pinched = useRef(false)
  const lastPointer = useRef({ x: 0, y: 0, t: 0 })
  const moved = useRef(0)
  const idleAt = useRef(0)
  const target = useRef<{ y: number; x: number } | null>(null)
  const hitsRef = useRef<BeaconHit[]>([])
  const focusedRef = useRef(focusedId)
  const themeRef = useRef(theme)
  const fadeFromRef = useRef<ThemeId>(theme)
  const fadeAtRef = useRef(0)
  const clocksRef = useRef(clocks)
  const soundRef = useRef(state.soundOn)
  const onFocusRef = useRef(onFocus)
  const onEnterRef = useRef(onEnter)
  const pointers = useRef(new Map<number, { x: number; y: number }>())
  const pinch = useRef<{ dist: number; zoom: number } | null>(null)
  const zoomAnchor = useRef<{ lat: number; lon: number; x: number; y: number } | null>(null)
  const lastTap = useRef<{ id: string; t: number } | null>(null)
  const enterTimer = useRef<number | null>(null)
  const layoutRef = useRef({ width: 0, height: 0, cx: 0, cy: 0, radius: 1, baseRadius: 1 })
  const [focused, setFocused] = useState<Road | null>(() => ROADS.find((road) => road.id === focusedId) ?? ROADS[0])
  const [zoomUi, setZoomUi] = useState(1)
  focusedRef.current = focusedId
  if (themeRef.current !== theme) {
    fadeFromRef.current = themeRef.current
    fadeAtRef.current = performance.now()
    themeRef.current = theme
  }
  clocksRef.current = clocks
  soundRef.current = state.soundOn
  onFocusRef.current = onFocus
  onEnterRef.current = onEnter

  const syncZoomUi = (value: number) => {
    setZoomUi((prev) => (Math.abs(prev - value) < 0.04 ? prev : value))
  }

  const lockOnto = (road: Road, easeZoom = false) => {
    target.current = {
      y: (-road.lon * Math.PI) / 180,
      x: Math.max(-0.7, Math.min(0.7, (road.lat * Math.PI) / 180 * 0.72)),
    }
    velY.current = 0
    velX.current = 0
    idleAt.current = performance.now() + 1800
    if (easeZoom) {
      targetZoom.current = clamp(Math.max(targetZoom.current, 2.8), MIN_ZOOM, MAX_ZOOM)
      syncZoomUi(targetZoom.current)
    }
    setFocused(road)
    onFocusRef.current(road)
  }

  const enterRoad = (road: Road) => {
    if (enterTimer.current != null) return
    lockOnto(road)
    targetZoom.current = clamp(Math.max(targetZoom.current, zoom.current * 1.28, 1.7), MIN_ZOOM, MAX_ZOOM)
    syncZoomUi(targetZoom.current)
    playTick(soundRef.current)
    enterTimer.current = window.setTimeout(() => {
      enterTimer.current = null
      onEnterRef.current(road)
    }, 220)
  }

  useEffect(() => {
    const road = ROADS.find((item) => item.id === focusedId)
    if (road) {
      setFocused(road)
      target.current = {
        y: (-road.lon * Math.PI) / 180,
        x: Math.max(-0.7, Math.min(0.7, (road.lat * Math.PI) / 180 * 0.72)),
      }
    }
  }, [focusedId])

  useEffect(() => () => {
    if (enterTimer.current != null) window.clearTimeout(enterTimer.current)
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    const wrap = wrapRef.current
    if (!canvas || !wrap) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const resize = () => {
      const width = wrap.clientWidth
      const height = wrap.clientHeight
      const dpr = Math.min(window.devicePixelRatio || 1, 3)
      canvas.width = Math.max(1, Math.floor(width * dpr))
      canvas.height = Math.max(1, Math.floor(height * dpr))
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(wrap)

    const onWheel = (event: WheelEvent) => {
      event.preventDefault()
      const rect = canvas.getBoundingClientRect()
      const x = event.clientX - rect.left
      const y = event.clientY - rect.top
      const layout = layoutRef.current
      const geo = unproject(x, y, rotY.current, rotX.current, layout.radius, layout.cx, layout.cy)
      const intensity = event.ctrlKey ? 0.012 : 0.0018
      const next = clamp(targetZoom.current * Math.exp(-event.deltaY * intensity), MIN_ZOOM, MAX_ZOOM)
      targetZoom.current = next
      syncZoomUi(next)
      if (geo) zoomAnchor.current = { ...geo, x, y }
      target.current = null
      idleAt.current = performance.now() + 1400
    }
    canvas.addEventListener('wheel', onWheel, { passive: false })

    let frame = 0
    let last = performance.now()
    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const width = wrap.clientWidth
      const height = wrap.clientHeight
      const fadeT = Math.min(1, (now - fadeAtRef.current) / THEME_FADE_MS)
      const palette = mixGlobeTheme(GLOBE_THEME[fadeFromRef.current], GLOBE_THEME[themeRef.current], fadeT)
      const cx = width / 2
      const cy = height / 2 + 2
      const baseRadius = Math.min(width, height) * 0.4
      zoom.current += (targetZoom.current - zoom.current) * Math.min(1, dt * 9)
      if (Math.abs(targetZoom.current - zoom.current) < 0.002) zoom.current = targetZoom.current
      const radius = baseRadius * zoom.current
      layoutRef.current = { width, height, cx, cy, radius, baseRadius }

      if (zoomAnchor.current) {
        const anchor = zoomAnchor.current
        for (let i = 0; i < 3; i += 1) {
          const point = project(anchor.lat, anchor.lon, rotY.current, rotX.current, radius, cx, cy)
          if (!point.visible) break
          rotY.current += (anchor.x - point.x) / Math.max(48, radius)
          rotX.current = clamp(rotX.current + (anchor.y - point.y) / Math.max(48, radius), -0.85, 0.85)
        }
        if (Math.abs(targetZoom.current - zoom.current) < 0.01) zoomAnchor.current = null
      }

      if (target.current) {
        const dy = wrapAngle(target.current.y - rotY.current)
        const dx = target.current.x - rotX.current
        rotY.current += dy * Math.min(1, dt * 4.2)
        rotX.current += dx * Math.min(1, dt * 4.2)
        if (Math.abs(dy) < 0.01 && Math.abs(dx) < 0.01) target.current = null
      } else if (!dragging.current && pointers.current.size < 2) {
        rotY.current += velY.current * dt
        rotX.current = clamp(rotX.current + velX.current * dt, -0.85, 0.85)
        velY.current *= Math.pow(0.18, dt)
        velX.current *= Math.pow(0.12, dt)
        if (now > idleAt.current && Math.abs(velY.current) < 0.04 && zoom.current < 1.2) {
          rotY.current += 0.11 * dt
        }
      }

      ctx.clearRect(0, 0, width, height)
      if (themeRef.current === 'dusk') {
        const rimGlow = ctx.createRadialGradient(cx, cy, radius * 0.82, cx, cy, radius * 1.18)
        rimGlow.addColorStop(0, 'transparent')
        rimGlow.addColorStop(0.72, 'rgba(103, 232, 249, 0.08)')
        rimGlow.addColorStop(0.9, 'rgba(129, 140, 248, 0.22)')
        rimGlow.addColorStop(1, 'transparent')
        ctx.fillStyle = rimGlow
        ctx.beginPath()
        ctx.arc(cx, cy, radius * 1.18, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.beginPath()
      ctx.arc(cx, cy, radius, 0, Math.PI * 2)
      ctx.fillStyle = palette.ocean
      ctx.fill()
      ctx.strokeStyle = palette.rim
      ctx.lineWidth = themeRef.current === 'dusk' ? 1.6 : 1
      ctx.stroke()

      ctx.save()
      ctx.beginPath()
      ctx.arc(cx, cy, radius - 0.5, 0, Math.PI * 2)
      ctx.clip()

      const zoomed = zoom.current >= LABEL_ZOOM
      const gridStep = zoom.current >= 2.6 ? 10 : zoomed ? 15 : 30
      const sample = zoomed ? 2 : 4
      ctx.strokeStyle = palette.grid
      ctx.lineWidth = zoomed ? 0.8 : 1
      for (let lat = -60; lat <= 60; lat += gridStep) {
        ctx.beginPath()
        let started = false
        for (let lon = -180; lon <= 180; lon += sample) {
          const point = project(lat, lon, rotY.current, rotX.current, radius, cx, cy)
          if (!point.visible) {
            started = false
            continue
          }
          if (!started) {
            ctx.moveTo(point.x, point.y)
            started = true
          } else ctx.lineTo(point.x, point.y)
        }
        ctx.stroke()
      }
      for (let lon = -180; lon < 180; lon += gridStep) {
        ctx.beginPath()
        let started = false
        for (let lat = -80; lat <= 80; lat += sample) {
          const point = project(lat, lon, rotY.current, rotX.current, radius, cx, cy)
          if (!point.visible) {
            started = false
            continue
          }
          if (!started) {
            ctx.moveTo(point.x, point.y)
            started = true
          } else ctx.lineTo(point.x, point.y)
        }
        ctx.stroke()
      }

      const dots = zoomed ? fineDots : coarseDots
      ctx.fillStyle = palette.land
      for (const dot of dots) {
        const point = project(dot.lat, dot.lon, rotY.current, rotX.current, radius, cx, cy)
        if (!point.visible) continue
        const size = (zoomed ? 0.85 : 1.05) + point.z * (zoomed ? 0.42 : 0.55)
        ctx.globalAlpha = 0.35 + point.z * 0.65
        ctx.fillRect(point.x, point.y, size, size)
      }
      ctx.globalAlpha = 1

      const pulse = (now / 1000) % 1
      const hits: BeaconHit[] = []
      const labeled: { road: Road; x: number; y: number; z: number; active: boolean }[] = []
      ROADS.forEach((road, index) => {
        const point = project(road.lat, road.lon, rotY.current, rotX.current, radius, cx, cy)
        const onCanvas = point.x >= -12 && point.x <= width + 12 && point.y >= -12 && point.y <= height + 12
        hits.push({ road, x: point.x, y: point.y, z: point.z, visible: point.visible && onCanvas })
        if (!point.visible) return
        const active = focusedRef.current === road.id
        const color = index % 2 === 0 ? palette.beacon : palette.beaconAlt
        const core = zoomed ? 3.8 : 3.2
        ctx.beginPath()
        ctx.arc(point.x, point.y, core, 0, Math.PI * 2)
        ctx.fillStyle = color
        ctx.fill()
        ctx.beginPath()
        ctx.arc(point.x, point.y, (zoomed ? 7 : 6) + pulse * (zoomed ? 8 : 10), 0, Math.PI * 2)
        ctx.strokeStyle = color
        ctx.globalAlpha = active ? 0.85 - pulse * 0.7 : 0.45 - pulse * 0.4
        ctx.lineWidth = 1
        ctx.stroke()
        ctx.globalAlpha = 1
        if (zoomed && onCanvas && point.z > 0.12) labeled.push({ road, x: point.x, y: point.y, z: point.z, active })
      })
      hitsRef.current = hits
      ctx.restore()

      if (labeled.length) {
        labeled.sort((a, b) => Number(b.active) - Number(a.active) || b.z - a.z)
        const boxes: LabelBox[] = []
        ctx.font = '500 10px "IBM Plex Mono", "Noto Sans SC", sans-serif'
        ctx.textBaseline = 'middle'
        const slots = [
          { dx: 11, dy: -8 },
          { dx: -11, dy: -8 },
          { dx: 11, dy: 12 },
          { dx: -11, dy: 12 },
          { dx: 0, dy: -22 },
          { dx: 0, dy: 16 },
          { dx: 18, dy: -22 },
          { dx: -18, dy: 16 },
        ]
        for (const item of labeled) {
          const live = clocksRef.current[item.road.id]
          const text = live ? `${item.road.city} · ${live.hhmm} ${live.periodLabel}` : `${item.road.city} · ${item.road.street}`
          const textW = ctx.measureText(text).width
          const boxW = textW + 8
          const boxH = 16
          let placed: LabelBox | null = null
          for (const slot of slots) {
            let left = slot.dx >= 0 ? item.x + slot.dx : item.x + slot.dx - boxW
            if (slot.dx === 0) left = item.x - boxW / 2
            left = clamp(left, 6, width - boxW - 6)
            const top = clamp(item.y + slot.dy, 6, height - boxH - 6)
            const box: LabelBox = { left, right: left + boxW, top, bottom: top + boxH }
            if (boxes.some((other) => boxesOverlap(box, other, 3))) continue
            placed = box
            break
          }
          if (!placed) continue
          boxes.push(placed)
          ctx.fillStyle = palette.ocean
          ctx.globalAlpha = 0.9
          ctx.fillRect(placed.left, placed.top, placed.right - placed.left, placed.bottom - placed.top)
          ctx.globalAlpha = 1
          ctx.strokeStyle = item.active ? palette.beacon : palette.rim
          ctx.lineWidth = 1
          ctx.strokeRect(placed.left + 0.5, placed.top + 0.5, placed.right - placed.left - 1, placed.bottom - placed.top - 1)
          ctx.fillStyle = palette.label
          ctx.fillText(text, placed.left + 4, placed.top + 8)
        }
      }

      frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      canvas.removeEventListener('wheel', onWheel)
    }
  }, [coarseDots, fineDots])

  const hitBeacon = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current
    if (!canvas) return null
    const rect = canvas.getBoundingClientRect()
    const x = clientX - rect.left
    const y = clientY - rect.top
    const radius = zoom.current >= 2.4 ? 16 : zoom.current >= LABEL_ZOOM ? 20 : 26
    return hitsRef.current
      .filter((hit) => hit.visible)
      .map((hit) => ({ hit, dist: Math.hypot(hit.x - x, hit.y - y) }))
      .filter((item) => item.dist < radius)
      .sort((a, b) => a.dist - b.dist || b.hit.z - a.hit.z)[0]?.hit.road ?? null
  }

  const onPointerDown = (event: PointerEvent<HTMLCanvasElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId)
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
    if (pointers.current.size === 1) {
      dragging.current = true
      pinched.current = false
      moved.current = 0
      target.current = null
      zoomAnchor.current = null
      lastPointer.current = { x: event.clientX, y: event.clientY, t: performance.now() }
    } else if (pointers.current.size === 2) {
      dragging.current = false
      pinched.current = true
      const pts = [...pointers.current.values()]
      pinch.current = {
        dist: Math.max(12, Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y)),
        zoom: targetZoom.current,
      }
    }
  }

  const onPointerMove = (event: PointerEvent<HTMLCanvasElement>) => {
    if (!pointers.current.has(event.pointerId)) return
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
    if (pointers.current.size >= 2 && pinch.current) {
      const pts = [...pointers.current.values()]
      const dist = Math.max(12, Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y))
      const next = clamp(pinch.current.zoom * (dist / pinch.current.dist), MIN_ZOOM, MAX_ZOOM)
      targetZoom.current = next
      syncZoomUi(next)
      const canvas = canvasRef.current
      if (canvas) {
        const rect = canvas.getBoundingClientRect()
        const midX = (pts[0].x + pts[1].x) / 2 - rect.left
        const midY = (pts[0].y + pts[1].y) / 2 - rect.top
        const layout = layoutRef.current
        const geo = unproject(midX, midY, rotY.current, rotX.current, layout.radius, layout.cx, layout.cy)
        if (geo) zoomAnchor.current = { ...geo, x: midX, y: midY }
      }
      return
    }
    if (!dragging.current) return
    const now = performance.now()
    const dx = event.clientX - lastPointer.current.x
    const dy = event.clientY - lastPointer.current.y
    const dt = Math.max(0.016, (now - lastPointer.current.t) / 1000)
    moved.current += Math.hypot(dx, dy)
    const sense = 1 / Math.max(1, zoom.current)
    rotY.current += dx * 0.008 * sense
    rotX.current = clamp(rotX.current + dy * 0.006 * sense, -0.85, 0.85)
    velY.current = (dx * 0.008 * sense) / dt
    velX.current = (dy * 0.006 * sense) / dt
    lastPointer.current = { x: event.clientX, y: event.clientY, t: now }
  }

  const endPointer = (event: PointerEvent<HTMLCanvasElement>) => {
    pointers.current.delete(event.pointerId)
    if (pointers.current.size < 2) pinch.current = null
    if (pointers.current.size === 1) {
      const remaining = [...pointers.current.values()][0]
      dragging.current = true
      lastPointer.current = { x: remaining.x, y: remaining.y, t: performance.now() }
      return
    }
    dragging.current = false
    idleAt.current = performance.now() + 1400
    if (pinched.current) {
      pinched.current = false
      return
    }
    if (moved.current < 8) {
      const road = hitBeacon(event.clientX, event.clientY)
      if (!road) return
      const now = performance.now()
      const last = lastTap.current
      if (last && last.id === road.id && now - last.t < DOUBLE_TAP_MS) {
        lastTap.current = null
        void unlockAudio()
        enterRoad(road)
        return
      }
      lastTap.current = { id: road.id, t: now }
      lockOnto(road)
    }
  }

  const bumpZoom = (delta: number) => {
    const next = clamp(Number((targetZoom.current + delta).toFixed(2)), MIN_ZOOM, MAX_ZOOM)
    targetZoom.current = next
    syncZoomUi(next)
    zoomAnchor.current = null
  }

  const resetZoom = () => {
    targetZoom.current = 1
    syncZoomUi(1)
    zoomAnchor.current = null
  }

  return (
    <section className="globe-view">
      <div className="globe-copy">
        <p className="eyebrow">ROAD ATLAS</p>
        <h1>先选一条街，再走进人群。</h1>
        <p className="globe-hint">拖拽旋转 · 缩放选街 · 双击信标进街区</p>
      </div>
      <div className="globe-stage" ref={wrapRef}>
        <canvas
          ref={canvasRef}
          className="globe-canvas"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endPointer}
          onPointerCancel={endPointer}
        />
        <div className="globe-zoom" role="group" aria-label="地球缩放">
          <button type="button" aria-label="放大" onClick={() => bumpZoom(0.5)}>+</button>
          <button type="button" className="zoom-reset" aria-label="重置缩放" onClick={resetZoom}>
            {Math.abs(zoomUi - 1) < 0.05 ? '1×' : `${zoomUi.toFixed(1)}×`}
          </button>
          <button type="button" aria-label="缩小" onClick={() => bumpZoom(-0.5)}>−</button>
        </div>
      </div>
      <div className="road-strip" role="listbox" aria-label="全球街区">
        {ROADS.map((road) => (
          <button
            key={road.id}
            className={`road-chip ${focused?.id === road.id ? 'on' : ''}`}
            onClick={() => lockOnto(road, true)}
          >
            <strong>{road.city}</strong>
            <span>{road.street}</span>
            <em>{clocks[road.id] ? `${clocks[road.id].hhmm} ${clocks[road.id].periodLabel}` : ''}</em>
          </button>
        ))}
      </div>
      {focused ? (
        <aside className="road-callout">
          <p className="eyebrow">{formatRoadClock(focused.city, clocks[focused.id])} · {focused.street} {formatCoord(focused)}</p>
          <h2>{focused.vibe}</h2>
          <p className="note">分享 {focused.sharers} · 在听 {focused.listeners}</p>
          <button className="solid-btn" onClick={() => onEnter(focused)}>进入街区 / ENTER ROAD</button>
        </aside>
      ) : null}
    </section>
  )
}
