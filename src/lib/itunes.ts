import { SONGS } from '../data/catalog'
import type { Song } from '../types'
import { safeHttpsUrl } from './safeUrl'
import { fallbackCoverColor } from './wash'

interface ItunesTrack {
  trackId: number
  trackName: string
  artistName: string
  collectionName?: string
  previewUrl?: string
  artworkUrl100?: string
}

const SEARCH_TIMEOUT_MS = 8000

export function artworkLarge(url: string) {
  return url.replace(/\/\d+x\d+bb\./, '/600x600bb.')
}

export function songFromItunes(track: ItunesTrack): Song | null {
  if (!track.previewUrl || !track.artworkUrl100 || typeof track.trackId !== 'number') return null
  if (typeof track.trackName !== 'string' || typeof track.artistName !== 'string') return null
  const previewUrl = safeHttpsUrl(track.previewUrl)
  const artworkUrl = safeHttpsUrl(artworkLarge(track.artworkUrl100))
  if (!previewUrl || !artworkUrl) return null
  return {
    id: `t-${track.trackId}`,
    trackId: track.trackId,
    title: track.trackName,
    artist: track.artistName,
    album: track.collectionName ?? '',
    previewUrl,
    artworkUrl,
    bgColor: fallbackCoverColor(`${track.trackId}:${artworkUrl}`),
  }
}

export function localSearch(query: string, extra: Song[] = []): Song[] {
  const q = query.trim().toLowerCase()
  const pool = [...SONGS, ...extra]
  if (!q) return pool.slice(0, 16)
  return pool.filter((song) => `${song.title} ${song.artist} ${song.album}`.toLowerCase().includes(q)).slice(0, 16)
}

export async function searchItunes(query: string, signal?: AbortSignal): Promise<Song[]> {
  const term = query.trim()
  if (!term) return []
  const url = `https://itunes.apple.com/search?${new URLSearchParams({
    term,
    media: 'music',
    entity: 'song',
    limit: '16',
  })}`
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), SEARCH_TIMEOUT_MS)
  const onAbort = () => controller.abort()
  signal?.addEventListener('abort', onAbort)
  try {
    const response = await fetch(url, { signal: controller.signal })
    if (!response.ok) throw new Error('itunes search failed')
    const data = (await response.json()) as { results?: ItunesTrack[] }
    const songs: Song[] = []
    for (const track of data.results ?? []) {
      const song = songFromItunes(track)
      if (song) songs.push(song)
    }
    return songs
  } finally {
    window.clearTimeout(timer)
    signal?.removeEventListener('abort', onAbort)
  }
}
