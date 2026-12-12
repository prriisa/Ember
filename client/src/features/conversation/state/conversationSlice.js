import { createSlice } from "@reduxjs/toolkit"
import { sessionEnded } from "../../auth/state/authSlice.js"

const initialState = {
  items: [],
  activeId: null, // null means the "New chat" screen
  status: "idle", // idle | loading | ready | error
  sendingId: null,
  error: null
}

const byNewest = (first, second) =>
  new Date(second.updatedAt).getTime() - new Date(first.updatedAt).getTime()

const conversationSlice = createSlice({
  name: "conversations",
  initialState,
  reducers: {
    listRequested(state) {
      state.status = "loading"
      state.error = null
    },
    listLoaded(state, action) {
      // Keep anything created locally while the list was loading. Never change the selection here.
      const known = new Set(state.items.map((item) => item.id))
      state.items = [...state.items, ...action.payload.filter((item) => !known.has(item.id))].sort(byNewest)
      state.status = "ready"
    },
    listFailed(state, action) {
      state.status = "error"
      state.error = action.payload
    },
    conversationUpserted(state, action) {
      const { conversation, previousId = conversation.id } = action.payload
      state.items = [
        conversation,
        ...state.items.filter((item) => item.id !== previousId && item.id !== conversation.id)
      ].sort(byNewest)
      if (state.activeId === previousId) state.activeId = conversation.id
      if (state.sendingId === previousId) state.sendingId = conversation.id
    },
    conversationMessagesLoaded(state, action) {
      const conversation = state.items.find((item) => item.id === action.payload.id)
      if (conversation && !conversation.messagesLoaded) {
        conversation.messages = action.payload.messages
        conversation.messagesLoaded = true
      }
    },
    conversationSelected(state, action) {
      state.activeId = action.payload
      state.error = null
    },
    sendingChanged(state, action) {
      state.sendingId = action.payload
    },
    conversationDeleted(state, action) {
      state.items = state.items.filter((item) => item.id !== action.payload)
      if (state.activeId === action.payload) state.activeId = null
      state.error = null
    },
    conversationFailed(state, action) {
      state.error = action.payload
    },
    conversationErrorCleared(state) {
      state.error = null
    }
  },
  // A new sign-in must never see the previous account's chats.
  extraReducers: (builder) => {
    builder.addCase(sessionEnded, () => initialState)
  }
})

export const {
  listRequested,
  listLoaded,
  listFailed,
  conversationUpserted,
  conversationMessagesLoaded,
  conversationSelected,
  sendingChanged,
  conversationDeleted,
  conversationFailed,
  conversationErrorCleared
} = conversationSlice.actions

export default conversationSlice.reducer
