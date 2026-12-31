import { useEffect } from 'react'
import type { ThemeId } from './theme'
import { applyCoverWash, clearCoverWash, coverWash, themePaper, type CoverWash } from './wash'

export function useCoverWash(bgColor: string | null, theme: ThemeId, enabled = true): CoverWash {
  const wash = coverWash(bgColor ?? themePaper(theme), theme)

  useEffect(() => {
    const frame = document.querySelector('.app-frame')
    if (!(frame instanceof HTMLElement)) return
    if (!enabled) {
      clearCoverWash(frame)
      return
    }
    applyCoverWash(frame, wash)
    return () => {
      clearCoverWash(frame)
    }
  }, [enabled, wash.bg, wash.ink, wash.inkSoft, wash.line, wash.glassBg, wash.glassBgStrong, wash.glassBorder, wash.accentInk, wash.darkText])

  return wash
}
