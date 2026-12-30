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

const COLS = 15
const ROWS = 7
const CELL_W = 240
const CELL_H = 324

function spriteRect(index: number) {
  const i = ((index % (COLS * ROWS)) + COLS * ROWS) % (COLS * ROWS)
  return {
    sx: (i % COLS) * CELL_W,
    sy: Math.floor(i / COLS) * CELL_H,
  }
}

function makeWalkers(passersby: Passerby[], width: number, height: number, stoppedId: string | null): Walker[] {
  const lanes = [0.38, 0.62, 0.86]
  return passersby.map((person, index) => {
    const lane = index % 3
    const dir: 1 | -1 = index % 2 === 0 ? 1 : -1
    const scale = 0.3 + lane * 0.045
    const slot = Math.floor(index / 3)
    const x = ((slot + 0.35) / 3) * width + (lane * 22)
    return {
      person,
      x,
      y: height * lanes[lane],
      dir,
      speed: 16 + lane * 6 + (index % 3) * 2,
      scale,
      phase: index * 0.7,
      lane,
      stopped: stoppedId === person.id,
    }
  })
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
      data[i] = 232
      data[i + 1] = 234
      data[i + 2] = 238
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

export function StreetScene({ people, stoppedId, onPat }: StreetSceneProps) {
  const { state } = useApp()
  const { theme } = useTheme()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const wrapRef = useRef<HTMLDivElement>(null)
  const walkersRef = useRef<Walker[]>([])
  const sheetsRef = useRef<{ ink: HTMLCanvasElement | null; silver: HTMLCanvasElement | null }>({ ink: null, silver: null })
  const lastTapRef = useRef<{ id: string; time: number } | null>(null)
  const stoppedRef = useRef(stoppedId)
  const peopleRef = useRef(people)
  const themeRef = useRef(theme)
  const sizeRef = useRef({ width: 0, height: 0 })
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
        const lanes = [0.38, 0.62, 0.86]
        walkersRef.current = walkersRef.current.map((walker) => ({
          ...walker,
          x: prev.width ? (walker.x / prev.width) * width : walker.x,
          y: height * lanes[walker.lane],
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
      const walkers = [...walkersRef.current].sort((a, b) => a.lane - b.lane)
      const labelBoxes: { left: number; right: number; y: number }[] = []
      for (const walker of walkers) {
        walker.stopped = stoppedRef.current === walker.person.id
        const w = CELL_W * walker.scale
        if (walker.stopped) {
          walker.x = Math.min(Math.max(walker.x, 10), Math.max(10, width - w - 10))
        } else {
          walker.x += walker.dir * walker.speed * dt
          walker.phase += dt * 7
          if (walker.dir === 1 && walker.x > width + 20) walker.x = -w - 10
          if (walker.dir === -1 && walker.x < -w - 20) walker.x = width + 10
        }
        const bob = walker.stopped ? 0 : Math.sin(walker.phase) * 3.2
        const h = CELL_H * walker.scale
        const drawY = walker.y - h + bob

        ctx.save()
        ctx.fillStyle = palette.shadow
        ctx.beginPath()
        ctx.ellipse(walker.x + w / 2, walker.y + 8, w * 0.28, 6, 0, 0, Math.PI * 2)
        ctx.fill()

        if (sheet) {
          const rect = spriteRect(walker.person.sprite)
          ctx.translate(walker.x + (walker.dir === -1 ? w : 0), drawY)
          ctx.scale(walker.dir === -1 ? -1 : 1, 1)
          ctx.drawImage(sheet, rect.sx, rect.sy, CELL_W, CELL_H, 0, 0, w, h)
        }
        ctx.restore()

        const live = peopleRef.current.find((item) => item.id === walker.person.id) ?? walker.person
        const label = `${live.name}  夯${live.hang}·拉${live.la}`
        ctx.font = '500 11px "IBM Plex Mono", "Noto Sans SC", sans-serif'
        const labelW = ctx.measureText(label).width
        let labelX = walker.x + w / 2
        labelX = Math.min(Math.max(labelX, labelW / 2 + 6), width - labelW / 2 - 6)
        const labelY = walker.y + 20
        const box = { left: labelX - labelW / 2, right: labelX + labelW / 2, y: labelY }
        const overlaps = labelBoxes.some((other) => Math.abs(other.y - box.y) < 16 && box.left < other.right + 6 && box.right > other.left - 6)
        if (!overlaps || walker.stopped) {
          labelBoxes.push(box)
          ctx.fillStyle = palette.labelBg
          ctx.fillRect(box.left - 4, labelY - 12, labelW + 8, 16)
          ctx.fillStyle = palette.labelFg
          ctx.textAlign = 'center'
          ctx.fillText(label, labelX, labelY)
        }
      }
      frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)

    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
    }
  }, [ready, people])

  const hitTest = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current
    if (!canvas) return null
    const rect = canvas.getBoundingClientRect()
    const x = clientX - rect.left
    const y = clientY - rect.top
    const hits = walkersRef.current
      .map((walker) => {
        const w = CELL_W * walker.scale
        const h = CELL_H * walker.scale
        const left = walker.x
        const top = walker.y - h
        const inside = x >= left - 8 && x <= left + w + 8 && y >= top - 8 && y <= walker.y + 40
        return { walker, inside, depth: walker.lane }
      })
      .filter((item) => item.inside)
      .sort((a, b) => b.depth - a.depth)
    return hits[0]?.walker ?? null
  }

  const handlePointer = (clientX: number, clientY: number) => {
    const walker = hitTest(clientX, clientY)
    if (!walker) return
    const now = performance.now()
    const last = lastTapRef.current
    if (last && last.id === walker.person.id && now - last.time < 340) {
      lastTapRef.current = null
      const w = CELL_W * walker.scale
      const h = CELL_H * walker.scale
      setRipple({
        x: walker.x + w / 2,
        y: walker.y - h * 0.72,
      })
      window.setTimeout(() => setRipple(null), 700)
      void unlockAudio().then(() => playPat(state.soundOn))
      onPat(walker.person)
      return
    }
    lastTapRef.current = { id: walker.person.id, time: now }
  }

  return (
    <div className="street-canvas-wrap" ref={wrapRef}>
      <canvas
        ref={canvasRef}
        className="street-canvas"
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
