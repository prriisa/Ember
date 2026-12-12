import { prefersReducedMotion } from "./preferences.js"
import { useLayoutEffect, useRef } from "react"
import gsap from "gsap"

/**
 * Plays a one-time GSAP entrance on the returned ref's element when it mounts.
 * Uses gsap.context so React StrictMode's double-mount can't leave the element stuck at its start state.
 * @param {object} vars - GSAP "from" vars, e.g. { opacity: 0, y: 12, duration: 0.3 }.
 * @param {boolean} enabled - Skip the animation when false.
 */
export function useEnter(vars, enabled = true) {
  const ref = useRef(null)

  useLayoutEffect(() => {
    const element = ref.current
    if (!enabled || !element || prefersReducedMotion()) return undefined
    const context = gsap.context(() => {
      gsap.from(element, vars)
    })
    return () => context.revert()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return ref
}
