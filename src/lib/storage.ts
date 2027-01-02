import { SEED_BOTTLE_NOTES, SEED_RATING_REASONS } from '../data/bottles'
import { SEED_HANG_IDS, SEED_LA_IDS, SEED_RATINGS, SEED_SHARED_IDS, SONGS } from '../data/catalog'
import { PASSERSBY, restoreCrowdForRoadId } from '../data/crowd'
import { isKnownRoadId } from '../data/roads'
import type { AppPersist, BottleNote, PendingListen, Rating, RatingReason, ShareReason, Song } from '../types'
import { safeHttpsUrl, safeSketchDataUrl } from './safeUrl'

const KEY = 'music-road-state-v1'
const SONG_IDS = new Set(SONGS.map((song) => song.id))

export function createInitialState(): AppPersist {
  const counts: AppPersist['counts'] = {}
  for (const person of PASSERSBY) {
    counts[person.id] = { hang: person.hang, la: person.la }
  }
  return {
    tickets: 1,
    pending: null,
    ratings: { ...SEED_RATINGS },
    deletedShared: [],
    deletedHang: [],
    deletedLa: [],
    sharedIds: [...SEED_SHARED_IDS],
    hangIds: [...SEED_HANG_IDS],
    laIds: [...SEED_LA_IDS],
    counts,
    extraSongs: [],
    earnedShareIds: [...SEED_SHARED_IDS],
    onboardingSeen: false,
    soundOn: true,
    activeRoadId: null,
    shareRoads: {},
    shareReasons: {},
    bottleNotes: cloneBottleNotes(SEED_BOTTLE_NOTES),
    ratingReasons: { ...SEED_RATING_REASONS },
  }
}

function cloneBottleNotes(source: Record<string, BottleNote[]>): Record<string, BottleNote[]> {
  const next: Record<string, BottleNote[]> = {}
  for (const [songId, notes] of Object.entries(source)) {
    next[songId] = notes.map((item) => ({ ...item }))
  }
  return next
}

function asStringArray(value: unknown, fallback: string[] = []): string[] {
  if (!Array.isArray(value)) return fallback
  const seen = new Set<string>()
  const next: string[] = []
  for (const item of value) {
    if (typeof item !== 'string' || !item || seen.has(item)) continue
    seen.add(item)
    next.push(item)
  }
  return next
}

function asRating(value: unknown): Rating | null {
  return value === 'hang' || value === 'la' ? value : null
}

function sanitizeSong(value: unknown): Song | null {
  if (!value || typeof value !== 'object') return null
  const song = value as Partial<Song>
  if (typeof song.id !== 'string' || !song.id) return null
  if (typeof song.title !== 'string' || typeof song.artist !== 'string') return null
  const previewUrl = safeHttpsUrl(song.previewUrl)
  const artworkUrl = safeHttpsUrl(song.artworkUrl)
  if (!previewUrl || !artworkUrl) return null
  const trackId = typeof song.trackId === 'number' && Number.isFinite(song.trackId) ? song.trackId : 0
  const bgColor = typeof song.bgColor === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(song.bgColor) ? song.bgColor : '#4A6480'
  return {
    id: song.id,
    trackId,
    title: song.title.slice(0, 180),
    artist: song.artist.slice(0, 180),
    album: typeof song.album === 'string' ? song.album.slice(0, 180) : '',
    previewUrl,
    artworkUrl,
    bgColor,
  }
}

function sanitizeRatings(value: unknown, fallback: Record<string, Rating>): Record<string, Rating> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return { ...fallback }
  const next: Record<string, Rating> = { ...fallback }
  for (const [id, rating] of Object.entries(value as Record<string, unknown>)) {
    const safe = asRating(rating)
    if (safe) next[id] = safe
  }
  return next
}

function sanitizeCounts(value: unknown, fallback: AppPersist['counts']): AppPersist['counts'] {
  const next: AppPersist['counts'] = { ...fallback }
  if (!value || typeof value !== 'object' || Array.isArray(value)) return next
  for (const person of PASSERSBY) {
    const entry = (value as Record<string, unknown>)[person.id]
    if (!entry || typeof entry !== 'object') continue
    const hang = (entry as { hang?: unknown }).hang
    const la = (entry as { la?: unknown }).la
    next[person.id] = {
      hang: typeof hang === 'number' && Number.isFinite(hang) ? Math.max(0, Math.floor(hang)) : fallback[person.id].hang,
      la: typeof la === 'number' && Number.isFinite(la) ? Math.max(0, Math.floor(la)) : fallback[person.id].la,
    }
  }
  return next
}

function sanitizePending(value: unknown): PendingListen | null {
  if (!value || typeof value !== 'object') return null
  const pending = value as Partial<PendingListen>
  if (typeof pending.passerbyId !== 'string' || typeof pending.songId !== 'string') return null
  if (!PASSERSBY.some((person) => person.id === pending.passerbyId)) return null
  return {
    passerbyId: pending.passerbyId,
    songId: pending.songId,
    listened: Boolean(pending.listened),
  }
}

function sanitizeTickets(value: unknown, fallback: number) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback
  return Math.max(0, Math.min(999, Math.floor(value)))
}

function restoreLiveAtlas(parsed: unknown) {
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return
  const raw = parsed as Partial<AppPersist>
  restoreCrowdForRoadId(typeof raw.activeRoadId === 'string' ? raw.activeRoadId : null)
  if (raw.shareRoads && typeof raw.shareRoads === 'object' && !Array.isArray(raw.shareRoads)) {
    for (const roadId of Object.values(raw.shareRoads)) {
      if (typeof roadId === 'string') restoreCrowdForRoadId(roadId)
    }
  }
}

export function sanitizeState(parsed: unknown): AppPersist {
  const fallback = createInitialState()
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return fallback
  restoreLiveAtlas(parsed)
  const raw = parsed as Partial<AppPersist> & { deletedIds?: unknown }
  const extraSongs = Array.isArray(raw.extraSongs)
    ? raw.extraSongs.map(sanitizeSong).filter((song): song is Song => Boolean(song && !SONG_IDS.has(song.id)))
    : []
  const deletedLegacy = asStringArray(raw.deletedIds)
  return {
    tickets: sanitizeTickets(raw.tickets, fallback.tickets),
    pending: sanitizePending(raw.pending),
    ratings: sanitizeRatings(raw.ratings, fallback.ratings),
    counts: sanitizeCounts(raw.counts, fallback.counts),
    deletedShared: asStringArray(raw.deletedShared, deletedLegacy),
    deletedHang: asStringArray(raw.deletedHang, deletedLegacy),
    deletedLa: asStringArray(raw.deletedLa, deletedLegacy),
    sharedIds: asStringArray(raw.sharedIds, fallback.sharedIds),
    hangIds: asStringArray(raw.hangIds, fallback.hangIds),
    laIds: asStringArray(raw.laIds, fallback.laIds),
    extraSongs,
    earnedShareIds: asStringArray(
      raw.earnedShareIds,
      [...new Set([...fallback.earnedShareIds, ...asStringArray(raw.sharedIds)])],
    ),
    onboardingSeen: Boolean(raw.onboardingSeen),
    soundOn: raw.soundOn !== false,
    activeRoadId: typeof raw.activeRoadId === 'string' && isKnownRoadId(raw.activeRoadId) ? raw.activeRoadId : null,
    shareRoads: sanitizeShareRoads(raw.shareRoads),
    shareReasons: sanitizeShareReasons(raw.shareReasons),
    bottleNotes: sanitizeBottleNotes(raw.bottleNotes, fallback.bottleNotes),
    ratingReasons: sanitizeRatingReasons(raw.ratingReasons, fallback.ratingReasons),
  }
}

function asBottleType(value: unknown): BottleNote['type'] | null {
  return value === 'recommend' || value === 'hang' || value === 'la' ? value : null
}

function sanitizeBottleNote(value: unknown, index: number): BottleNote | null {
  if (!value || typeof value !== 'object') return null
  const raw = value as Partial<BottleNote>
  const type = asBottleType(raw.type)
  if (!type) return null
  const text = typeof raw.text === 'string' ? raw.text.trim().slice(0, 280) : ''
  const sketchDataUrl = safeSketchDataUrl(raw.sketchDataUrl)
  if (!text && !sketchDataUrl) return null
  const author = typeof raw.author === 'string' && raw.author.trim() ? raw.author.trim().slice(0, 40) : '路过的人'
  const street = typeof raw.street === 'string' && raw.street.trim() ? raw.street.trim().slice(0, 40) : '这条街'
  const localTime = typeof raw.localTime === 'string' && /^\d{2}:\d{2}$/.test(raw.localTime) ? raw.localTime : '00:00'
  const id = typeof raw.id === 'string' && raw.id ? raw.id.slice(0, 80) : `note-${index}`
  return { id, type, author, street, localTime, text, sketchDataUrl }
}

function sanitizeBottleNotes(value: unknown, fallback: Record<string, BottleNote[]>): Record<string, BottleNote[]> {
  const next = cloneBottleNotes(fallback)
  if (!value || typeof value !== 'object' || Array.isArray(value)) return next
  for (const [songId, notes] of Object.entries(value as Record<string, unknown>)) {
    if (typeof songId !== 'string' || !songId || !Array.isArray(notes)) continue
    const clean = notes
      .map((item, index) => sanitizeBottleNote(item, index))
      .filter((item): item is BottleNote => Boolean(item))
      .slice(0, 24)
    if (clean.length) next[songId] = clean
  }
  return next
}

function sanitizeRatingReasons(value: unknown, fallback: Record<string, RatingReason>): Record<string, RatingReason> {
  const next: Record<string, RatingReason> = { ...fallback }
  if (!value || typeof value !== 'object' || Array.isArray(value)) return next
  for (const [id, reason] of Object.entries(value as Record<string, unknown>)) {
    if (typeof id !== 'string' || !id || !reason || typeof reason !== 'object') continue
    const raw = reason as Partial<RatingReason>
    const text = typeof raw.text === 'string' ? raw.text.trim().slice(0, 280) : ''
    const sketch = safeSketchDataUrl(raw.sketch)
    if (!text && !sketch) continue
    next[id] = {
      text,
      sketch,
      street: typeof raw.street === 'string' && raw.street.trim() ? raw.street.trim().slice(0, 40) : '这条街',
      localTime: typeof raw.localTime === 'string' && /^\d{2}:\d{2}$/.test(raw.localTime) ? raw.localTime : '00:00',
    }
  }
  return next
}

function sanitizeShareReasons(value: unknown): Record<string, ShareReason> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
  const next: Record<string, ShareReason> = {}
  for (const [id, reason] of Object.entries(value as Record<string, unknown>)) {
    if (typeof id !== 'string' || !id || !reason || typeof reason !== 'object') continue
    const text = typeof (reason as ShareReason).text === 'string' ? (reason as ShareReason).text.trim().slice(0, 280) : ''
    const sketch = safeSketchDataUrl((reason as ShareReason).sketch)
    if (!text && !sketch) continue
    next[id] = { text, sketch }
  }
  return next
}

function sanitizeShareRoads(value: unknown): Record<string, string> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
  const next: Record<string, string> = {}
  for (const [id, roadId] of Object.entries(value as Record<string, unknown>)) {
    if (typeof id === 'string' && id && typeof roadId === 'string' && isKnownRoadId(roadId)) next[id] = roadId
  }
  return next
}

export function loadState(): AppPersist {
  const fallback = createInitialState()
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return fallback
    return sanitizeState(JSON.parse(raw) as unknown)
  } catch {
    return fallback
  }
}

export function saveState(state: AppPersist) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    // Quota or private-mode failures should not crash the app.
  }
}
