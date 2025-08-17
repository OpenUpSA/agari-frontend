import React from 'react'

const STORAGE_KEY = 'biotrack-theme'
type Theme = 'light' | 'dark' | 'system'

function getSystemTheme(): 'light' | 'dark' {
  if (typeof window === 'undefined') return 'light'
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function applyTheme(t: Theme) {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  const theme = t === 'system' ? getSystemTheme() : t
  root.classList.remove('light', 'dark')
  root.classList.add(theme)
}

export function ThemeSwitch() {
  const [theme, setTheme] = React.useState<Theme>('light')

  React.useEffect(() => {
    try {
      const stored = (localStorage.getItem(STORAGE_KEY) as Theme | null) || 'light'
      setTheme(stored)
      applyTheme(stored)
    } catch {
      // ignore
    }
  }, [])

  const setAndPersist = (t: Theme) => {
    setTheme(t)
    try {
      localStorage.setItem(STORAGE_KEY, t)
    } catch {
      // ignore
    }
    applyTheme(t)
  }

  return (
    <div className="inline-flex items-center gap-1">
      <button
        className={`px-2 py-1 text-sm rounded-md ${ (theme === 'light' ? 'bg-gray-200 dark:bg-gray-700' : 'hover:bg-gray-100 dark:hover:bg-gray-800') }`}
        onClick={() => setAndPersist('light')}
      >
        Light
      </button>
      <button
        className={`px-2 py-1 text-sm rounded-md ${ (theme === 'dark' ? 'bg-gray-200 dark:bg-gray-700' : 'hover:bg-gray-100 dark:hover:bg-gray-800') }`}
        onClick={() => setAndPersist('dark')}
      >
        Dark
      </button>
      <button
        className={`px-2 py-1 text-sm rounded-md ${ (theme === 'system' ? 'bg-gray-200 dark:bg-gray-700' : 'hover:bg-gray-100 dark:hover:bg-gray-800') }`}
        onClick={() => setAndPersist('system')}
      >
        System
      </button>
    </div>
  )
}
