import type { ThemeId } from './theme'
import { isDarkTheme } from './theme'

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

function parseHex(hex: string): { r: number; g: number; b: number } | null {
  const raw = hex.trim().replace('#', '')
  const full = raw.length === 3 ? raw.split('').map((ch) => ch + ch).join('') : raw
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return null
  return {
    r: Number.parseInt(full.slice(0, 2), 16),
    g: Number.parseInt(full.slice(2, 4), 16),
    b: Number.parseInt(full.slice(4, 6), 16),
  }
}

function rgbToHsl(r: number, g: number, b: number) {
  const rn = r / 255
  const gn = g / 255
  const bn = b / 255
  const max = Math.max(rn, gn, bn)
  const min = Math.min(rn, gn, bn)
  const l = (max + min) / 2
  const d = max - min
  if (d === 0) return { h: 0, s: 0, l }
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  let h = 0
  if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) / 6
  else if (max === gn) h = ((bn - rn) / d + 2) / 6
  else h = ((rn - gn) / d + 4) / 6
  return { h: h * 360, s: s * 100, l: l * 100 }
}

function hueToRgb(p: number, q: number, t: number) {
  let tone = t
  if (tone < 0) tone += 1
  if (tone > 1) tone -= 1
  if (tone < 1 / 6) return p + (q - p) * 6 * tone
  if (tone < 1 / 2) return q
  if (tone < 2 / 3) return p + (q - p) * (2 / 3 - tone) * 6
  return p
}

function hslToHex(h: number, s: number, l: number) {
  const hn = ((h % 360) + 360) % 360 / 360
  const sn = clamp(s, 0, 100) / 100
  const ln = clamp(l, 0, 100) / 100
  let r: number
  let g: number
  let b: number
  if (sn === 0) {
    r = g = b = ln
  } else {
    const q = ln < 0.5 ? ln * (1 + sn) : ln + sn - ln * sn
    const p = 2 * ln - q
    r = hueToRgb(p, q, hn + 1 / 3)
    g = hueToRgb(p, q, hn)
    b = hueToRgb(p, q, hn - 1 / 3)
  }
  const toHex = (n: number) => Math.round(n * 255).toString(16).padStart(2, '0')
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`
}

function channelLuminance(value: number) {
  const next = value / 255
  return next <= 0.03928 ? next / 12.92 : ((next + 0.055) / 1.055) ** 2.4
}

export function relativeLuminance(hex: string) {
  const rgb = parseHex(hex) ?? { r: 180, g: 180, b: 176 }
  return 0.2126 * channelLuminance(rgb.r) + 0.7152 * channelLuminance(rgb.g) + 0.0722 * channelLuminance(rgb.b)
}

export interface CoverWash {
  bg: string
  ink: string
  inkSoft: string
  line: string
  glassBg: string
  glassBgStrong: string
  glassBorder: string
  accentInk: string
  darkText: boolean
}

const WASH_VARS = ['--ink', '--ink-soft', '--line', '--glass-bg', '--glass-bg-strong', '--glass-border', '--accent-ink'] as const

export function themeWash(hex: string, theme: ThemeId): string {
  const rgb = parseHex(hex) ?? { r: 180, g: 180, b: 176 }
  const { h, s, l } = rgbToHsl(rgb.r, rgb.g, rgb.b)
  const chroma = s < 10 ? 16 + (l % 7) : s
  if (theme === 'swiss') {
    return hslToHex(h, clamp(chroma * 0.86, 36, 68), clamp(74 + (l - 50) * 0.16, 70, 84))
  }
  if (theme === 'mono') {
    return hslToHex(h, clamp(chroma * 0.74, 32, 60), clamp(76 + (l - 50) * 0.16, 72, 86))
  }
  if (theme === 'afternoon') {
    return hslToHex(h, clamp(chroma * 0.82, 34, 64), clamp(73 + (l - 50) * 0.16, 69, 83))
  }
  if (theme === 'dusk') {
    return hslToHex(h, clamp(chroma * 0.78, 32, 62), clamp(22 + (l - 50) * 0.12, 14, 30))
  }
  return hslToHex(h, clamp(chroma * 0.76, 30, 60), clamp(20 + (l - 50) * 0.12, 12, 28))
}

export function themePaper(theme: ThemeId) {
  if (theme === 'obsidian') return '#0B0B0D'
  if (theme === 'mono') return '#FAFAFA'
  if (theme === 'afternoon') return '#ECEEEB'
  if (theme === 'dusk') return '#121826'
  return '#F4F4F2'
}

export function coverWash(hex: string, theme: ThemeId): CoverWash {
  const bg = themeWash(hex, theme)
  const darkText = relativeLuminance(bg) >= 0.36
  if (darkText) {
    return {
      bg,
      ink: '#141414',
      inkSoft: 'rgba(20, 20, 20, 0.64)',
      line: 'rgba(20, 20, 20, 0.22)',
      glassBg: 'rgba(255, 255, 255, 0.46)',
      glassBgStrong: 'rgba(255, 255, 255, 0.72)',
      glassBorder: 'rgba(255, 255, 255, 0.78)',
      accentInk: '#141414',
      darkText: true,
    }
  }
  return {
    bg,
    ink: isDarkTheme(theme) ? '#F3F1EA' : '#F7F4EE',
    inkSoft: 'rgba(247, 244, 238, 0.72)',
    line: 'rgba(247, 244, 238, 0.28)',
    glassBg: 'rgba(10, 12, 16, 0.42)',
    glassBgStrong: 'rgba(10, 12, 16, 0.62)',
    glassBorder: 'rgba(255, 255, 255, 0.24)',
    accentInk: '#F7F4EE',
    darkText: false,
  }
}

export function applyCoverWash(frame: HTMLElement, wash: CoverWash) {
  frame.style.backgroundColor = wash.bg
  frame.style.setProperty('--ink', wash.ink)
  frame.style.setProperty('--ink-soft', wash.inkSoft)
  frame.style.setProperty('--line', wash.line)
  frame.style.setProperty('--glass-bg', wash.glassBg)
  frame.style.setProperty('--glass-bg-strong', wash.glassBgStrong)
  frame.style.setProperty('--glass-border', wash.glassBorder)
  frame.style.setProperty('--accent-ink', wash.accentInk)
  frame.dataset.coverWash = wash.darkText ? 'light' : 'dark'
}

export function clearCoverWash(frame: HTMLElement) {
  frame.style.backgroundColor = ''
  for (const key of WASH_VARS) frame.style.removeProperty(key)
  delete frame.dataset.coverWash
}

export function fallbackCoverColor(seed: string) {
  let hash = 2166136261
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  const hue = hash % 360
  const sat = 44 + (hash % 16)
  const lit = 40 + ((hash >>> 8) % 12)
  return hslToHex(hue, sat, lit)
}
