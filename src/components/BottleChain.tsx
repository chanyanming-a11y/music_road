import { useState } from 'react'
import { bottleTypeLabel } from '../data/bottles'
import { safeSketchDataUrl } from '../lib/safeUrl'
import type { BottleNote } from '../types'

interface BottleChainProps {
  notes: BottleNote[]
  compact?: boolean
  title?: string
}

export function BottleChain({ notes, compact = false, title = '漂流瓶记录' }: BottleChainProps) {
  const [open, setOpen] = useState(!compact)
  if (notes.length === 0) return null

  if (compact && !open) {
    return (
      <button type="button" className="bottle-glimpse" onClick={() => setOpen(true)}>
        漂流瓶 · {notes.length} 条评价
      </button>
    )
  }

  return (
    <aside className={`bottle-chain ${compact ? 'compact' : ''}`}>
      <div className="bottle-chain-head">
        <p className="eyebrow">{title}</p>
        {compact ? (
          <button type="button" className="text-btn" onClick={() => setOpen(false)}>收起</button>
        ) : (
          <span className="bottle-count">{String(notes.length).padStart(2, '0')}</span>
        )}
      </div>
      <ol className="bottle-list">
        {notes.map((item, index) => {
          const sketch = safeSketchDataUrl(item.sketchDataUrl)
          return (
            <li key={item.id} className={`bottle-item ${item.type}`}>
              <span className="bottle-index">{String(index + 1).padStart(2, '0')}</span>
              <div>
                <p className="bottle-meta">
                  {bottleTypeLabel(item.type)} · {item.street} {item.localTime}
                  <em>{item.author}</em>
                </p>
                {item.text ? <p className="bottle-text">{item.text}</p> : null}
                {sketch ? <img src={sketch} alt={`${item.author} 的手写评价`} /> : null}
              </div>
            </li>
          )
        })}
      </ol>
    </aside>
  )
}
