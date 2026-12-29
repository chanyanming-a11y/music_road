import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { formatCoord, ROADS, type Road } from '../data/roads'
import { buildLandDots } from '../lib/land'
import { GLOBE_THEME } from '../lib/theme'
import { useTheme } from '../state/ThemeState'

interface GlobeViewProps {
  focusedId: string | null
  onFocus: (road: Road) => void
  onEnter: (road: Road) => void
}

interface BeaconHit {
  road: Road
  x: number
  y: number
  visible: boolean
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

function wrapAngle(value: number) {
  let next = value
  while (next > Math.PI) next -= Math.PI * 2
  while (next < -Math.PI) next += Math.PI * 2
  return next
}

export function GlobeView({ focusedId, onFocus, onEnter }: GlobeViewProps) {
  const { theme } = useTheme()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const wrapRef = useRef<HTMLDivElement>(null)
  const dots = useMemo(() => buildLandDots(2.35), [])
  const rotY = useRef(-2.15)
  const rotX = useRef(0.28)
  const velY = useRef(0.12)
  const velX = useRef(0)
  const dragging = useRef(false)
  const lastPointer = useRef({ x: 0, y: 0, t: 0 })
  const moved = useRef(0)
  const idleAt = useRef(0)
  const target = useRef<{ y: number; x: number } | null>(null)
  const hitsRef = useRef<BeaconHit[]>([])
  const focusedRef = useRef(focusedId)
  const themeRef = useRef(theme)
  const [focused, setFocused] = useState<Road | null>(() => ROADS.find((road) => road.id === focusedId) ?? ROADS[0])
  focusedRef.current = focusedId
  themeRef.current = theme

  const lockOnto = (road: Road) => {
    target.current = {
      y: (-road.lon * Math.PI) / 180,
      x: Math.max(-0.7, Math.min(0.7, (road.lat * Math.PI) / 180 * 0.72)),
    }
    velY.current = 0
    velX.current = 0
    idleAt.current = performance.now() + 1800
    setFocused(road)
    onFocus(road)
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

    let frame = 0
    let last = performance.now()
    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const width = wrap.clientWidth
      const height = wrap.clientHeight
      const palette = GLOBE_THEME[themeRef.current]
      const cx = width / 2
      const cy = height / 2 + 4
      const radius = Math.min(width, height) * 0.38

      if (target.current) {
        const dy = wrapAngle(target.current.y - rotY.current)
        const dx = target.current.x - rotX.current
        rotY.current += dy * Math.min(1, dt * 4.2)
        rotX.current += dx * Math.min(1, dt * 4.2)
        if (Math.abs(dy) < 0.01 && Math.abs(dx) < 0.01) target.current = null
      } else if (!dragging.current) {
        rotY.current += velY.current * dt
        rotX.current = Math.max(-0.85, Math.min(0.85, rotX.current + velX.current * dt))
        velY.current *= Math.pow(0.18, dt)
        velX.current *= Math.pow(0.12, dt)
        if (now > idleAt.current && Math.abs(velY.current) < 0.04) {
          rotY.current += 0.11 * dt
        }
      }

      ctx.clearRect(0, 0, width, height)
      ctx.beginPath()
      ctx.arc(cx, cy, radius, 0, Math.PI * 2)
      ctx.fillStyle = palette.ocean
      ctx.fill()
      ctx.strokeStyle = palette.rim
      ctx.lineWidth = 1
      ctx.stroke()

      ctx.save()
      ctx.beginPath()
      ctx.arc(cx, cy, radius - 0.5, 0, Math.PI * 2)
      ctx.clip()

      ctx.strokeStyle = palette.grid
      ctx.lineWidth = 1
      for (let lat = -60; lat <= 60; lat += 30) {
        ctx.beginPath()
        let started = false
        for (let lon = -180; lon <= 180; lon += 4) {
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
      for (let lon = -180; lon < 180; lon += 30) {
        ctx.beginPath()
        let started = false
        for (let lat = -80; lat <= 80; lat += 4) {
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

      ctx.fillStyle = palette.land
      for (const dot of dots) {
        const point = project(dot.lat, dot.lon, rotY.current, rotX.current, radius, cx, cy)
        if (!point.visible) continue
        const size = 1.05 + point.z * 0.55
        ctx.globalAlpha = 0.35 + point.z * 0.65
        ctx.fillRect(point.x, point.y, size, size)
      }
      ctx.globalAlpha = 1

      const pulse = (now / 1000) % 1
      const hits: BeaconHit[] = []
      ROADS.forEach((road, index) => {
        const point = project(road.lat, road.lon, rotY.current, rotX.current, radius, cx, cy)
        hits.push({ road, x: point.x, y: point.y, visible: point.visible })
        if (!point.visible) return
        const active = focusedRef.current === road.id || focused?.id === road.id
        const color = index % 2 === 0 ? palette.beacon : palette.beaconAlt
        ctx.beginPath()
        ctx.arc(point.x, point.y, 3.2, 0, Math.PI * 2)
        ctx.fillStyle = color
        ctx.fill()
        ctx.beginPath()
        ctx.arc(point.x, point.y, 6 + pulse * 10, 0, Math.PI * 2)
        ctx.strokeStyle = color
        ctx.globalAlpha = active ? 0.85 - pulse * 0.7 : 0.45 - pulse * 0.4
        ctx.lineWidth = 1
        ctx.stroke()
        ctx.globalAlpha = 1
      })
      hitsRef.current = hits
      ctx.restore()

      frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
    }
  }, [dots, focused?.id])

  const hitBeacon = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current
    if (!canvas) return null
    const rect = canvas.getBoundingClientRect()
    const x = clientX - rect.left
    const y = clientY - rect.top
    return hitsRef.current
      .filter((hit) => hit.visible)
      .map((hit) => ({ hit, dist: Math.hypot(hit.x - x, hit.y - y) }))
      .filter((item) => item.dist < 18)
      .sort((a, b) => a.dist - b.dist)[0]?.hit.road ?? null
  }

  const onPointerDown = (event: PointerEvent<HTMLCanvasElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId)
    dragging.current = true
    moved.current = 0
    target.current = null
    lastPointer.current = { x: event.clientX, y: event.clientY, t: performance.now() }
  }

  const onPointerMove = (event: PointerEvent<HTMLCanvasElement>) => {
    if (!dragging.current) return
    const now = performance.now()
    const dx = event.clientX - lastPointer.current.x
    const dy = event.clientY - lastPointer.current.y
    const dt = Math.max(0.016, (now - lastPointer.current.t) / 1000)
    moved.current += Math.hypot(dx, dy)
    rotY.current += dx * 0.008
    rotX.current = Math.max(-0.85, Math.min(0.85, rotX.current + dy * 0.006))
    velY.current = (dx * 0.008) / dt
    velX.current = (dy * 0.006) / dt
    lastPointer.current = { x: event.clientX, y: event.clientY, t: now }
  }

  const onPointerUp = (event: PointerEvent<HTMLCanvasElement>) => {
    dragging.current = false
    idleAt.current = performance.now() + 1400
    if (moved.current < 8) {
      const road = hitBeacon(event.clientX, event.clientY)
      if (road) lockOnto(road)
    }
  }

  return (
    <section className="globe-view">
      <div className="globe-copy">
        <p className="eyebrow">ROAD ATLAS</p>
        <h1>先选一条街，再走进人群。</h1>
      </div>
      <div className="globe-stage" ref={wrapRef}>
        <canvas
          ref={canvasRef}
          className="globe-canvas"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={() => {
            dragging.current = false
          }}
        />
      </div>
      <div className="road-strip" role="listbox" aria-label="全球街区">
        {ROADS.map((road) => (
          <button
            key={road.id}
            className={`road-chip ${focused?.id === road.id ? 'on' : ''}`}
            onClick={() => lockOnto(road)}
          >
            <strong>{road.city}</strong>
            <span>{road.street}</span>
          </button>
        ))}
      </div>
      {focused ? (
        <aside className="road-callout">
          <p className="eyebrow">{focused.city} · {focused.street} {formatCoord(focused)}</p>
          <h2>{focused.vibe}</h2>
          <p className="note">分享 {focused.sharers} · 在听 {focused.listeners}</p>
          <button className="solid-btn" onClick={() => onEnter(focused)}>进入街区 / ENTER ROAD</button>
        </aside>
      ) : null}
    </section>
  )
}
