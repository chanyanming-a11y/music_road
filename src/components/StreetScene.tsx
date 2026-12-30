import { useEffect, useRef, useState } from 'react'
import { CANVAS_THEME } from '../lib/theme'
import { playPat, unlockAudio } from '../lib/sound'
import { useApp } from '../state/AppState'
import { useTheme } from '../state/ThemeState'
import type { Passerby } from '../types'

interface Walker {
  person: Passerby
  x: number
  y: number
  dir: 1 | -1
  speed: number
  scale: number
  phase: number
  lane: number
  stopped: boolean
}

interface StreetSceneProps {
  people: Passerby[]
  stoppedId: string | null
  onPat: (person: Passerby) => void
}

interface LabelBox {
  left: number
  right: number
  top: number
  bottom: number
}

const COLS = 15
const ROWS = 7
const CELL_W = 240
const CELL_H = 324
const LANES = [
  { y: 0.5, scale: 0.255, speed: 14, bob: 2.1 },
  { y: 0.6, scale: 0.305, speed: 17, bob: 2.5 },
  { y: 0.7, scale: 0.355, speed: 20, bob: 2.9 },
  { y: 0.8, scale: 0.41, speed: 24, bob: 3.3 },
  { y: 0.9, scale: 0.47, speed: 28, bob: 3.7 },
  { y: 1.01, scale: 0.53, speed: 32, bob: 4.1 },
]
const LANE_COUNTS = [5, 5, 5, 5, 4, 4]

function spriteRect(index: number) {
  const i = ((index % (COLS * ROWS)) + COLS * ROWS) % (COLS * ROWS)
  return {
    sx: (i % COLS) * CELL_W,
    sy: Math.floor(i / COLS) * CELL_H,
  }
}

function walkerSize(walker: Walker) {
  return {
    w: CELL_W * walker.scale,
    h: CELL_H * walker.scale,
  }
}

function spriteBox(walker: Walker, bob = 0) {
  const { w, h } = walkerSize(walker)
  return {
    left: walker.x,
    right: walker.x + w,
    top: walker.y - h + bob,
    bottom: walker.y + bob,
    w,
    h,
  }
}

function visibleWidth(walker: Walker, width: number) {
  const { w } = walkerSize(walker)
  return Math.min(walker.x + w, width) - Math.max(walker.x, 0)
}

function isSpriteReadable(walker: Walker, width: number, height: number) {
  const box = spriteBox(walker)
  const visW = visibleWidth(walker, width)
  const visH = Math.min(box.bottom, height) - Math.max(box.top, 0)
  return visW >= box.w * 0.42 && visH >= box.h * 0.42
}

function lanePlan(count: number) {
  const lanes = LANE_COUNTS.map((value) => value)
  let total = lanes.reduce((sum, value) => sum + value, 0)
  while (total > count) {
    for (let i = lanes.length - 1; i >= 0 && total > count; i -= 1) {
      if (lanes[i] > 1) {
        lanes[i] -= 1
        total -= 1
      }
    }
  }
  while (total < count) {
    lanes[total % lanes.length] += 1
    total += 1
  }
  return lanes
}

function makeWalkers(passersby: Passerby[], width: number, height: number, stoppedId: string | null): Walker[] {
  const counts = lanePlan(passersby.length)
  const walkers: Walker[] = []
  let cursor = 0
  counts.forEach((laneCount, lane) => {
    const spec = LANES[lane]
    for (let slot = 0; slot < laneCount; slot += 1) {
      const person = passersby[cursor]
      cursor += 1
      if (!person) return
      const dir: 1 | -1 = (cursor + lane) % 2 === 0 ? 1 : -1
      const scale = spec.scale + ((slot % 3) - 1) * 0.01
      const w = CELL_W * scale
      const spacing = width / Math.max(1, laneCount)
      const x = slot * spacing + (lane % 2) * spacing * 0.38 - w * 0.18
      walkers.push({
        person,
        x,
        y: height * spec.y,
        dir,
        speed: spec.speed + (slot % 4) * 2.4 + (lane % 2) * 1.6,
        scale,
        phase: cursor * 0.73 + lane,
        lane,
        stopped: stoppedId === person.id,
      })
    }
  })
  return walkers
}

function processSheet(img: HTMLImageElement, mode: 'ink' | 'silver') {
  const sheet = document.createElement('canvas')
  sheet.width = img.naturalWidth
  sheet.height = img.naturalHeight
  const ctx = sheet.getContext('2d')
  if (!ctx) return sheet
  ctx.drawImage(img, 0, 0)
  const pixels = ctx.getImageData(0, 0, sheet.width, sheet.height)
  const data = pixels.data
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 16) {
      data[i + 3] = 0
      continue
    }
    if (mode === 'silver') {
      const lum = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]
      if (lum > 200) {
        data[i] = 168
        data[i + 1] = 172
        data[i + 2] = 180
      } else {
        data[i] = 236
        data[i + 1] = 238
        data[i + 2] = 242
      }
    } else {
      const lum = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]
      if (lum > 210) {
        data[i] = 244
        data[i + 1] = 244
        data[i + 2] = 242
      } else {
        data[i] = 13
        data[i + 1] = 13
        data[i + 2] = 13
      }
    }
  }
  ctx.putImageData(pixels, 0, 0)
  return sheet
}

function boxesOverlap(a: LabelBox, b: LabelBox, pad = 4) {
  return a.left < b.right + pad && a.right > b.left - pad && a.top < b.bottom + pad && a.bottom > b.top - pad
}

export function StreetScene({ people, stoppedId, onPat }: StreetSceneProps) {
  const { state } = useApp()
  const { theme } = useTheme()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const wrapRef = useRef<HTMLDivElement>(null)
  const walkersRef = useRef<Walker[]>([])
  const sheetsRef = useRef<{ ink: HTMLCanvasElement | null; silver: HTMLCanvasElement | null }>({ ink: null, silver: null })
  const lastTapRef = useRef<{ id: string; time: number } | null>(null)
  const hoverIdRef = useRef<string | null>(null)
  const focusIdRef = useRef<string | null>(null)
  const focusUntilRef = useRef(0)
  const stoppedRef = useRef(stoppedId)
  const peopleRef = useRef(people)
  const themeRef = useRef(theme)
  const sizeRef = useRef({ width: 0, height: 0 })
  const rosterKey = people.map((person) => person.id).join('|')
  const [ready, setReady] = useState(false)
  const [ripple, setRipple] = useState<{ x: number; y: number } | null>(null)
  stoppedRef.current = stoppedId
  peopleRef.current = people
  themeRef.current = theme

  useEffect(() => {
    let cancelled = false
    const img = new Image()
    img.src = `${import.meta.env.BASE_URL}peeps/all-peeps.png`
    img.onload = () => {
      if (cancelled) return
      sheetsRef.current = {
        ink: processSheet(img, 'ink'),
        silver: processSheet(img, 'silver'),
      }
      setReady(true)
    }
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    const wrap = wrapRef.current
    if (!canvas || !wrap || !ready) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    walkersRef.current = []
    sizeRef.current = { width: 0, height: 0 }
    hoverIdRef.current = null
    focusIdRef.current = null

    const resizeCanvas = () => {
      const width = wrap.clientWidth
      const height = wrap.clientHeight
      const dpr = Math.min(window.devicePixelRatio || 1, 3)
      canvas.width = Math.max(1, Math.floor(width * dpr))
      canvas.height = Math.max(1, Math.floor(height * dpr))
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      const prev = sizeRef.current
      if (!walkersRef.current.length || prev.width === 0 || prev.height === 0) {
        walkersRef.current = makeWalkers(peopleRef.current, width, height, stoppedRef.current)
      } else if (prev.width !== width || prev.height !== height) {
        walkersRef.current = walkersRef.current.map((walker) => ({
          ...walker,
          x: prev.width ? (walker.x / prev.width) * width : walker.x,
          y: height * LANES[walker.lane].y,
        }))
      }
      sizeRef.current = { width, height }
    }

    resizeCanvas()
    const observer = new ResizeObserver(resizeCanvas)
    observer.observe(wrap)

    let frame = 0
    let last = performance.now()
    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const width = wrap.clientWidth
      const height = wrap.clientHeight
      const palette = CANVAS_THEME[themeRef.current]
      ctx.clearRect(0, 0, width, height)

      if (themeRef.current === 'swiss') {
        ctx.strokeStyle = palette.grid
        ctx.lineWidth = 1
        const vanishX = width * 0.5
        const vanishY = height * 0.18
        for (let i = 0; i <= 8; i += 1) {
          const x = (width / 8) * i
          ctx.beginPath()
          ctx.moveTo(x, height)
          ctx.lineTo(vanishX + (x - vanishX) * 0.18, vanishY)
          ctx.stroke()
        }
        for (let i = 1; i <= 7; i += 1) {
          const t = i / 7
          const y = vanishY + (height - vanishY) * t * t
          ctx.beginPath()
          ctx.moveTo(0, y)
          ctx.lineTo(width, y)
          ctx.stroke()
        }
      } else if (themeRef.current === 'obsidian') {
        const glow = ctx.createRadialGradient(width * 0.5, height * 0.22, 10, width * 0.5, height * 0.4, width * 0.7)
        glow.addColorStop(0, palette.glow)
        glow.addColorStop(1, 'transparent')
        ctx.fillStyle = glow
        ctx.fillRect(0, 0, width, height)
        ctx.strokeStyle = palette.horizon
        ctx.beginPath()
        ctx.moveTo(0, height * 0.28)
        ctx.lineTo(width, height * 0.28)
        ctx.stroke()
      }

      const sheet = themeRef.current === 'obsidian' ? sheetsRef.current.silver : sheetsRef.current.ink
      const walkers = [...walkersRef.current].sort((a, b) => a.y - b.y || a.scale - b.scale)
      const drawn: { walker: Walker; bob: number }[] = []

      for (const walker of walkers) {
        walker.stopped = stoppedRef.current === walker.person.id
        const { w, h } = walkerSize(walker)
        if (walker.stopped) {
          walker.x = Math.min(Math.max(walker.x, 8), Math.max(8, width - w - 8))
        } else {
          walker.x += walker.dir * walker.speed * dt
          walker.phase += dt * (6.2 + walker.lane * 0.35)
          if (walker.dir === 1 && walker.x > width + 6) walker.x = -w + w * 0.18
          if (walker.dir === -1 && walker.x < -w - 6) walker.x = width - w * 0.18
        }
        const bob = walker.stopped ? 0 : Math.sin(walker.phase) * LANES[walker.lane].bob
        const drawY = walker.y - h + bob
        drawn.push({ walker, bob })

        ctx.save()
        ctx.fillStyle = palette.shadow
        ctx.beginPath()
        ctx.ellipse(walker.x + w / 2, walker.y + 7 + bob * 0.2, w * 0.26, 5, 0, 0, Math.PI * 2)
        ctx.fill()

        if (sheet) {
          const rect = spriteRect(walker.person.sprite)
          ctx.translate(walker.x + (walker.dir === -1 ? w : 0), drawY)
          ctx.scale(walker.dir === -1 ? -1 : 1, 1)
          ctx.drawImage(sheet, rect.sx, rect.sy, CELL_W, CELL_H, 0, 0, w, h)
        }
        ctx.restore()
      }

      const liveById = new Map(peopleRef.current.map((item) => [item.id, item]))
      const focusAlive = now < focusUntilRef.current ? focusIdRef.current : null
      if (!focusAlive) focusIdRef.current = null
      const priorityIds = new Set(
        [stoppedRef.current, hoverIdRef.current, focusAlive].filter((id): id is string => Boolean(id)),
      )
      const labelBoxes: LabelBox[] = []

      const paintLabel = (walker: Walker, bob: number) => {
        if (!isSpriteReadable(walker, width, height)) return false
        const live = liveById.get(walker.person.id) ?? walker.person
        const label = `${live.name}  夯${live.hang}·拉${live.la}`
        ctx.font = '500 11px "IBM Plex Mono", "Noto Sans SC", sans-serif'
        const labelW = ctx.measureText(label).width
        const { w, h } = walkerSize(walker)
        const centerX = walker.x + w / 2
        if (centerX < 10 || centerX > width - 10) return false
        const half = labelW / 2
        const labelX = Math.min(Math.max(centerX, half + 6), width - half - 6)
        const headTop = walker.y - h + bob
        let labelY = headTop - 6
        if (labelY < 16) labelY = Math.min(height - 8, walker.y + 16 + bob)
        const box: LabelBox = {
          left: labelX - half,
          right: labelX + half,
          top: labelY - 12,
          bottom: labelY + 4,
        }
        if (box.top < 2 || box.bottom > height + 2) return false
        const hitsLabel = labelBoxes.some((other) => boxesOverlap(box, other, 6))
        if (hitsLabel && walker.person.id !== stoppedRef.current) return false
        labelBoxes.push(box)
        ctx.fillStyle = palette.labelBg
        ctx.fillRect(box.left - 4, box.top, labelW + 8, 16)
        ctx.fillStyle = palette.labelFg
        ctx.textAlign = 'center'
        ctx.fillText(label, labelX, labelY)
        return true
      }

      for (const { walker, bob } of drawn) {
        if (priorityIds.has(walker.person.id)) paintLabel(walker, bob)
      }

      frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)

    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
    }
  }, [ready, rosterKey])

  const hitTest = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current
    if (!canvas) return null
    const rect = canvas.getBoundingClientRect()
    const x = clientX - rect.left
    const y = clientY - rect.top
    const width = rect.width
    const hits = walkersRef.current
      .map((walker) => {
        const box = spriteBox(walker)
        const insetX = box.w * 0.1
        const inside =
          visibleWidth(walker, width) >= 12 &&
          x >= box.left + insetX - 6 &&
          x <= box.right - insetX + 6 &&
          y >= box.top - 4 &&
          y <= box.bottom + 6
        return { walker, inside, depth: walker.y + walker.scale * 40 }
      })
      .filter((item) => item.inside)
      .sort((a, b) => b.depth - a.depth)
    return hits[0]?.walker ?? null
  }

  const patWalker = (walker: Walker) => {
    const { w, h } = walkerSize(walker)
    setRipple({
      x: walker.x + w / 2,
      y: walker.y - h * 0.72,
    })
    window.setTimeout(() => setRipple(null), 700)
    void unlockAudio().then(() => playPat(state.soundOn))
    onPat(walker.person)
  }

  const handlePointer = (clientX: number, clientY: number) => {
    const walker = hitTest(clientX, clientY)
    if (!walker) {
      focusIdRef.current = null
      return
    }
    const now = performance.now()
    const last = lastTapRef.current
    if (last && last.id === walker.person.id && now - last.time < 340) {
      lastTapRef.current = null
      focusIdRef.current = walker.person.id
      focusUntilRef.current = now + 2400
      patWalker(walker)
      return
    }
    lastTapRef.current = { id: walker.person.id, time: now }
    focusIdRef.current = walker.person.id
    focusUntilRef.current = now + 2200
  }

  return (
    <div className="street-canvas-wrap" ref={wrapRef}>
      <canvas
        ref={canvasRef}
        className="street-canvas"
        onPointerMove={(event) => {
          if (event.pointerType === 'touch') return
          hoverIdRef.current = hitTest(event.clientX, event.clientY)?.person.id ?? null
        }}
        onPointerLeave={() => {
          hoverIdRef.current = null
        }}
        onPointerUp={(event) => {
          event.preventDefault()
          handlePointer(event.clientX, event.clientY)
        }}
      />
      {ripple ? (
        <>
          <span className="pat-ripple" style={{ left: ripple.x, top: ripple.y }} />
          <span className="pat-ripple delay" style={{ left: ripple.x, top: ripple.y }} />
        </>
      ) : null}
    </div>
  )
}
