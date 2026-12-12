import { prefersReducedMotion } from "../../../../app/preferences.js"
import { useLayoutEffect, useRef } from "react"
import { ArrowUp } from "lucide-react"
import gsap from "gsap"

export default function ChatComposer({ draft, focusToken = 0, onDraftChange, onSend, disabled = false }) {
  const textareaRef = useRef(null)
  const sendRef = useRef(null)
  const hasText = Boolean(draft.trim())

  // The send button pops in when there is something to send.
  useLayoutEffect(() => {
    if (!hasText || !sendRef.current || prefersReducedMotion()) return undefined
    const context = gsap.context(() => {
      gsap.from(sendRef.current, { scale: 0.8, duration: 0.35, ease: "back.out(2.5)" })
    })
    return () => context.revert()
  }, [hasText])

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
    if (sendRef.current && !prefersReducedMotion()) {
      gsap.fromTo(sendRef.current, { scale: 0.85 }, { scale: 1, duration: 0.4, ease: "back.out(3)", clearProps: "transform" })
    }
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
          ref={sendRef}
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
