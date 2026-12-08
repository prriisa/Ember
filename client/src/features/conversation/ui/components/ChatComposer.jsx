import { useLayoutEffect, useRef } from "react"
import { ArrowUp } from "lucide-react"

export default function ChatComposer({ draft, focusToken = 0, onDraftChange, onSend, disabled = false }) {
  const textareaRef = useRef(null)

  useLayoutEffect(() => {
    if (!textareaRef.current) return
    textareaRef.current.style.height = "auto"
    textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 160)}px`
  }, [draft])

  useLayoutEffect(() => {
    if (focusToken) textareaRef.current?.focus()
  }, [focusToken])

  const submit = async (event) => {
    event.preventDefault()
    if (!draft.trim() || disabled) return
    const saved = await onSend(draft)
    if (saved) {
      onDraftChange("")
      if (textareaRef.current)       textareaRef.current.style.height = "auto"
    }
  }

  const handleKeyDown = (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault()
      event.currentTarget.form?.requestSubmit()
    }
  }

  const resize = (event) => {
    onDraftChange(event.target.value)
    event.target.style.height = "auto"
    event.target.style.height = `${Math.min(event.target.scrollHeight, 160)}px`
  }

  return (
    <div className="composer">
      <form className="box" onSubmit={submit}>
        <textarea
          aria-label="Message Ember"
          disabled={disabled}
          maxLength={8000}
          onChange={resize}
          onKeyDown={handleKeyDown}
          placeholder="Message Ember…"
          ref={textareaRef}
          rows={1}
          value={draft}
        />
        <button
          aria-label="Send message"
          className="send"
          disabled={!draft.trim() || disabled}
          type="submit"
        >
          <ArrowUp size={18} strokeWidth={2.2} />
        </button>
      </form>
      <p className="note">Ember can make mistakes. Check important information.</p>
    </div>
  )
}
