import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { localSearch, searchItunes } from '../lib/itunes'
import { previewPlayer } from '../lib/player'
import { safeHttpsUrl } from '../lib/safeUrl'
import { playTick, unlockAudio } from '../lib/sound'
import { usePlayer } from '../lib/usePlayer'
import { themePaper, themeWash } from '../lib/wash'
import { useApp } from '../state/AppState'
import { useTheme } from '../state/ThemeState'
import type { Song } from '../types'
import { SketchPad } from './SketchPad'

interface SongSearchProps {
  onClose: () => void
}

const DWELL_MS = 220

export function SongSearch({ onClose }: SongSearchProps) {
  const { state, shareSong, showToast } = useApp()
  const { theme } = useTheme()
  const player = usePlayer()
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<Song[]>(() => localSearch('', state.extraSongs))
  const [loading, setLoading] = useState(false)
  const [listening, setListening] = useState(false)
  const [voiceNote, setVoiceNote] = useState('')
  const [active, setActive] = useState(0)
  const [composing, setComposing] = useState(false)
  const [reasonText, setReasonText] = useState('')
  const [reasonSketch, setReasonSketch] = useState<string | null>(null)
  const [reasonListening, setReasonListening] = useState(false)
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null)
  const reasonRecognitionRef = useRef<SpeechRecognitionLike | null>(null)
  const scrollerRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const coverRef = useRef<HTMLDivElement>(null)
  const rowRefs = useRef<(HTMLButtonElement | null)[]>([])
  const dragRef = useRef<{ dx: number; dy: number; x: number; y: number } | null>(null)
  const skipTick = useRef(true)
  const [coverPos, setCoverPos] = useState({ x: 0, y: 0 })
  const [tilt, setTilt] = useState(0)
  const [dragging, setDragging] = useState(false)

  const current = results[Math.min(active, Math.max(0, results.length - 1))]
  const bg = current ? themeWash(current.bgColor, theme) : themePaper(theme)
  const artworkUrl = current ? safeHttpsUrl(current.artworkUrl) : null
  const playingCurrent = Boolean(current && player.songId === current.id && player.playing)
  const progress = playingCurrent && player.duration > 0 ? Math.min(1, player.current / player.duration) : 0
  const alreadyRecommended = Boolean(
    current && state.sharedIds.includes(current.id) && !state.deletedShared.includes(current.id),
  )

  useEffect(() => {
    const term = query.trim()
    if (!term) {
      setResults(localSearch('', state.extraSongs))
      setLoading(false)
      return
    }
    const local = localSearch(term, state.extraSongs)
    setResults(local)
    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      setLoading(true)
      searchItunes(term, controller.signal)
        .then((remote) => {
          if (controller.signal.aborted) return
          const merged = [...remote]
          for (const song of local) {
            if (!merged.some((item) => item.id === song.id)) merged.push(song)
          }
          setResults(merged)
        })
        .catch(() => {
          if (controller.signal.aborted) return
          setResults(local)
          setVoiceNote('线上搜索暂时不可用，先看店里的结果。')
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false)
        })
    }, 280)
    return () => {
      controller.abort()
      window.clearTimeout(timer)
    }
  }, [query, state.extraSongs])

  useEffect(() => {
    setActive(0)
    setCoverPos({ x: 0, y: 0 })
    setTilt(0)
    scrollerRef.current?.scrollTo({ top: 0 })
  }, [results])

  useEffect(() => {
    const frame = document.querySelector('.app-frame')
    if (!(frame instanceof HTMLElement)) return
    frame.style.backgroundColor = bg
    return () => {
      frame.style.backgroundColor = ''
    }
  }, [bg])

  useEffect(() => () => {
    recognitionRef.current?.abort()
    reasonRecognitionRef.current?.abort()
    previewPlayer.pause()
  }, [])

  useEffect(() => {
    if (composing || !current) {
      if (!composing) previewPlayer.stop()
      return
    }
    const timer = window.setTimeout(() => {
      void previewPlayer.play(current.id, current.previewUrl)
    }, DWELL_MS)
    return () => window.clearTimeout(timer)
  }, [composing, current?.id, current?.previewUrl])

  useEffect(() => {
    const el = scrollerRef.current
    if (!el || composing) return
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
  }, [results, composing])

  useEffect(() => {
    if (skipTick.current) {
      skipTick.current = false
      return
    }
    playTick(state.soundOn)
  }, [active, state.soundOn])

  const startVoice = (mode: 'search' | 'reason') => {
    const Ctor = window.SpeechRecognition ?? window.webkitSpeechRecognition
    if (!Ctor) {
      setVoiceNote(mode === 'search' ? '这台设备暂不支持语音搜索，请改用文字输入。' : '这台设备暂不支持语音输入，请改用文字或手写。')
      return
    }
    const recognition = new Ctor()
    recognition.lang = 'zh-CN'
    recognition.interimResults = true
    recognition.continuous = false
    recognition.onresult = (event) => {
      const last = event.results[event.results.length - 1]
      const text = last?.[0]?.transcript ?? ''
      if (!text) return
      if (mode === 'search') setQuery(text)
      else setReasonText((prev) => `${prev}${prev && !prev.endsWith(' ') ? ' ' : ''}${text}`.slice(0, 280))
    }
    recognition.onerror = () => {
      if (mode === 'search') setListening(false)
      else setReasonListening(false)
      setVoiceNote('没听清，可以再试一次，或改用文字输入。')
    }
    recognition.onend = () => {
      if (mode === 'search') setListening(false)
      else setReasonListening(false)
    }
    if (mode === 'search') recognitionRef.current = recognition
    else reasonRecognitionRef.current = recognition
    setVoiceNote('')
    if (mode === 'search') setListening(true)
    else setReasonListening(true)
    try {
      recognition.start()
    } catch {
      if (mode === 'search') setListening(false)
      else setReasonListening(false)
      setVoiceNote('这台设备暂时没法开始语音输入，请改用文字。')
    }
  }

  const clampCover = (nextX: number, nextY: number) => {
    const stage = stageRef.current
    const cover = coverRef.current
    if (!stage || !cover) return { x: nextX, y: nextY }
    const coverW = cover.offsetWidth
    const coverH = cover.offsetHeight
    const defaultLeft = stage.clientWidth - 16 - coverW
    const defaultTop = stage.clientHeight - 18 - coverH
    return {
      x: Math.min(stage.clientWidth - 8 - coverW - defaultLeft, Math.max(8 - defaultLeft, nextX)),
      y: Math.min(stage.clientHeight - 8 - coverH - defaultTop, Math.max(8 - defaultTop, nextY)),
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
    setCoverPos(clampCover(dragRef.current.x + deltaX, dragRef.current.y + (event.clientY - dragRef.current.dy)))
    setTilt(Math.max(-9, Math.min(9, deltaX * 0.08)))
  }
  const onCoverPointerUp = () => {
    dragRef.current = null
    setDragging(false)
    setTilt(0)
  }

  const openComposer = () => {
    if (!current) return
    if (alreadyRecommended) {
      showToast('这首已经在「我推荐的」里')
      return
    }
    setReasonText('')
    setReasonSketch(null)
    setComposing(true)
  }

  const submitReason = () => {
    if (!current) return
    const ok = shareSong(current, { text: reasonText, sketch: reasonSketch })
    if (ok) {
      setComposing(false)
      onClose()
    }
  }

  const unlockIfBlocked = () => {
    void unlockAudio().then(() => {
      if (player.blocked) void previewPlayer.resumeBlocked()
    })
  }

  if (composing && current) {
    return (
      <section className="search-sheet recommend-composer" onPointerDown={unlockIfBlocked}>
        <header className="detail-top">
          <button className="text-btn" onClick={() => setComposing(false)}>返回选歌</button>
          <span className="eyebrow">推荐理由</span>
        </header>
        <div className="composer-song">
          {artworkUrl ? <img src={artworkUrl} alt="" /> : <span className="cover-fallback" />}
          <div>
            <strong>{current.title}</strong>
            <span>{current.artist}</span>
          </div>
        </div>
        <label className="composer-field">
          <span>文案</span>
          <textarea
            value={reasonText}
            onChange={(event) => setReasonText(event.target.value.slice(0, 280))}
            placeholder="写一句为什么推荐这首歌…"
            rows={3}
          />
        </label>
        <div className="composer-voice">
          <button
            type="button"
            className={`voice-btn ${reasonListening ? 'on' : ''}`}
            onClick={reasonListening ? () => reasonRecognitionRef.current?.stop() : () => startVoice('reason')}
          >
            {reasonListening ? '聆听中' : '语音写入理由'}
          </button>
          {reasonListening ? (
            <div className="recording">
              <span className="listen-bars" aria-hidden="true">
                {Array.from({ length: 9 }, (_, i) => <i key={i} style={{ animationDelay: `${i * 0.08}s` }} />)}
              </span>
              正在听你说推荐理由
            </div>
          ) : null}
        </div>
        {voiceNote ? <p className="hint">{voiceNote}</p> : null}
        <SketchPad onChange={setReasonSketch} />
        <button className="solid-btn composer-submit" onClick={submitReason}>送出推荐</button>
      </section>
    )
  }

  return (
    <section className="search-sheet recommend-sheet" style={{ backgroundColor: bg }} onPointerDown={unlockIfBlocked}>
      <header className="detail-top">
        <button className="text-btn" onClick={onClose}>返回</button>
        <span className="eyebrow">我要推荐</span>
      </header>
      <p className="search-lead">停在一首歌上就会自动试听。写下理由后送出，就能换一张听歌券。</p>
      <div className="search-bar">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="歌名、歌手或专辑"
          enterKeyHint="search"
        />
        <button className={`voice-btn ${listening ? 'on' : ''}`} onClick={listening ? () => recognitionRef.current?.stop() : () => startVoice('search')}>
          {listening ? '聆听中' : '语音'}
        </button>
      </div>
      {listening ? (
        <div className="recording">
          <span className="listen-bars" aria-hidden="true">
            {Array.from({ length: 9 }, (_, i) => <i key={i} style={{ animationDelay: `${i * 0.08}s` }} />)}
          </span>
          正在听你说歌名
        </div>
      ) : null}
      {voiceNote ? <p className="hint">{voiceNote}</p> : null}
      {loading ? <p className="hint">正在翻唱片目录…</p> : null}
      {player.blocked ? <p className="hint dwell-unlock">轻触页面即可开始播放</p> : null}

      {results.length === 0 ? (
        <div className="empty-shelf">
          <p>没有找到可以推荐的歌。</p>
        </div>
      ) : (
        <div className="playlist-stage recommend-stage" ref={stageRef}>
          <div className="playlist" ref={scrollerRef}>
            {results.map((song, index) => (
              <article key={song.id} className={`playlist-row ${index === active ? 'on' : ''} ${player.songId === song.id && player.playing ? 'is-playing' : ''}`}>
                <button
                  className="playlist-main"
                  ref={(node) => {
                    rowRefs.current[index] = node
                  }}
                  onClick={() => {
                    setActive(index)
                    rowRefs.current[index]?.scrollIntoView({ block: 'center', behavior: 'smooth' })
                  }}
                >
                  <strong>
                    {index === active ? <i className={`dwell-dot ${playingCurrent ? 'on' : ''}`} aria-hidden="true" /> : null}
                    {song.title}
                  </strong>
                  <span>{song.artist}</span>
                </button>
                {index === active ? (
                  <div className={`dwell-live ${playingCurrent ? 'on' : ''}`} aria-hidden="true">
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
              </article>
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
      {current ? (
        <button className="solid-btn recommend-cta" onClick={openComposer}>
          {alreadyRecommended ? '已在推荐里' : '我要推荐'}
        </button>
      ) : null}
    </section>
  )
}
