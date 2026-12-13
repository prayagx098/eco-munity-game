import { useEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { Group, Mesh } from 'three'
import { sfx } from '../../audio/audio'
import { dayPhase, useGame } from '../../state/gameStore'
import { evalRules, PROJECT_BY_ID, type Act, type Built, type Scenario } from '../../state/projects'
import { MAKER_PADS, MAKER_YARD, distToRect } from '../../state/world'
import { bodies, env, npcPositions, player, remotePlayers } from '../../state/sceneRegistry'
import { Block } from './primitives'

const lerp = (a: number, b: number, k: number) => a + (b - a) * k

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
  const def = PROJECT_BY_ID[b.def]
  const [x, z] = MAKER_PADS[b.pad ?? 0]
  const kind = def.body
  const bulb = useRef<Mesh>(null)
  const glow = useRef<Mesh>(null)
  const status = useRef<Mesh>(null)
  const panel = useRef<Group>(null)
  const beacon = useRef<Mesh>(null)
  const fan = useRef<Group>(null)
  const arm = useRef<Group>(null)
  const drops = useRef<Group>(null)
  const notes = useRef<Group>(null)
  const screen = useRef<Mesh>(null)
  const last = useRef(0)
  const ang = useRef(0)
  const spin = useRef(0)
  useEffect(() => {
    const key = `gadget-${b.id}`
    bodies.set(key, { x, z, r: 0.45 })
    return () => void bodies.delete(key)
  }, [b.id, x, z])
  useFrame((_, dt) => {
    const st = useGame.getState()
    const hour = (6 + dayPhase(st.clock) * 24) % 24
    const acts = evalRules(b.prog, sense(x, z, b.prog.every))
    const does = (...a: Act[]) => a.some((v) => acts.includes(v))
    const t = performance.now() / 1000
    const blink = Math.floor(t * 3) % 2 === 0
    const busy = acts.length > 0
    if (status.current) (status.current.material as THREE.MeshStandardMaterial).emissiveIntensity = busy ? 1.6 : 0.1
    if (bulb.current) {
      const m = bulb.current.material as THREE.MeshStandardMaterial
      const lit = does('on', 'red', 'green') || (does('blink') && blink)
      const colour = does('red') ? '#ff3b30' : does('green') ? '#34d058' : '#ffd84d'
      m.emissive.set(colour)
      m.emissiveIntensity = lerp(m.emissiveIntensity, lit ? 3 : 0.05, Math.min(1, dt * 12))
      if (glow.current) {
        const g = glow.current.material as THREE.MeshBasicMaterial
        g.color.set(colour)
        g.opacity = lerp(g.opacity, lit ? 0.38 : 0, Math.min(1, dt * 10))
        glow.current.visible = g.opacity > 0.01
      }
    }
    if (panel.current) {
      const sunA = THREE.MathUtils.clamp(((hour - 6) / 12) * 160 - 80, -80, 80)
      ang.current = lerp(ang.current, does('turn') ? sunA : 0, Math.min(1, dt * 1.5))
      panel.current.rotation.z = THREE.MathUtils.degToRad(-ang.current)
    }
    if (fan.current) {
      spin.current = lerp(spin.current, does('spin') ? 9 : 0, Math.min(1, dt * 1.2))
      fan.current.rotation.z += spin.current * dt
    }
    if (arm.current) arm.current.rotation.z = lerp(arm.current.rotation.z, does('open') ? 1.35 : 0, Math.min(1, dt * 3))
    if (drops.current) {
      drops.current.visible = does('pump')
      drops.current.children.forEach((d, i) => {
        const k = (t * 1.4 + i / 7) % 1
        d.position.set(0.25 + k * 0.9, 1.15 + k * 0.5 - k * k * 1.6, ((i % 3) - 1) * 0.12)
      })
    }
    if (notes.current) {
      notes.current.visible = does('play', 'beep', 'shake')
      notes.current.children.forEach((n, i) => {
        const k = (t * 0.8 + i / 3) % 1
        n.position.set((i - 1) * 0.3 + Math.sin(t * 4 + i) * 0.08, 1.5 + k * 0.8, 0.1)
        n.scale.setScalar(Math.max(0.01, 1 - k))
      })
    }
    if (screen.current) (screen.current.material as THREE.MeshStandardMaterial).emissiveIntensity = does('show') ? 2 : 0.08
    if (beacon.current) (beacon.current.material as THREE.MeshStandardMaterial).emissiveIntensity = does('beep', 'blink', 'red') && (does('beep', 'red') || blink) ? 3 : 0.1
    if (does('beep') && t - last.current > 0.8) {
      last.current = t
      if (Math.hypot(player.x - x, player.z - z) < 22) sfx('bell')
    }
  })
  return (
    <group position={[x, 0.1, z]}>
      {/* every gadget stands on a little PCB base with a status LED */}
      <Block position={[0, 0.07, 0]} size={[0.8, 0.14, 0.8]} color="#15803d" />
      <mesh ref={status} position={[0.28, 0.17, 0.28]}>
        <sphereGeometry args={[0.05, 10, 8]} />
        <meshStandardMaterial color="#4ade80" emissive="#22ff88" emissiveIntensity={0.1} />
      </mesh>
      {kind === 'gate' && (
        <group>
          <Block position={[-0.3, 0.55, 0]} size={[0.24, 0.9, 0.24]} color="#475569" />
          <group ref={arm} position={[-0.3, 1.0, 0.16]}>
            <Block position={[0.55, 0, 0]} size={[1.2, 0.12, 0.08]} color="#f97316" />
            <Block position={[0.85, 0, 0.01]} size={[0.24, 0.13, 0.08]} color="#f8fafc" cast={false} />
          </group>
        </group>
      )}
      {kind === 'sprinkler' && (
        <group>
          <Block position={[0, 0.35, 0]} size={[0.45, 0.5, 0.45]} color="#38bdf8" />
          <Block position={[0, 0.9, 0]} size={[0.1, 0.6, 0.1]} color="#64748b" />
          <Block position={[0.15, 1.18, 0]} size={[0.36, 0.1, 0.1]} color="#64748b" />
          <group ref={drops} visible={false}>
            {Array.from({ length: 7 }, (_, i) => (
              <mesh key={i}>
                <sphereGeometry args={[0.05, 8, 6]} />
                <meshStandardMaterial color="#7dd3fc" emissive="#38bdf8" emissiveIntensity={0.6} />
              </mesh>
            ))}
          </group>
        </group>
      )}
      {(kind === 'sign' || kind === 'speaker') && (
        <group>
          <Block position={[0, 0.5, 0]} size={[0.12, 0.8, 0.12]} color="#475569" />
          <Block position={[0, 1.15, 0]} size={[0.8, 0.6, 0.18]} color="#334155" />
          {kind === 'sign' ? (
            <mesh ref={screen} position={[0, 1.15, 0.1]}>
              <boxGeometry args={[0.66, 0.42, 0.03]} />
              <meshStandardMaterial color="#14532d" emissive="#86efac" emissiveIntensity={0.08} />
            </mesh>
          ) : (
            <mesh position={[0, 1.15, 0.12]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.2, 0.14, 0.08, 20]} />
              <meshStandardMaterial color="#94a3b8" />
            </mesh>
          )}
          <mesh ref={bulb} position={[0, 1.58, 0]}>
            <sphereGeometry args={[0.11, 12, 10]} />
            <meshStandardMaterial color="#e2e8f0" emissive="#ffd84d" emissiveIntensity={0.05} />
          </mesh>
        </group>
      )}
      {/* sound coming out of it */}
      <group ref={notes} visible={false}>
        {[0, 1, 2].map((i) => (
          <mesh key={i}>
            <octahedronGeometry args={[0.09, 0]} />
            <meshStandardMaterial color="#c4b5fd" emissive="#a78bfa" emissiveIntensity={1.2} />
          </mesh>
        ))}
      </group>
      {kind === 'lamp' && (
        <group>
          <Block position={[0, 1.4, 0]} size={[0.1, 2.6, 0.1]} color="#334155" />
          <Block position={[0.25, 2.7, 0]} size={[0.6, 0.08, 0.1]} color="#334155" />
          <mesh ref={bulb} position={[0.45, 2.55, 0]}>
            <sphereGeometry args={[0.17, 14, 10]} />
            <meshStandardMaterial color="#fff7cc" emissive="#ffd84d" emissiveIntensity={0.05} />
          </mesh>
          <mesh ref={glow} position={[0.45, 0.2, 0]} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
            <circleGeometry args={[3.2, 24]} />
            <meshBasicMaterial color="#ffe27a" transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} />
          </mesh>
        </group>
      )}
      {kind === 'tracker' && (
        <group>
          <Block position={[0, 0.8, 0]} size={[0.14, 1.4, 0.14]} color="#475569" />
          <Block position={[0.3, 0.35, 0]} size={[0.3, 0.3, 0.3]} color="#64748b" />
          <group ref={panel} position={[0, 1.55, 0]}>
            <Block position={[0, 0.08, 0]} size={[1.9, 0.08, 1.1]} color="#1d4ed8" />
            <Block position={[0, 0.13, 0]} size={[1.8, 0.02, 1]} color="#2563eb" cast={false} />
            {[-0.6, 0, 0.6].map((x) => (
              <Block key={x} position={[x, 0.145, 0]} size={[0.02, 0.01, 1]} color="#93c5fd" cast={false} />
            ))}
          </group>
        </group>
      )}
      {kind === 'fan' && (
        <group>
          <Block position={[0, 0.7, 0]} size={[0.14, 1.2, 0.14]} color="#475569" />
          <Block position={[0, 1.38, 0]} size={[0.36, 0.36, 0.36]} color="#94a3b8" />
          <group ref={fan} position={[0, 1.38, 0.22]}>
            {[0, 1, 2, 3].map((k) => (
              <group key={k} rotation={[0, 0, (k * Math.PI) / 2]}>
                <Block position={[0, 0.34, 0]} size={[0.16, 0.6, 0.03]} color="#38bdf8" cast={false} />
              </group>
            ))}
          </group>
        </group>
      )}
      {kind === 'alarm' && (
        <group>
          <Block position={[0, 0.7, 0]} size={[0.5, 1.2, 0.4]} color="#e2e8f0" />
          <Block position={[0, 1.0, 0.21]} size={[0.3, 0.3, 0.04]} color="#334155" />
          <mesh ref={beacon} position={[0, 1.5, 0]}>
            <cylinderGeometry args={[0.16, 0.2, 0.22, 14]} />
            <meshStandardMaterial color="#ef4444" emissive="#ff2222" emissiveIntensity={0.1} />
          </mesh>
        </group>
      )}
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
        .filter((p) => p.pad !== null && PROJECT_BY_ID[p.def])
        .map((p) => (
          <Gadget key={p.id} b={p} />
        ))}
      {/* projects other players put in the yard */}
      {Object.entries(remotes).flatMap(([rid, r]) =>
        (r.yard ?? []).filter((y) => PROJECT_BY_ID[y.def]).map((y) => <Gadget key={`${rid}-${y.pad}`} b={{ id: `${rid}-${y.pad}`, def: y.def, pad: y.pad, prog: y.prog }} />),
      )}
    </group>
  )
}
