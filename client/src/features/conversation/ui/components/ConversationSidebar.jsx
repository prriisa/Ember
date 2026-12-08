import { useEffect, useMemo, useRef, useState } from "react"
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
import { NavLink } from "react-router-dom"

function ConversationItem({
  active,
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
    <div className={`row${active ? " on" : ""}${menuOpen ? " menu-open" : ""}`}>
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
        <div
          className="menu"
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
        </div>
      )}
    </div>
  )
}

export default function ConversationSidebar({
  activeId,
  className = "",
  conversations,
  displayName,
  disabled,
  onClose,
  onDeleteConversation,
  onLogout,
  onNewConversation,
  onOpenProfile,
  onOpenSettings,
  onOpenSidebar,
  onRenameConversation,
  onSelectConversation,
  onTogglePinConversation,
  user
}) {
  const [query, setQuery] = useState("")
  const [chatMenu, setChatMenu] = useState(null)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [renamingId, setRenamingId] = useState(null)
  const sidebarRef = useRef(null)
  const searchRef = useRef(null)

  const filteredConversations = useMemo(
    () => conversations.filter((item) =>
      item.title.toLowerCase().includes(query.trim().toLowerCase())
    ),
    [conversations, query]
  )

  const pinnedConversations = filteredConversations.filter((item) => item.pinned)
  const recentConversations = filteredConversations.filter((item) => !item.pinned)
  const initials = displayName
    ?.split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase() || "E"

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
          conversation={conversation}
          key={conversation.id}
          menuOpen={chatMenu?.id === conversation.id}
          menuStyle={chatMenu ? { left: chatMenu.left, top: chatMenu.top } : undefined}
          onDelete={(item) => {
            setChatMenu(null)
            onDeleteConversation(item)
          }}
          onMore={(id, rect) => {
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
            Ember
          </NavLink>
          <button aria-label="Close sidebar" className="ib close-sidebar" onClick={onClose} type="button">
            <X size={18} />
          </button>
        </div>

        <button className="newchat" disabled={disabled} onClick={onNewConversation} type="button">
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
          <span className="av">{initials}</span>
          <span className="grow">
            <span>{displayName || user?.name || "Ember user"}</span>
            <small>{user?.email || "Saved to your account"}</small>
          </span>
          <ChevronUp size={16} />
        </button>
        {userMenuOpen && (
          <div className="pop" onClick={(event) => event.stopPropagation()} role="menu">
            <button
              onClick={() => {
                setUserMenuOpen(false)
                onOpenProfile()
              }}
              role="menuitem"
              type="button"
            >
              <UserRound size={15} /> Edit profile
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
          </div>
        )}
      </div>
    </aside>
  )
}
