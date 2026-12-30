import { THEMES } from '../lib/theme'
import { useTheme } from '../state/ThemeState'

export function ThemeSwitcher() {
  const { theme, setTheme } = useTheme()
  return (
    <div className="theme-switch" role="radiogroup" aria-label="视觉模式">
      {THEMES.map((item) => (
        <button
          key={item.id}
          type="button"
          role="radio"
          aria-checked={theme === item.id}
          aria-label={`${item.code} ${item.title}`}
          title={item.title}
          className={theme === item.id ? 'on' : ''}
          onClick={() => setTheme(item.id)}
        >
          {item.code}
        </button>
      ))}
    </div>
  )
}
