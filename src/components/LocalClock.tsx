import { formatClockBadge } from '../lib/localTime'
import { useTheme } from '../state/ThemeState'

export function LocalClock() {
  const { clock, road } = useTheme()
  return (
    <div className="local-clock" title={`${road.city} · ${road.street} 当地时间`} aria-live="polite">
      <i aria-hidden="true" />
      <span>{formatClockBadge(clock)}</span>
    </div>
  )
}
