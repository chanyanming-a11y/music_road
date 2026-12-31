import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { roadOf } from '../data/roads'
import { previewPlayer } from '../lib/player'
import { safeHttpsUrl } from '../lib/safeUrl'
import { playTick, unlockAudio } from '../lib/sound'
import { usePlayer } from '../lib/usePlayer'
import { themePaper, themeWash } from '../lib/wash'
import { useApp } from '../state/AppState'
import { useTheme } from '../state/ThemeState'
import type { CategoryId, Song } from '../types'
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
  const [sheetOpen, setSheetOpen] = useState(false)
  const scrollerRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const coverRef = useRef<HTMLDivElement>(null)
  const rowRefs = useRef<(HTMLButtonElement | null)[]>([])
  const dragRef = useRef<{ dx: number; dy: number; x: number; y: number; moved: number } | null>(null)
  const [coverPos, setCoverPos] = useState({ x: 0, y: 0 })
  const [tilt, setTilt] = useState(0)
  const [dragging, setDragging] = useState(false)
  const player = usePlayer()
  const skipTick = useRef(true)
  const current = songs[Math.min(active, Math.max(0, songs.length - 1))]
  const bg = current ? themeWash(current.bgColor, theme) : themePaper(theme)
  const artworkUrl = current ? safeHttpsUrl(current.artworkUrl) : null
  const playingCurrent = Boolean(current && player.songId === current.id && player.playing)
  const progress = playingCurrent && player.duration > 0 ? Math.min(1, player.current / player.duration) : 0
  const shareReason = current ? state.shareReasons[current.id] : undefined
  const ratingReason = current ? state.ratingReasons[current.id] : undefined
  const bottleNotes = current ? bottleNotesOf(current.id) : []
  const sharedRoad = current ? roadOf(state.shareRoads[current.id]) : null

  useEffect(() => {
    setActive(0)
    setSheetOpen(false)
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

  const openSheet = () => {
    if (!current) return
    setSheetOpen(true)
  }

  const onCoverPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    dragRef.current = { dx: event.clientX, dy: event.clientY, x: coverPos.x, y: coverPos.y, moved: 0 }
    setDragging(true)
  }
  const onCoverPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return
    const deltaX = event.clientX - dragRef.current.dx
    const deltaY = event.clientY - dragRef.current.dy
    dragRef.current.moved = Math.max(dragRef.current.moved, Math.hypot(deltaX, deltaY))
    setCoverPos(clampCover(dragRef.current.x + deltaX, dragRef.current.y + deltaY))
    setTilt(Math.max(-9, Math.min(9, deltaX * 0.08)))
  }
  const onCoverPointerUp = () => {
    const tapped = Boolean(dragRef.current && dragRef.current.moved < 8)
    dragRef.current = null
    setDragging(false)
    setTilt(0)
    if (tapped) openSheet()
  }

  const unlockIfBlocked = () => {
    void unlockAudio().then(() => {
      if (player.blocked) void previewPlayer.resumeBlocked()
    })
  }

  return (
    <section className="collection" style={{ backgroundColor: bg }} onPointerDown={unlockIfBlocked}>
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
          className={`tick-icon ${state.soundOn ? 'on' : ''}`}
          aria-label={state.soundOn ? '滴答声开' : '滴答声关'}
          title={state.soundOn ? '滴答声开' : '滴答声关'}
          onClick={() => {
            void unlockAudio()
            setSoundOn(!state.soundOn)
          }}
        >
          <i />
          <i />
          <i />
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
                playing={player.songId === song.id && player.playing}
                progress={index === active ? progress : 0}
                rowRef={(node) => {
                  rowRefs.current[index] = node
                }}
                onFocus={() => {
                  if (index === active) {
                    openSheet()
                    return
                  }
                  setActive(index)
                  rowRefs.current[index]?.scrollIntoView({ block: 'center', behavior: 'smooth' })
                }}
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
        </div>
      )}

      {sheetOpen && current ? (
        <div className="sheet-scrim" onClick={() => setSheetOpen(false)}>
          <aside
            className="collection-sheet"
            role="dialog"
            aria-label={`${current.title} 详情`}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="sheet-handle" aria-hidden="true" />
            <header className="sheet-head">
              <div>
                <strong>{current.title}</strong>
                <span>{current.artist}{sharedRoad ? ` · ${sharedRoad.city} · ${sharedRoad.street}` : ''}</span>
              </div>
              <button className="text-btn" onClick={() => setSheetOpen(false)}>关闭</button>
            </header>
            {shareReason ? (
              <aside className="reason-card">
                <p className="eyebrow">推荐理由</p>
                {shareReason.text ? <p>{shareReason.text}</p> : null}
                {shareReason.sketch ? <img src={shareReason.sketch} alt="手写推荐理由" /> : null}
              </aside>
            ) : null}
            {ratingReason ? (
              <aside className="reason-card rating-reason">
                <p className="eyebrow">我的评价原因</p>
                {ratingReason.text ? <p>{ratingReason.text}</p> : null}
                {ratingReason.sketch ? <img src={ratingReason.sketch} alt="手写评价原因" /> : null}
                {ratingReason.street ? <p className="reason-meta">{ratingReason.street} · {ratingReason.localTime}</p> : null}
              </aside>
            ) : null}
            <BottleChain notes={bottleNotes} />
            <button
              className="ghost-btn sheet-delete"
              onClick={() => {
                deleteSong(category, current.id)
                setSheetOpen(false)
              }}
            >
              永久删除
            </button>
          </aside>
        </div>
      ) : null}
    </section>
  )
}

function PlaylistRow({
  song,
  active,
  playing,
  progress,
  rowRef,
  onFocus,
}: {
  song: Song
  active: boolean
  playing: boolean
  progress: number
  rowRef: (node: HTMLButtonElement | null) => void
  onFocus: () => void
}) {
  return (
    <article className={`playlist-row ${active ? 'on' : ''} ${playing ? 'is-playing' : ''}`}>
      <button className="playlist-main" ref={rowRef} onClick={onFocus}>
        <strong>{song.title}</strong>
        <span>{song.artist}</span>
      </button>
      {active ? (
        <div className={`dwell-live ${playing ? 'on' : ''}`} aria-hidden="true">
          <span className="dwell-progress">
            <b style={{ width: `${progress * 100}%` }} />
          </span>
        </div>
      ) : null}
    </article>
  )
}
