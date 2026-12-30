export type ThemeId = 'swiss' | 'obsidian' | 'mono'

export const THEME_KEY = 'music-road-theme'

export const THEMES: { id: ThemeId; code: 'A' | 'B' | 'C'; label: string; title: string }[] = [
  { id: 'swiss', code: 'A', label: 'SWISS', title: 'Swiss Industrial' },
  { id: 'obsidian', code: 'B', label: 'RADIO', title: 'Obsidian Radio' },
  { id: 'mono', code: 'C', label: 'MONO', title: 'Silver Film Mono' },
]

export const THEME_COLOR: Record<ThemeId, string> = {
  swiss: '#F4F4F2',
  obsidian: '#0B0B0D',
  mono: '#FAFAFA',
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
    shadow: 'rgba(0, 240, 181, 0.08)',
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
}

export function isThemeId(value: unknown): value is ThemeId {
  return value === 'swiss' || value === 'obsidian' || value === 'mono'
}

export function loadTheme(): ThemeId {
  try {
    const raw = localStorage.getItem(THEME_KEY)
    return isThemeId(raw) ? raw : 'swiss'
  } catch {
    return 'swiss'
  }
}

export function saveTheme(theme: ThemeId) {
  try {
    localStorage.setItem(THEME_KEY, theme)
  } catch {
    // Private-mode failures should not crash the app.
  }
}

export function applyTheme(theme: ThemeId) {
  const root = document.documentElement
  root.dataset.theme = theme
  root.style.colorScheme = theme === 'obsidian' ? 'dark' : 'light'
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.setAttribute('content', THEME_COLOR[theme])
}
