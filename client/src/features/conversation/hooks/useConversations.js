import { useCallback, useEffect } from "react"
import { useDispatch, useSelector, useStore } from "react-redux"
import {
  deleteConversationRequest,
  extractAssistantText,
  getConversationError,
  getConversationsRequest,
  getMessagesRequest,
  isConversationUnauthorized,
  sendMessageStream
} from "../api/conversationApi.js"
import { refreshRequest } from "../../auth/api/authApi.js"
import { sessionEnded, sessionStarted } from "../../auth/state/authSlice.js"
import {
  conversationDeleted,
  conversationErrorCleared,
  conversationFailed,
  conversationMessagesLoaded,
  conversationSelected,
  conversationUpserted,
  listFailed,
  listLoaded,
  listRequested,
  sendingChanged
} from "../state/conversationSlice.js"

const createId = () => window.crypto.randomUUID()

export function useConversations() {
  const dispatch = useDispatch()
  const store = useStore()
  const state = useSelector((root) => root.conversations)
  const signedIn = useSelector((root) => Boolean(root.auth.accessToken))

  const refreshSession = useCallback(async () => {
    try {
      const session = await refreshRequest()
      dispatch(sessionStarted(session))
      return session
    } catch (error) {
      dispatch(sessionEnded())
      throw error
    }
  }, [dispatch])

  const withAuth = useCallback(async (request) => {
    try {
      return await request(store.getState().auth.accessToken)
    } catch (error) {
      if (!isConversationUnauthorized(error)) throw error
      const session = await refreshSession()
      return request(session.accessToken)
    }
  }, [refreshSession, store])

  // Load the list once per sign-in. A token refresh must not reload it.
  useEffect(() => {
    if (!signedIn || store.getState().conversations.status !== "idle") return
    dispatch(listRequested())
    withAuth(getConversationsRequest)
      .then((items) => dispatch(listLoaded(items)))
      .catch((error) => dispatch(listFailed(getConversationError(error))))
  }, [dispatch, signedIn, state.status, store, withAuth])

  // Fetch messages only for the chat that is open.
  const active = state.items.find((item) => item.id === state.activeId) ?? null
  const needsMessages = Boolean(active && !active.messagesLoaded && !active.id.startsWith("pending-"))

  useEffect(() => {
    if (!needsMessages) return
    const id = state.activeId
    withAuth((token) => getMessagesRequest(token, id))
      .then((messages) => dispatch(conversationMessagesLoaded({ id, messages })))
      .catch((error) => dispatch(conversationFailed(getConversationError(error))))
  }, [dispatch, needsMessages, state.activeId, withAuth])

  const selectConversation = useCallback((id) => dispatch(conversationSelected(id)), [dispatch])

  /**
   * Sends a message in the open chat (or starts one from the New chat screen).
   * `onCreated(id)` runs when the server assigns an id and the user is still viewing that chat.
   */
  const sendMessage = useCallback(async (content, { onCreated } = {}) => {
    const text = content.trim()
    const snapshot = store.getState()
    const { conversations, auth } = snapshot
    if (!text || conversations.sendingId) return false
    if (!auth.accessToken) {
      dispatch(conversationFailed("Your session is unavailable. Please sign in again."))
      return false
    }

    const owner = auth.user
    const sameAccount = () => store.getState().auth.user?.email === owner?.email
    const existing = conversations.items.find((item) => item.id === conversations.activeId) ?? null
    const serverId = existing && !existing.id.startsWith("pending-") ? existing.id : null
    const createdAt = new Date().toISOString()

    let live = {
      id: serverId || `pending-${createId()}`,
      title: existing?.title || text.slice(0, 48),
      messages: [...(existing?.messages || []), { id: createId(), role: "user", content: text, createdAt }],
      messagesLoaded: true,
      updatedAt: createdAt
    }
    const sentMessages = live.messages
    const assistantId = `assistant-${createId()}`
    let raw = ""

    const save = (changes) => {
      if (!sameAccount()) return
      const previousId = live.id
      live = { ...live, ...changes, updatedAt: new Date().toISOString() }
      dispatch(conversationUpserted({ conversation: live, previousId }))
    }

    dispatch(conversationUpserted({ conversation: live }))
    if (!serverId) dispatch(conversationSelected(live.id))
    dispatch(sendingChanged(live.id))
    dispatch(conversationErrorCleared())

    try {
      await sendMessageStream({
        accessToken: auth.accessToken,
        content: text,
        conversationId: serverId,
        onRefresh: refreshSession,
        onEvent: (event) => {
          if (event.conversationId) {
            const id = String(event.conversationId)
            const isNew = id !== live.id
            const viewing = store.getState().conversations.activeId === live.id
            save({ id, title: event.title || live.title })
            if (isNew && viewing) onCreated?.(id)
          }

          if (event.chunk === undefined) return
          const chunk = typeof event.chunk === "string" ? event.chunk : extractAssistantText(event.chunk)
          if (!chunk) return
          raw += chunk
          const serialized = /^\s*\{\s*"(?:type|data|kwargs)"\s*:/.test(raw)
          const answer = extractAssistantText(raw)
          if (!answer || (serialized && answer === raw)) return
          save({
            messages: [...sentMessages, { id: assistantId, role: "assistant", content: answer, createdAt }]
          })
        }
      })
      return true
    } catch (error) {
      if (sameAccount()) {
        // Nothing reached the server: undo the optimistic update so a retry doesn't duplicate it.
        if (!raw && live.id.startsWith("pending-")) dispatch(conversationDeleted(live.id))
        else if (!raw) save({ messages: sentMessages.slice(0, -1) })
        dispatch(conversationFailed(getConversationError(error)))
      }
      return false
    } finally {
      dispatch(sendingChanged(null))
    }
  }, [dispatch, refreshSession, store])

  const deleteConversation = useCallback(async (id) => {
    try {
      await withAuth((token) => deleteConversationRequest(token, id))
    } catch (error) {
      dispatch(conversationFailed(getConversationError(error)))
      return false
    }
    dispatch(conversationDeleted(id))
    return true
  }, [dispatch, withAuth])

  const clearError = useCallback(() => dispatch(conversationErrorCleared()), [dispatch])

  return {
    ...state,
    activeConversation: active,
    loadingMessages: needsMessages && !state.error,
    selectConversation,
    sendMessage,
    deleteConversation,
    clearError
  }
}
