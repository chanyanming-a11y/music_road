import { useEffect, useRef, useState } from 'react'
import type { Rating } from '../types'
import { SketchPad } from './SketchPad'

interface RateComposerProps {
  verdict: Rating
  onSeal: (reason: { text: string; sketch: string | null }) => boolean
}

export function RateComposer({ verdict, onSeal }: RateComposerProps) {
  const [text, setText] = useState('')
  const [sketch, setSketch] = useState<string | null>(null)
  const [sketchOpen, setSketchOpen] = useState(false)
  const [listening, setListening] = useState(false)
  const [voiceNote, setVoiceNote] = useState('')
  const [hint, setHint] = useState('')
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null)
  const label = verdict === 'hang' ? '夯' : '拉'

  useEffect(() => () => {
    recognitionRef.current?.abort()
  }, [])

  useEffect(() => {
    setHint('')
  }, [verdict])

  const startVoice = () => {
    const Ctor = window.SpeechRecognition ?? window.webkitSpeechRecognition
    if (!Ctor) {
      setVoiceNote('这台设备暂不支持语音输入，请改用文字或手写。')
      return
    }
    const recognition = new Ctor()
    recognition.lang = 'zh-CN'
    recognition.interimResults = true
    recognition.continuous = false
    recognition.onresult = (event) => {
      const last = event.results[event.results.length - 1]
      const spoken = last?.[0]?.transcript ?? ''
      if (!spoken) return
      setText((prev) => `${prev}${prev && !prev.endsWith(' ') ? ' ' : ''}${spoken}`.slice(0, 280))
    }
    recognition.onerror = () => {
      setListening(false)
      setVoiceNote('没听清，可以再试一次，或改用文字输入。')
    }
    recognition.onend = () => setListening(false)
    recognitionRef.current = recognition
    setVoiceNote('')
    setListening(true)
    try {
      recognition.start()
    } catch {
      setListening(false)
      setVoiceNote('这台设备暂时没法开始语音输入，请改用文字。')
    }
  }

  const seal = () => {
    if (!text.trim() && !sketch) {
      setHint('先留一句话，或画几笔，再封存评价。')
      return
    }
    setHint('')
    onSeal({ text, sketch })
  }

  return (
    <section className="rate-composer" aria-label="写下你的评价原因">
      <p className="eyebrow">写下你的评价原因</p>
      <label className="composer-field">
        <span className="sr-only">文案</span>
        <textarea
          value={text}
          onChange={(event) => setText(event.target.value.slice(0, 280))}
          placeholder={verdict === 'hang' ? '为什么给它点「夯」？留下一句评价…' : '为什么给它点「拉」？留下一句评价…'}
          rows={3}
        />
      </label>
      {sketchOpen ? <SketchPad onChange={setSketch} /> : null}
      {listening ? (
        <div className="recording">
          <span className="listen-bars" aria-hidden="true">
            {Array.from({ length: 9 }, (_, i) => <i key={i} style={{ animationDelay: `${i * 0.08}s` }} />)}
          </span>
          正在听你说评价原因
        </div>
      ) : null}
      {voiceNote ? <p className="hint">{voiceNote}</p> : null}
      {hint ? <p className="composer-hint">{hint}</p> : null}
      <div className="composer-bar">
        <button
          type="button"
          className={`icon-btn ${listening ? 'on' : ''}`}
          aria-label={listening ? '停止语音写入' : '语音写入'}
          onClick={listening ? () => recognitionRef.current?.stop() : startVoice}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <rect x="9" y="3.5" width="6" height="10" rx="3" />
            <path d="M6.5 11.5a5.5 5.5 0 0 0 11 0" />
            <path d="M12 17v3.5" />
          </svg>
        </button>
        <button
          type="button"
          className={`icon-btn ${sketchOpen ? 'on' : ''}`}
          aria-label={sketchOpen ? '收起手写笔画' : '手写笔画'}
          onClick={() => setSketchOpen((open) => !open)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 20l4.2-1.1L19 8.1 15.9 5 5.1 15.8 4 20z" />
            <path d="M13.8 7.1l3.1 3.1" />
          </svg>
        </button>
        <button type="button" className="solid-btn composer-seal" onClick={seal}>
          封存评价
        </button>
      </div>
      <p className="hint">封存后会记下「{label}」，并不能再改。</p>
    </section>
  )
}
