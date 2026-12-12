// Adjustable layout widths (sidebar + chat column), saved in localStorage.
export const SIDEBAR = { key: "ember-sidebar-width", min: 220, max: 420, default: 268 }
export const TRANSCRIPT_WIDTHS = { narrow: 680, comfortable: 820, wide: 1040 }

export const clampWidth = (config, value) => Math.min(config.max, Math.max(config.min, Math.round(value)))

export const readWidth = (config) => {
  try {
    const raw = window.localStorage.getItem(config.key)
    const value = Number(raw)
    return raw !== null && Number.isFinite(value) ? clampWidth(config, value) : config.default
  } catch {
    return config.default
  }
}

export const saveWidth = (config, value) => {
  try {
    window.localStorage.setItem(config.key, String(value))
  } catch {
    // Storage can be blocked (private mode); the width still works for this session.
  }
}
