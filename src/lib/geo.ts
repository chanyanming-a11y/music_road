export type GeoRegion = 'asia' | 'europe' | 'americas' | 'afroceania'

export interface LatLon {
  lat: number
  lon: number
}

export interface LiveRoadDraft {
  id: string
  city: string
  cityZh: string
  street: string
  lat: number
  lon: number
  timezone: string
  vibe: string
  sharers: number
  listeners: number
  region: GeoRegion
  regionLabel: string
  kind: 'live'
  hub: false
}

const TZ_ANCHORS: { timezone: string; lon: number; lat: number }[] = [
  { timezone: 'Pacific/Honolulu', lon: -157.8, lat: 21.3 },
  { timezone: 'America/Anchorage', lon: -149.9, lat: 61.2 },
  { timezone: 'America/Los_Angeles', lon: -118.2, lat: 34.1 },
  { timezone: 'America/Denver', lon: -105.0, lat: 39.7 },
  { timezone: 'America/Chicago', lon: -87.6, lat: 41.9 },
  { timezone: 'America/Mexico_City', lon: -99.1, lat: 19.4 },
  { timezone: 'America/New_York', lon: -74.0, lat: 40.7 },
  { timezone: 'America/Sao_Paulo', lon: -46.6, lat: -23.6 },
  { timezone: 'America/Argentina/Buenos_Aires', lon: -58.4, lat: -34.6 },
  { timezone: 'Atlantic/Reykjavik', lon: -21.9, lat: 64.1 },
  { timezone: 'Europe/London', lon: -0.1, lat: 51.5 },
  { timezone: 'Europe/Paris', lon: 2.3, lat: 48.9 },
  { timezone: 'Europe/Berlin', lon: 13.4, lat: 52.5 },
  { timezone: 'Europe/Madrid', lon: -3.7, lat: 40.4 },
  { timezone: 'Europe/Amsterdam', lon: 4.9, lat: 52.4 },
  { timezone: 'Europe/Stockholm', lon: 18.1, lat: 59.3 },
  { timezone: 'Europe/Istanbul', lon: 29.0, lat: 41.0 },
  { timezone: 'Africa/Cairo', lon: 31.2, lat: 30.0 },
  { timezone: 'Africa/Lagos', lon: 3.4, lat: 6.5 },
  { timezone: 'Africa/Johannesburg', lon: 28.0, lat: -26.2 },
  { timezone: 'Asia/Dubai', lon: 55.3, lat: 25.2 },
  { timezone: 'Asia/Kolkata', lon: 77.2, lat: 19.1 },
  { timezone: 'Asia/Bangkok', lon: 100.5, lat: 13.8 },
  { timezone: 'Asia/Singapore', lon: 103.8, lat: 1.3 },
  { timezone: 'Asia/Shanghai', lon: 121.5, lat: 31.2 },
  { timezone: 'Asia/Hong_Kong', lon: 114.2, lat: 22.3 },
  { timezone: 'Asia/Taipei', lon: 121.5, lat: 25.0 },
  { timezone: 'Asia/Seoul', lon: 127.0, lat: 37.6 },
  { timezone: 'Asia/Tokyo', lon: 139.7, lat: 35.7 },
  { timezone: 'Australia/Sydney', lon: 151.2, lat: -33.9 },
  { timezone: 'Australia/Melbourne', lon: 145.0, lat: -37.8 },
  { timezone: 'Pacific/Auckland', lon: 174.8, lat: -36.9 },
]

export function wrapLon(lon: number) {
  let next = lon
  while (next > 180) next -= 360
  while (next < -180) next += 360
  return next
}

export function angularDistanceDeg(a: LatLon, b: LatLon) {
  const dLat = a.lat - b.lat
  let dLon = wrapLon(a.lon - b.lon)
  const latScale = Math.cos((((a.lat + b.lat) / 2) * Math.PI) / 180)
  dLon *= Math.max(0.2, Math.abs(latScale))
  return Math.hypot(dLat, dLon)
}

export function formatLatLon(lat: number, lon: number) {
  const ns = lat >= 0 ? 'N' : 'S'
  const ew = lon >= 0 ? 'E' : 'W'
  return `${Math.abs(lat).toFixed(1)}°${ns} ${Math.abs(lon).toFixed(1)}°${ew}`
}

export function regionLabelFor(lat: number, lon: number) {
  const lng = wrapLon(lon)
  if (lat >= 66) return '北极'
  if (lat <= -60) return '南极'
  if (lat >= 20 && lng >= 100 && lng <= 150) return '东亚'
  if (lat >= -10 && lat < 25 && lng >= 92 && lng < 140) return '东南亚'
  if (lat >= 5 && lat < 35 && lng >= 60 && lng < 92) return '南亚'
  if (lat >= 12 && lat < 42 && lng >= 32 && lng < 63) return '中东'
  if (lat >= 35 && lng >= -12 && lng < 25) return '西欧'
  if (lat >= 54 && lng >= 4 && lng < 32) return '北欧'
  if (lat >= 44 && lng >= 20 && lng < 45) return '东欧'
  if (lat >= 15 && lat < 38 && lng >= -18 && lng < 40) return '北非'
  if (lat >= -12 && lat < 16 && lng >= -18 && lng < 20) return '西非'
  if (lat >= -36 && lat < -12 && lng >= 10 && lng < 42) return '南非'
  if (lat >= 15 && lng >= -130 && lng < -52) return '北美'
  if (lat >= 7 && lat < 25 && lng >= -118 && lng < -77) return '中美'
  if (lat < 13 && lat >= -56 && lng >= -82 && lng < -34) return '南美'
  if (lat < 0 && lng >= 110 && lng < 180) return '大洋洲'
  if (lat < -10 && lng >= 110 && lng < 180) return '大洋洲'
  if (lng >= -30 && lng < 40 && lat >= -40 && lat < 40) return lat >= 0 ? '大西洋东岸' : '南大西洋'
  if (lng >= -80 && lng < -30) return '大西洋'
  if (lng >= 40 && lng < 110 && lat < 5) return '印度洋'
  if (Math.abs(lng) > 140) return '太平洋'
  return '远岸'
}

export const REGION_LABEL_EN: Record<string, string> = {
  北极: 'ARCTIC',
  南极: 'ANTARCTIC',
  东亚: 'E. ASIA',
  东南亚: 'SE ASIA',
  南亚: 'S. ASIA',
  中东: 'MIDDLE EAST',
  西欧: 'W. EUROPE',
  北欧: 'N. EUROPE',
  东欧: 'E. EUROPE',
  北非: 'N. AFRICA',
  西非: 'W. AFRICA',
  南非: 'S. AFRICA',
  北美: 'N. AMERICA',
  中美: 'C. AMERICA',
  南美: 'S. AMERICA',
  大洋洲: 'OCEANIA',
  大西洋东岸: 'E. ATLANTIC',
  南大西洋: 'S. ATLANTIC',
  大西洋: 'ATLANTIC',
  印度洋: 'INDIAN OCEAN',
  太平洋: 'PACIFIC',
  远岸: 'OPEN SEA',
}

export function regionLabelEn(label: string) {
  return REGION_LABEL_EN[label] ?? label.toUpperCase()
}

export function timezoneForCoord(lat: number, lon: number) {
  const lng = wrapLon(lon)
  let best = TZ_ANCHORS[0]
  let bestScore = Number.POSITIVE_INFINITY
  for (const anchor of TZ_ANCHORS) {
    const dLon = Math.abs(wrapLon(lng - anchor.lon))
    const dLat = Math.abs(lat - anchor.lat)
    const score = dLon * 1.35 + dLat * 0.35
    if (score < bestScore) {
      best = anchor
      bestScore = score
    }
  }
  if (bestScore > 28) {
    const offset = Math.max(-12, Math.min(14, Math.round(lng / 15)))
    return offset === 0 ? 'UTC' : `Etc/GMT${offset > 0 ? '-' : '+'}${Math.abs(offset)}`
  }
  return best.timezone
}

export function regionGroupFor(lat: number, lon: number): GeoRegion {
  const label = regionLabelFor(lat, lon)
  if (['东亚', '东南亚', '南亚'].includes(label)) return 'asia'
  if (['中东', '西欧', '北欧', '东欧'].includes(label)) return 'europe'
  if (['北美', '中美', '南美'].includes(label)) return 'americas'
  return 'afroceania'
}

export function liveRoadId(lat: number, lon: number) {
  return `live:${lat.toFixed(2)}:${wrapLon(lon).toFixed(2)}`
}

export function parseLiveRoadId(id: string): LatLon | null {
  const match = /^live:(-?\d+(?:\.\d+)?):(-?\d+(?:\.\d+)?)$/.exec(id)
  if (!match) return null
  const lat = Number(match[1])
  const lon = Number(match[2])
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null
  if (lat < -90 || lat > 90 || lon < -180 || lon > 180) return null
  return { lat, lon }
}

export function isLiveRoadId(id: string) {
  return parseLiveRoadId(id) != null
}

export function makeLiveRoad(lat: number, lon: number): LiveRoadDraft {
  const safeLat = Math.max(-85, Math.min(85, lat))
  const safeLon = wrapLon(lon)
  const regionLabel = regionLabelFor(safeLat, safeLon)
  const coord = formatLatLon(safeLat, safeLon)
  return {
    id: liveRoadId(safeLat, safeLon),
    city: regionLabel,
    cityZh: regionLabel,
    street: coord,
    lat: Number(safeLat.toFixed(3)),
    lon: Number(safeLon.toFixed(3)),
    timezone: timezoneForCoord(safeLat, safeLon),
    vibe: '沿途即兴 / Local Frequency',
    sharers: 18 + Math.abs(Math.round(safeLat + safeLon)) % 40,
    listeners: 80 + Math.abs(Math.round(safeLon * 3)) % 220,
    region: regionGroupFor(safeLat, safeLon),
    regionLabel,
    kind: 'live',
    hub: false,
  }
}
