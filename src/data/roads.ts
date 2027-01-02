import { angularDistanceDeg, isLiveRoadId, makeLiveRoad, parseLiveRoadId, regionLabelEn } from '../lib/geo'

export type RoadRegion = 'asia' | 'europe' | 'americas' | 'afroceania'
export type RoadKind = 'curated' | 'live'

export interface Road {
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
  region: RoadRegion
  regionLabel: string
  kind: RoadKind
  hub: boolean
}

export const REGION_FILTERS: { id: 'all' | RoadRegion; label: string }[] = [
  { id: 'all', label: '全部' },
  { id: 'asia', label: '亚洲' },
  { id: 'europe', label: '欧洲' },
  { id: 'americas', label: '美洲' },
  { id: 'afroceania', label: '澳非' },
]

function curated(
  road: Omit<Road, 'kind' | 'hub'> & { hub?: boolean },
): Road {
  return { ...road, kind: 'curated', hub: Boolean(road.hub) }
}

export const ROADS: Road[] = [
  curated({
    id: 'tokyo-shimokita',
    city: 'TOKYO',
    cityZh: '东京',
    street: '下北泽',
    lat: 35.661,
    lon: 139.668,
    timezone: 'Asia/Tokyo',
    vibe: 'Indie / City Pop',
    sharers: 128,
    listeners: 864,
    region: 'asia',
    regionLabel: '东亚',
    hub: true,
  }),
  curated({
    id: 'berlin-kreuzberg',
    city: 'BERLIN',
    cityZh: '柏林',
    street: 'Kreuzberg',
    lat: 52.499,
    lon: 13.403,
    timezone: 'Europe/Berlin',
    vibe: 'Nocturnal / Electronic',
    sharers: 96,
    listeners: 742,
    region: 'europe',
    regionLabel: '西欧',
    hub: true,
  }),
  curated({
    id: 'shanghai-julu',
    city: 'SHANGHAI',
    cityZh: '上海',
    street: '巨鹿路',
    lat: 31.221,
    lon: 121.455,
    timezone: 'Asia/Shanghai',
    vibe: '华语独立 / 夜行',
    sharers: 154,
    listeners: 910,
    region: 'asia',
    regionLabel: '东亚',
    hub: true,
  }),
  curated({
    id: 'london-soho',
    city: 'LONDON',
    cityZh: '伦敦',
    street: 'Soho',
    lat: 51.513,
    lon: -0.136,
    timezone: 'Europe/London',
    vibe: 'Soul / Rock Archive',
    sharers: 111,
    listeners: 688,
    region: 'europe',
    regionLabel: '西欧',
    hub: true,
  }),
  curated({
    id: 'nyc-williamsburg',
    city: 'NEW YORK',
    cityZh: '纽约',
    street: 'Williamsburg',
    lat: 40.714,
    lon: -73.961,
    timezone: 'America/New_York',
    vibe: 'Experimental / Loft',
    sharers: 87,
    listeners: 603,
    region: 'americas',
    regionLabel: '北美',
    hub: true,
  }),
  curated({
    id: 'kyoto-kiyamachi',
    city: 'KYOTO',
    cityZh: '京都',
    street: '木屋町',
    lat: 35.004,
    lon: 135.771,
    timezone: 'Asia/Tokyo',
    vibe: 'Jazz / Ambient Walk',
    sharers: 73,
    listeners: 521,
    region: 'asia',
    regionLabel: '东亚',
  }),
  curated({
    id: 'osaka-amerikamura',
    city: 'OSAKA',
    cityZh: '大阪',
    street: '美国村',
    lat: 34.672,
    lon: 135.498,
    timezone: 'Asia/Tokyo',
    vibe: 'Street Soul / Vintage Pop',
    sharers: 91,
    listeners: 640,
    region: 'asia',
    regionLabel: '东亚',
  }),
  curated({
    id: 'beijing-gulou',
    city: 'BEIJING',
    cityZh: '北京',
    street: '鼓楼',
    lat: 39.941,
    lon: 116.396,
    timezone: 'Asia/Shanghai',
    vibe: '胡同民谣 / 夜鼓',
    sharers: 142,
    listeners: 880,
    region: 'asia',
    regionLabel: '东亚',
    hub: true,
  }),
  curated({
    id: 'chengdu-yulin',
    city: 'CHENGDU',
    cityZh: '成都',
    street: '玉林路',
    lat: 30.63,
    lon: 104.062,
    timezone: 'Asia/Shanghai',
    vibe: '慢摇民谣 / 酒馆',
    sharers: 118,
    listeners: 790,
    region: 'asia',
    regionLabel: '东亚',
  }),
  curated({
    id: 'shenzhen-oct',
    city: 'SHENZHEN',
    cityZh: '深圳',
    street: '华侨城',
    lat: 22.537,
    lon: 113.98,
    timezone: 'Asia/Shanghai',
    vibe: '电子漫游 / 新城',
    sharers: 104,
    listeners: 702,
    region: 'asia',
    regionLabel: '东亚',
  }),
  curated({
    id: 'hongkong-central',
    city: 'HONG KONG',
    cityZh: '香港',
    street: '中环',
    lat: 22.282,
    lon: 114.158,
    timezone: 'Asia/Hong_Kong',
    vibe: 'Cantopop / Harbour Night',
    sharers: 133,
    listeners: 845,
    region: 'asia',
    regionLabel: '东亚',
    hub: true,
  }),
  curated({
    id: 'taipei-shida',
    city: 'TAIPEI',
    cityZh: '台北',
    street: '师大路',
    lat: 25.026,
    lon: 121.529,
    timezone: 'Asia/Taipei',
    vibe: '校园独立 / 夜市',
    sharers: 99,
    listeners: 671,
    region: 'asia',
    regionLabel: '东亚',
  }),
  curated({
    id: 'seoul-hongdae',
    city: 'SEOUL',
    cityZh: '首尔',
    street: '弘大',
    lat: 37.556,
    lon: 126.924,
    timezone: 'Asia/Seoul',
    vibe: 'K-Indie / Club Walk',
    sharers: 147,
    listeners: 902,
    region: 'asia',
    regionLabel: '东亚',
    hub: true,
  }),
  curated({
    id: 'singapore-haji',
    city: 'SINGAPORE',
    cityZh: '新加坡',
    street: '哈芝巷',
    lat: 1.301,
    lon: 103.859,
    timezone: 'Asia/Singapore',
    vibe: 'Tropical Groove / Alley Pop',
    sharers: 86,
    listeners: 588,
    region: 'asia',
    regionLabel: '东南亚',
    hub: true,
  }),
  curated({
    id: 'bangkok-thonglor',
    city: 'BANGKOK',
    cityZh: '曼谷',
    street: '通罗',
    lat: 13.73,
    lon: 100.582,
    timezone: 'Asia/Bangkok',
    vibe: 'City Funk / Night Market',
    sharers: 94,
    listeners: 633,
    region: 'asia',
    regionLabel: '东南亚',
  }),
  curated({
    id: 'mumbai-bandra',
    city: 'MUMBAI',
    cityZh: '孟买',
    street: '班德拉',
    lat: 19.06,
    lon: 72.836,
    timezone: 'Asia/Kolkata',
    vibe: 'Bollywood Indie / Sea Link',
    sharers: 121,
    listeners: 774,
    region: 'asia',
    regionLabel: '南亚',
    hub: true,
  }),
  curated({
    id: 'istanbul-beyoglu',
    city: 'ISTANBUL',
    cityZh: '伊斯坦布尔',
    street: '贝伊奥卢',
    lat: 41.033,
    lon: 28.977,
    timezone: 'Europe/Istanbul',
    vibe: 'Anatolian Psych / Tram',
    sharers: 89,
    listeners: 610,
    region: 'europe',
    regionLabel: '中东',
    hub: true,
  }),
  curated({
    id: 'paris-marais',
    city: 'PARIS',
    cityZh: '巴黎',
    street: '玛黑区',
    lat: 48.857,
    lon: 2.362,
    timezone: 'Europe/Paris',
    vibe: 'Chanson / Left-bank Echo',
    sharers: 126,
    listeners: 801,
    region: 'europe',
    regionLabel: '西欧',
    hub: true,
  }),
  curated({
    id: 'amsterdam-jordaan',
    city: 'AMSTERDAM',
    cityZh: '阿姆斯特丹',
    street: 'Jordaan',
    lat: 52.374,
    lon: 4.881,
    timezone: 'Europe/Amsterdam',
    vibe: 'Canal Jazz / Bike Beat',
    sharers: 78,
    listeners: 544,
    region: 'europe',
    regionLabel: '西欧',
  }),
  curated({
    id: 'barcelona-born',
    city: 'BARCELONA',
    cityZh: '巴塞罗那',
    street: 'El Born',
    lat: 41.385,
    lon: 2.183,
    timezone: 'Europe/Madrid',
    vibe: 'Catalan Indie / Plaza',
    sharers: 92,
    listeners: 629,
    region: 'europe',
    regionLabel: '西欧',
  }),
  curated({
    id: 'stockholm-sodermalm',
    city: 'STOCKHOLM',
    cityZh: '斯德哥尔摩',
    street: 'Södermalm',
    lat: 59.314,
    lon: 18.075,
    timezone: 'Europe/Stockholm',
    vibe: 'Nordic Pop / Island Walk',
    sharers: 74,
    listeners: 512,
    region: 'europe',
    regionLabel: '北欧',
  }),
  curated({
    id: 'reykjavik-laugavegur',
    city: 'REYKJAVIK',
    cityZh: '雷克雅未克',
    street: 'Laugavegur',
    lat: 64.144,
    lon: -21.927,
    timezone: 'Atlantic/Reykjavik',
    vibe: 'Arctic Ambient / Neon',
    sharers: 61,
    listeners: 408,
    region: 'europe',
    regionLabel: '北欧',
  }),
  curated({
    id: 'cairo-zamalek',
    city: 'CAIRO',
    cityZh: '开罗',
    street: 'Zamalek',
    lat: 30.062,
    lon: 31.22,
    timezone: 'Africa/Cairo',
    vibe: 'Nile Jazz / Night Radio',
    sharers: 83,
    listeners: 566,
    region: 'afroceania',
    regionLabel: '北非',
    hub: true,
  }),
  curated({
    id: 'lagos-victoria',
    city: 'LAGOS',
    cityZh: '拉各斯',
    street: 'Victoria Island',
    lat: 6.428,
    lon: 3.422,
    timezone: 'Africa/Lagos',
    vibe: 'Afrobeats / Lagoon',
    sharers: 139,
    listeners: 851,
    region: 'afroceania',
    regionLabel: '西非',
    hub: true,
  }),
  curated({
    id: 'capetown-long',
    city: 'CAPE TOWN',
    cityZh: '开普敦',
    street: 'Long Street',
    lat: -33.922,
    lon: 18.419,
    timezone: 'Africa/Johannesburg',
    vibe: 'Cape Jazz / Harbour Wind',
    sharers: 77,
    listeners: 529,
    region: 'afroceania',
    regionLabel: '南非',
    hub: true,
  }),
  curated({
    id: 'la-silverlake',
    city: 'LOS ANGELES',
    cityZh: '洛杉矶',
    street: 'Silver Lake',
    lat: 34.087,
    lon: -118.27,
    timezone: 'America/Los_Angeles',
    vibe: 'Sunset Indie / Canyon',
    sharers: 115,
    listeners: 733,
    region: 'americas',
    regionLabel: '北美',
    hub: true,
  }),
  curated({
    id: 'chicago-wicker',
    city: 'CHICAGO',
    cityZh: '芝加哥',
    street: 'Wicker Park',
    lat: 41.908,
    lon: -87.677,
    timezone: 'America/Chicago',
    vibe: 'House Roots / Alley Brass',
    sharers: 88,
    listeners: 597,
    region: 'americas',
    regionLabel: '北美',
  }),
  curated({
    id: 'mexicocity-roma',
    city: 'MEXICO CITY',
    cityZh: '墨西哥城',
    street: 'Roma Norte',
    lat: 19.419,
    lon: -99.162,
    timezone: 'America/Mexico_City',
    vibe: 'Latin Groove / Patio',
    sharers: 109,
    listeners: 718,
    region: 'americas',
    regionLabel: '中美',
    hub: true,
  }),
  curated({
    id: 'saopaulo-madalena',
    city: 'SÃO PAULO',
    cityZh: '圣保罗',
    street: 'Vila Madalena',
    lat: -23.554,
    lon: -46.69,
    timezone: 'America/Sao_Paulo',
    vibe: 'MPB / Street Samba',
    sharers: 124,
    listeners: 806,
    region: 'americas',
    regionLabel: '南美',
    hub: true,
  }),
  curated({
    id: 'buenosaires-palermo',
    city: 'BUENOS AIRES',
    cityZh: '布宜诺斯艾利斯',
    street: 'Palermo',
    lat: -34.58,
    lon: -58.43,
    timezone: 'America/Argentina/Buenos_Aires',
    vibe: 'Tango Nuevo / Night Café',
    sharers: 97,
    listeners: 654,
    region: 'americas',
    regionLabel: '南美',
  }),
  curated({
    id: 'sydney-newtown',
    city: 'SYDNEY',
    cityZh: '悉尼',
    street: 'Newtown',
    lat: -33.898,
    lon: 151.179,
    timezone: 'Australia/Sydney',
    vibe: 'Surf Indie / King Street',
    sharers: 101,
    listeners: 690,
    region: 'afroceania',
    regionLabel: '大洋洲',
    hub: true,
  }),
  curated({
    id: 'melbourne-fitzroy',
    city: 'MELBOURNE',
    cityZh: '墨尔本',
    street: 'Fitzroy',
    lat: -37.8,
    lon: 144.978,
    timezone: 'Australia/Melbourne',
    vibe: 'Laneway Soul / Tram',
    sharers: 93,
    listeners: 641,
    region: 'afroceania',
    regionLabel: '大洋洲',
  }),
]

const liveRoads = new Map<string, Road>()
const curatedById = new Map(ROADS.map((road) => [road.id, road]))

export const ROAD_IDS = new Set(ROADS.map((road) => road.id))

export function curatedRoads() {
  return ROADS
}

export function listLiveRoads() {
  return [...liveRoads.values()]
}

export function atlasRoads() {
  return liveRoads.size ? [...ROADS, ...liveRoads.values()] : ROADS
}

export function isKnownRoadId(id: string) {
  return ROAD_IDS.has(id) || liveRoads.has(id) || isLiveRoadId(id)
}

export function registerLiveRoad(road: Road) {
  liveRoads.set(road.id, road)
  return road
}

export function ensureLiveRoad(lat: number, lon: number) {
  const next = makeLiveRoad(lat, lon)
  const existing = liveRoads.get(next.id)
  if (existing) return existing
  return registerLiveRoad(next)
}

export function ensureRoadFromId(id: string | null | undefined) {
  if (!id) return null
  const curatedRoad = curatedById.get(id)
  if (curatedRoad) return curatedRoad
  const live = liveRoads.get(id)
  if (live) return live
  const parsed = parseLiveRoadId(id)
  if (!parsed) return null
  return ensureLiveRoad(parsed.lat, parsed.lon)
}

export function roadOf(id: string | null | undefined) {
  return ensureRoadFromId(id)
}

export function nearestCuratedRoad(lat: number, lon: number, maxDeg = 8): Road | null {
  let best: Road | null = null
  let bestDist = maxDeg
  for (const road of ROADS) {
    const dist = angularDistanceDeg({ lat, lon }, road)
    if (dist < bestDist) {
      best = road
      bestDist = dist
    }
  }
  return best
}

export function globePlaceLabel(road: Pick<Road, 'kind' | 'city' | 'cityZh' | 'regionLabel'>) {
  if (road.kind === 'live') {
    const zh = road.cityZh || road.regionLabel || road.city
    return `${zh} ${regionLabelEn(zh)}`
  }
  return `${road.cityZh} ${road.city}`
}

export function formatCoord(road: Road) {
  const ns = road.lat >= 0 ? 'N' : 'S'
  return `${Math.abs(road.lat).toFixed(2)}°${ns}`
}
