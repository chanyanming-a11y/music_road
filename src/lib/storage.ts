import { PASSERSBY, SEED_HANG_IDS, SEED_LA_IDS, SEED_RATINGS, SEED_SHARED_IDS } from '../data/catalog'
import type { AppPersist } from '../types'

const KEY = 'record-code-state-v1'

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
  }
}

export function loadState(): AppPersist {
  const fallback = createInitialState()
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return fallback
    const parsed = JSON.parse(raw) as Partial<AppPersist> & { deletedIds?: string[] }
    return {
      ...fallback,
      ...parsed,
      ratings: { ...fallback.ratings, ...parsed.ratings },
      counts: { ...fallback.counts, ...parsed.counts },
      deletedShared: parsed.deletedShared ?? parsed.deletedIds ?? [],
      deletedHang: parsed.deletedHang ?? parsed.deletedIds ?? [],
      deletedLa: parsed.deletedLa ?? parsed.deletedIds ?? [],
      sharedIds: parsed.sharedIds ?? fallback.sharedIds,
      hangIds: parsed.hangIds ?? fallback.hangIds,
      laIds: parsed.laIds ?? fallback.laIds,
      extraSongs: parsed.extraSongs ?? [],
      earnedShareIds: parsed.earnedShareIds ?? [...new Set([...fallback.earnedShareIds, ...(parsed.sharedIds ?? [])])],
      tickets: typeof parsed.tickets === 'number' ? parsed.tickets : fallback.tickets,
      pending: parsed.pending ?? null,
      onboardingSeen: Boolean(parsed.onboardingSeen),
      soundOn: parsed.soundOn ?? true,
    }
  } catch {
    return fallback
  }
}

export function saveState(state: AppPersist) {
  localStorage.setItem(KEY, JSON.stringify(state))
}
