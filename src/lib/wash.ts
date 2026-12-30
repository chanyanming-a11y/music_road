import type { ThemeId } from './theme'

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

function towardHue(from: number, target: number, amount: number) {
  const delta = ((target - from + 540) % 360) - 180
  return (from + delta * amount + 360) % 360
}

export function themeWash(hex: string, theme: ThemeId): string {
  const rgb = parseHex(hex) ?? { r: 180, g: 180, b: 176 }
  const { h, s, l } = rgbToHsl(rgb.r, rgb.g, rgb.b)
  if (theme === 'swiss') {
    return hslToHex(h, clamp(s * 0.18, 4, 14), clamp(89 + (l - 50) * 0.03, 87, 93))
  }
  if (theme === 'obsidian') {
    return hslToHex(towardHue(h, 168, 0.35), clamp(s * 0.22, 6, 16), clamp(9 + (l - 50) * 0.02, 8, 13))
  }
  if (theme === 'afternoon') {
    return hslToHex(towardHue(h, 210, 0.55), clamp(s * 0.1, 3, 10), clamp(87 + (l - 50) * 0.025, 85, 91))
  }
  if (theme === 'dusk') {
    return hslToHex(towardHue(h, 222, 0.86), clamp(s * 0.12, 6, 12), clamp(11 + (l - 50) * 0.015, 10, 14))
  }
  return hslToHex(h, clamp(s * 0.06, 1, 6), clamp(92 + (l - 50) * 0.02, 90, 95))
}

export function themePaper(theme: ThemeId) {
  if (theme === 'obsidian') return '#0B0B0D'
  if (theme === 'mono') return '#FAFAFA'
  if (theme === 'afternoon') return '#ECEEEB'
  if (theme === 'dusk') return '#121826'
  return '#F4F4F2'
}
