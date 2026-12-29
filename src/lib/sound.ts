let ctx: AudioContext | null = null

function audioContext() {
  if (!ctx) ctx = new AudioContext()
  return ctx
}

export async function unlockAudio() {
  const context = audioContext()
  if (context.state !== 'running') {
    try {
      await context.resume()
    } catch {
      // Gesture may still be required; callers handle playback separately.
    }
  }
}

function blip(enabled: boolean, frequency: number, duration: number, gainValue: number, type: OscillatorType) {
  if (!enabled) return
  try {
    const context = audioContext()
    if (context.state !== 'running') return
    const osc = context.createOscillator()
    const gain = context.createGain()
    osc.type = type
    osc.frequency.value = frequency
    gain.gain.setValueAtTime(gainValue, context.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + duration)
    osc.connect(gain).connect(context.destination)
    osc.start()
    osc.stop(context.currentTime + duration + 0.01)
  } catch {
    // Decorative audio should never crash the app.
  }
}

export function playTick(enabled: boolean) {
  blip(enabled, 1860, 0.03, 0.028, 'square')
}

export function playPat(enabled: boolean) {
  blip(enabled, 920, 0.05, 0.04, 'triangle')
  window.setTimeout(() => blip(enabled, 1480, 0.04, 0.022, 'square'), 40)
}

export function playStamp(enabled: boolean) {
  blip(enabled, 180, 0.08, 0.05, 'square')
}

export class FallbackBeat {
  private nodes: AudioNode[] = []
  private timer: number | null = null
  private startedAt = 0
  playing = false

  start() {
    this.stop()
    const context = audioContext()
    const master = context.createGain()
    master.gain.value = 0.05
    master.connect(context.destination)
    this.nodes.push(master)
    this.startedAt = context.currentTime
    this.playing = true

    const pulse = () => {
      if (!this.playing) return
      if (this.elapsed() >= 30) {
        this.stop()
        return
      }
      const now = context.currentTime
      const osc = context.createOscillator()
      const gain = context.createGain()
      osc.type = 'triangle'
      osc.frequency.value = 196
      gain.gain.setValueAtTime(0.0001, now)
      gain.gain.exponentialRampToValueAtTime(0.18, now + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28)
      osc.connect(gain).connect(master)
      osc.start(now)
      osc.stop(now + 0.3)
      this.timer = window.setTimeout(pulse, 420)
    }
    pulse()
  }

  elapsed() {
    if (!ctx) return 0
    if (!this.playing && this.startedAt === 0) return 0
    return Math.min(30, ctx.currentTime - this.startedAt)
  }

  stop() {
    this.playing = false
    if (this.timer != null) window.clearTimeout(this.timer)
    this.timer = null
    for (const node of this.nodes) {
      try {
        node.disconnect()
      } catch {
        // already disconnected
      }
    }
    this.nodes = []
  }
}
