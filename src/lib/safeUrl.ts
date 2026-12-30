const ALLOWED_HOSTS = [
  'itunes.apple.com',
  'audio-ssl.itunes.apple.com',
  'audio.itunes.apple.com',
  'mzstatic.com',
]

function hostAllowed(hostname: string) {
  const host = hostname.toLowerCase()
  return ALLOWED_HOSTS.some((allowed) => host === allowed || host.endsWith(`.${allowed}`))
}

const SKETCH_RE = /^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/
const SKETCH_MAX = 180_000

export function safeSketchDataUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  if (trimmed.length < 32 || trimmed.length > SKETCH_MAX) return null
  return SKETCH_RE.test(trimmed) ? trimmed : null
}

export function safeHttpsUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  if (!trimmed) return null
  try {
    const url = new URL(trimmed)
    if (url.protocol !== 'https:') return null
    if (url.username || url.password) return null
    if (!hostAllowed(url.hostname)) return null
    return url.toString()
  } catch {
    return null
  }
}

export function isSafeHttpsUrl(value: unknown): value is string {
  return safeHttpsUrl(value) !== null
}
