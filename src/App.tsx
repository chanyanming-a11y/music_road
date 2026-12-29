import { useMemo, useState } from 'react'
import { CollectionPage } from './components/CollectionPage'
import { SongDetail } from './components/SongDetail'
import { SongSearch } from './components/SongSearch'
import { StreetScene } from './components/StreetScene'
import { previewPlayer } from './lib/player'
import { AppProvider, useApp } from './state/AppState'
import type { Passerby, TabId } from './types'

function Shell() {
  const { state, passersby, songOf, toast, dismissOnboarding, unlockPasserby } = useApp()
  const [tab, setTab] = useState<TabId>('street')
  const [stopped, setStopped] = useState<Passerby | null>(null)
  const [detailId, setDetailId] = useState<string | null>(null)
  const [searchOpen, setSearchOpen] = useState(false)
  const [gate, setGate] = useState<'pending' | 'no-ticket' | null>(null)

  const liveStopped = useMemo(
    () => (stopped ? passersby.find((person) => person.id === stopped.id) ?? stopped : null),
    [passersby, stopped],
  )
  const detailPerson = detailId ? passersby.find((person) => person.id === detailId) ?? null : null
  const pendingSong = state.pending ? songOf(state.pending.songId) : undefined

  const pat = (person: Passerby) => {
    dismissOnboarding()
    setStopped(person)
  }

  const openListen = () => {
    if (!liveStopped) return
    const result = unlockPasserby(liveStopped.id)
    if (result === 'ok') {
      setGate(null)
      setDetailId(liveStopped.id)
      setTab('street')
      setStopped(null)
      return
    }
    if (result === 'pending') setGate('pending')
    if (result === 'no-ticket') setGate('no-ticket')
  }

  const openSearch = () => {
    previewPlayer.pause()
    setSearchOpen(true)
  }

  const closeSearch = () => {
    previewPlayer.pause()
    setSearchOpen(false)
  }

  return (
    <div className="device-stage">
      <div className="device-bezel">
        <div className="app-frame">
          <div className="status-bar" aria-hidden="true">
            <span>9:41</span>
            <span className="status-notch" />
            <span className="status-icons">
              <i />
              <i />
              <i />
            </span>
          </div>

          <header className="topbar">
            <div className="brand">
              <span className="brand-mark" aria-hidden="true" />
              <div>
                <strong>Music Road</strong>
                <em>街区唱片</em>
              </div>
            </div>
            <div className="ticket" title="点评券">
              <span>点评券</span>
              <strong>{state.tickets}</strong>
            </div>
          </header>

          <nav className="tabs" aria-label="主要页面">
            <button
              className={tab === 'street' ? 'on' : ''}
              onClick={() => {
                previewPlayer.pause()
                setTab('street')
                setSearchOpen(false)
              }}
            >
              街区
            </button>
            <button
              className={tab === 'me' ? 'on' : ''}
              onClick={() => {
                previewPlayer.pause()
                setTab('me')
                setDetailId(null)
                setSearchOpen(false)
              }}
            >
              我
            </button>
          </nav>

          <main className="stage">
            {tab === 'street' && !detailPerson && !searchOpen ? (
              <section className="street">
                <div className="street-copy">
                  <p className="eyebrow">今晚路过的人</p>
                  <h1>每个人都带着一首还没拆的歌。</h1>
                </div>
                {state.pending ? (
                  <button
                    className="pending-banner"
                    onClick={() => {
                      setDetailId(state.pending?.passerbyId ?? null)
                      setStopped(passersby.find((person) => person.id === state.pending?.passerbyId) ?? null)
                    }}
                  >
                    还有一首没点评{pendingSong ? `：${pendingSong.title}` : ''}，先选夯或拉。
                  </button>
                ) : null}
                <StreetScene stoppedId={liveStopped?.id ?? null} onPat={pat} />
                {!state.onboardingSeen ? (
                  <div className="onboard">双击路过的人，拍一拍，打个招呼。</div>
                ) : null}
                {liveStopped ? (
                  <aside className="greet-card">
                    <p className="eyebrow">拍一拍 · {liveStopped.name}</p>
                    <h2>{liveStopped.greeting}</h2>
                    <p>
                      {songOf(liveStopped.songId)?.title} — {songOf(liveStopped.songId)?.artist}
                    </p>
                    <p className="note">{liveStopped.note}</p>
                    {gate === 'pending' ? (
                      <p className="gate">你还有一首听过但没点评的歌。先回去选夯或拉，再拆下一张。</p>
                    ) : null}
                    {gate === 'no-ticket' ? (
                      <p className="gate">点评券用完了。去搜一首歌并分享，就能再得到一张。</p>
                    ) : null}
                    <div className="greet-actions">
                      <button className="solid-btn" onClick={openListen}>
                        {state.ratings[liveStopped.songId] || state.pending?.songId === liveStopped.songId ? '继续听这首' : '花 1 张点评券听听'}
                      </button>
                      {gate === 'no-ticket' || state.tickets === 0 ? (
                        <button className="ghost-btn" onClick={openSearch}>去搜歌分享</button>
                      ) : null}
                      {gate === 'pending' ? (
                        <button
                          className="ghost-btn"
                          onClick={() => setDetailId(state.pending?.passerbyId ?? null)}
                        >
                          去完成点评
                        </button>
                      ) : null}
                      <button className="text-btn" onClick={() => { setStopped(null); setGate(null) }}>让他继续走</button>
                    </div>
                  </aside>
                ) : null}
              </section>
            ) : null}

            {tab === 'street' && detailPerson && !searchOpen ? (
              <SongDetail
                person={detailPerson}
                onBack={() => {
                  previewPlayer.pause()
                  setDetailId(null)
                }}
                onSearch={openSearch}
              />
            ) : null}

            {tab === 'me' && !searchOpen ? <CollectionPage onSearch={openSearch} /> : null}
            {searchOpen ? <SongSearch onClose={closeSearch} /> : null}
          </main>

          {toast ? <div className="toast" role="status">{toast.text}</div> : null}
        </div>
      </div>
    </div>
  )
}

export default function App() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  )
}
