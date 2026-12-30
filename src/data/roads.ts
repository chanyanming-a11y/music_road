export interface Road {
  id: string
  city: string
  street: string
  lat: number
  lon: number
  timezone: string
  vibe: string
  sharers: number
  listeners: number
}

export const ROADS: Road[] = [
  {
    id: 'tokyo-shimokita',
    city: 'TOKYO',
    street: '下北泽',
    lat: 35.661,
    lon: 139.668,
    timezone: 'Asia/Tokyo',
    vibe: 'Indie / City Pop',
    sharers: 128,
    listeners: 864,
  },
  {
    id: 'berlin-kreuzberg',
    city: 'BERLIN',
    street: 'Kreuzberg',
    lat: 52.499,
    lon: 13.403,
    timezone: 'Europe/Berlin',
    vibe: 'Nocturnal / Electronic',
    sharers: 96,
    listeners: 742,
  },
  {
    id: 'shanghai-julu',
    city: 'SHANGHAI',
    street: '巨鹿路',
    lat: 31.221,
    lon: 121.455,
    timezone: 'Asia/Shanghai',
    vibe: '华语独立 / 夜行',
    sharers: 154,
    listeners: 910,
  },
  {
    id: 'london-soho',
    city: 'LONDON',
    street: 'Soho',
    lat: 51.513,
    lon: -0.136,
    timezone: 'Europe/London',
    vibe: 'Soul / Rock Archive',
    sharers: 111,
    listeners: 688,
  },
  {
    id: 'nyc-williamsburg',
    city: 'NEW YORK',
    street: 'Williamsburg',
    lat: 40.714,
    lon: -73.961,
    timezone: 'America/New_York',
    vibe: 'Experimental / Loft',
    sharers: 87,
    listeners: 603,
  },
  {
    id: 'kyoto-kiyamachi',
    city: 'KYOTO',
    street: '木屋町',
    lat: 35.004,
    lon: 135.771,
    timezone: 'Asia/Tokyo',
    vibe: 'Jazz / Ambient Walk',
    sharers: 73,
    listeners: 521,
  },
]

export const ROAD_IDS = new Set(ROADS.map((road) => road.id))

export function roadOf(id: string | null | undefined) {
  return ROADS.find((road) => road.id === id) ?? null
}

export function formatCoord(road: Road) {
  const ns = road.lat >= 0 ? 'N' : 'S'
  return `${Math.abs(road.lat).toFixed(2)}°${ns}`
}
