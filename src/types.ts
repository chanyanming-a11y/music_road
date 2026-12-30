export type Rating = 'hang' | 'la'
export type TabId = 'street' | 'me'
export type CategoryId = 'shared' | 'hang' | 'la'

export interface Song {
  id: string
  trackId: number
  title: string
  artist: string
  album: string
  previewUrl: string
  artworkUrl: string
  bgColor: string
}

export interface Passerby {
  id: string
  name: string
  note: string
  greeting: string
  sprite: number
  songId: string
  hang: number
  la: number
  roadId: string
}

export interface PendingListen {
  passerbyId: string
  songId: string
  listened: boolean
}

export interface ShareReason {
  text: string
  sketch: string | null
}

export type BottleNoteType = 'recommend' | 'hang' | 'la'

export interface BottleNote {
  id: string
  type: BottleNoteType
  author: string
  street: string
  localTime: string
  text: string
  sketchDataUrl: string | null
}

export interface RatingReason {
  text: string
  sketch: string | null
  street: string
  localTime: string
}

export interface AppPersist {
  tickets: number
  pending: PendingListen | null
  ratings: Record<string, Rating>
  deletedShared: string[]
  deletedHang: string[]
  deletedLa: string[]
  sharedIds: string[]
  hangIds: string[]
  laIds: string[]
  counts: Record<string, { hang: number; la: number }>
  extraSongs: Song[]
  earnedShareIds: string[]
  onboardingSeen: boolean
  soundOn: boolean
  activeRoadId: string | null
  shareRoads: Record<string, string>
  shareReasons: Record<string, ShareReason>
  bottleNotes: Record<string, BottleNote[]>
  ratingReasons: Record<string, RatingReason>
}
