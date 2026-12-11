import { useEffect, useLayoutEffect, useRef, useState } from "react"
import gsap from "gsap"

const FLAME =
  "M104 14C118 52 156 84 156 126C156 156 132 180 100 180C68 180 44 156 44 124C44 98 58 80 72 64C76 80 84 90 92 92C100 70 98 40 104 14ZM100 112C108 126 122 134 122 150C122 160 112 167 100 167C88 167 78 160 78 150C78 134 92 126 100 112Z"

const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches

/**
 * Minimal full-screen loader: a breathing flame and a thin sliding line.
 * - `ready`: flip to true when the app can be shown; the loader then lifts away.
 * - `onDone`: called after the exit animation so the parent can unmount it.
 * - `minDuration`: shortest time (ms) it stays up, so a fast session check doesn't flash it.
 */
export default function AppLoader({ label = "Preparing your space", ready, onDone, minDuration = 1200 }) {
  const rootRef = useRef(null)
  const [held, setHeld] = useState(true)

  useEffect(() => {
    const timer = window.setTimeout(() => setHeld(false), minDuration)
    return () => window.clearTimeout(timer)
  }, [minDuration])

  useLayoutEffect(() => {
    if (prefersReducedMotion()) return undefined
    const context = gsap.context(() => {
      gsap.from(".al-flame", { opacity: 0, y: 14, duration: 0.7, ease: "power3.out" })
      gsap.from(".al-bar, .al-label", { opacity: 0, duration: 0.5, delay: 0.3, stagger: 0.1 })
      gsap.to(".al-flame", { scale: 1.07, opacity: 0.8, duration: 1.1, ease: "sine.inOut", repeat: -1, yoyo: true, transformOrigin: "50% 100%" })
      gsap.fromTo(".al-fill", { xPercent: -100 }, { xPercent: 100, duration: 1.3, ease: "power1.inOut", repeat: -1 })
    }, rootRef)
    return () => context.revert()
  }, [])

  const exiting = ready && !held
  useEffect(() => {
    if (!exiting) return undefined
    if (prefersReducedMotion()) {
      onDone?.()
      return undefined
    }
    const context = gsap.context(() => {
      gsap.timeline({ onComplete: () => onDone?.() })
        .to(".al-content", { opacity: 0, y: -8, duration: 0.35, ease: "power2.in" })
        .to(rootRef.current, { yPercent: -100, duration: 0.7, ease: "power4.inOut" }, "-=0.05")
    }, rootRef)
    return () => context.revert()
  }, [exiting]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <main aria-live="polite" className="al-page" ref={rootRef} role="status">
      <div className="al-content">
        <svg aria-hidden="true" className="al-flame" viewBox="40 10 120 174" xmlns="http://www.w3.org/2000/svg">
          <path d={FLAME} fill="currentColor" fillRule="evenodd" />
        </svg>
        <div className="al-bar"><span className="al-fill" /></div>
        <p className="al-label">{label}</p>
      </div>
    </main>
  )
}
