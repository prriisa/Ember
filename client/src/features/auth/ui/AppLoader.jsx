import { useEffect, useLayoutEffect, useRef, useState } from "react"
import gsap from "gsap"

const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches

/**
 * Full-screen flame loader.
 * - `ready`: flip to true when the app can be shown; the loader then lifts away.
 * - `onDone`: called after the exit animation, so the parent can unmount it.
 * - `minDuration`: shortest time (ms) the loader stays up, so a fast session check doesn't flash it.
 * Without `ready` it just loops until it is unmounted.
 */
export default function AppLoader({ label = "Preparing your space", ready, onDone, minDuration = 1400 }) {
  const rootRef = useRef(null)
  const [held, setHeld] = useState(true)

  useEffect(() => {
    const timer = window.setTimeout(() => setHeld(false), minDuration)
    return () => window.clearTimeout(timer)
  }, [minDuration])

  // Intro + endless flicker
  useLayoutEffect(() => {
    if (prefersReducedMotion()) return undefined
    const context = gsap.context(() => {
      gsap.from(".al-fire", { scale: 0.6, opacity: 0, y: 24, duration: 0.9, ease: "back.out(1.7)", transformOrigin: "50% 100%" })
      gsap.from(".al-label", { opacity: 0, y: 10, duration: 0.6, delay: 0.4 })
      gsap.to(".al-flame", { scaleY: 1.06, scaleX: 0.97, duration: 0.5, ease: "sine.inOut", repeat: -1, yoyo: true, transformOrigin: "50% 100%" })
      gsap.fromTo(".al-flame", { skewX: -2, rotation: -1 }, { skewX: 2, rotation: 1, duration: 0.83, ease: "sine.inOut", repeat: -1, yoyo: true, transformOrigin: "50% 100%" })
      gsap.fromTo(".al-halo", { scale: 0.5, opacity: 0.35 }, { scale: 1.8, opacity: 0, duration: 2.2, ease: "power1.out", repeat: -1, stagger: 1.1 })
      gsap.fromTo(".al-dots i", { opacity: 0.2 }, { opacity: 1, duration: 0.4, repeat: -1, yoyo: true, stagger: 0.15 })
    }, rootRef)
    return () => context.revert()
  }, [])

  // Outro: the flame lifts away, then the whole screen slides up
  const exiting = ready && !held
  useEffect(() => {
    if (!exiting) return undefined
    if (prefersReducedMotion()) {
      onDone?.()
      return undefined
    }
    const context = gsap.context(() => {
      gsap.timeline({ onComplete: () => onDone?.() })
        .to(".al-fire", { scale: 1.15, opacity: 0, y: -10, duration: 0.5, ease: "power2.in", overwrite: "auto" })
        .to(".al-label", { opacity: 0, duration: 0.3 }, "<")
        .to(rootRef.current, { yPercent: -100, duration: 0.75, ease: "power4.inOut" }, "-=0.1")
    }, rootRef)
    return () => context.revert()
  }, [exiting]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <main aria-live="polite" className="al-page" ref={rootRef} role="status">
      <div className="al-fire">
        <span className="al-halo" />
        <span className="al-halo" />
        <svg aria-hidden="true" className="al-flame" viewBox="40 10 120 174" xmlns="http://www.w3.org/2000/svg">
          <path
            d="M104 14C118 52 156 84 156 126C156 156 132 180 100 180C68 180 44 156 44 124C44 98 58 80 72 64C76 80 84 90 92 92C100 70 98 40 104 14ZM100 112C108 126 122 134 122 150C122 160 112 167 100 167C88 167 78 160 78 150C78 134 92 126 100 112Z"
            fill="currentColor"
            fillRule="evenodd"
          />
        </svg>
      </div>
      <p className="al-label">
        {label}
        <span aria-hidden="true" className="al-dots"><i>.</i><i>.</i><i>.</i></span>
      </p>
    </main>
  )
}
