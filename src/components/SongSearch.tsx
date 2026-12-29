import { useEffect, useRef, useState } from 'react'
import { localSearch, searchItunes } from '../lib/itunes'
import { previewPlayer } from '../lib/player'
import { safeHttpsUrl } from '../lib/safeUrl'
import { usePlayer } from '../lib/usePlayer'
import { useApp } from '../state/AppState'
import type { Song } from '../types'

interface SongSearchProps {
  onClose: () => void
}

export function SongSearch({ onClose }: SongSearchProps) {
  const { state, shareSong } = useApp()
  const player = usePlayer()
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<Song[]>(() => localSearch('', state.extraSongs))
  const [loading, setLoading] = useState(false)
  const [listening, setListening] = useState(false)
  const [voiceNote, setVoiceNote] = useState('')
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null)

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

  useEffect(() => () => {
    recognitionRef.current?.abort()
    previewPlayer.pause()
  }, [])

  const startVoice = () => {
    const Ctor = window.SpeechRecognition ?? window.webkitSpeechRecognition
    if (!Ctor) {
      setVoiceNote('这台设备暂不支持语音搜索，请改用文字输入。')
      return
    }
    const recognition = new Ctor()
    recognition.lang = 'zh-CN'
    recognition.interimResults = true
    recognition.continuous = false
    recognition.onresult = (event) => {
      const last = event.results[event.results.length - 1]
      const text = last?.[0]?.transcript ?? ''
      if (text) setQuery(text)
    }
    recognition.onerror = () => {
      setListening(false)
      setVoiceNote('没听清，可以再试一次，或改用文字搜索。')
    }
    recognition.onend = () => setListening(false)
    recognitionRef.current = recognition
    setVoiceNote('')
    setListening(true)
    try {
      recognition.start()
    } catch {
      setListening(false)
      setVoiceNote('这台设备暂时没法开始语音搜索，请改用文字输入。')
    }
  }

  return (
    <section className="search-sheet">
      <header className="detail-top">
        <button className="text-btn" onClick={onClose}>返回</button>
        <span className="eyebrow">搜歌分享</span>
      </header>
      <p className="search-lead">找到一首想留下的歌，分享出去，就能换一张点评券。</p>
      <div className="search-bar">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="歌名、歌手或专辑"
          enterKeyHint="search"
        />
        <button className={`voice-btn ${listening ? 'on' : ''}`} onClick={listening ? () => recognitionRef.current?.stop() : startVoice}>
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
      <ul className="search-results">
        {results.map((song) => {
          const playing = player.songId === song.id && player.playing
          const artworkUrl = safeHttpsUrl(song.artworkUrl)
          return (
            <li key={song.id}>
              {artworkUrl ? <img src={artworkUrl} alt="" /> : <span className="cover-fallback" />}
              <div>
                <strong>{song.title}</strong>
                <span>{song.artist}</span>
              </div>
              <button className="mini-btn" onClick={() => void previewPlayer.toggle(song.id, song.previewUrl)}>
                {playing ? '暂停' : '试听'}
              </button>
              <button className="mini-btn solid" onClick={() => shareSong(song)}>分享</button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
