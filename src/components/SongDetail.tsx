import { useEffect, useRef, useState } from 'react'
import { previewPlayer } from '../lib/player'
import { safeHttpsUrl } from '../lib/safeUrl'
import { playStamp, unlockAudio } from '../lib/sound'
import { formatTime, usePlayer } from '../lib/usePlayer'
import { useApp } from '../state/AppState'
import { useTheme } from '../state/ThemeState'
import type { Passerby, Rating } from '../types'
import { BottleChain } from './BottleChain'
import { RateComposer } from './RateComposer'

interface SongDetailProps {
  person: Passerby
  onBack: () => void
  onSearch: () => void
}

export function SongDetail({ person, onBack, onSearch }: SongDetailProps) {
  const { songOf, state, tryRate, sealRating, bottleNotesOf, markListened, forwardSong, showToast } = useApp()
  const { road, clock } = useTheme()
  const song = songOf(person.songId)
  const player = usePlayer()
  const lastTitleTap = useRef(0)
  const vinylSpinRef = useRef<HTMLDivElement>(null)
  const composerRef = useRef<HTMLDivElement>(null)
  const angleRef = useRef(0)
  const velRef = useRef(0)
  const [shake, setShake] = useState(false)
  const [draft, setDraft] = useState<Rating | null>(null)
  const rating = song ? state.ratings[song.id] : undefined
  const heardEnough = Boolean(song && player.songId === song.id && player.current >= 0.4)
  const listened = Boolean(state.pending?.listened || rating || heardEnough)
  const playing = Boolean(song && player.songId === song.id && player.playing)
  const vinylOut = Boolean(song && player.songId === song.id && (player.playing || player.current > 0))
  const progress = player.duration > 0 ? Math.min(1, player.current / player.duration) : 0
  const artworkUrl = song ? safeHttpsUrl(song.artworkUrl) : null
  const shareReason = song ? state.shareReasons[song.id] : undefined
  const bottleNotes = song ? bottleNotesOf(song.id) : []
  const current = player.songId === song?.id ? player.current : 0
  const duration = player.songId === song?.id ? player.duration : 30
  const chosen = rating ?? draft

  useEffect(() => {
    if (heardEnough) markListened()
  }, [heardEnough, markListened])

  useEffect(() => {
    if (!song) return
    void previewPlayer.play(song.id, song.previewUrl)
  }, [song?.id, song?.previewUrl])

  useEffect(() => () => {
    previewPlayer.pause()
  }, [])

  useEffect(() => {
    setDraft(null)
  }, [song?.id])

  useEffect(() => {
    if (!draft || rating) return
    composerRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [draft, rating])

  useEffect(() => {
    let frame = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const target = playing ? 100 : 0
      if (playing) velRef.current += (target - velRef.current) * Math.min(1, dt * 3.4)
      else velRef.current *= Math.pow(0.12, dt)
      angleRef.current = (angleRef.current + velRef.current * dt) % 360
      if (vinylSpinRef.current) vinylSpinRef.current.style.transform = `rotate(${angleRef.current}deg)`
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [playing])

  if (!song) {
    return (
      <section className="detail">
        <button className="text-btn" onClick={onBack}>返回</button>
        <p>这首歌暂时找不到了。</p>
      </section>
    )
  }

  const unlockIfBlocked = () => {
    void unlockAudio().then(() => {
      if (player.blocked) void previewPlayer.resumeBlocked()
    })
  }

  const onTitlePointer = () => {
    const now = performance.now()
    if (now - lastTitleTap.current < 340) {
      lastTitleTap.current = 0
      void previewPlayer.toggle(song.id, song.previewUrl)
      return
    }
    lastTitleTap.current = now
  }

  const rate = (next: Rating) => {
    if (rating) {
      tryRate(song.id, next, person.id)
      setShake(true)
      window.setTimeout(() => setShake(false), 360)
      return
    }
    if (!listened) {
      showToast('先听完这一小段，再点评。')
      return
    }
    void unlockAudio().then(() => playStamp(state.soundOn))
    setDraft(next)
  }

  const seal = (reason: { text: string; sketch: string | null }) => {
    if (!draft) return false
    const ok = sealRating(song.id, draft, {
      text: reason.text,
      sketch: reason.sketch,
      street: road.street,
      localTime: clock.hhmm,
    }, person.id)
    if (ok) setDraft(null)
    return ok
  }

  return (
    <section className="detail" onPointerDown={unlockIfBlocked}>
      <header className="detail-top">
        <button className="text-btn" onClick={onBack}>返回</button>
        <span className="eyebrow">人物歌曲</span>
      </header>

      <div className="person-row">
        <div className="avatar-chip" aria-hidden="true">{person.name.slice(0, 1)}</div>
        <div>
          <h2>{person.name}</h2>
          <p className="note">{person.note}</p>
        </div>
        <div className="count-stack">
          <span>夯 {person.hang}</span>
          <span>拉 {person.la}</span>
        </div>
      </div>

      <div className={`vinyl-stage ${playing ? 'is-playing' : ''} ${vinylOut ? 'is-out' : ''}`}>
        <div className="vinyl">
          <div className="vinyl-spin" ref={vinylSpinRef}>
            {artworkUrl ? <img src={artworkUrl} alt={`${song.title} 封面`} /> : null}
          </div>
        </div>
        <div className="sleeve">
          {artworkUrl ? <img src={artworkUrl} alt="" /> : null}
        </div>
      </div>

      <button className="song-title" onPointerUp={onTitlePointer}>
        <strong>{song.title}</strong>
        <span>{song.artist}</span>
      </button>
      {player.blocked ? <p className="hint">轻触页面即可开始播放</p> : <p className="hint">进入即播放，听完这一小段再点评。</p>}

      <div className="player-panel">
        <div className="play-status">
          <i className={playing ? 'on' : ''} />
          <span>{playing ? 'NOW PLAYING' : 'STANDBY'}</span>
        </div>
        <div className={`wave ${playing ? 'on' : ''}`} aria-hidden="true">
          {Array.from({ length: 28 }, (_, i) => (
            <i key={i} style={{ animationDelay: `${i * 0.045}s` }} />
          ))}
        </div>
        <div className="progress">
          <span style={{ width: `${progress * 100}%` }} />
        </div>
        <div className="time-row">
          <span>{formatTime(current)} / {formatTime(duration)}</span>
          <span>{playing ? '正在播放' : '未播放'}</span>
        </div>
        {player.usingFallback && player.songId === song.id ? <p className="hint">外链试听未就绪，已改用店内节拍。</p> : null}
      </div>

      <BottleChain notes={bottleNotes} compact />

      <div className={`rate-row ${shake ? 'shake' : ''}`}>
        <button className={`rate hang ${chosen === 'hang' ? 'locked' : ''}`} onClick={() => rate('hang')}>
          夯
        </button>
        <button className={`rate la ${chosen === 'la' ? 'locked' : ''}`} onClick={() => rate('la')}>
          拉
        </button>
      </div>
      {rating ? (
        <p className="locked-note">已锁定为「{rating === 'hang' ? '夯' : '拉'}」</p>
      ) : draft ? (
        <p className="locked-note">已选「{draft === 'hang' ? '夯' : '拉'}」，写下原因后封存。</p>
      ) : (
        <p className="locked-note">听完后必须选夯或拉，才能再拆下一张。</p>
      )}

      {draft && !rating ? (
        <div ref={composerRef}>
          <RateComposer verdict={draft} onSeal={seal} />
        </div>
      ) : null}

      {shareReason ? (
        <aside className="reason-card detail-reason">
          <p className="eyebrow">我的推荐理由</p>
          {shareReason.text ? <p>{shareReason.text}</p> : null}
          {shareReason.sketch ? <img src={shareReason.sketch} alt="手写推荐理由" /> : null}
        </aside>
      ) : null}

      {rating ? (
        <div className="after-rate">
          <button className="solid-btn" onClick={() => forwardSong(song)}>转发</button>
          <button className="ghost-btn" onClick={onSearch}>我要推荐</button>
        </div>
      ) : null}
    </section>
  )
}
