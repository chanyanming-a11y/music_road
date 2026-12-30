export type ThemeId = 'swiss' | 'obsidian' | 'mono' | 'afternoon' | 'dusk'

export const THEME_KEY = 'music-road-theme'

export const THEME_COLOR: Record<ThemeId, string> = {
  swiss: '#F4F4F2',
  obsidian: '#0B0B0D',
  mono: '#FAFAFA',
  afternoon: '#ECEEEB',
  dusk: '#121826',
}

export interface CanvasTheme {
  shadow: string
  labelBg: string
  labelFg: string
  grid: string
  horizon: string
  glow: string
}

export interface GlobeTheme {
  ocean: string
  land: string
  grid: string
  rim: string
  beacon: string
  beaconAlt: string
  label: string
}

export const CANVAS_THEME: Record<ThemeId, CanvasTheme> = {
  swiss: {
    shadow: 'rgba(13, 13, 13, 0.08)',
    labelBg: 'rgba(244, 244, 242, 0.92)',
    labelFg: '#0D0D0D',
    grid: 'rgba(212, 212, 206, 0.95)',
    horizon: 'rgba(13, 13, 13, 0.18)',
    glow: 'rgba(200, 255, 0, 0.08)',
  },
  obsidian: {
    shadow: 'rgba(0, 240, 181, 0.11)',
    labelBg: 'rgba(22, 22, 28, 0.88)',
    labelFg: '#E8EAEE',
    grid: 'rgba(38, 38, 46, 0.9)',
    horizon: 'rgba(0, 240, 181, 0.28)',
    glow: 'rgba(0, 240, 181, 0.12)',
  },
  mono: {
    shadow: 'rgba(17, 17, 17, 0.1)',
    labelBg: 'rgba(250, 250, 250, 0.92)',
    labelFg: '#111111',
    grid: 'rgba(110, 113, 120, 0.28)',
    horizon: 'rgba(17, 17, 17, 0.16)',
    glow: 'rgba(234, 236, 239, 0.4)',
  },
  afternoon: {
    shadow: 'rgba(17, 20, 24, 0.18)',
    labelBg: 'rgba(236, 238, 235, 0.94)',
    labelFg: '#111418',
    grid: 'rgba(203, 208, 214, 0.95)',
    horizon: 'rgba(29, 78, 216, 0.22)',
    glow: 'rgba(37, 99, 235, 0.1)',
  },
  dusk: {
    shadow: 'rgba(103, 232, 249, 0.1)',
    labelBg: 'rgba(26, 34, 54, 0.9)',
    labelFg: '#E5EAF5',
    grid: 'rgba(42, 53, 80, 0.92)',
    horizon: 'rgba(103, 232, 249, 0.38)',
    glow: 'rgba(129, 140, 248, 0.18)',
  },
}

export const GLOBE_THEME: Record<ThemeId, GlobeTheme> = {
  swiss: {
    ocean: '#F4F4F2',
    land: '#0D0D0D',
    grid: 'rgba(13, 13, 13, 0.18)',
    rim: '#0D0D0D',
    beacon: '#C8FF00',
    beaconAlt: '#0047FF',
    label: '#0D0D0D',
  },
  obsidian: {
    ocean: '#0B0B0D',
    land: '#E8EAEE',
    grid: 'rgba(122, 127, 138, 0.38)',
    rim: '#7A7F8A',
    beacon: '#00F0B5',
    beaconAlt: '#E8EAEE',
    label: '#E8EAEE',
  },
  mono: {
    ocean: '#FAFAFA',
    land: '#242629',
    grid: 'rgba(110, 113, 120, 0.35)',
    rim: '#111111',
    beacon: '#111111',
    beaconAlt: '#6E7178',
    label: '#111111',
  },
  afternoon: {
    ocean: '#ECEEEB',
    land: '#2C4E6A',
    grid: 'rgba(89, 97, 107, 0.3)',
    rim: '#111418',
    beacon: '#1D4ED8',
    beaconAlt: '#2563EB',
    label: '#111418',
  },
  dusk: {
    ocean: '#121826',
    land: '#C5D0E6',
    grid: 'rgba(136, 150, 179, 0.34)',
    rim: '#67E8F9',
    beacon: '#67E8F9',
    beaconAlt: '#818CF8',
    label: '#E5EAF5',
  },
}

export function isThemeId(value: unknown): value is ThemeId {
  return value === 'swiss' || value === 'obsidian' || value === 'mono' || value === 'afternoon' || value === 'dusk'
}

export function isDarkTheme(theme: ThemeId) {
  return theme === 'obsidian' || theme === 'dusk'
}

export function clearStoredTheme() {
  try {
    localStorage.removeItem(THEME_KEY)
  } catch {
    // Private-mode failures should not crash the app.
  }
}

export function applyTheme(theme: ThemeId) {
  const root = document.documentElement
  root.dataset.theme = theme
  root.style.colorScheme = isDarkTheme(theme) ? 'dark' : 'light'
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.setAttribute('content', THEME_COLOR[theme])
}

function clampByte(value: number) {
  return Math.max(0, Math.min(255, Math.round(value)))
}

function parseColor(input: string): [number, number, number, number] {
  const hex = input.trim()
  if (hex.startsWith('#')) {
    const raw = hex.slice(1)
    const full = raw.length === 3 ? raw.split('').map((ch) => ch + ch).join('') : raw
    return [
      Number.parseInt(full.slice(0, 2), 16),
      Number.parseInt(full.slice(2, 4), 16),
      Number.parseInt(full.slice(4, 6), 16),
      1,
    ]
  }
  const match = hex.match(/rgba?\(([^)]+)\)/)
  if (!match) return [0, 0, 0, 1]
  const parts = match[1].split(',').map((part) => Number(part.trim()))
  return [parts[0] ?? 0, parts[1] ?? 0, parts[2] ?? 0, parts[3] ?? 1]
}

export function mixColor(from: string, to: string, t: number) {
  const a = parseColor(from)
  const b = parseColor(to)
  const mix = (index: number) => a[index] + (b[index] - a[index]) * t
  const alpha = mix(3)
  if (alpha >= 0.999 && a[3] >= 0.999 && b[3] >= 0.999) {
    const hex = (index: number) => clampByte(mix(index)).toString(16).padStart(2, '0')
    return `#${hex(0)}${hex(1)}${hex(2)}`
  }
  return `rgba(${clampByte(mix(0))}, ${clampByte(mix(1))}, ${clampByte(mix(2))}, ${alpha.toFixed(3)})`
}

export function mixCanvasTheme(from: CanvasTheme, to: CanvasTheme, t: number): CanvasTheme {
  if (t >= 1) return to
  if (t <= 0) return from
  return {
    shadow: mixColor(from.shadow, to.shadow, t),
    labelBg: mixColor(from.labelBg, to.labelBg, t),
    labelFg: mixColor(from.labelFg, to.labelFg, t),
    grid: mixColor(from.grid, to.grid, t),
    horizon: mixColor(from.horizon, to.horizon, t),
    glow: mixColor(from.glow, to.glow, t),
  }
}

export function mixGlobeTheme(from: GlobeTheme, to: GlobeTheme, t: number): GlobeTheme {
  if (t >= 1) return to
  if (t <= 0) return from
  return {
    ocean: mixColor(from.ocean, to.ocean, t),
    land: mixColor(from.land, to.land, t),
    grid: mixColor(from.grid, to.grid, t),
    rim: mixColor(from.rim, to.rim, t),
    beacon: mixColor(from.beacon, to.beacon, t),
    beaconAlt: mixColor(from.beaconAlt, to.beaconAlt, t),
    label: mixColor(from.label, to.label, t),
  }
}
