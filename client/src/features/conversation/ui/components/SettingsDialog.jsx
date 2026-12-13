import { useEffect, useState } from "react"
import { ChevronDown, Monitor, Moon, Palette, Search, Shield, Sun, UserRound, X } from "lucide-react"
import { useTheme } from "../../../../app/theme/useTheme.js"
import PrivacyPolicy from "../../../legal/PrivacyPolicy.jsx"

const TABS = [
  { id: "account", label: "Account", icon: UserRound, words: "name email profile picture avatar log out" },
  { id: "appearance", label: "Appearance", icon: Palette, words: "theme dark light font width motion contrast popups accessibility" },
  { id: "privacy", label: "Privacy", icon: Shield, words: "privacy policy data google" }
]

const FONTS = [["Instrument Sans", "Instrument Sans"], ["system-ui", "System"], ["Arial", "Arial"], ["Georgia", "Serif"]]
const THEMES = [["system", "System theme", Monitor], ["light", "Light theme", Sun], ["dark", "Dark theme", Moon]]

function Row({ title, note, children }) {
  return (
    <div className="st-row">
      <div>
        <div>{title}</div>
        {note && <small>{note}</small>}
      </div>
      {children}
    </div>
  )
}

function Select({ label, value, onChange, options }) {
  return (
    <span className="st-select">
      <select aria-label={label} onChange={(event) => onChange(event.target.value)} value={value}>
        {options.map(([option, text]) => <option key={option} value={option}>{text}</option>)}
      </select>
      <ChevronDown aria-hidden="true" size={15} />
    </span>
  )
}

export default function SettingsDialog({
  avatar, avatarBusy, displayName, email, initialTab, onAvatarChange, onClose, onLogout,
  onRemoveAvatar, onSaveName, preferences, setPreference
}) {
  const { preference: theme, setTheme } = useTheme()
  const [tab, setTab] = useState(initialTab)
  const [query, setQuery] = useState("")
  const [name, setName] = useState(displayName)
  const needle = query.trim().toLowerCase()
  const tabs = TABS.filter((item) => `${item.label} ${item.words}`.toLowerCase().includes(needle))

  useEffect(() => {
    const onKey = (event) => { if (event.key === "Escape") onClose() }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [onClose])

  return (
    <div className="overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section aria-labelledby="st-title" aria-modal="true" className="st" role="dialog">
        <header className="st-head">
          <h2 id="st-title">Settings</h2>
          <button aria-label="Close settings" autoFocus className="icon-button" onClick={onClose} type="button"><X size={20} /></button>
        </header>

        <div className="st-body">
          <nav aria-label="Settings sections" className="st-nav">
            <label className="st-search">
              <Search aria-hidden="true" size={16} />
              <input aria-label="Search settings" onChange={(event) => setQuery(event.target.value)} placeholder="Search" value={query} />
            </label>
            {tabs.map(({ id, label, icon: Icon }) => (
              <button aria-current={tab === id ? "page" : undefined} key={id} onClick={() => setTab(id)} type="button">
                <Icon size={18} /> {label}
              </button>
            ))}
            {!tabs.length && <p className="empty">No matching settings.</p>}
          </nav>

          <div className="st-pane">
            {tab === "appearance" && (
              <>
                <h3>General</h3>
                <Row title="Theme">
                  <span className="st-themes">
                    {THEMES.map(([value, label, Icon]) => (
                      <button aria-label={label} aria-pressed={theme === value} key={value} onClick={() => setTheme(value)} title={label} type="button"><Icon size={17} /></button>
                    ))}
                  </span>
                </Row>
                <Row title="Interface font"><Select label="Interface font" onChange={(value) => setPreference("interfaceFont", value)} options={FONTS} value={preferences.interfaceFont} /></Row>
                <Row title="Response font"><Select label="Response font" onChange={(value) => setPreference("responseFont", value)} options={FONTS} value={preferences.responseFont} /></Row>
                <Row title="Transcript width"><Select label="Transcript width" onChange={(value) => setPreference("transcriptWidth", value)} options={[["narrow", "Narrow"], ["comfortable", "Comfortable"], ["wide", "Wide"]]} value={preferences.transcriptWidth} /></Row>

                <h3>Accessibility</h3>
                <Row note="Reduce motion in the app, or follow your system setting." title="Motion"><Select label="Motion" onChange={(value) => setPreference("motion", value)} options={[["system", "System"], ["reduce", "Reduced"]]} value={preferences.motion} /></Row>
                <Row note="Increase color contrast for text and borders." title="Contrast"><Select label="Contrast" onChange={(value) => setPreference("contrast", value)} options={[["system", "System"], ["high", "High"]]} value={preferences.contrast} /></Row>
                <Row note="Keep popups on screen until you close them, or dismiss them automatically." title="Popups"><Select label="Popups" onChange={(value) => setPreference("popups", value)} options={[["auto", "Auto-dismiss"], ["keep", "Keep open"]]} value={preferences.popups} /></Row>
              </>
            )}

            {tab === "account" && (
              <>
                <h3>Account</h3>
                <Row note="Uses your Google profile photo until you upload an image. Uploads are saved to your account (up to 1 MB)." title="Profile picture">
                  <span className="st-inline">
                    <span className="st-avatar" style={avatar ? { backgroundImage: `url(${avatar})` } : undefined}>{!avatar && (displayName || "E").charAt(0).toUpperCase()}</span>
                    <label aria-disabled={avatarBusy} className="btn st-file">{avatarBusy ? "Uploading..." : "Upload"}<input accept="image/*" disabled={avatarBusy} onChange={onAvatarChange} type="file" /></label>
                    {avatar && <button className="btn" disabled={avatarBusy} onClick={onRemoveAvatar} type="button">Remove</button>}
                  </span>
                </Row>
                <Row note="Saved in this browser." title="Display name">
                  <span className="st-inline">
                    <input aria-label="Display name" className="st-input" maxLength={100} onChange={(event) => setName(event.target.value)} value={name} />
                    <button className="btn solid" disabled={!name.trim() || name.trim() === displayName} onClick={() => onSaveName(name.trim())} type="button">Save</button>
                  </span>
                </Row>
                <Row title="Email"><span className="st-muted">{email}</span></Row>
                <Row title="Session"><button className="btn" onClick={onLogout} type="button">Log out</button></Row>
              </>
            )}

            {tab === "privacy" && <PrivacyPolicy />}
          </div>
        </div>
      </section>
    </div>
  )
}
