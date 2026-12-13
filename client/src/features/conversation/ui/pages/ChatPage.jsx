import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react"
import gsap from "gsap"
import { useLocation, useNavigate, useParams } from "react-router-dom"
import { MoreHorizontal, Pencil, Pin, Trash2, X } from "lucide-react"
import { prefersReducedMotion, readStorage, usePreferences, writeStorage } from "../../../../app/preferences.js"
import { useEnter } from "../../../../app/useEnter.js"
import { SIDEBAR, TRANSCRIPT_WIDTHS, readWidth, saveWidth } from "../layout.js"
import { useAuth } from "../../../auth/hooks/useAuth.js"
import { useConversations } from "../../hooks/useConversations.js"
import ChatComposer from "../components/ChatComposer.jsx"
import ConversationSidebar from "../components/ConversationSidebar.jsx"
import MessageThread from "../components/MessageThread.jsx"
import SettingsDialog from "../components/SettingsDialog.jsx"

const suggestions = [
  { title: "Explain a concept", prompt: "How JWT refresh tokens work" },
  { title: "Write some code", prompt: "An Express auth middleware" },
  { title: "Review my work", prompt: "Check an API design" },
  { title: "Plan something", prompt: "Next week of my project" }
]

function Modal({ title, onClose, children }) {
  const overlayRef = useRef(null)

  useLayoutEffect(() => {
    if (prefersReducedMotion()) return undefined
    const context = gsap.context(() => {
      gsap.from(overlayRef.current, { opacity: 0, duration: 0.2 })
      gsap.from(".dialog-card", { y: 24, scale: 0.96, opacity: 0, duration: 0.35, ease: "back.out(1.5)" })
    }, overlayRef)
    return () => context.revert()
  }, [])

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
      ref={overlayRef}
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

function Toast({ message, onDismiss }) {
  const ref = useEnter({ opacity: 0, y: 16, duration: 0.3, ease: "power3.out" })
  return (
    <div className="toast" ref={ref} role="status">
      {message}
      {onDismiss && <button aria-label="Dismiss" onClick={onDismiss} type="button"><X size={14} /></button>}
    </div>
  )
}

const readJson = (key) => {
  try {
    return JSON.parse(readStorage(key)) || {}
  } catch {
    return {}
  }
}

export default function ChatPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { conversationId } = useParams()
  const routeId = conversationId === "new" ? null : conversationId
  const { user, error: authError, uploadProfileImage, deleteProfileImage } = useAuth()
  const userKey = user?.id || user?._id || user?.email || "me"
  const {
    activeConversation,
    activeId,
    clearError,
    deleteConversation,
    error: conversationError,
    items,
    loadingMessages,
    sendingId,
    sendMessage,
    selectConversation,
    status
  } = useConversations()
  const [preferences, setPreference] = usePreferences()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [isDesktop, setIsDesktop] = useState(() => window.matchMedia("(min-width: 1024px)").matches)
  const [conversationToDelete, setConversationToDelete] = useState(null)
  const [deletingConversation, setDeletingConversation] = useState(false)
  const [conversationMeta, setConversationMeta] = useState(() => readJson(`ember-chat-meta:${userKey}`))
  const [displayName, setDisplayName] = useState(() => readStorage(`ember-name:${userKey}`) || user?.name || "")
  const [avatar, setAvatar] = useState(() => user?.avatar || readStorage(`ember-avatar:${userKey}`) || "")
  const [avatarBusy, setAvatarBusy] = useState(false)
  const [titleMenuOpen, setTitleMenuOpen] = useState(false)
  const [modal, setModal] = useState(null)
  const [settingsTab, setSettingsTab] = useState("appearance")
  const [toast, setToast] = useState("")
  const [draft, setDraft] = useState("")
  const [newConversationTransition, setNewConversationTransition] = useState(0)
  const [sideWidth, setSideWidth] = useState(() => readWidth(SIDEBAR))
  const [resizing, setResizing] = useState(false)
  const chatWidth = TRANSCRIPT_WIDTHS[preferences.transcriptWidth] || TRANSCRIPT_WIDTHS.comfortable
  const sending = Boolean(sendingId)

  useEffect(() => saveWidth(SIDEBAR, sideWidth), [sideWidth])
  useEffect(() => { writeStorage(`ember-chat-meta:${userKey}`, JSON.stringify(conversationMeta)) }, [conversationMeta, userKey])
  useEffect(() => {
    setAvatar(user?.avatar || readStorage(`ember-avatar:${userKey}`) || "")
  }, [user?.avatar, userKey])

  const pageRef = useRef(null)
  const bottomRef = useRef(null)
  const scrollRef = useRef(null)
  const followRef = useRef(true)
  const titleMenuRef = useRef(null)
  const toastTimeoutRef = useRef(null)
  const displayItems = items.map((item) => ({
    ...item,
    title: conversationMeta[item.id]?.title ?? item.title,
    pinned: conversationMeta[item.id]?.pinned ?? false
  }))
  const displayedConversation = activeConversation
    ? displayItems.find((item) => item.id === activeConversation.id)
    : null

  useEffect(() => {
    const media = window.matchMedia("(min-width: 1024px)")
    const updateViewport = (event) => setIsDesktop(event.matches)
    media.addEventListener("change", updateViewport)
    return () => media.removeEventListener("change", updateViewport)
  }, [])

  useEffect(() => () => window.clearTimeout(toastTimeoutRef.current), [])

  useLayoutEffect(() => {
    if (prefersReducedMotion()) return undefined
    const context = gsap.context(() => {
      const topbar = pageRef.current?.querySelector(".chat-topbar")
      const intro = pageRef.current?.querySelectorAll(".chat-intro")
      const cards = pageRef.current?.querySelectorAll(".suggestion-card")
      if (topbar) gsap.fromTo(topbar, { opacity: 0, y: -8 }, { opacity: 1, y: 0, duration: 0.45, ease: "power2.out" })
      const composer = pageRef.current?.querySelector(".composer")
      if (composer) gsap.fromTo(composer, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.55, delay: 0.3, ease: "power3.out" })
      if (intro?.length) gsap.fromTo(intro, { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.72, stagger: 0.1, delay: 0.08, ease: "power3.out" })
      if (cards?.length) gsap.fromTo(cards, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.08, delay: 0.25, ease: "power2.out" })
    }, pageRef)
    return () => context.revert()
  }, [])

  useLayoutEffect(() => {
    if (!newConversationTransition || prefersReducedMotion()) return undefined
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

  // The URL decides which chat is open. /conversation/new is always an empty chat.
  const routeExists = items.some((item) => item.id === routeId)
  useEffect(() => {
    if (!routeId) selectConversation(location.state?.pendingId ?? null)
  }, [location.key, routeId, selectConversation]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!routeId) return
    if (routeExists) selectConversation(routeId)
    else if (status === "ready") navigate("/conversation/new", { replace: true })
  }, [navigate, routeExists, routeId, selectConversation, status])

  // Follow new text only while the reader is already near the bottom.
  useEffect(() => { followRef.current = true }, [activeId])
  useEffect(() => {
    if (followRef.current) bottomRef.current?.scrollIntoView({ block: "end" })
  }, [activeId, activeConversation?.messages.length, activeConversation?.messages.at(-1)?.content])

  const handleScroll = () => {
    const element = scrollRef.current
    followRef.current = element.scrollHeight - element.scrollTop - element.clientHeight < 120
  }

  useEffect(() => {
    if (!titleMenuOpen) return undefined
    const close = (event) => {
      if (event.type === "keydown" ? event.key === "Escape" : !titleMenuRef.current?.contains(event.target)) setTitleMenuOpen(false)
    }
    document.addEventListener("pointerdown", close)
    document.addEventListener("keydown", close)
    return () => {
      document.removeEventListener("pointerdown", close)
      document.removeEventListener("keydown", close)
    }
  }, [titleMenuOpen])

  const handleNewConversation = useCallback(() => {
    clearError()
    selectConversation(null)
    navigate("/conversation/new")
    setDraft("")
    setTitleMenuOpen(false)
    setNewConversationTransition((transition) => transition + 1)
    setSidebarOpen(false)
  }, [clearError, navigate, selectConversation])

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
    setDraft("")
    setTitleMenuOpen(false)
    if (id.startsWith("pending-")) {
      navigate("/conversation/new", { state: { pendingId: id } })
      return
    }
    selectConversation(id)
    navigate(`/conversation/${encodeURIComponent(id)}`)
  }, [navigate, selectConversation])

  const handleSend = useCallback(async (content) => {
    if (sending || loadingMessages) return false
    setDraft("")
    followRef.current = true
    const saved = await sendMessage(content, {
      onCreated: (id) => navigate(`/conversation/${encodeURIComponent(id)}`, { replace: true })
    })
    if (!saved) setDraft((current) => current || content)
    return saved
  }, [loadingMessages, navigate, sendMessage, sending])

  const handleDeleteConversation = (conversation) => {
    clearError()
    setConversationToDelete(conversation)
  }

  const confirmDeleteConversation = async () => {
    if (!conversationToDelete || deletingConversation) return
    const target = conversationToDelete
    setDeletingConversation(true)
    setConversationToDelete(null)

    // Slide the row out while the request runs; put it back if the delete fails.
    const row = document.querySelector(`[data-conversation-id="${CSS.escape(target.id)}"]`)
    const animate = row && !prefersReducedMotion()
    if (animate) gsap.to(row, { x: -28, opacity: 0, duration: 0.28, ease: "power2.in" })

    const deleted = await deleteConversation(target.id)
    setDeletingConversation(false)
    if (deleted) {
      setConversationMeta((metadata) => {
        const { [target.id]: _deleted, ...remaining } = metadata
        return remaining
      })
    } else if (animate) {
      gsap.to(row, { x: 0, opacity: 1, duration: 0.25, clearProps: "transform,opacity" })
    }
  }

  const flash = (message) => {
    window.clearTimeout(toastTimeoutRef.current)
    setToast(message)
    if (preferences.popups === "keep") return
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

  const handleAvatarChange = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ""
    if (!file) return
    if (!file.type.startsWith("image/") || file.size > 1 * 1024 * 1024) { flash("Choose an image up to 1 MB"); return }
    setAvatarBusy(true)
    try {
      const updatedUser = await uploadProfileImage(file)
      setAvatar(updatedUser.avatar || "")
      writeStorage(`ember-avatar:${userKey}`, updatedUser.avatar || "")
      flash("Profile image updated")
    } catch (error) {
      flash(error?.response?.data?.message || "Couldn't upload your profile image. Please try again.")
    } finally {
      setAvatarBusy(false)
    }
  }

  const handleRemoveAvatar = async () => {
    setAvatarBusy(true)
    try {
      const updatedUser = await deleteProfileImage()
      setAvatar(updatedUser.avatar || "")
      writeStorage(`ember-avatar:${userKey}`, "")
      flash("Profile image removed")
    } catch (error) {
      flash(error?.response?.data?.message || "Couldn't remove your profile image. Please try again.")
    } finally {
      setAvatarBusy(false)
    }
  }

  const handleSaveName = (name) => {
    setDisplayName(name)
    writeStorage(`ember-name:${userKey}`, name)
    flash("Profile updated")
  }

  const openSettings = (tab) => {
    setSettingsTab(tab)
    setModal("settings")
    setSidebarOpen(false)
  }

  const handleLogout = () => navigate("/logout")

  return (
    <div
      className={`app ember-chat${resizing ? " resizing" : ""}`}
      ref={pageRef}
      style={{ "--side-w": `${sideWidth}px`, "--chat-w": `${chatWidth}px` }}
    >
      <ConversationSidebar
        activeId={activeId}
        className={`${sidebarOpen ? "open" : ""} ${sidebarCollapsed ? "hide" : ""}`}
        conversations={displayItems}
        displayName={displayName}
        onClose={closeSidebar}
        onDeleteConversation={handleDeleteConversation}
        onLogout={handleLogout}
        onNewConversation={handleNewConversation}
        onOpenProfile={() => openSettings("account")}
        onOpenSettings={() => openSettings("appearance")}
        onOpenSidebar={openSidebar}
        onRenameConversation={handleRenameConversation}
        onSelectConversation={handleSelectConversation}
        onResizing={setResizing}
        onTogglePinConversation={handleTogglePinConversation}
        onWidthChange={setSideWidth}
        user={{ ...user, avatar }}
        width={sideWidth}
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
          <h1 className="title">{displayedConversation?.title || "New chat"}</h1>
          {displayedConversation && !displayedConversation.id.startsWith("pending-") && (
            <div className="top-title-actions" ref={titleMenuRef}>
              <button aria-label="Conversation options" aria-expanded={titleMenuOpen} aria-haspopup="menu" className="icon-button" onClick={() => setTitleMenuOpen((open) => !open)} type="button"><MoreHorizontal size={19} /></button>
              {titleMenuOpen && <div className="title-menu" role="menu">
                <button onClick={() => { setTitleMenuOpen(false); setModal("rename") }} role="menuitem" type="button"><Pencil size={15} /> Rename</button>
                <button onClick={() => { setTitleMenuOpen(false); handleTogglePinConversation(displayedConversation.id) }} role="menuitem" type="button"><Pin size={15} /> {displayedConversation.pinned ? "Unpin" : "Pin to top"}</button>
                <button onClick={() => { setTitleMenuOpen(false); handleDeleteConversation(displayedConversation) }} role="menuitem" type="button"><Trash2 size={15} /> Delete</button>
              </div>}
            </div>
          )}
        </header>

        <div className="scroll" onScroll={handleScroll} ref={scrollRef}>
          {activeConversation?.messages.length ? (
            <>
              <MessageThread conversation={displayedConversation} typing={sendingId === activeId} />
              <div className="bottom-anchor" ref={bottomRef} />
            </>
          ) : routeId ? (
            <p className="loading-chat" role="status">{conversationError ? "" : "Loading chat…"}</p>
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
                    disabled={sending}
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
            disabled={sending || loadingMessages}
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

      {modal === "rename" && displayedConversation && (
        <Modal onClose={() => setModal(null)} title="Rename conversation">
          <h3>Rename conversation</h3>
          <label className="field">
            Chat name
            <span className="in"><input autoFocus defaultValue={displayedConversation.title} maxLength={100} id="conversation-title-input" /></span>
          </label>
          <div className="actions"><button className="btn" onClick={() => setModal(null)} type="button">Cancel</button><button className="btn solid" onClick={() => { const value = document.getElementById("conversation-title-input")?.value?.trim(); if (value) handleRenameConversation(displayedConversation.id, value); setModal(null) }} type="button">Save</button></div>
        </Modal>
      )}

      {modal === "settings" && (
        <SettingsDialog
          avatar={avatar}
          displayName={displayName}
          email={user?.email}
          initialTab={settingsTab}
          onAvatarChange={handleAvatarChange}
          onClose={() => setModal(null)}
          onLogout={handleLogout}
          onRemoveAvatar={handleRemoveAvatar}
          onSaveName={handleSaveName}
          preferences={preferences}
          setPreference={setPreference}
          avatarBusy={avatarBusy}
        />
      )}

      {toast && <Toast key={toast} message={toast} onDismiss={preferences.popups === "keep" ? () => setToast("") : undefined} />}
    </div>
  )
}
