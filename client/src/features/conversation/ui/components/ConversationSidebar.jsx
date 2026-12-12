import { prefersReducedMotion } from "../../../../app/preferences.js"
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import {
  ChevronUp,
  LogOut,
  MoreHorizontal,
  Pencil,
  Pin,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
  UserRound,
  X
} from "lucide-react"
import gsap from "gsap"
import { NavLink } from "react-router-dom"
import { useEnter } from "../../../../app/useEnter.js"
import { SIDEBAR, clampWidth } from "../layout.js"

function Animated({ enter, ...props }) {
  const ref = useEnter(enter)
  return <div ref={ref} {...props} />
}

function ConversationItem({
  active,
  animateIn,
  conversation,
  menuOpen,
  menuStyle,
  onMore,
  onOpen,
  onRename,
  onTogglePin,
  onDelete,
  renaming
}) {
  const [title, setTitle] = useState(conversation.title)
  const inputRef = useRef(null)
  const finishedRef = useRef(false)
  const canDelete = !conversation.id.startsWith("pending-")
  const rowRef = useEnter({ opacity: 0, x: -18, duration: 0.4, ease: "power3.out" }, animateIn)

  useEffect(() => setTitle(conversation.title), [conversation.title])

  useEffect(() => {
    if (renaming) {
      finishedRef.current = false
      inputRef.current?.focus()
      inputRef.current?.select()
    }
  }, [renaming])

  const finishRename = (save) => {
    if (finishedRef.current) return
    finishedRef.current = true
    onRename(conversation.id, save ? title.trim() : null)
  }

  return (
    <div
      className={`row${active ? " on" : ""}${menuOpen ? " menu-open" : ""}`}
      data-conversation-id={conversation.id}
      ref={rowRef}
    >
      {renaming ? (
        <input
          aria-label="Conversation title"
          className="rename"
          maxLength={100}
          onBlur={() => finishRename(true)}
          onChange={(event) => setTitle(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault()
              finishRename(true)
              event.currentTarget.blur()
            }
            if (event.key === "Escape") {
              event.preventDefault()
              finishRename(false)
              event.currentTarget.blur()
            }
          }}
          ref={inputRef}
          value={title}
        />
      ) : (
        <>
          <button
            aria-current={active ? "page" : undefined}
            className="chat"
            onClick={() => onOpen(conversation.id)}
            title={conversation.title}
            type="button"
          >
            {conversation.pinned && <Pin aria-label="Pinned" size={13} />}
            <span>{conversation.title}</span>
          </button>
          <button
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            aria-label={`More options for ${conversation.title}`}
            className="more"
            onClick={(event) => onMore(conversation.id, event.currentTarget.getBoundingClientRect())}
            type="button"
          >
            <MoreHorizontal size={17} />
          </button>
        </>
      )}
      {menuOpen && (
        <Animated
          className="menu"
          enter={{ opacity: 0, y: -6, scale: 0.96, duration: 0.2, ease: "power3.out" }}
          onClick={(event) => event.stopPropagation()}
          role="menu"
          style={menuStyle}
        >
          <button onClick={() => onRename(conversation.id)} role="menuitem" type="button">
            <Pencil size={15} /> Rename
          </button>
          <button onClick={() => onTogglePin(conversation.id)} role="menuitem" type="button">
            <Pin size={15} /> {conversation.pinned ? "Unpin" : "Pin to top"}
          </button>
          {canDelete && (
            <button onClick={() => onDelete(conversation)} role="menuitem" type="button">
              <Trash2 size={15} /> Delete
            </button>
          )}
        </Animated>
      )}
    </div>
  )
}

export default function ConversationSidebar({
  activeId,
  className = "",
  conversations,
  displayName,
  onClose,
  onDeleteConversation,
  onLogout,
  onNewConversation,
  onOpenProfile,
  onOpenSettings,
  onOpenSidebar,
  onRenameConversation,
  onResizing,
  onWidthChange,
  onSelectConversation,
  onTogglePinConversation,
  user,
  width = SIDEBAR.default
}) {
  const [query, setQuery] = useState("")
  const [chatMenu, setChatMenu] = useState(null)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [renamingId, setRenamingId] = useState(null)
  const sidebarRef = useRef(null)
  const searchRef = useRef(null)
  const seenIdsRef = useRef(new Set())

  const filteredConversations = useMemo(
    () => conversations.filter((item) =>
      item.title.toLowerCase().includes(query.trim().toLowerCase())
    ),
    [conversations, query]
  )

  const pinnedConversations = filteredConversations.filter((item) => item.pinned)
  const recentConversations = filteredConversations.filter((item) => !item.pinned)
  const firstName = (displayName || user?.name || "Ember user").trim().split(/\s+/)[0]
  const initials = firstName.charAt(0).toUpperCase() || "E"
  const avatarColor = (() => { let hash = 0; for (const char of firstName) hash = char.charCodeAt(0) + ((hash << 5) - hash); return `hsl(${Math.abs(hash) % 360} 48% 48%)` })()

  // Rows that appear after the first load (new chats) slide in; the initial list doesn't.
  useEffect(() => {
    conversations.forEach((item) => seenIdsRef.current.add(item.id))
  }, [conversations])

  useLayoutEffect(() => {
    if (prefersReducedMotion()) return undefined
    const context = gsap.context(() => {
      gsap.from(".brand, .newchat, .search, .me", { opacity: 0, x: -14, duration: 0.45, stagger: 0.06, ease: "power3.out" })
    }, sidebarRef)
    return () => context.revert()
  }, [])

  const startResize = (event) => {
    event.preventDefault()
    const handle = event.currentTarget
    const left = sidebarRef.current.getBoundingClientRect().left
    handle.setPointerCapture(event.pointerId)
    onResizing?.(true)
    const move = (moveEvent) => onWidthChange?.(clampWidth(SIDEBAR, moveEvent.clientX - left))
    const end = () => {
      handle.removeEventListener("pointermove", move)
      handle.removeEventListener("pointerup", end)
      handle.removeEventListener("pointercancel", end)
      onResizing?.(false)
    }
    handle.addEventListener("pointermove", move)
    handle.addEventListener("pointerup", end)
    handle.addEventListener("pointercancel", end)
  }

  const resizeWithKeys = (event) => {
    const step = event.shiftKey ? 32 : 12
    if (event.key === "ArrowLeft") onWidthChange?.(clampWidth(SIDEBAR, width - step))
    else if (event.key === "ArrowRight") onWidthChange?.(clampWidth(SIDEBAR, width + step))
    else return
    event.preventDefault()
  }

  useEffect(() => {
    const handleClick = (event) => {
      if (!sidebarRef.current?.contains(event.target)) {
        setChatMenu(null)
        setUserMenuOpen(false)
      }
    }
    document.addEventListener("click", handleClick)
    return () => document.removeEventListener("click", handleClick)
  }, [])

  useEffect(() => {
    const focusSearch = (event) => {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== "f") return
      event.preventDefault()
      const mobile = window.matchMedia("(max-width: 1023px)").matches
      const hidden = className.split(/\s+/).includes("hide")
      const closedOnMobile = mobile && !className.split(/\s+/).includes("open")
      if (hidden || closedOnMobile) {
        onOpenSidebar()
        window.requestAnimationFrame(() => searchRef.current?.focus())
      } else {
        searchRef.current?.focus()
      }
    }
    window.addEventListener("keydown", focusSearch)
    return () => window.removeEventListener("keydown", focusSearch)
  }, [className, onOpenSidebar])

  const startRename = (id) => {
    setRenamingId(id)
    setChatMenu(null)
  }

  const finishRename = (id, title) => {
    setRenamingId(null)
    if (title?.trim()) onRenameConversation(id, title.trim())
  }

  const renderGroup = (label, items) => items.length > 0 && (
    <div key={label}>
      <div className="group">{label}</div>
      {items.map((conversation) => (
        <ConversationItem
          active={activeId === conversation.id}
          animateIn={seenIdsRef.current.size > 0 && !seenIdsRef.current.has(conversation.id)}
          conversation={conversation}
          key={conversation.id}
          menuOpen={chatMenu?.id === conversation.id}
          menuStyle={chatMenu ? { left: chatMenu.left, top: chatMenu.top } : undefined}
          onDelete={(item) => {
            setChatMenu(null)
            onDeleteConversation(item)
          }}
          onMore={(id, rect) => {
            setUserMenuOpen(false)
            const menuWidth = 176
            setChatMenu((current) => current?.id === id
              ? null
              : {
                  id,
                  left: Math.max(8, Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - 8)),
                  top: Math.min(rect.bottom + 4, window.innerHeight - 150)
                })
          }}
          onOpen={(id) => {
            setChatMenu(null)
            onSelectConversation(id)
            if (window.matchMedia("(max-width: 1023px)").matches) onClose()
          }}
          onRename={(id, title) => {
            if (typeof title === "string") finishRename(id, title)
            else startRename(id)
          }}
          onTogglePin={(id) => {
            setChatMenu(null)
            onTogglePinConversation(id)
          }}
          renaming={renamingId === conversation.id}
        />
      ))}
    </div>
  )

  return (
    <aside className={`side ${className}`} ref={sidebarRef}>
      <div className="side-in">
        <div className="brand">
          <NavLink aria-label="Ember home" className="home-brand" to="/conversation/new">
            <span className="sidebar-brand-flame"><svg aria-hidden="true" viewBox="40 10 130 175"><path d="M104 14C118 52 156 84 156 126C156 156 132 180 100 180C68 180 44 156 44 124C44 98 58 80 72 64C76 80 84 90 92 92C100 70 98 40 104 14ZM100 112C108 126 122 134 122 150C122 160 112 167 100 167C88 167 78 160 78 150C78 134 92 126 100 112Z" fill="currentColor" fillRule="evenodd" /></svg></span> Ember
          </NavLink>
          <button aria-label="Close sidebar" className="ib close-sidebar" onClick={onClose} type="button">
            <X size={18} />
          </button>
        </div>

        <button className="newchat" onClick={onNewConversation} type="button">
          <Plus size={16} strokeWidth={2} />
          New chat
        </button>

        <label className="search">
          <Search aria-hidden="true" className="search-icon" size={15} />
          <input
            aria-label="Search conversations"
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search conversations"
            ref={searchRef}
            value={query}
          />
          {query && (
            <button aria-label="Clear search" onClick={() => setQuery("")} type="button">
              <X size={14} />
            </button>
          )}
        </label>

        <nav aria-label="Conversations" className="chats">
          {filteredConversations.length === 0 && (
            <p className="empty">
              {query ? "No chats match your search." : "No chats yet. Start a new one."}
            </p>
          )}
          {renderGroup("Pinned", pinnedConversations)}
          {renderGroup(query.trim() ? "Results" : "Recent", recentConversations)}
        </nav>

        <button
          aria-expanded={userMenuOpen}
          aria-haspopup="menu"
          className="me"
          onClick={() => {
            setUserMenuOpen((open) => !open)
            setChatMenu(null)
          }}
          type="button"
        >
          <span className="av" style={user?.avatar ? { backgroundImage: `url(${user.avatar})` } : { backgroundColor: avatarColor, color: "#fff" }}>{!user?.avatar && initials}</span>
          <span className="grow">
            <span>{displayName || user?.name || "Ember user"}</span>
            <small>{user?.email || "Saved to your account"}</small>
          </span>
          <ChevronUp size={16} />
        </button>
        {userMenuOpen && (
          <Animated
            className="pop"
            enter={{ opacity: 0, y: 10, scale: 0.96, duration: 0.25, ease: "power3.out" }}
            onClick={(event) => event.stopPropagation()}
            role="menu"
          >
            <button
              onClick={() => {
                setUserMenuOpen(false)
                onOpenProfile()
              }}
              role="menuitem"
              type="button"
            >
              <UserRound size={15} /> Account
            </button>
            <button
              onClick={() => {
                setUserMenuOpen(false)
                onOpenSettings()
              }}
              role="menuitem"
              type="button"
            >
              <SlidersHorizontal size={15} /> Settings
            </button>
            <hr />
            <button onClick={onLogout} role="menuitem" type="button">
              <LogOut size={15} /> Log out
            </button>
          </Animated>
        )}

        <div
          aria-label="Resize sidebar"
          aria-orientation="vertical"
          aria-valuemax={SIDEBAR.max}
          aria-valuemin={SIDEBAR.min}
          aria-valuenow={width}
          className="side-resizer"
          onDoubleClick={() => onWidthChange?.(SIDEBAR.default)}
          onKeyDown={resizeWithKeys}
          onPointerDown={startResize}
          role="separator"
          tabIndex={0}
          title="Drag to resize, double-click to reset"
        />
      </div>
    </aside>
  )
}
