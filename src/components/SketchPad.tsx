import { useEffect, useRef, useState, type PointerEvent } from 'react'

interface Point {
  x: number
  y: number
  p: number
}

interface Stroke {
  points: Point[]
}

interface SketchPadProps {
  onChange: (dataUrl: string | null) => void
}

function inkColor() {
  return getComputedStyle(document.documentElement).getPropertyValue('--sketch-ink').trim() || '#111111'
}

function paperColor() {
  return getComputedStyle(document.documentElement).getPropertyValue('--sketch-paper').trim() || '#ffffff'
}

export function SketchPad({ onChange }: SketchPadProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const wrapRef = useRef<HTMLDivElement>(null)
  const strokesRef = useRef<Stroke[]>([])
  const drawingRef = useRef(false)
  const [strokeCount, setStrokeCount] = useState(0)

  const paint = () => {
    const canvas = canvasRef.current
    const wrap = wrapRef.current
    if (!canvas || !wrap) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const width = wrap.clientWidth
    const height = wrap.clientHeight
    const dpr = Math.min(window.devicePixelRatio || 1, 3)
    canvas.width = Math.max(1, Math.floor(width * dpr))
    canvas.height = Math.max(1, Math.floor(height * dpr))
    canvas.style.width = `${width}px`
    canvas.style.height = `${height}px`
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.fillStyle = paperColor()
    ctx.fillRect(0, 0, width, height)
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.strokeStyle = inkColor()
    for (const stroke of strokesRef.current) {
      if (stroke.points.length === 1) {
        const point = stroke.points[0]
        ctx.beginPath()
        ctx.fillStyle = inkColor()
        ctx.arc(point.x, point.y, 1.1 + point.p * 1.6, 0, Math.PI * 2)
        ctx.fill()
        continue
      }
      ctx.beginPath()
      ctx.moveTo(stroke.points[0].x, stroke.points[0].y)
      for (let i = 1; i < stroke.points.length; i += 1) {
        const prev = stroke.points[i - 1]
        const point = stroke.points[i]
        const midX = (prev.x + point.x) / 2
        const midY = (prev.y + point.y) / 2
        ctx.lineWidth = 1.4 + ((prev.p + point.p) / 2) * 2.8
        ctx.quadraticCurveTo(prev.x, prev.y, midX, midY)
        ctx.stroke()
        ctx.beginPath()
        ctx.moveTo(midX, midY)
      }
    }
  }

  const emit = () => {
    const canvas = canvasRef.current
    if (!canvas || strokesRef.current.length === 0) {
      onChange(null)
      return
    }
    onChange(canvas.toDataURL('image/png'))
  }

  useEffect(() => {
    paint()
    const wrap = wrapRef.current
    if (!wrap) return
    const observer = new ResizeObserver(() => paint())
    observer.observe(wrap)
    const themeObserver = new MutationObserver(() => paint())
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => {
      observer.disconnect()
      themeObserver.disconnect()
    }
  }, [])

  const pointFromEvent = (event: PointerEvent<HTMLCanvasElement>): Point => {
    const canvas = canvasRef.current
    const rect = canvas?.getBoundingClientRect()
    return {
      x: event.clientX - (rect?.left ?? 0),
      y: event.clientY - (rect?.top ?? 0),
      p: event.pressure > 0 ? event.pressure : 0.5,
    }
  }

  const onPointerDown = (event: PointerEvent<HTMLCanvasElement>) => {
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    drawingRef.current = true
    strokesRef.current = [...strokesRef.current, { points: [pointFromEvent(event)] }]
    setStrokeCount(strokesRef.current.length)
    paint()
  }

  const onPointerMove = (event: PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return
    const current = strokesRef.current[strokesRef.current.length - 1]
    if (!current) return
    current.points.push(pointFromEvent(event))
    paint()
  }

  const endStroke = () => {
    if (!drawingRef.current) return
    drawingRef.current = false
    paint()
    emit()
  }

  const undo = () => {
    strokesRef.current = strokesRef.current.slice(0, -1)
    setStrokeCount(strokesRef.current.length)
    paint()
    emit()
  }

  const clear = () => {
    strokesRef.current = []
    setStrokeCount(0)
    paint()
    emit()
  }

  return (
    <div className="sketch-pad">
      <div className="sketch-toolbar">
        <span className="sketch-swatch" aria-hidden="true" />
        <span className="sketch-label">手写笔画</span>
        <button type="button" className="mini-btn" onClick={undo} disabled={strokeCount === 0}>撤销</button>
        <button type="button" className="mini-btn" onClick={clear} disabled={strokeCount === 0}>清空</button>
      </div>
      <div className="sketch-canvas-wrap" ref={wrapRef}>
        <canvas
          ref={canvasRef}
          className="sketch-canvas"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endStroke}
          onPointerCancel={endStroke}
        />
      </div>
    </div>
  )
}
