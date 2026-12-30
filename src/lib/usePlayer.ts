import { useEffect, useState } from 'react'
import { previewPlayer, type PlayerSnapshot } from './player'

export function usePlayer() {
  const [snapshot, setSnapshot] = useState<PlayerSnapshot>(() => previewPlayer.snapshot())
  useEffect(() => {
    const unsubscribe = previewPlayer.subscribe(setSnapshot)
    return () => {
      unsubscribe()
    }
  }, [])
  return snapshot
}

export function formatTime(seconds: number) {
  const safe = Math.max(0, Math.floor(seconds))
  const m = Math.floor(safe / 60)
  const s = safe % 60
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
}
