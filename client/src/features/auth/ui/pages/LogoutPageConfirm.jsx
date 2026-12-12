import { prefersReducedMotion } from "../../../../app/preferences.js"
import { useEffect, useLayoutEffect, useRef, useState } from "react"
import gsap from "gsap"

const FLAME =
  "M104 14C118 52 156 84 156 126C156 156 132 180 100 180C68 180 44 156 44 124C44 98 58 80 72 64C76 80 84 90 92 92C100 70 98 40 104 14ZM100 112C108 126 122 134 122 150C122 160 112 167 100 167C88 167 78 160 78 150C78 134 92 126 100 112Z"


export default function LogoutConfirmation({ onConfirm, onCancel, userEmail }) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const pageRef = useRef(null)
  const cancelRef = useRef(null)

  useLayoutEffect(() => {
    if (prefersReducedMotion()) return undefined
    const context = gsap.context(() => {
      gsap.from(".lo-mark", { opacity: 0, y: 16, scale: 0.85, duration: 0.7, ease: "back.out(1.6)" })
      gsap.from(".lo-title, .lo-sub, .lo-actions", { opacity: 0, y: 14, duration: 0.55, stagger: 0.09, delay: 0.15, ease: "power3.out" })
    }, pageRef)
    return () => context.revert()
  }, [])

  useEffect(() => {
    cancelRef.current?.focus()
  }, [])

  const cancel = () => {
    if (loading) return
    if (prefersReducedMotion()) return onCancel?.()
    gsap.to(".lo-col", { opacity: 0, y: -8, duration: 0.22, ease: "power2.in", onComplete: () => onCancel?.() })
  }

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === "Escape") cancel()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  })

  const confirm = async () => {
    setError("")
    setLoading(true)
    try {
      await onConfirm?.()
    } catch (err) {
      setError(err?.message || "Couldn't log you out. Please try again.")
      setLoading(false)
      if (!prefersReducedMotion()) gsap.fromTo(".lo-col", { x: -8 }, { x: 0, duration: 0.5, ease: "elastic.out(1, 0.35)", clearProps: "transform" })
    }
  }

  return (
    <main className="lo-page" ref={pageRef}>
      <section aria-labelledby="lo-title" className="lo-col">
        <svg aria-hidden="true" className="lo-mark" viewBox="40 10 120 174">
          <path d={FLAME} fill="currentColor" fillRule="evenodd" />
        </svg>
        <h1 className="lo-title" id="lo-title">Log out?</h1>
        <p className="lo-sub">
          {userEmail ? <>Signed in as <span className="lo-email">{userEmail}</span>.</> : "You can log back in any time."}
        </p>

        <div className="lo-actions">
          <button className="lo-btn lo-btn--ghost" disabled={loading} onClick={cancel} ref={cancelRef} type="button">
            Cancel
          </button>
          <button aria-busy={loading} className="lo-btn lo-btn--solid" disabled={loading} onClick={confirm} type="button">
            {loading ? "Logging out…" : "Log out"}
          </button>
        </div>

        <p className="lo-error" role="alert">{error}</p>
      </section>
    </main>
  )
}
