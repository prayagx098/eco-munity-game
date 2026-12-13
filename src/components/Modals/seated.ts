import { useSettings } from '../../state/settings'

/** A table's window waits for the camera to arrive, then fades in over the same view of the room */
export function useSeated() {
  const calm = useSettings((s) => s.access.reducedMotion)
  return { initial: { opacity: calm ? 1 : 0 }, animate: { opacity: 1 }, transition: { delay: calm ? 0 : 0.6, duration: calm ? 0 : 0.35 } }
}
