import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { SONGS } from '../data/catalog'
import { ensureCrowdForRoad, PASSERSBY, passerbyById } from '../data/crowd'
import { roadOf } from '../data/roads'
import { safeHttpsUrl, safeSketchDataUrl } from '../lib/safeUrl'
import { loadState, saveState } from '../lib/storage'
import type { AppPersist, BottleNote, CategoryId, Passerby, Rating, RatingReason, ShareReason, Song } from '../types'

interface ToastState {
  id: number
  text: string
}

interface AppContextValue {
  state: AppPersist
  songsById: Record<string, Song>
  passersby: Passerby[]
  toast: ToastState | null
  showToast: (text: string) => void
  songOf: (id: string) => Song | undefined
  listOf: (category: CategoryId) => Song[]
  dismissOnboarding: () => void
  setSoundOn: (on: boolean) => void
  tryRate: (songId: string, rating: Rating, passerbyId?: string) => boolean
  sealRating: (
    songId: string,
    rating: Rating,
    reason: { text: string; sketch: string | null; street: string; localTime: string },
    passerbyId?: string,
  ) => boolean
  bottleNotesOf: (songId: string) => BottleNote[]
  unlockPasserby: (passerbyId: string) => 'ok' | 'pending' | 'no-ticket' | 'missing'
  markListened: () => void
  shareSong: (song: Song, reason?: ShareReason) => boolean
  forwardSong: (song: Song) => void
  deleteSong: (category: CategoryId, songId: string) => void
  setActiveRoad: (roadId: string | null) => void
}

const AppContext = createContext<AppContextValue | null>(null)

function uniquePush(list: string[], id: string) {
  return list.includes(id) ? list : [...list, id]
}

function omitReason(reasons: Record<string, ShareReason>, songId: string) {
  if (!(songId in reasons)) return reasons
  const next = { ...reasons }
  delete next[songId]
  return next
}

function sanitizeIncomingSong(song: Song): Song | null {
  const previewUrl = safeHttpsUrl(song.previewUrl)
  const artworkUrl = safeHttpsUrl(song.artworkUrl)
  if (!previewUrl || !artworkUrl || !song.id || !song.title) return null
  return { ...song, previewUrl, artworkUrl }
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppPersist>(() => loadState())
  const [toast, setToast] = useState<ToastState | null>(null)
  const toastTimer = useRef<number | null>(null)
  const stateRef = useRef(state)
  stateRef.current = state

  useEffect(() => {
    saveState(state)
  }, [state])

  useEffect(() => () => {
    if (toastTimer.current != null) window.clearTimeout(toastTimer.current)
  }, [])

  const songsById = useMemo(() => {
    const map: Record<string, Song> = {}
    for (const song of SONGS) map[song.id] = song
    for (const song of state.extraSongs) map[song.id] = song
    return map
  }, [state.extraSongs])

  const passersby = useMemo(
    () =>
      PASSERSBY.map((person) => ({
        ...person,
        hang: state.counts[person.id]?.hang ?? person.hang,
        la: state.counts[person.id]?.la ?? person.la,
      })),
    [state.counts, state.activeRoadId],
  )

  const showToast = useCallback((text: string) => {
    const id = Date.now()
    setToast({ id, text })
    if (toastTimer.current != null) window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => {
      setToast((current) => (current?.id === id ? null : current))
      toastTimer.current = null
    }, 2200)
  }, [])

  const songOf = (id: string) => songsById[id]

  const listOf = (category: CategoryId) => {
    const ids = category === 'shared' ? state.sharedIds : category === 'hang' ? state.hangIds : state.laIds
    const deleted = category === 'shared' ? state.deletedShared : category === 'hang' ? state.deletedHang : state.deletedLa
    return ids.filter((id) => !deleted.includes(id)).map((id) => songsById[id]).filter((song): song is Song => Boolean(song))
  }

  const bottleNotesOf = (songId: string) => state.bottleNotes[songId] ?? []

  const sealIntoState = (
    songId: string,
    rating: Rating,
    reason: RatingReason | null,
    passerbyId?: string,
  ) => {
    const prev = stateRef.current
    const chain = [...(prev.bottleNotes[songId] ?? [])]
    const next: AppPersist = {
      ...prev,
      ratings: { ...prev.ratings, [songId]: rating },
      hangIds: rating === 'hang' ? uniquePush(prev.hangIds, songId) : prev.hangIds,
      laIds: rating === 'la' ? uniquePush(prev.laIds, songId) : prev.laIds,
      deletedHang: rating === 'hang' ? prev.deletedHang.filter((id) => id !== songId) : prev.deletedHang,
      deletedLa: rating === 'la' ? prev.deletedLa.filter((id) => id !== songId) : prev.deletedLa,
      pending: prev.pending?.songId === songId ? null : prev.pending,
    }
    if (reason) {
      const bottleNote: BottleNote = {
        id: `${songId}-me-${Date.now()}`,
        type: rating,
        author: '我',
        street: reason.street,
        localTime: reason.localTime,
        text: reason.text,
        sketchDataUrl: reason.sketch,
      }
      next.bottleNotes = { ...prev.bottleNotes, [songId]: [...chain, bottleNote].slice(-24) }
      next.ratingReasons = { ...prev.ratingReasons, [songId]: reason }
    }
    if (passerbyId) {
      const current = next.counts[passerbyId] ?? { hang: 0, la: 0 }
      next.counts = {
        ...next.counts,
        [passerbyId]: {
          hang: current.hang + (rating === 'hang' ? 1 : 0),
          la: current.la + (rating === 'la' ? 1 : 0),
        },
      }
    }
    stateRef.current = next
    setState(next)
    showToast('已封存你的评价')
    return true
  }

  const value: AppContextValue = {
    state,
    songsById,
    passersby,
    toast,
    showToast,
    songOf,
    listOf,
    dismissOnboarding: () => {
      const next = { ...stateRef.current, onboardingSeen: true }
      stateRef.current = next
      setState(next)
    },
    setSoundOn: (on) => {
      const next = { ...stateRef.current, soundOn: on }
      stateRef.current = next
      setState(next)
    },
    tryRate: (songId) => {
      if (stateRef.current.ratings[songId]) {
        showToast('咱不回头')
        return false
      }
      return false
    },
    sealRating: (songId, rating, reason, passerbyId) => {
      const prev = stateRef.current
      if (prev.ratings[songId]) {
        showToast('咱不回头')
        return false
      }
      const text = reason.text.trim().slice(0, 280)
      const sketch = safeSketchDataUrl(reason.sketch)
      if (!text && !sketch) {
        showToast('先留一句话，或画几笔，再封存评价。')
        return false
      }
      return sealIntoState(songId, rating, {
        text,
        sketch,
        street: reason.street.trim().slice(0, 40) || '这条街',
        localTime: /^\d{2}:\d{2}$/.test(reason.localTime) ? reason.localTime : '00:00',
      }, passerbyId)
    },
    bottleNotesOf,
    unlockPasserby: (passerbyId) => {
      const prev = stateRef.current
      const person = passerbyById(passerbyId)
      if (!person || !songsById[person.songId]) return 'missing'
      if (prev.pending && prev.pending.songId !== person.songId) return 'pending'
      if (prev.pending?.songId === person.songId || prev.ratings[person.songId]) return 'ok'
      if (prev.tickets <= 0) return 'no-ticket'
      const next = {
        ...prev,
        tickets: prev.tickets - 1,
        pending: { passerbyId, songId: person.songId, listened: false },
      }
      stateRef.current = next
      setState(next)
      return 'ok'
    },
    markListened: useCallback(() => {
      const prev = stateRef.current
      if (!prev.pending || prev.pending.listened) return
      const next = { ...prev, pending: { ...prev.pending, listened: true } }
      stateRef.current = next
      setState(next)
    }, []),
    shareSong: (song, reason) => {
      const safeSong = sanitizeIncomingSong(song)
      if (!safeSong) {
        showToast('这首歌的试听地址不安全，没法推荐。')
        return false
      }
      const text = reason?.text.trim().slice(0, 280) ?? ''
      const sketch = safeSketchDataUrl(reason?.sketch ?? null)
      if (!text && !sketch) {
        showToast('先写一句理由，或画几笔，再送出推荐。')
        return false
      }
      const current = stateRef.current
      const alreadyListed = current.sharedIds.includes(safeSong.id) && !current.deletedShared.includes(safeSong.id)
      const alreadyEarned = current.earnedShareIds.includes(safeSong.id)
      if (alreadyListed) {
        showToast('这首已经在「我推荐的」里')
        return false
      }
      const extraSongs = current.extraSongs.some((item) => item.id === safeSong.id) || SONGS.some((item) => item.id === safeSong.id)
        ? current.extraSongs
        : [...current.extraSongs, safeSong]
      const next = {
        ...current,
        extraSongs,
        deletedShared: current.deletedShared.filter((id) => id !== safeSong.id),
        sharedIds: uniquePush(current.sharedIds, safeSong.id),
        earnedShareIds: uniquePush(current.earnedShareIds, safeSong.id),
        tickets: alreadyEarned ? current.tickets : current.tickets + 1,
        shareRoads: current.activeRoadId
          ? { ...current.shareRoads, [safeSong.id]: current.activeRoadId }
          : current.shareRoads,
        shareReasons: {
          ...current.shareReasons,
          [safeSong.id]: { text, sketch },
        },
      }
      stateRef.current = next
      setState(next)
      showToast(alreadyEarned ? '已重新放回「我推荐的」' : '已推荐，听歌券 +1')
      return true
    },
    forwardSong: (song) => {
      const safeSong = sanitizeIncomingSong(song)
      if (!safeSong) {
        showToast('这首歌暂时没法转发。')
        return
      }
      const alreadyListed = stateRef.current.sharedIds.includes(safeSong.id) && !stateRef.current.deletedShared.includes(safeSong.id)
      const prev = stateRef.current
      const extraSongs = prev.extraSongs.some((item) => item.id === safeSong.id) || SONGS.some((item) => item.id === safeSong.id)
        ? prev.extraSongs
        : [...prev.extraSongs, safeSong]
      const personRoad = PASSERSBY.find((person) => person.songId === safeSong.id)?.roadId
      const next = {
        ...prev,
        extraSongs,
        deletedShared: prev.deletedShared.filter((id) => id !== safeSong.id),
        sharedIds: uniquePush(prev.sharedIds, safeSong.id),
        shareRoads: personRoad || prev.activeRoadId
          ? { ...prev.shareRoads, [safeSong.id]: personRoad ?? prev.activeRoadId! }
          : prev.shareRoads,
      }
      stateRef.current = next
      setState(next)
      showToast(alreadyListed ? '这首已经在「我推荐的」里' : '已转发到「我推荐的」')
    },
    deleteSong: (category, songId) => {
      const prev = stateRef.current
      const next = category === 'shared'
        ? {
            ...prev,
            deletedShared: uniquePush(prev.deletedShared, songId),
            sharedIds: prev.sharedIds.filter((id) => id !== songId),
            shareReasons: omitReason(prev.shareReasons, songId),
          }
        : category === 'hang'
          ? {
              ...prev,
              deletedHang: uniquePush(prev.deletedHang, songId),
              hangIds: prev.hangIds.filter((id) => id !== songId),
            }
          : {
              ...prev,
              deletedLa: uniquePush(prev.deletedLa, songId),
              laIds: prev.laIds.filter((id) => id !== songId),
            }
      stateRef.current = next
      setState(next)
      showToast('已从这一格拿下')
    },
    setActiveRoad: useCallback((roadId: string | null) => {
      const road = roadOf(roadId)
      if (road) ensureCrowdForRoad(road)
      const next = { ...stateRef.current, activeRoadId: roadId }
      stateRef.current = next
      setState(next)
    }, []),
  }

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('AppProvider missing')
  return ctx
}
