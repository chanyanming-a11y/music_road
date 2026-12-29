import { safeHttpsUrl } from './safeUrl'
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
  private playToken = 0

  constructor() {
    this.audio.preload = 'auto'
    this.audio.addEventListener('ended', () => {
      this.usingFallback = false
      this.emit()
    })
    this.audio.addEventListener('error', () => {
      if (this.songId) void this.startFallback(this.playToken)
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
      const token = this.playToken
      try {
        await this.audio.play()
      } catch {
        if (token !== this.playToken) return
        await this.startFallback(token)
        return
      }
      if (token !== this.playToken) return
      this.loop()
      this.emit()
      return
    }
    await this.play(songId, previewUrl)
  }

  async play(songId: string, previewUrl: string) {
    await unlockAudio()
    const token = ++this.playToken
    this.stopFallback()
    this.audio.pause()
    this.songId = songId
    this.usingFallback = false
    const safeUrl = safeHttpsUrl(previewUrl)
    if (!safeUrl) {
      await this.startFallback(token)
      return
    }
    this.audio.src = safeUrl
    try {
      await this.audio.play()
      if (token !== this.playToken) return
      this.loop()
    } catch (error) {
      if (token !== this.playToken) return
      if (error instanceof DOMException && error.name === 'AbortError') return
      await this.startFallback(token)
      return
    }
    this.emit()
  }

  pause() {
    this.audio.pause()
    this.fallback.stop()
    this.emit()
  }

  stop() {
    this.playToken += 1
    this.audio.pause()
    this.audio.removeAttribute('src')
    this.audio.load()
    this.stopFallback()
    this.songId = null
    this.emit()
  }

  private async startFallback(token: number) {
    if (token !== this.playToken) return
    await unlockAudio()
    if (token !== this.playToken) return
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
