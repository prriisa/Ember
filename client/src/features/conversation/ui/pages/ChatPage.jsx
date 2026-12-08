import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react"
import gsap from "gsap"
import { useNavigate, useParams } from "react-router-dom"
import { useTheme } from "../../../../app/theme/useTheme.js"
import { useAuth } from "../../../auth/hooks/useAuth.js"
import { useConversations } from "../../hooks/useConversations.js"
import ChatComposer from "../components/ChatComposer.jsx"
import ConversationSidebar from "../components/ConversationSidebar.jsx"
import MessageThread from "../components/MessageThread.jsx"

const suggestions = [
  { title: "Explain a concept", prompt: "How JWT refresh tokens work" },
  { title: "Write some code", prompt: "An Express auth middleware" },
  { title: "Review my work", prompt: "Check an API design" },
  { title: "Plan something", prompt: "Next week of my project" }
]

function EmberLogo({ active }) {
  return (
    <svg
      aria-hidden="true"
      className={`ember-logo${active ? " active" : ""}`}
      height="32"
      viewBox="0 0 32 32"
      width="32"
    >
      <circle className="r1" cx="16" cy="16" r="13" />
      <circle className="r2" cx="16" cy="16" r="8.6" />
      <circle className="core" cx="16" cy="16" r="4.4" />
    </svg>
  )
}

function Modal({ title, onClose, children }) {
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose()
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [onClose])

  return (
    <div
      className="overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section aria-label={title} aria-modal="true" className="dialog-card" role="dialog">
        {children}
      </section>
    </div>
  )
}

export default function ChatPage() {
  const navigate = useNavigate()
  const { conversationId: routeConversationId } = useParams()
  const { theme, toggleTheme } = useTheme()
  const { user, error: authError } = useAuth()
  const {
    activeConversation,
    activeId,
    clearError,
    deleteConversation,
    error: conversationError,
    items,
    loading: conversationsLoading,
    sendMessage,
    selectConversation,
    startConversation,
    sending
  } = useConversations()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [isDesktop, setIsDesktop] = useState(() => window.matchMedia("(min-width: 1024px)").matches)
  const [conversationToDelete, setConversationToDelete] = useState(null)
  const [deletingConversation, setDeletingConversation] = useState(false)
  const [conversationMeta, setConversationMeta] = useState({})
  const [displayName, setDisplayName] = useState(user?.name || "")
  const [profileDraft, setProfileDraft] = useState(user?.name || "")
  const [modal, setModal] = useState(null)
  const [toast, setToast] = useState("")
  const [draft, setDraft] = useState("")
  const [newConversationTransition, setNewConversationTransition] = useState(0)
  const pageRef = useRef(null)
  const bottomRef = useRef(null)
  const lastActiveIdRef = useRef(null)
  const toastTimeoutRef = useRef(null)
  const displayItems = items.map((item) => ({
    ...item,
    title: conversationMeta[item.id]?.title ?? item.title,
    pinned: conversationMeta[item.id]?.pinned ?? false
  }))
  const displayedConversation = activeConversation
    ? {
        ...activeConversation,
        title: conversationMeta[activeConversation.id]?.title ?? activeConversation.title
      }
    : null

  useEffect(() => {
    const media = window.matchMedia("(min-width: 1024px)")
    const updateViewport = (event) => setIsDesktop(event.matches)
    media.addEventListener("change", updateViewport)
    return () => media.removeEventListener("change", updateViewport)
  }, [])

  useEffect(() => () => window.clearTimeout(toastTimeoutRef.current), [])

  useLayoutEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined
    const context = gsap.context(() => {
      const topbar = pageRef.current?.querySelector(".chat-topbar")
      const intro = pageRef.current?.querySelectorAll(".chat-intro")
      const cards = pageRef.current?.querySelectorAll(".suggestion-card")
      if (topbar) gsap.fromTo(topbar, { opacity: 0, y: -8 }, { opacity: 1, y: 0, duration: 0.45, ease: "power2.out" })
      if (intro?.length) gsap.fromTo(intro, { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.72, stagger: 0.1, delay: 0.08, ease: "power3.out" })
      if (cards?.length) gsap.fromTo(cards, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.08, delay: 0.25, ease: "power2.out" })
    }, pageRef)
    return () => context.revert()
  }, [])

  useLayoutEffect(() => {
    if (!newConversationTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined
    const context = gsap.context(() => {
      const intro = pageRef.current?.querySelectorAll(".chat-intro")
      const cards = pageRef.current?.querySelectorAll(".suggestion-card")
      if (intro?.length) {
        gsap.fromTo(
          intro,
          { autoAlpha: 0, y: 14 },
          { autoAlpha: 1, y: 0, duration: 0.42, stagger: 0.055, ease: "power2.out" }
        )
      }
      if (cards?.length) {
        gsap.fromTo(
          cards,
          { autoAlpha: 0, y: 10 },
          { autoAlpha: 1, y: 0, duration: 0.32, stagger: 0.045, delay: 0.12, ease: "power2.out" }
        )
      }
    }, pageRef)
    return () => context.revert()
  }, [newConversationTransition])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" })
  }, [activeId, activeConversation?.messages.length, activeConversation?.messages.at(-1)?.content])

  useEffect(() => {
    if (conversationsLoading) return

    if (routeConversationId === "new") {
      const pendingConversation = items.find((item) => item.id.startsWith("pending-"))
      if (pendingConversation) {
        lastActiveIdRef.current = pendingConversation.id
        if (activeId !== pendingConversation.id) selectConversation(pendingConversation.id)
        return
      }

      if (lastActiveIdRef.current?.startsWith("pending-") && activeId && !activeId.startsWith("pending-")) {
        lastActiveIdRef.current = activeId
        navigate(`/conversation/${encodeURIComponent(activeId)}`, { replace: true })
        return
      }
      lastActiveIdRef.current = startConversation()
      return
    }

    if (routeConversationId) {
      const routedConversation = items.find((item) => item.id === routeConversationId)
      if (routedConversation) {
        lastActiveIdRef.current = routedConversation.id
        if (activeId !== routedConversation.id) selectConversation(routedConversation.id)
        return
      }

      const fallback = items[0]
      navigate(
        fallback
          ? `/conversation/${encodeURIComponent(fallback.id)}`
          : "/",
        { replace: true }
      )
      return
    }

    const activeConversationFromList = items.find((item) => item.id === activeId) || items[0]
    if (activeConversationFromList) {
      lastActiveIdRef.current = activeConversationFromList.id
      navigate(
        activeConversationFromList.id.startsWith("pending-")
          ? "/conversation/new"
          : `/conversation/${encodeURIComponent(activeConversationFromList.id)}`,
        { replace: true }
      )
    }
  }, [
    activeId,
    conversationsLoading,
    items,
    navigate,
    routeConversationId,
    selectConversation,
    startConversation
  ])

  const handleNewConversation = useCallback(() => {
    if (sending) return
    clearError()
    lastActiveIdRef.current = startConversation()
    navigate("/conversation/new")
    setNewConversationTransition((transition) => transition + 1)
    setSidebarOpen(false)
  }, [clearError, navigate, sending, startConversation])

  useEffect(() => {
    const handleShortcut = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault()
        handleNewConversation()
      }
      if (event.key === "Escape" && !deletingConversation) setConversationToDelete(null)
    }
    window.addEventListener("keydown", handleShortcut)
    return () => window.removeEventListener("keydown", handleShortcut)
  }, [deletingConversation, handleNewConversation])

  const closeSidebar = useCallback(() => {
    if (isDesktop) setSidebarCollapsed(true)
    else setSidebarOpen(false)
  }, [isDesktop])

  const openSidebar = useCallback(() => {
    if (isDesktop) setSidebarCollapsed(false)
    else setSidebarOpen(true)
  }, [isDesktop])

  const handleSelectConversation = useCallback((id) => {
    selectConversation(id)
    navigate(id.startsWith("pending-") ? "/conversation/new" : `/conversation/${encodeURIComponent(id)}`)
  }, [navigate, selectConversation])

  const handleSend = useCallback(async (content) => {
    clearError()
    const saved = await sendMessage(content)
    if (saved) setDraft("")
    return saved
  }, [clearError, sendMessage])

  const handleDeleteConversation = (conversation) => {
    clearError()
    setConversationToDelete(conversation)
  }

  const confirmDeleteConversation = async () => {
    if (!conversationToDelete || deletingConversation) return
    setDeletingConversation(true)
    const deleted = await deleteConversation(conversationToDelete.id)
    setDeletingConversation(false)
    if (deleted) {
      setConversationMeta((metadata) => {
        const { [conversationToDelete.id]: _deleted, ...remaining } = metadata
        return remaining
      })
      setConversationToDelete(null)
    }
  }

  const flash = (message) => {
    window.clearTimeout(toastTimeoutRef.current)
    setToast(message)
    toastTimeoutRef.current = window.setTimeout(() => setToast(""), 2600)
  }

  const handleRenameConversation = (id, title) => {
    setConversationMeta((metadata) => ({
      ...metadata,
      [id]: { ...metadata[id], title }
    }))
    flash("Chat renamed")
  }

  const handleTogglePinConversation = (id) => {
    setConversationMeta((metadata) => ({
      ...metadata,
      [id]: { ...metadata[id], pinned: !metadata[id]?.pinned }
    }))
  }

  const handleOpenProfile = () => {
    setProfileDraft(displayName || user?.name || "")
    setModal("profile")
  }

  const handleSaveProfile = () => {
    const name = profileDraft.trim()
    if (!name) return
    setDisplayName(name)
    setModal(null)
    flash("Profile updated")
  }

  const handleThemeChange = (nextTheme) => {
    if (nextTheme !== theme) toggleTheme()
  }

  const handleLogout = () => navigate("/logout")

  const lastMessage = activeConversation?.messages[activeConversation.messages.length - 1]
  const status = sending
    ? lastMessage?.role === "assistant"
      ? "Writing…"
      : "Thinking…"
    : "Ready"

  return (
    <div className="app ember-chat" ref={pageRef}>
      <ConversationSidebar
        activeId={activeId}
        className={`${sidebarOpen ? "open" : ""} ${sidebarCollapsed ? "hide" : ""}`}
        conversations={displayItems}
        displayName={displayName}
        disabled={sending}
        onClose={closeSidebar}
        onDeleteConversation={handleDeleteConversation}
        onLogout={handleLogout}
        onNewConversation={handleNewConversation}
        onOpenProfile={handleOpenProfile}
        onOpenSettings={() => setModal("settings")}
        onOpenSidebar={openSidebar}
        onRenameConversation={handleRenameConversation}
        onSelectConversation={handleSelectConversation}
        onTogglePinConversation={handleTogglePinConversation}
        user={user}
      />
      <button
        aria-label="Close sidebar"
        className="scrim"
        onClick={() => setSidebarOpen(false)}
        tabIndex={sidebarOpen ? 0 : -1}
        type="button"
      />

      <main className={`main ${sidebarCollapsed ? "sidebar-collapsed" : ""}`}>
        <header className="top chat-topbar">
          <button
            aria-label="Open sidebar"
            className={`ib openbtn ${isDesktop ? (sidebarCollapsed ? "show" : "") : (!sidebarOpen ? "show" : "")}`}
            onClick={openSidebar}
            title="Open sidebar"
            type="button"
          >
            <svg
              aria-hidden="true"
              height="18"
              viewBox="0 0 18 18"
              width="18"
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeWidth="1.5"
            >
              <rect height="11" rx="2.5" width="13" x="2.5" y="3.5" />
              <path d="M7 3.5v11" />
            </svg>
          </button>
          <EmberLogo active={sending} />
          <h1 className="title">{displayedConversation?.title || "New chat"}</h1>
          <span className="status">{status}</span>
        </header>

        <div className="scroll">
          {activeConversation?.messages.length ? (
            <>
              <MessageThread conversation={displayedConversation} typing={sending} />
              <div className="bottom-anchor" ref={bottomRef} />
            </>
          ) : (
            <section className="hero hello">
              <h2 className="chat-intro">What are we building today?</h2>
              <p className="chat-intro">
                Ask a question, paste some code, or think out loud. Your chats are saved in the sidebar.
              </p>
              <div className="cards starters">
                {suggestions.map((suggestion) => (
                  <button
                    className="card starter suggestion-card"
                    key={suggestion.title}
                    onClick={() => handleSend(suggestion.prompt)}
                    type="button"
                  >
                    <b>{suggestion.title}</b>
                    <span>{suggestion.prompt}</span>
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>

        <div className="dock-area">
          {conversationError && <p className="chat-error" role="alert">{conversationError}</p>}
          {authError && <p className="chat-error" role="alert">{authError}</p>}
          <ChatComposer
            draft={draft}
            focusToken={newConversationTransition}
            onDraftChange={setDraft}
            onSend={handleSend}
            disabled={sending}
          />
        </div>
      </main>

      {conversationToDelete && (
        <Modal
          onClose={() => {
            if (!deletingConversation) {
              setConversationToDelete(null)
              clearError()
            }
          }}
          title="Delete conversation"
        >
          <h3>Delete this chat?</h3>
          <p className="sub">
            “{conversationToDelete.title}” and all of its messages will be permanently removed.
          </p>
          {conversationError && <p className="chat-error" role="alert">{conversationError}</p>}
          <div className="actions">
              <button
                className="btn"
                disabled={deletingConversation}
                onClick={() => {
                  setConversationToDelete(null)
                  clearError()
                }}
                type="button"
              >
                Cancel
              </button>
              <button
                className="btn solid"
                disabled={deletingConversation}
                onClick={confirmDeleteConversation}
                type="button"
              >
                {deletingConversation ? "Deleting..." : "Delete"}
              </button>
            </div>
        </Modal>
      )}

      {modal === "profile" && (
        <Modal onClose={() => setModal(null)} title="Edit profile">
          <h3>Edit profile</h3>
          <label className="field">
            Display name
            <span className="in">
              <input
                autoFocus
                maxLength={100}
                onChange={(event) => setProfileDraft(event.target.value)}
                value={profileDraft}
              />
            </span>
          </label>
          <label className="field">
            Email
            <span className="in">
              <input readOnly value={user?.email || ""} />
            </span>
          </label>
          <div className="actions">
            <button className="btn" onClick={() => setModal(null)} type="button">Cancel</button>
            <button
              className="btn solid"
              disabled={!profileDraft.trim()}
              onClick={handleSaveProfile}
              type="button"
            >
              Save changes
            </button>
          </div>
        </Modal>
      )}

      {modal === "settings" && (
        <Modal onClose={() => setModal(null)} title="Settings">
          <h3>Settings</h3>
          <div className="set">
            <div>
              Theme
              <small>Choose how Ember looks</small>
            </div>
            <div className="seg">
              {["light", "dark"].map((option) => (
                <button
                  aria-pressed={theme === option}
                  key={option}
                  onClick={() => handleThemeChange(option)}
                  type="button"
                >
                  {option[0].toUpperCase() + option.slice(1)}
                </button>
              ))}
            </div>
          </div>
          <div className="actions">
            <button className="btn solid" onClick={() => setModal(null)} type="button">Done</button>
          </div>
        </Modal>
      )}

      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  )
}
