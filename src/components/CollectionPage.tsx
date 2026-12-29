import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { previewPlayer } from '../lib/player'
import { safeHttpsUrl } from '../lib/safeUrl'
import { playTick, unlockAudio } from '../lib/sound'
import { usePlayer } from '../lib/usePlayer'
import { useApp } from '../state/AppState'
import type { CategoryId, Song } from '../types'

const CATEGORIES: { id: CategoryId; label: string }[] = [
  { id: 'shared', label: '我分享的' },
  { id: 'hang', label: '我点夯的' },
  { id: 'la', label: '我点拉的' },
]

export function CollectionPage({ onSearch }: { onSearch: () => void }) {
  const { listOf, state, setSoundOn, deleteSong, showToast } = useApp()
  const [category, setCategory] = useState<CategoryId>('shared')
  const songs = listOf(category)
  const [active, setActive] = useState(0)
  const scrollerRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const coverRef = useRef<HTMLDivElement>(null)
  const rowRefs = useRef<(HTMLButtonElement | null)[]>([])
  const dragRef = useRef<{ dx: number; dy: number; x: number; y: number } | null>(null)
  const [coverPos, setCoverPos] = useState({ x: 0, y: 0 })
  const player = usePlayer()
  const skipTick = useRef(true)
  const current = songs[Math.min(active, Math.max(0, songs.length - 1))]
  const bg = current?.bgColor ?? '#f3eadb'
  const artworkUrl = current ? safeHttpsUrl(current.artworkUrl) : null

  useEffect(() => {
    setActive(0)
    setCoverPos({ x: 0, y: 0 })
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
    previewPlayer.pause()
  }, [])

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
  }
  const onCoverPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return
    const nextX = dragRef.current.x + (event.clientX - dragRef.current.dx)
    const nextY = dragRef.current.y + (event.clientY - dragRef.current.dy)
    setCoverPos(clampCover(nextX, nextY))
  }
  const onCoverPointerUp = () => {
    dragRef.current = null
  }

  return (
    <section className="collection" style={{ backgroundColor: bg }}>
      <p className="collection-brand">Music Road</p>
      <div className="category-row">
        {CATEGORIES.map((item) => (
          <button
            key={item.id}
            className={`category-box ${category === item.id ? 'on' : ''}`}
            onClick={() => setCategory(item.id)}
          >
            <span>{item.label}</span>
            <strong>{counts[item.id]}</strong>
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
        <button className="text-btn" onClick={onSearch}>搜歌分享</button>
      </div>

      {songs.length === 0 ? (
        <div className="empty-shelf">
          <p>这一格暂时空着。</p>
          <button className="solid-btn" onClick={onSearch}>去搜一首歌</button>
        </div>
      ) : (
        <div className="playlist-stage" ref={stageRef}>
          <div className="playlist" ref={scrollerRef}>
            {songs.map((song, index) => (
              <PlaylistRow
                key={song.id}
                song={song}
                active={index === active}
                rating={state.ratings[song.id]}
                playing={player.songId === song.id && player.playing}
                rowRef={(node) => {
                  rowRefs.current[index] = node
                }}
                onFocus={() => {
                  setActive(index)
                  rowRefs.current[index]?.scrollIntoView({ block: 'center', behavior: 'smooth' })
                }}
                onPlay={() => void previewPlayer.toggle(song.id, song.previewUrl)}
                onDelete={() => deleteSong(category, song.id)}
                onLocked={() => {
                  if (state.ratings[song.id]) showToast('咱不回头')
                }}
              />
            ))}
          </div>
          {current ? (
            <div
              ref={coverRef}
              className="preview-cover"
              style={{ transform: `translate(${coverPos.x}px, ${coverPos.y}px)` }}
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
    </section>
  )
}

function PlaylistRow({
  song,
  active,
  rating,
  playing,
  rowRef,
  onFocus,
  onPlay,
  onDelete,
  onLocked,
}: {
  song: Song
  active: boolean
  rating?: 'hang' | 'la'
  playing: boolean
  rowRef: (node: HTMLButtonElement | null) => void
  onFocus: () => void
  onPlay: () => void
  onDelete: () => void
  onLocked: () => void
}) {
  return (
    <article className={`playlist-row ${active ? 'on' : ''}`}>
      <button className="playlist-main" ref={rowRef} onClick={onFocus}>
        <strong>{song.title}</strong>
        <span>{song.artist}</span>
      </button>
      <div className="playlist-actions">
        {rating ? (
          <button className="badge" onClick={onLocked}>{rating === 'hang' ? '夯' : '拉'}</button>
        ) : null}
        <button className="mini-btn" onClick={onPlay}>{playing ? '暂停' : '播放'}</button>
        <button className="mini-btn" onClick={onDelete}>删除</button>
      </div>
    </article>
  )
}
