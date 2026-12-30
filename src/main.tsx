import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { roadOf, ROADS } from './data/roads'
import { readClock } from './lib/localTime'
import { applyTheme, clearStoredTheme } from './lib/theme'
import { loadState } from './lib/storage'
import './index.css'

clearStoredTheme()
const bootRoad = roadOf(loadState().activeRoadId) ?? ROADS[0]
applyTheme(readClock(bootRoad.timezone).theme)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
