import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { PASSERSBY, SONGS } from '../data/catalog'
import { loadState, saveState } from '../lib/storage'
import type { AppPersist, CategoryId, Passerby, Rating, Song } from '../types'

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
  unlockPasserby: (passerbyId: string) => 'ok' | 'pending' | 'no-ticket' | 'missing'
  markListened: () => void
  shareSong: (song: Song) => void
  forwardSong: (song: Song) => void
  deleteSong: (category: CategoryId, songId: string) => void
}

const AppContext = createContext<AppContextValue | null>(null)

function uniquePush(list: string[], id: string) {
  return list.includes(id) ? list : [...list, id]
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppPersist>(() => loadState())
  const [toast, setToast] = useState<ToastState | null>(null)

  useEffect(() => {
    saveState(state)
  }, [state])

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
    [state.counts],
  )

  const showToast = useCallback((text: string) => {
    const id = Date.now()
    setToast({ id, text })
    window.setTimeout(() => {
      setToast((current) => (current?.id === id ? null : current))
    }, 2200)
  }, [])

  const songOf = (id: string) => songsById[id]

  const listOf = (category: CategoryId) => {
    const ids = category === 'shared' ? state.sharedIds : category === 'hang' ? state.hangIds : state.laIds
    const deleted = category === 'shared' ? state.deletedShared : category === 'hang' ? state.deletedHang : state.deletedLa
    return ids.filter((id) => !deleted.includes(id)).map((id) => songsById[id]).filter((song): song is Song => Boolean(song))
  }

  const value: AppContextValue = {
    state,
    songsById,
    passersby,
    toast,
    showToast,
    songOf,
    listOf,
    dismissOnboarding: () => setState((prev) => ({ ...prev, onboardingSeen: true })),
    setSoundOn: (on) => setState((prev) => ({ ...prev, soundOn: on })),
    tryRate: (songId, rating, passerbyId) => {
      const existing = state.ratings[songId]
      if (existing) {
        showToast('咱不回头')
        return false
      }
      setState((prev) => {
        if (prev.ratings[songId]) return prev
        const next: AppPersist = {
          ...prev,
          ratings: { ...prev.ratings, [songId]: rating },
          hangIds: rating === 'hang' ? uniquePush(prev.hangIds, songId) : prev.hangIds,
          laIds: rating === 'la' ? uniquePush(prev.laIds, songId) : prev.laIds,
          deletedHang: rating === 'hang' ? prev.deletedHang.filter((id) => id !== songId) : prev.deletedHang,
          deletedLa: rating === 'la' ? prev.deletedLa.filter((id) => id !== songId) : prev.deletedLa,
          pending: prev.pending?.songId === songId ? null : prev.pending,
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
        return next
      })
      showToast(rating === 'hang' ? '已记下：夯。对方也得到一次分享机会。' : '已记下：拉。对方也得到一次分享机会。')
      return true
    },
    unlockPasserby: (passerbyId) => {
      const person = passersby.find((item) => item.id === passerbyId)
      if (!person || !songsById[person.songId]) return 'missing'
      if (state.pending && state.pending.songId !== person.songId) return 'pending'
      if (state.pending?.songId === person.songId) return 'ok'
      if (state.ratings[person.songId]) return 'ok'
      if (state.tickets <= 0) return 'no-ticket'
      setState((prev) => ({
        ...prev,
        tickets: prev.tickets - 1,
        pending: { passerbyId, songId: person.songId, listened: false },
      }))
      return 'ok'
    },
    markListened: () => {
      setState((prev) => (prev.pending ? { ...prev, pending: { ...prev.pending, listened: true } } : prev))
    },
    shareSong: (song) => {
      const alreadyListed = state.sharedIds.includes(song.id) && !state.deletedShared.includes(song.id)
      if (alreadyListed) {
        showToast('这首已经在「我分享的」里')
        return
      }
      const alreadyEarned = state.earnedShareIds.includes(song.id)
      setState((prev) => {
        const extraSongs = prev.extraSongs.some((item) => item.id === song.id) || SONGS.some((item) => item.id === song.id)
          ? prev.extraSongs
          : [...prev.extraSongs, song]
        const earned = prev.earnedShareIds.includes(song.id)
        return {
          ...prev,
          extraSongs,
          deletedShared: prev.deletedShared.filter((id) => id !== song.id),
          sharedIds: uniquePush(prev.sharedIds, song.id),
          earnedShareIds: uniquePush(prev.earnedShareIds, song.id),
          tickets: earned ? prev.tickets : prev.tickets + 1,
        }
      })
      showToast(alreadyEarned ? '已重新放回「我分享的」' : '已分享，点评券 +1')
    },
    forwardSong: (song) => {
      const alreadyListed = state.sharedIds.includes(song.id) && !state.deletedShared.includes(song.id)
      setState((prev) => ({
        ...prev,
        deletedShared: prev.deletedShared.filter((id) => id !== song.id),
        sharedIds: uniquePush(prev.sharedIds, song.id),
      }))
      showToast(alreadyListed ? '这首已经在「我分享的」里' : '已转发到「我分享的」')
    },
    deleteSong: (category, songId) => {
      setState((prev) => {
        if (category === 'shared') {
          return {
            ...prev,
            deletedShared: uniquePush(prev.deletedShared, songId),
            sharedIds: prev.sharedIds.filter((id) => id !== songId),
          }
        }
        if (category === 'hang') {
          return {
            ...prev,
            deletedHang: uniquePush(prev.deletedHang, songId),
            hangIds: prev.hangIds.filter((id) => id !== songId),
          }
        }
        return {
          ...prev,
          deletedLa: uniquePush(prev.deletedLa, songId),
          laIds: prev.laIds.filter((id) => id !== songId),
        }
      })
      showToast('已从这一格拿下')
    },
  }

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('AppProvider missing')
  return ctx
}
