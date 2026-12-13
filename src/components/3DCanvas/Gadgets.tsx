import { useEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { Mesh } from 'three'
import { sfx } from '../../audio/audio'
import { dayPhase, useGame } from '../../state/gameStore'
import { evalRules, type Built, type Scenario } from '../../state/projects'
import { MAKER_PADS, MAKER_YARD, distToRect } from '../../state/world'
import { bodies, env, npcPositions, player, remotePlayers } from '../../state/sceneRegistry'
import { projectDef } from '../../state/freeBuild'
import { YardModel, type Live } from '../studio/YardModel'

/** what the real town looks like to this project's sensors right now */
function sense(x: number, z: number, every: number): Scenario {
  let closest = Math.hypot(player.x - x, player.z - z)
  for (const n of npcPositions.values()) closest = Math.min(closest, Math.hypot(n.x - x, n.z - z))
  for (const o of remotePlayers.values()) closest = Math.min(closest, Math.hypot(o.x - x, o.z - z))
  const t = performance.now() / 1000
  const hour = (6 + dayPhase(useGame.getState().clock) * 24) % 24
  const wet = env.rain > 0.2
  return {
    dark: env.night > 0.5,
    near: closest < 4,
    // standing right next to it works its button, switch, pad or door
    pressed: closest < 1.8,
    touched: closest < 1.8,
    on: closest < 3,
    open: closest < 2.5,
    loud: closest < 4 && player.moving,
    rain: wet,
    drySoil: !wet,
    hot: !wet && hour > 10 && hour < 16,
    windy: env.wind > 0.5,
    full: wet || t % 24 > 16,
    smoke: t % 30 > 24,
    timer: t % (2 * every) < every,
  }
}

function Gadget({ b }: { b: Built }) {
  const def = projectDef(b.def)!
  const [x, z] = MAKER_PADS[b.pad ?? 0]
  const status = useRef<Mesh>(null)
  const live = useRef<Live>({ acts: [], sun: 0 })
  const last = useRef(0)
  useEffect(() => {
    const key = `gadget-${b.id}`
    bodies.set(key, { x, z, r: 0.65 })
    return () => void bodies.delete(key)
  }, [b.id, x, z])
  useFrame(() => {
    const hour = (6 + dayPhase(useGame.getState().clock) * 24) % 24
    const acts = evalRules(b.prog, sense(x, z, b.prog.every))
    live.current.acts = acts
    live.current.sun = THREE.MathUtils.clamp(((hour - 6) / 12) * 160 - 80, -80, 80)
    if (status.current) (status.current.material as THREE.MeshStandardMaterial).emissiveIntensity = acts.length ? 1.6 : 0.1
    const t = performance.now() / 1000
    if (acts.includes('beep') && t - last.current > 0.8) {
      last.current = t
      if (Math.hypot(player.x - x, player.z - z) < 22) sfx('bell')
    }
  })
  return (
    <group position={[x, 0.1, z]}>
      <YardModel def={def} live={live} />
      {/* status LED: green while the program is doing something */}
      <mesh ref={status} position={[0.52, 0.14, -0.46]}>
        <sphereGeometry args={[0.05, 10, 8]} />
        <meshStandardMaterial color="#4ade80" emissive="#22ff88" emissiveIntensity={0.1} />
      </mesh>
    </group>
  )
}

/** The projects students chose to show in the Maker Yard, running their own code live */
export function Gadgets() {
  const projects = useGame((s) => s.wallet.projects)
  const remotes = useGame((s) => s.remotes)
  const away = useRef(0)
  // walk away from the yard for a while and your projects go back on the shelf, so pads never stay blocked
  useFrame((_, dt) => {
    const st = useGame.getState()
    if (!st.wallet.projects.some((p) => p.pad !== null)) {
      away.current = 0
      return
    }
    away.current = distToRect(player.x, player.z, MAKER_YARD) > 30 ? away.current + dt : 0
    if (away.current > 20) {
      away.current = 0
      for (const p of st.wallet.projects) if (p.pad !== null) st.takeProject(p.id)
      st.pushToast({ kind: 'info', emoji: '📁', title: 'Projects tidied away', text: 'You left the Maker Yard, so your projects went back on your shelf.' })
    }
  })
  return (
    <group>
      {projects
        .filter((p) => p.pad !== null && projectDef(p.def))
        .map((p) => (
          <Gadget key={p.id} b={p} />
        ))}
      {/* projects other players put in the yard */}
      {Object.entries(remotes).flatMap(([rid, r]) =>
        (r.yard ?? []).filter((y) => projectDef(y.def)).map((y) => <Gadget key={`${rid}-${y.pad}`} b={{ id: `${rid}-${y.pad}`, def: y.def, pad: y.pad, prog: y.prog }} />),
      )}
    </group>
  )
}
