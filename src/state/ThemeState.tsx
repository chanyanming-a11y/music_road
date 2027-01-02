import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { atlasRoads, roadOf, ROADS, type Road } from '../data/roads'
import { readClock, type LocalClock } from '../lib/localTime'
import { applyTheme, clearStoredTheme, type ThemeId } from '../lib/theme'

interface ThemeContextValue {
  theme: ThemeId
  road: Road
  clock: LocalClock
  clocks: Record<string, LocalClock>
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

function clocksAt(date: Date) {
  const clocks: Record<string, LocalClock> = {}
  for (const road of atlasRoads()) clocks[road.id] = readClock(road.timezone, date)
  return clocks
}

export function ThemeProvider({ roadId, children }: { roadId: string; children: ReactNode }) {
  const [now, setNow] = useState(() => Date.now())
  const road = roadOf(roadId) ?? ROADS[0]
  const clocks = useMemo(() => clocksAt(new Date(now)), [now])
  const clock = clocks[road.id] ?? readClock(road.timezone, new Date(now))
  const theme = clock.theme

  useEffect(() => {
    clearStoredTheme()
    const tick = () => setNow(Date.now())
    const id = window.setInterval(tick, 1000)
    const onVisible = () => {
      if (document.visibilityState === 'visible') tick()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])

  useEffect(() => {
    applyTheme(theme)
  }, [theme])

  const value = useMemo(() => ({ theme, road, clock, clocks }), [theme, road, clock, clocks])
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme() {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('ThemeProvider missing')
  return ctx
}
