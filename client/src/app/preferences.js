import { useCallback, useState } from "react"

const DEFAULTS = {
  interfaceFont: "Instrument Sans",
  responseFont: "Instrument Sans",
  transcriptWidth: "comfortable",
  motion: "system",
  contrast: "system",
  popups: "auto"
}

const KEYS = {
  interfaceFont: "ember-interface-font",
  responseFont: "ember-response-font",
  transcriptWidth: "ember-transcript-width",
  motion: "ember-motion",
  contrast: "ember-contrast",
  popups: "ember-popups"
}

export const readStorage = (key) => {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

export const writeStorage = (key, value) => {
  try {
    window.localStorage.setItem(key, value)
    return true
  } catch {
    return false
  }
}

const readPreferences = () =>
  Object.fromEntries(Object.entries(KEYS).map(([name, key]) => [name, readStorage(key) || DEFAULTS[name]]))

export const applyPreferences = (preferences = readPreferences()) => {
  const root = document.documentElement
  root.style.setProperty("--ember-interface-font", preferences.interfaceFont)
  root.style.setProperty("--ember-response-font", preferences.responseFont)
  root.dataset.transcriptWidth = preferences.transcriptWidth
  root.dataset.motion = preferences.motion
  root.dataset.contrast = preferences.contrast
}

export const prefersReducedMotion = () =>
  document.documentElement.dataset.motion === "reduce" ||
  window.matchMedia("(prefers-reduced-motion: reduce)").matches

export function usePreferences() {
  const [preferences, setPreferences] = useState(readPreferences)

  const setPreference = useCallback((name, value) => {
    writeStorage(KEYS[name], value)
    setPreferences((current) => {
      const next = { ...current, [name]: value }
      applyPreferences(next)
      return next
    })
  }, [])

  return [preferences, setPreference]
}
