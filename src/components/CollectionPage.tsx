import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { roadOf } from '../data/roads'
import { previewPlayer } from '../lib/player'
import { safeHttpsUrl } from '../lib/safeUrl'
import { playTick, unlockAudio } from '../lib/sound'
import { usePlayer } from '../lib/usePlayer'
import { themePaper, themeWash } from '../lib/wash'
import { useApp } from '../state/AppState'
import { useTheme } from '../state/ThemeState'
import type { BottleNote, CategoryId, RatingReason, Song } from '../types'
import { BottleChain } from './BottleChain'

const CATEGORIES: { id: CategoryId; label: string }[] = [
  { id: 'shared', label: '我推荐的' },
  { id: 'hang', label: '我点夯的' },
  { id: 'la', label: '我点拉的' },
]

const DWELL_MS = 220

export function CollectionPage({ onSearch }: { onSearch: () => void }) {
  const { listOf, state, setSoundOn, deleteSong, bottleNotesOf } = useApp()
  const { theme } = useTheme()
  const [category, setCategory] = useState<CategoryId>('shared')
  const songs = listOf(category)
  const [active, setActive] = useState(0)
  const scrollerRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const coverRef = useRef<HTMLDivElement>(null)
  const rowRefs = useRef<(HTMLButtonElement | null)[]>([])
  const dragRef = useRef<{ dx: number; dy: number; x: number; y: number } | null>(null)
  const [coverPos, setCoverPos] = useState({ x: 0, y: 0 })
  const [tilt, setTilt] = useState(0)
  const [dragging, setDragging] = useState(false)
  const player = usePlayer()
  const skipTick = useRef(true)
  const current = songs[Math.min(active, Math.max(0, songs.length - 1))]
  const bg = current ? themeWash(current.bgColor, theme) : themePaper(theme)
  const artworkUrl = current ? safeHttpsUrl(current.artworkUrl) : null
  const sharedRoad = current ? roadOf(state.shareRoads[current.id]) : null
  const playingCurrent = Boolean(current && player.songId === current.id && player.playing)
  const progress = playingCurrent && player.duration > 0 ? Math.min(1, player.current / player.duration) : 0

  useEffect(() => {
    setActive(0)
    setCoverPos({ x: 0, y: 0 })
    setTilt(0)
    scrollerRef.current?.scrollTo({ top: 0 })
  }, [category, songs.length])

  useEffect(() => {
    const frame = document.querySelector('.app-frame')
    if (!(frame instanceof HTMLElement)) return
    frame.style.backgroundColor = bg
    return () => {
      frame.style.backgroundColor = ''
    }
  }, [bg])

  useEffect(() => () => {
    previewPlayer.stop()
  }, [])

  useEffect(() => {
    if (!current) {
      previewPlayer.stop()
      return
    }
    const timer = window.setTimeout(() => {
      void previewPlayer.play(current.id, current.previewUrl)
    }, DWELL_MS)
    return () => window.clearTimeout(timer)
  }, [current?.id, current?.previewUrl])

  useEffect(() => {
    const el = scrollerRef.current
    if (!el) return
    const onScroll = () => {
      const mid = el.scrollTop + el.clientHeight * 0.38
      let best = 0
      let bestDist = Infinity
      rowRefs.current.forEach((row, index) => {
        if (!row) return
        const center = row.offsetTop + row.offsetHeight / 2
        const dist = Math.abs(center - mid)
        if (dist < bestDist) {
          bestDist = dist
          best = index
        }
      })
      setActive((prev) => (prev === best ? prev : best))
    }
    el.addEventListener('scroll', onScroll, { passive: true })
    return () => el.removeEventListener('scroll', onScroll)
  }, [songs])

  useEffect(() => {
    if (skipTick.current) {
      skipTick.current = false
      return
    }
    playTick(state.soundOn)
  }, [active, state.soundOn])

  const counts = useMemo(
    () => ({
      shared: listOf('shared').length,
      hang: listOf('hang').length,
      la: listOf('la').length,
    }),
    [listOf],
  )

  const clampCover = (nextX: number, nextY: number) => {
    const stage = stageRef.current
    const cover = coverRef.current
    if (!stage || !cover) return { x: nextX, y: nextY }
    const coverW = cover.offsetWidth
    const coverH = cover.offsetHeight
    const defaultLeft = stage.clientWidth - 16 - coverW
    const defaultTop = stage.clientHeight - 18 - coverH
    const minX = 8 - defaultLeft
    const maxX = stage.clientWidth - 8 - coverW - defaultLeft
    const minY = 8 - defaultTop
    const maxY = stage.clientHeight - 8 - coverH - defaultTop
    return {
      x: Math.min(maxX, Math.max(minX, nextX)),
      y: Math.min(maxY, Math.max(minY, nextY)),
    }
  }

  const onCoverPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    dragRef.current = { dx: event.clientX, dy: event.clientY, x: coverPos.x, y: coverPos.y }
    setDragging(true)
  }
  const onCoverPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return
    const deltaX = event.clientX - dragRef.current.dx
    const nextX = dragRef.current.x + deltaX
    const nextY = dragRef.current.y + (event.clientY - dragRef.current.dy)
    setCoverPos(clampCover(nextX, nextY))
    setTilt(Math.max(-9, Math.min(9, deltaX * 0.08)))
  }
  const onCoverPointerUp = () => {
    dragRef.current = null
    setDragging(false)
    setTilt(0)
  }

  const unlockIfBlocked = () => {
    void unlockAudio().then(() => {
      if (player.blocked) void previewPlayer.resumeBlocked()
    })
  }

  return (
    <section className="collection" style={{ backgroundColor: bg }} onPointerDown={unlockIfBlocked}>
      <p className="collection-brand">MUSIC ROAD / ARCHIVE</p>
      <div className="category-row">
        {CATEGORIES.map((item) => (
          <button
            key={item.id}
            className={`category-box ${category === item.id ? 'on' : ''}`}
            onClick={() => setCategory(item.id)}
          >
            <span>{item.label}</span>
            <strong>{String(counts[item.id]).padStart(2, '0')}</strong>
          </button>
        ))}
      </div>

      <div className="collection-tools">
        <button
          className="text-btn"
          onClick={() => {
            void unlockAudio()
            setSoundOn(!state.soundOn)
          }}
        >
          {state.soundOn ? '滴答声开' : '滴答声关'}
        </button>
        <button className="text-btn" onClick={onSearch}>我要推荐</button>
      </div>

      {player.blocked ? <p className="hint dwell-unlock">轻触页面即可开始播放</p> : null}

      {songs.length === 0 ? (
        <div className="empty-shelf">
          <p>这一格暂时空着。</p>
          <button className="solid-btn" onClick={onSearch}>去推荐一首歌</button>
        </div>
      ) : (
        <div className="playlist-stage" ref={stageRef}>
          <div className="playlist" ref={scrollerRef}>
            {songs.map((song, index) => (
              <PlaylistRow
                key={song.id}
                song={song}
                active={index === active}
                rating={category === 'shared' ? state.ratings[song.id] : undefined}
                playing={player.songId === song.id && player.playing}
                progress={index === active ? progress : 0}
                roadLabel={roadOf(state.shareRoads[song.id]) ? `${roadOf(state.shareRoads[song.id])?.city} · ${roadOf(state.shareRoads[song.id])?.street}` : null}
                reason={category === 'shared' ? state.shareReasons[song.id] : undefined}
                ratingReason={category === 'hang' || category === 'la' ? state.ratingReasons[song.id] : undefined}
                bottleNotes={bottleNotesOf(song.id)}
                rowRef={(node) => {
                  rowRefs.current[index] = node
                }}
                onFocus={() => {
                  setActive(index)
                  rowRefs.current[index]?.scrollIntoView({ block: 'center', behavior: 'smooth' })
                }}
                onDelete={() => deleteSong(category, song.id)}
              />
            ))}
          </div>
          {current ? (
            <div
              ref={coverRef}
              className={`preview-cover ${dragging ? 'dragging' : ''}`}
              style={{ transform: `translate(${coverPos.x}px, ${coverPos.y}px) rotate(${tilt}deg)` }}
              onPointerDown={onCoverPointerDown}
              onPointerMove={onCoverPointerMove}
              onPointerUp={onCoverPointerUp}
              onPointerCancel={onCoverPointerUp}
            >
              {artworkUrl ? <img src={artworkUrl} alt={`${current.title} 封面`} draggable={false} /> : null}
            </div>
          ) : null}
          {sharedRoad ? <p className="share-road-tag">{sharedRoad.city} · {sharedRoad.street}</p> : null}
        </div>
      )}
    </section>
  )
}

function PlaylistRow({
  song,
  active,
  rating,
  playing,
  progress,
  roadLabel,
  reason,
  ratingReason,
  bottleNotes,
  rowRef,
  onFocus,
  onDelete,
}: {
  song: Song
  active: boolean
  rating?: 'hang' | 'la'
  playing: boolean
  progress: number
  roadLabel: string | null
  reason?: { text: string; sketch: string | null }
  ratingReason?: RatingReason
  bottleNotes?: BottleNote[]
  rowRef: (node: HTMLButtonElement | null) => void
  onFocus: () => void
  onDelete: () => void
}) {
  return (
    <article className={`playlist-row ${active ? 'on' : ''} ${playing ? 'is-playing' : ''}`}>
      <button className="playlist-main" ref={rowRef} onClick={onFocus}>
        <strong>
          {active ? <i className={`dwell-dot ${playing ? 'on' : ''}`} aria-hidden="true" /> : null}
          {song.title}
        </strong>
        <span>{song.artist}{roadLabel ? ` · ${roadLabel}` : ''}</span>
      </button>
      {active ? (
        <div className={`dwell-live ${playing ? 'on' : ''}`} aria-hidden="true">
          <span className="dwell-eq">
            <i />
            <i />
            <i />
          </span>
          <span className="dwell-progress">
            <b style={{ width: `${progress * 100}%` }} />
          </span>
        </div>
      ) : null}
      {active && reason ? (
        <aside className="reason-card reason-inline">
          <p className="eyebrow">推荐理由</p>
          {reason.text ? <p>{reason.text}</p> : null}
          {reason.sketch ? <img src={reason.sketch} alt="手写推荐理由" /> : null}
        </aside>
      ) : null}
      {active && ratingReason ? (
        <aside className="reason-card reason-inline rating-reason">
          <p className="eyebrow">我的评价原因</p>
          {ratingReason.text ? <p>{ratingReason.text}</p> : null}
          {ratingReason.sketch ? <img src={ratingReason.sketch} alt="手写评价原因" /> : null}
          {ratingReason.street ? <p className="reason-meta">{ratingReason.street} · {ratingReason.localTime}</p> : null}
        </aside>
      ) : null}
      {active && bottleNotes && bottleNotes.length > 0 ? (
        <BottleChain notes={bottleNotes} compact />
      ) : null}
      <div className="playlist-actions">
        {rating ? (
          <span className="badge">{rating === 'hang' ? '夯' : '拉'}</span>
        ) : null}
        <button className="mini-btn" onClick={onDelete}>删除</button>
      </div>
    </article>
  )
}
