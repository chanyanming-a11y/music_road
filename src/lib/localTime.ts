import type { ThemeId } from './theme'

export type TimePeriod = 'morning' | 'noon' | 'afternoon' | 'dusk' | 'night'

export interface LocalClock {
  hour: number
  minute: number
  hhmm: string
  period: TimePeriod
  periodLabel: string
  theme: ThemeId
}

export const PERIOD_LABEL: Record<TimePeriod, string> = {
  morning: '清晨',
  noon: '中午',
  afternoon: '下午',
  dusk: '傍晚',
  night: '夜晚',
}

export const PERIOD_THEME: Record<TimePeriod, ThemeId> = {
  morning: 'swiss',
  noon: 'mono',
  afternoon: 'afternoon',
  dusk: 'dusk',
  night: 'obsidian',
}

const clockFormatters = new Map<string, Intl.DateTimeFormat>()

function formatterFor(timeZone: string) {
  const cached = clockFormatters.get(timeZone)
  if (cached) return cached
  const next = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  })
  clockFormatters.set(timeZone, next)
  return next
}

export function zonedHourMinute(timeZone: string, date = new Date()) {
  const parts = formatterFor(timeZone).formatToParts(date)
  const hour = Number(parts.find((part) => part.type === 'hour')?.value ?? '0')
  const minute = Number(parts.find((part) => part.type === 'minute')?.value ?? '0')
  return { hour, minute }
}

export function periodOf(hour: number, minute: number): TimePeriod {
  const mins = hour * 60 + minute
  if (mins >= 5 * 60 && mins < 11 * 60 + 30) return 'morning'
  if (mins >= 11 * 60 + 30 && mins < 14 * 60 + 30) return 'noon'
  if (mins >= 14 * 60 + 30 && mins < 17 * 60 + 30) return 'afternoon'
  if (mins >= 17 * 60 + 30 && mins < 20 * 60 + 30) return 'dusk'
  return 'night'
}

export function readClock(timeZone: string, date = new Date()): LocalClock {
  const { hour, minute } = zonedHourMinute(timeZone, date)
  const period = periodOf(hour, minute)
  return {
    hour,
    minute,
    hhmm: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`,
    period,
    periodLabel: PERIOD_LABEL[period],
    theme: PERIOD_THEME[period],
  }
}

export function formatClockBadge(clock: LocalClock) {
  return `${clock.hhmm} · ${clock.periodLabel}`
}

export function formatRoadClock(city: string, clock: LocalClock) {
  return `${city} · ${clock.hhmm} ${clock.periodLabel}`
}
