import { useCallback, useMemo, useState } from 'react'
import { CollectionPage } from './components/CollectionPage'
import { GlobeView } from './components/GlobeView'
import { LocalClock } from './components/LocalClock'
import { SongDetail } from './components/SongDetail'
import { SongSearch } from './components/SongSearch'
import { StreetScene } from './components/StreetScene'
import { formatCoord, roadOf, ROADS, type Road } from './data/roads'
import { previewPlayer } from './lib/player'
import { unlockAudio } from './lib/sound'
import { AppProvider, useApp } from './state/AppState'
import { ThemeProvider, useTheme } from './state/ThemeState'
import type { Passerby, TabId } from './types'

function Shell({
  focusedRoadId,
  onFocusedRoadId,
}: {
  focusedRoadId: string | null
  onFocusedRoadId: (id: string | null) => void
}) {
  const { state, passersby, songOf, toast, dismissOnboarding, unlockPasserby, setActiveRoad } = useApp()
  const { clock } = useTheme()
  const [tab, setTab] = useState<TabId>('street')
  const [stopped, setStopped] = useState<Passerby | null>(null)
  const [detailId, setDetailId] = useState<string | null>(null)
  const [searchOpen, setSearchOpen] = useState(false)
  const [gate, setGate] = useState<'pending' | 'no-ticket' | null>(null)
  const [rulesOpen, setRulesOpen] = useState(false)

  const activeRoad = roadOf(state.activeRoadId)
  const streetPeople = useMemo(
    () => passersby.filter((person) => person.roadId === state.activeRoadId),
    [passersby, state.activeRoadId],
  )
  const liveStopped = useMemo(
    () => (stopped ? streetPeople.find((person) => person.id === stopped.id) ?? stopped : null),
    [streetPeople, stopped],
  )
  const detailPerson = detailId ? passersby.find((person) => person.id === detailId) ?? null : null
  const pendingSong = state.pending ? songOf(state.pending.songId) : undefined
  const pendingPerson = state.pending ? passersby.find((person) => person.id === state.pending?.passerbyId) ?? null : null

  const pat = (person: Passerby) => {
    dismissOnboarding()
    setStopped(person)
  }

  const enterRoad = useCallback((road: Road) => {
    previewPlayer.pause()
    setActiveRoad(road.id)
    onFocusedRoadId(road.id)
    setStopped(null)
    setDetailId(null)
    setGate(null)
    setTab('street')
    setSearchOpen(false)
  }, [onFocusedRoadId, setActiveRoad])

  const focusRoad = useCallback((road: Road) => {
    onFocusedRoadId(road.id)
  }, [onFocusedRoadId])

  const leaveRoad = () => {
    previewPlayer.pause()
    if (state.activeRoadId) onFocusedRoadId(state.activeRoadId)
    setActiveRoad(null)
    setStopped(null)
    setDetailId(null)
    setGate(null)
    setSearchOpen(false)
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

  const openPending = () => {
    if (!pendingPerson) return
    setActiveRoad(pendingPerson.roadId)
    onFocusedRoadId(pendingPerson.roadId)
    setDetailId(pendingPerson.id)
    setStopped(null)
    setTab('street')
  }

  return (
    <div className="device-stage">
      <div className="device-bezel">
        <div className="app-frame">
          <div className="status-bar" aria-hidden="true">
            <span>{clock.hhmm}</span>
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
                <strong>MUSIC ROAD</strong>
                <em>{activeRoad ? `${activeRoad.city} · ${activeRoad.street}` : 'GLOBAL ATLAS'}</em>
              </div>
            </div>
            <div className="topbar-tools">
              <LocalClock />
              <div className="ticket-wrap">
                <button
                  type="button"
                  className="ticket"
                  title="点评券"
                  aria-expanded={rulesOpen}
                  aria-label={`点评券 ${String(state.tickets).padStart(2, '0')}，查看规则`}
                  onClick={() => setRulesOpen((open) => !open)}
                >
                  <span>券</span>
                  <i className="ticket-tear" aria-hidden="true" />
                  <strong>{String(state.tickets).padStart(2, '0')}</strong>
                </button>
                {rulesOpen ? (
                  <aside className="rule-pop" role="dialog" aria-label="听歌规则">
                    <p>拍路人听歌 · -1 券</p>
                    <p>评完夯 / 拉 · 解锁下一首</p>
                    <p>推荐一首歌 · +1 券</p>
                  </aside>
                ) : null}
              </div>
            </div>
          </header>

          <nav className="tabs" aria-label="主要页面">
            <button
              className={tab === 'street' ? 'on' : ''}
              onClick={() => {
                previewPlayer.pause()
                void unlockAudio()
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
                void unlockAudio()
                setTab('me')
                setDetailId(null)
                setSearchOpen(false)
              }}
            >
              我
            </button>
          </nav>

          <main className="stage">
            {tab === 'street' && !detailPerson && !searchOpen && !activeRoad ? (
              <div className="globe-shell">
                {state.pending ? (
                  <button className="pending-banner globe-pending" onClick={openPending}>
                    还有一首没点评{pendingSong ? `：${pendingSong.title}` : ''}，先选夯或拉。
                  </button>
                ) : null}
                <GlobeView
                  focusedId={focusedRoadId}
                  onFocus={focusRoad}
                  onEnter={enterRoad}
                />
              </div>
            ) : null}

            {tab === 'street' && !detailPerson && !searchOpen && activeRoad ? (
              <section className="street">
                <div className="street-copy">
                  <div className="street-meta">
                    <p className="eyebrow">{activeRoad.city} · {activeRoad.street} {formatCoord(activeRoad)}</p>
                    <button className="globe-btn" onClick={leaveRoad} aria-label="退出街区，返回地球">
                      ← 退出街区 / GLOBE
                    </button>
                  </div>
                  <h1>每个人都带着一首还没拆的歌。</h1>
                </div>
                {state.pending ? (
                  <button className="pending-banner" onClick={openPending}>
                    还有一首没点评{pendingSong ? `：${pendingSong.title}` : ''}，先选夯或拉。
                  </button>
                ) : null}
                <StreetScene people={streetPeople} stoppedId={liveStopped?.id ?? null} onPat={pat} />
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
                    <p className="greet-counts">夯 {liveStopped.hang} · 拉 {liveStopped.la}</p>
                    <p className="note">{liveStopped.note}</p>
                    {gate === 'pending' ? (
                      <p className="gate">你还有一首听过但没点评的歌。先回去选夯或拉，再拆下一张。</p>
                    ) : null}
                    {gate === 'no-ticket' ? (
                      <p className="gate">听歌券用完了。去推荐一首歌，就能再得到一张。</p>
                    ) : null}
                    <div className="greet-actions">
                      <button className="solid-btn" onClick={openListen}>
                        {state.ratings[liveStopped.songId] || state.pending?.songId === liveStopped.songId ? '继续听这首' : '花 1 张点评券听听'}
                      </button>
                      {gate === 'no-ticket' || state.tickets === 0 ? (
                        <button className="ghost-btn" onClick={openSearch}>去推荐歌曲</button>
                      ) : null}
                      {gate === 'pending' ? (
                        <button className="ghost-btn" onClick={openPending}>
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
                  if (detailPerson.roadId) setActiveRoad(detailPerson.roadId)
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

function AtmosphereShell() {
  const { state } = useApp()
  const [focusedRoadId, setFocusedRoadId] = useState<string | null>(state.activeRoadId ?? ROADS[0].id)
  const atmosphereRoadId = state.activeRoadId ?? focusedRoadId ?? ROADS[0].id

  return (
    <ThemeProvider roadId={atmosphereRoadId}>
      <Shell
        focusedRoadId={focusedRoadId}
        onFocusedRoadId={setFocusedRoadId}
      />
    </ThemeProvider>
  )
}

export default function App() {
  return (
    <AppProvider>
      <AtmosphereShell />
    </AppProvider>
  )
}
