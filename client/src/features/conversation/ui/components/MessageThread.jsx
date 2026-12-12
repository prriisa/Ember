import { useEffect, useLayoutEffect, useRef, useState } from "react"
import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"
import gsap from "gsap"
import { prefersReducedMotion } from "../../../../app/preferences.js"
import { markdownComponents } from "./MarkdownComponents.jsx"
import { Check, Copy } from "lucide-react"

const BASE_CPS = 70

function useStreamedText(text, active) {
  const [shown, setShown] = useState(active ? 0 : text.length)
  const shownRef = useRef(shown)

  useEffect(() => {
    if (!active) {
      shownRef.current = text.length
      setShown(text.length)
      return
    }

    if (shownRef.current > text.length) shownRef.current = 0

    if (prefersReducedMotion()) {
      shownRef.current = text.length
      setShown(text.length)
      return
    }

    let frame
    let last = performance.now()

    const tick = (now) => {
      const elapsed = (now - last) / 1000
      last = now

      const gap = text.length - shownRef.current
      if (gap > 0) {
        const speed = Math.max(BASE_CPS, gap * 3)
        let next = Math.min(text.length, shownRef.current + Math.max(1, Math.round(speed * elapsed)))
        while (next < text.length && !/\s/.test(text[next])) next += 1

        if (next !== shownRef.current) {
          shownRef.current = next
          setShown(next)
        }
      }

      frame = requestAnimationFrame(tick)
    }

    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [text, active])

  return active ? text.slice(0, shown) : text
}

function BotMessage({ content, streaming }) {
  const [copied, setCopied] = useState(false)
  const copyMessage = async () => {
    try { await navigator.clipboard.writeText(content); setCopied(true); window.setTimeout(() => setCopied(false), 1600) } catch { setCopied(false) }
  }
  const visible = useStreamedText(content, streaming)

  return (
    <div className="bot">
      <div className="md">
        <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
          {visible}
        </ReactMarkdown>
        {streaming && <span aria-hidden="true" className="caret" />}
      </div>
      {!streaming && content && <button aria-label={copied ? "Copied" : "Copy response"} className="copy-message" onClick={copyMessage} title={copied ? "Copied" : "Copy"} type="button">{copied ? <Check size={15} /> : <Copy size={15} />}</button>}
    </div>
  )
}

export default function MessageThread({ conversation, typing = false }) {
  const messages = conversation.messages
  const lastIndex = messages.length - 1
  const lastMessage = messages[lastIndex]
  const lastMessageRef = useRef(null)

  useLayoutEffect(() => {
    const element = lastMessageRef.current
    if (!element || prefersReducedMotion()) return

    const tween = gsap.fromTo(
      element,
      lastMessage?.role === "user" ? { autoAlpha: 0, x: 32 } : { autoAlpha: 0, y: 10 },
      { autoAlpha: 1, x: 0, y: 0, duration: 0.42, ease: "power3.out" }
    )
    return () => tween.kill()
  }, [conversation.id, lastMessage?.id])

  return (
    <div className="thread">
      {messages.map((message, index) => {
        const isLast = index === lastIndex
        const ref = isLast ? lastMessageRef : undefined

        if (message.role === "user") {
          return (
            <article className="msg user" key={message.id} ref={ref}>
              <p className="bub">{message.content}</p>
            </article>
          )
        }

        return (
          <article className="msg" key={message.id} ref={ref}>
            <BotMessage content={message.content} streaming={typing && isLast} />
          </article>
        )
      })}

      {typing && lastMessage?.role === "user" && (
        <article className="msg">
          <div aria-label="Ember is thinking" className="thinking" role="status">
            <i /><i /><i />
          </div>
        </article>
      )}
    </div>
  )
}
