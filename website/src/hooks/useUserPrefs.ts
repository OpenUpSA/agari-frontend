import * as React from "react"

type ThemePreference = "light" | "dark" | "system"
type ThemeMode = "light" | "dark"

const storageKey = "agari_theme_preference"
type State = { preference: ThemePreference; theme: ThemeMode }

const listeners = new Set<() => void>()

const isBrowser = () => typeof window !== "undefined"

const getSystemTheme = (): ThemeMode => {
  if (!isBrowser()) return "light"
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"
}

const readPreference = (): ThemePreference => {
  if (!isBrowser()) return "system"
  const stored = window.localStorage.getItem(storageKey)
  if (stored === "light" || stored === "dark") return stored
  return "system"
}

const applyTheme = (theme: ThemeMode) => {
  if (typeof document === "undefined") return
  const root = document.documentElement
  root.classList.remove("light", "dark")
  root.classList.add(theme)
}

let state: State = { preference: "system", theme: "light" }

// if (isBrowser()) {
//   applyTheme(state.theme)
// }

const emit = () => listeners.forEach(listener => listener())

const persistPreference = (preference: ThemePreference) => {
  if (!isBrowser()) return
  if (preference === "system") {
    window.localStorage.removeItem(storageKey)
  } else {
    window.localStorage.setItem(storageKey, preference)
  }
}

const updateState = (preference: ThemePreference, persist: boolean) => {
  const next = preference === "system" ? getSystemTheme() : preference
  state = { preference, theme: next }
  if (persist) persistPreference(preference)
  applyTheme(next)
  emit()
}

const syncFromStorage = () => updateState(readPreference(), false)

const ensureListeners = () => {
  if (!isBrowser()) return
  if ((ensureListeners as { ready?: boolean }).ready) return
  const media = window.matchMedia("(prefers-color-scheme: dark)")
  const handleMedia = () => {
    if (state.preference === "system") updateState("system", false)
  }
  const handleStorage = (event: StorageEvent) => {
    if (event.key === storageKey) syncFromStorage()
  }
  media.addEventListener("change", handleMedia)
  window.addEventListener("storage", handleStorage)
  ;(ensureListeners as { ready?: boolean }).ready = true
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

const getSnapshot = () => state

export const useUserPrefs = () => {
  ensureListeners()
  const snapshot = React.useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
  React.useEffect(() => {
    if (!isBrowser()) return
    const frame = window.requestAnimationFrame(() => {
      updateState(readPreference(), false)
    })
    return () => window.cancelAnimationFrame(frame)
  }, [])
  const setPreference = React.useCallback((preference: ThemePreference) => {
    updateState(preference, true)
  }, [])
  return {
    preference: snapshot.preference,
    theme: snapshot.theme,
    setPreference
  }
}
