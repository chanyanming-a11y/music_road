import { FallbackBeat, unlockAudio } from './sound'

export interface PlayerSnapshot {
  songId: string | null
  playing: boolean
  current: number
  duration: number
  usingFallback: boolean
}

type Listener = (snapshot: PlayerSnapshot) => void

class PreviewPlayer {
  private audio = new Audio()
  private fallback = new FallbackBeat()
  private listeners = new Set<Listener>()
  private songId: string | null = null
  private usingFallback = false
  private raf = 0

  constructor() {
    this.audio.preload = 'auto'
    this.audio.addEventListener('ended', () => {
      this.usingFallback = false
      this.emit()
    })
    this.audio.addEventListener('error', () => {
      if (this.songId) void this.startFallback()
    })
  }

  subscribe(listener: Listener) {
    this.listeners.add(listener)
    listener(this.snapshot())
    return () => {
      this.listeners.delete(listener)
    }
  }

  snapshot(): PlayerSnapshot {
    if (this.usingFallback) {
      return {
        songId: this.songId,
        playing: this.fallback.playing,
        current: this.fallback.elapsed(),
        duration: 30,
        usingFallback: true,
      }
    }
    return {
      songId: this.songId,
      playing: !this.audio.paused && !this.audio.ended,
      current: this.audio.currentTime || 0,
      duration: Number.isFinite(this.audio.duration) && this.audio.duration > 0 ? this.audio.duration : 30,
      usingFallback: false,
    }
  }

  async toggle(songId: string, previewUrl: string) {
    await unlockAudio()
    const snap = this.snapshot()
    if (snap.songId === songId && snap.playing) {
      this.pause()
      return
    }
    if (snap.songId === songId && !snap.playing && !this.usingFallback && this.audio.currentTime > 0 && !this.audio.ended) {
      await this.audio.play()
      this.loop()
      this.emit()
      return
    }
    await this.play(songId, previewUrl)
  }

  async play(songId: string, previewUrl: string) {
    await unlockAudio()
    this.stopFallback()
    this.songId = songId
    this.usingFallback = false
    this.audio.src = previewUrl
    try {
      await this.audio.play()
      this.loop()
    } catch {
      await this.startFallback()
    }
    this.emit()
  }

  pause() {
    this.audio.pause()
    this.fallback.stop()
    this.emit()
  }

  stop() {
    this.audio.pause()
    this.audio.removeAttribute('src')
    this.audio.load()
    this.stopFallback()
    this.songId = null
    this.emit()
  }

  private async startFallback() {
    await unlockAudio()
    this.audio.pause()
    this.usingFallback = true
    this.fallback.start()
    this.loop()
    this.emit()
  }

  private stopFallback() {
    this.fallback.stop()
    this.usingFallback = false
  }

  private loop() {
    cancelAnimationFrame(this.raf)
    const tick = () => {
      this.emit()
      const snap = this.snapshot()
      if (snap.playing) this.raf = requestAnimationFrame(tick)
    }
    this.raf = requestAnimationFrame(tick)
  }

  private emit() {
    const snap = this.snapshot()
    for (const listener of this.listeners) listener(snap)
  }
}

export const previewPlayer = new PreviewPlayer()
