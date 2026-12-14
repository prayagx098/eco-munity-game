/** What overloading really does: smoke for a few seconds, then the part is dead until a new one goes in. */
import { useEffect, useRef, useState } from 'react'
import { sfx } from '../../../audio/audio'
import { POWER } from '../../../state/freeBuild'
import type { Sim } from '../../../state/circuit'

/** how long each can take it: a bare LED goes quickly, a shorted battery takes longer to cook */
const LED_MS = 3000
const SUPPLY_MS = 6000

export function useBurnout() {
  const [dead, setDead] = useState<ReadonlySet<string>>(new Set())
  const timers = useRef(new Map<string, number>())
  useEffect(() => {
    const t = timers.current
    return () => {
      t.forEach((id) => window.clearTimeout(id))
      // forget them too, so a fault that is still there gets a new countdown
      t.clear()
    }
  }, [])
  /** tell it what the circuit is doing now; anything left overloaded long enough dies */
  const useWatch = (parts: { id: string; good: string }[], sim: Sim | undefined) => {
    const over = parts.filter((p) => sim?.readings[p.id]?.over)
    const key = over.map((p) => p.id).join()
    useEffect(() => {
      // the fault was taken away in time
      for (const [id, timer] of timers.current)
        if (!over.some((p) => p.id === id)) {
          window.clearTimeout(timer)
          timers.current.delete(id)
        }
      for (const p of over) {
        if (timers.current.has(p.id)) continue
        timers.current.set(
          p.id,
          window.setTimeout(
            () => {
              timers.current.delete(p.id)
              sfx('wrong')
              setDead((d) => new Set(d).add(p.id))
            },
            POWER.includes(p.good) ? SUPPLY_MS : LED_MS,
          ),
        )
      }
      // the key lists every part that is overloaded
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [key])
  }
  /** put a new one in (or forget all of them) */
  const replace = (id?: string) => {
    if (id) sfx('plant')
    setDead((d) => new Set(id ? [...d].filter((x) => x !== id) : []))
  }
  return { dead, replace, useWatch }
}

/** what to tell the student about what has just happened */
export function burnText(parts: { id: string; good: string }[], dead: ReadonlySet<string>) {
  const gone = parts.filter((p) => dead.has(p.id))
  if (!gone.length) return null
  return gone.some((p) => POWER.includes(p.good))
    ? 'The supply cooked itself: its + and − were joined with nothing in between. Fix the wiring, then put in a new one.'
    : 'The LED burnt out: nothing was limiting the current. Add a resistor in its loop, then put in a new one.'
}
