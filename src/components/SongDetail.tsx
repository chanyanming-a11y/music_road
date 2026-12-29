import { useEffect, useRef } from 'react'
import { previewPlayer } from '../lib/player'
import { safeHttpsUrl } from '../lib/safeUrl'
import { formatTime, usePlayer } from '../lib/usePlayer'
import { useApp } from '../state/AppState'
import type { Passerby } from '../types'

interface SongDetailProps {
  person: Passerby
  onBack: () => void
  onSearch: () => void
}

export function SongDetail({ person, onBack, onSearch }: SongDetailProps) {
  const { songOf, state, tryRate, markListened, forwardSong, showToast } = useApp()
  const song = songOf(person.songId)
  const player = usePlayer()
  const lastTitleTap = useRef(0)
  const rating = song ? state.ratings[song.id] : undefined
  const heardEnough = Boolean(song && player.songId === song.id && player.current >= 0.4)
  const listened = Boolean(state.pending?.listened || rating || heardEnough)
  const playing = Boolean(song && player.songId === song.id && player.playing)
  const progress = player.duration > 0 ? Math.min(1, player.current / player.duration) : 0
  const artworkUrl = song ? safeHttpsUrl(song.artworkUrl) : null

  useEffect(() => {
    if (heardEnough) markListened()
  }, [heardEnough, markListened])

  useEffect(() => () => {
    previewPlayer.pause()
  }, [])

  if (!song) {
    return (
      <section className="detail">
        <button className="text-btn" onClick={onBack}>返回</button>
        <p>这首歌暂时找不到了。</p>
      </section>
    )
  }

  const togglePlay = () => {
    void previewPlayer.toggle(song.id, song.previewUrl)
  }

  const onTitlePointer = () => {
    const now = performance.now()
    if (now - lastTitleTap.current < 340) {
      lastTitleTap.current = 0
      togglePlay()
      return
    }
    lastTitleTap.current = now
  }

  const rate = (next: 'hang' | 'la') => {
    if (rating) {
      tryRate(song.id, next, person.id)
      return
    }
    if (!listened) {
      showToast('先听完这一小段，再点评。')
      return
    }
    tryRate(song.id, next, person.id)
  }

  return (
    <section className="detail">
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

      <div className={`vinyl-stage ${playing ? 'is-playing' : ''}`}>
        <div className="vinyl">
          {artworkUrl ? <img src={artworkUrl} alt={`${song.title} 封面`} /> : null}
        </div>
        <div className="sleeve">
          {artworkUrl ? <img src={artworkUrl} alt="" /> : null}
        </div>
      </div>

      <button className="song-title" onPointerUp={onTitlePointer}>
        <strong>{song.title}</strong>
        <span>{song.artist}</span>
      </button>
      <p className="hint">双击歌名，播放或暂停</p>

      <div className="player-panel">
        <div className={`wave ${playing ? 'on' : ''}`} aria-hidden="true">
          {Array.from({ length: 18 }, (_, i) => (
            <i key={i} style={{ animationDelay: `${i * 0.06}s` }} />
          ))}
        </div>
        <div className="progress">
          <span style={{ width: `${progress * 100}%` }} />
        </div>
        <div className="time-row">
          <span>{formatTime(player.songId === song.id ? player.current : 0)}</span>
          <span>{playing ? '正在播放' : '未播放'}</span>
          <span>{formatTime(player.songId === song.id ? player.duration : 30)}</span>
        </div>
        {player.usingFallback && player.songId === song.id ? <p className="hint">外链试听未就绪，已改用店内节拍。</p> : null}
      </div>

      <div className="rate-row">
        <button className={`rate hang ${rating === 'hang' ? 'locked' : ''}`} onClick={() => rate('hang')}>
          夯
        </button>
        <button className={`rate la ${rating === 'la' ? 'locked' : ''}`} onClick={() => rate('la')}>
          拉
        </button>
      </div>
      {rating ? <p className="locked-note">已锁定为「{rating === 'hang' ? '夯' : '拉'}」</p> : <p className="locked-note">听完后必须选夯或拉，才能再拆下一张。</p>}

      {rating ? (
        <div className="after-rate">
          <button className="solid-btn" onClick={() => forwardSong(song)}>转发</button>
          <button className="ghost-btn" onClick={onSearch}>搜歌分享</button>
        </div>
      ) : null}
    </section>
  )
}
