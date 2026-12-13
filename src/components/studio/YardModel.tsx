/**
 * A finished project as a 3D model: its own shape (matching the picture on its card) with the real parts it was built
 * from working on the base. Used in the Maker Yard and in the preview after building.
 */
import { useRef, useState, type MutableRefObject, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { Group, Mesh, MeshStandardMaterial } from 'three'
import type { Act, ProjectDef } from '../../state/projects'
import { LOOKS, type Look } from '../../state/looks'
import { PartModel } from './PartModel'
import type { V3 } from './Studio'

/** what the program is doing right now */
export interface Live {
  acts: Act[]
  /** where the sun is, for things that turn to face it (−80…80 degrees) */
  sun: number
}
type LiveRef = MutableRefObject<Live>

const does = (l: LiveRef, ...a: Act[]) => a.some((x) => l.current.acts.includes(x))
const blinkOn = (t: number) => Math.floor(t * 3) % 2 === 0

/* ---------------------------------------------------------------- shapes */

const Box = ({ s, p, c, r }: { s: V3; p: V3; c: string; r?: V3 }) => (
  <mesh position={p} rotation={r} castShadow>
    <boxGeometry args={s} />
    <meshStandardMaterial color={c} roughness={0.6} />
  </mesh>
)
const Cyl = ({ a, p, c, r }: { a: [number, number, number, number?]; p: V3; c: string; r?: V3 }) => (
  <mesh position={p} rotation={r} castShadow>
    <cylinderGeometry args={a} />
    <meshStandardMaterial color={c} roughness={0.55} />
  </mesh>
)
const Ball = ({ a, p, c, s }: { a: number; p: V3; c: string; s?: V3 }) => (
  <mesh position={p} scale={s} castShadow>
    <sphereGeometry args={[a, 16, 12]} />
    <meshStandardMaterial color={c} />
  </mesh>
)
const Cone = ({ a, p, c, r }: { a: [number, number, number?]; p: V3; c: string; r?: V3 }) => (
  <mesh position={p} rotation={r} castShadow>
    <coneGeometry args={a} />
    <meshStandardMaterial color={c} />
  </mesh>
)

/* ------------------------------------------------------- things that act */

/** lights up when the program turns a light on; `pool` paints light on the ground below */
function Light({ live, p, s, box, pool, colour = '#ffd84d' }: { live: LiveRef; p: V3; s: number | V3; box?: boolean; pool?: number; colour?: string }) {
  const bulb = useRef<Mesh>(null)
  const spot = useRef<Mesh>(null)
  useFrame(({ clock }) => {
    const lit = does(live, 'on', 'red', 'green') || (does(live, 'blink') && blinkOn(clock.elapsedTime))
    const c = does(live, 'red') ? '#ff3b30' : does(live, 'green') ? '#34d058' : colour
    const m = bulb.current?.material as MeshStandardMaterial | undefined
    if (m) {
      m.emissive.set(c)
      m.emissiveIntensity = lit ? 2.8 : 0.05
    }
    if (spot.current) {
      spot.current.visible = lit
      ;(spot.current.material as THREE.MeshBasicMaterial).color.set(c)
    }
  })
  return (
    <>
      <mesh ref={bulb} position={p}>
        {box ? <boxGeometry args={s as V3} /> : <sphereGeometry args={[s as number, 16, 12]} />}
        <meshStandardMaterial color="#fff7cc" emissive={colour} emissiveIntensity={0.05} />
      </mesh>
      {pool && (
        <mesh ref={spot} position={[p[0], 0.02, p[2]]} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
          <circleGeometry args={[pool, 24]} />
          <meshBasicMaterial transparent opacity={0.11} depthWrite={false} blending={THREE.AdditiveBlending} />
        </mesh>
      )}
    </>
  )
}

/** turns while any of the given actions is running */
function Spin({ live, p, axis = 'z', speed = 9, always, on = ['spin'], children }: { live: LiveRef; p: V3; axis?: 'x' | 'y' | 'z'; speed?: number; always?: boolean; on?: Act[]; children: ReactNode }) {
  const g = useRef<Group>(null)
  const v = useRef(0)
  useFrame((_, dt) => {
    v.current += ((always || does(live, ...on) ? speed : 0) - v.current) * Math.min(1, dt * 1.6)
    if (g.current) g.current.rotation[axis] += v.current * dt
  })
  return (
    <group ref={g} position={p}>
      {children}
    </group>
  )
}

/** swings round when the program opens the arm */
function Arm({ live, p, to = 1.35, axis = 'z', children }: { live: LiveRef; p: V3; to?: number; axis?: 'x' | 'y' | 'z'; children: ReactNode }) {
  const g = useRef<Group>(null)
  useFrame((_, dt) => {
    if (g.current) g.current.rotation[axis] = THREE.MathUtils.damp(g.current.rotation[axis], does(live, 'open') ? to : 0, 4, dt)
  })
  return (
    <group ref={g} position={p}>
      {children}
    </group>
  )
}

/** water arcing out while the pump runs */
function Water({ live, from, to, down }: { live: LiveRef; from: V3; to: V3; down?: boolean }) {
  const g = useRef<Group>(null)
  useFrame(({ clock }) => {
    if (!g.current) return
    g.current.visible = does(live, 'pump')
    g.current.children.forEach((d, i) => {
      const k = (clock.elapsedTime * 1.4 + i / 9) % 1
      const arc = down ? 0 : Math.sin(k * Math.PI) * 0.35
      d.position.set(from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k + arc, from[2] + (to[2] - from[2]) * k + ((i % 3) - 1) * 0.05)
    })
  })
  return (
    <group ref={g} visible={false}>
      {Array.from({ length: 9 }, (_, i) => (
        <mesh key={i}>
          <sphereGeometry args={[0.04, 8, 6]} />
          <meshStandardMaterial color="#7dd3fc" emissive="#38bdf8" emissiveIntensity={0.6} />
        </mesh>
      ))}
    </group>
  )
}

/** a screen that shows lines of a message */
function Screen({ live, p, w = 0.66, h = 0.4 }: { live: LiveRef; p: V3; w?: number; h?: number }) {
  const glass = useRef<Mesh>(null)
  const words = useRef<Group>(null)
  useFrame(() => {
    const on = does(live, 'show')
    const m = glass.current?.material as MeshStandardMaterial | undefined
    if (m) m.emissiveIntensity = on ? 1.4 : 0.06
    if (words.current) words.current.visible = on
  })
  return (
    <group position={p}>
      <Box s={[w + 0.1, h + 0.1, 0.08]} p={[0, 0, -0.03]} c="#1f2937" />
      <mesh ref={glass} position={[0, 0, 0.015]}>
        <boxGeometry args={[w, h, 0.01]} />
        <meshStandardMaterial color="#14532d" emissive="#86efac" emissiveIntensity={0.06} />
      </mesh>
      <group ref={words} visible={false}>
        {[0.2, 0, -0.2].map((y, i) => (
          <Box key={y} s={[w * (0.75 - i * 0.14), h * 0.08, 0.004]} p={[-i * w * 0.07, y * h, 0.025]} c="#052e16" />
        ))}
      </group>
    </group>
  )
}

/** a red dome that flashes with the alarm */
function Siren({ live, p, s = 1 }: { live: LiveRef; p: V3; s?: number }) {
  const m = useRef<Mesh>(null)
  useFrame(({ clock }) => {
    const mat = m.current?.material as MeshStandardMaterial | undefined
    if (mat) mat.emissiveIntensity = does(live, 'beep', 'red', 'blink') && blinkOn(clock.elapsedTime) ? 3 : does(live, 'beep') ? 0.8 : 0.08
  })
  return (
    <mesh ref={m} position={p} scale={s}>
      <cylinderGeometry args={[0.13, 0.17, 0.2, 14]} />
      <meshStandardMaterial color="#ef4444" emissive="#ff2222" emissiveIntensity={0.08} />
    </mesh>
  )
}

/** notes or buzzes floating up */
function Notes({ live, y = 1.4 }: { live: LiveRef; y?: number }) {
  const g = useRef<Group>(null)
  useFrame(({ clock }) => {
    if (!g.current) return
    g.current.visible = does(live, 'play', 'beep', 'shake')
    g.current.children.forEach((n, i) => {
      const k = (clock.elapsedTime * 0.8 + i / 3) % 1
      n.position.set((i - 1) * 0.3 + Math.sin(clock.elapsedTime * 4 + i) * 0.08, y + k * 0.7, 0.15)
      n.scale.setScalar(Math.max(0.01, 1 - k))
    })
  })
  return (
    <group ref={g} visible={false}>
      {[0, 1, 2].map((i) => (
        <group key={i}>
          <Ball a={0.07} p={[0, 0, 0]} c="#a78bfa" s={[1.2, 0.85, 1]} />
          <Box s={[0.02, 0.2, 0.02]} p={[0.07, 0.1, 0]} c="#a78bfa" />
          <Box s={[0.09, 0.03, 0.02]} p={[0.11, 0.19, 0]} c="#a78bfa" />
        </group>
      ))}
    </group>
  )
}

/** leans towards the sun */
function Sunward({ live, p, children }: { live: LiveRef; p: V3; children: ReactNode }) {
  const g = useRef<Group>(null)
  useFrame((_, dt) => {
    if (g.current) g.current.rotation.z = THREE.MathUtils.damp(g.current.rotation.z, does(live, 'turn') ? THREE.MathUtils.degToRad(-live.current.sun) : 0, 1.5, dt)
  })
  return (
    <group ref={g} position={p}>
      {children}
    </group>
  )
}

const Blades = ({ r, c, n = 4 }: { r: number; c: string; n?: number }) => (
  <>
    {Array.from({ length: n }, (_, k) => (
      <group key={k} rotation={[0, 0, (k * Math.PI * 2) / n]}>
        <Box s={[r * 0.45, r, 0.025]} p={[0, r * 0.55, 0]} c={c} r={[0, 0.3, 0]} />
      </group>
    ))}
    <Ball a={r * 0.2} p={[0, 0, 0]} c="#334155" />
  </>
)

const Post = ({ h, c = '#475569', x = 0, z = 0 }: { h: number; c?: string; x?: number; z?: number }) => <Box s={[0.09, h, 0.09]} p={[x, h / 2, z]} c={c} />

/* ---------------------------------------------------------------- models */

const MODELS: Record<Look, (l: LiveRef) => ReactNode> = {
  // a giant LED on a little stand
  led: (l) => (
    <>
      {[-0.12, 0.12].map((x) => <Cyl key={x} a={[0.02, 0.02, 0.5]} p={[x, 0.25, 0]} c="#cbd5e1" />)}
      <Cyl a={[0.27, 0.27, 0.08, 24]} p={[0, 0.54, 0]} c="#e11d48" />
      <Cyl a={[0.22, 0.22, 0.24, 24]} p={[0, 0.69, 0]} c="#fb7185" />
      <Light live={l} p={[0, 0.82, 0]} s={0.22} colour="#ff4d6d" pool={0.8} />
    </>
  ),
  torch: (l) => (
    <group position={[0, 0.34, 0]}>
      <Cyl a={[0.16, 0.16, 0.7, 20]} p={[-0.1, 0, 0]} c="#2563eb" r={[0, 0, Math.PI / 2]} />
      <Cyl a={[0.26, 0.17, 0.22, 20]} p={[0.35, 0, 0]} c="#1e3a8a" r={[0, 0, -Math.PI / 2]} />
      <Box s={[0.16, 0.05, 0.09]} p={[-0.15, 0.17, 0]} c="#f8fafc" />
      <Light live={l} p={[0.48, 0, 0]} s={0.17} />
      <Light live={l} p={[1.0, -0.33, 0]} s={[0.7, 0.01, 0.5]} box />
    </group>
  ),
  street: (l) => (
    <>
      <Post h={1.9} c="#334155" />
      <Box s={[0.55, 0.07, 0.09]} p={[0.25, 1.9, 0]} c="#334155" />
      <Cone a={[0.2, 0.16, 16]} p={[0.48, 1.86, 0]} c="#1f2937" />
      <Light live={l} p={[0.48, 1.74, 0]} s={0.12} pool={1.2} />
    </>
  ),
  desk: (l) => (
    <>
      <Cyl a={[0.24, 0.27, 0.07, 24]} p={[-0.1, 0.035, 0]} c="#0f766e" />
      <Box s={[0.06, 0.55, 0.06]} p={[-0.18, 0.32, 0]} c="#14b8a6" r={[0, 0, 0.3]} />
      <Box s={[0.06, 0.5, 0.06]} p={[-0.07, 0.78, 0]} c="#14b8a6" r={[0, 0, -0.75]} />
      <Cone a={[0.24, 0.26, 20]} p={[0.2, 0.92, 0]} c="#0f766e" r={[0, 0, 0.5]} />
      <Light live={l} p={[0.24, 0.82, 0]} s={0.11} pool={0.7} />
    </>
  ),
  badge: (l) => (
    <group position={[0, 0.55, 0]}>
      <Cyl a={[0.46, 0.46, 0.09, 36]} p={[0, 0, 0]} c="#f59e0b" r={[Math.PI / 2, 0, 0]} />
      <Cyl a={[0.37, 0.37, 0.11, 36]} p={[0, 0, 0]} c="#1e293b" r={[Math.PI / 2, 0, 0]} />
      {Array.from({ length: 8 }, (_, i) => (
        <Light key={i} live={l} p={[Math.cos((i * Math.PI) / 4) * 0.27, Math.sin((i * Math.PI) / 4) * 0.27, 0.07]} s={0.045} colour={i % 2 ? '#38bdf8' : '#f472b6'} />
      ))}
      <Light live={l} p={[0, 0, 0.07]} s={0.11} />
      <Box s={[0.08, 0.3, 0.05]} p={[0, -0.5, -0.06]} c="#94a3b8" />
    </group>
  ),
  twin: (l) => (
    <>
      {[-0.28, 0.28].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <Post h={0.6} c="#64748b" />
          <Cyl a={[0.09, 0.11, 0.12, 14]} p={[0, 0.64, 0]} c="#94a3b8" />
          <Light live={l} p={[0, 0.83, 0]} s={0.17} pool={0.6} />
        </group>
      ))}
    </>
  ),
  string: (l) => (
    <>
      <Post h={1.1} c="#8a5a2b" x={-0.55} />
      <Post h={1.1} c="#8a5a2b" x={0.55} />
      {Array.from({ length: 9 }, (_, i) => {
        const x = -0.48 + i * 0.12
        const y = 1.08 - Math.cos(x * 2.6) * 0.3
        return (
          <group key={i}>
            <Box s={[0.14, 0.012, 0.012]} p={[x, y + 0.08, 0]} c="#1f2937" />
            <Light live={l} p={[x, y, 0]} s={0.055} colour={['#f43f5e', '#facc15', '#22c55e', '#38bdf8', '#a855f7'][i % 5]} />
          </group>
        )
      })}
    </>
  ),
  // the front of a house with a lantern by the door
  porch: (l) => (
    <>
      <Box s={[0.9, 0.85, 0.3]} p={[0, 0.43, -0.15]} c="#fde68a" />
      <Cone a={[0.72, 0.42, 4]} p={[0, 1.06, -0.15]} c="#b91c1c" r={[0, Math.PI / 4, 0]} />
      <Box s={[0.26, 0.5, 0.04]} p={[-0.1, 0.25, 0.02]} c="#92400e" />
      <Ball a={0.025} p={[-0.02, 0.26, 0.05]} c="#fbbf24" />
      <Box s={[0.18, 0.18, 0.03]} p={[-0.32, 0.55, 0.02]} c="#7dd3fc" />
      <Box s={[0.14, 0.04, 0.12]} p={[0.22, 0.7, 0.05]} c="#1f2937" />
      <Light live={l} p={[0.22, 0.6, 0.08]} s={0.09} pool={0.9} />
    </>
  ),
  beacon: (l) => (
    <>
      <Cyl a={[0.22, 0.3, 0.5, 20]} p={[0, 0.25, 0]} c="#334155" />
      <Cyl a={[0.24, 0.24, 0.07, 20]} p={[0, 0.53, 0]} c="#facc15" />
      <Light live={l} p={[0, 0.74, 0]} s={0.2} colour="#ffb020" pool={1} />
      <Cyl a={[0.1, 0.22, 0.08, 20]} p={[0, 0.96, 0]} c="#334155" />
    </>
  ),
  lighthouse: (l) => (
    <>
      <Cyl a={[0.45, 0.55, 0.16, 12]} p={[0, 0.08, 0]} c="#78716c" />
      {[0, 1, 2, 3].map((i) => <Cyl key={i} a={[0.24 - i * 0.025, 0.265 - i * 0.025, 0.28, 24]} p={[0, 0.3 + i * 0.28, 0]} c={i % 2 ? '#f8fafc' : '#dc2626'} />)}
      <Cyl a={[0.22, 0.22, 0.05, 24]} p={[0, 1.3, 0]} c="#1f2937" />
      <Light live={l} p={[0, 1.45, 0]} s={0.13} pool={1.1} />
      <Spin live={l} p={[0, 1.45, 0]} axis="y" speed={2.4} on={['on', 'blink']}>
        <Light live={l} p={[0.55, 0, 0]} s={[0.8, 0.06, 0.1]} box />
      </Spin>
      <Cone a={[0.2, 0.2, 16]} p={[0, 1.68, 0]} c="#dc2626" />
    </>
  ),
  bike: (l) => (
    <>
      {[-0.36, 0.36].map((x) => (
        <group key={x} position={[x, 0.27, 0]}>
          <mesh><torusGeometry args={[0.24, 0.03, 8, 28]} /><meshStandardMaterial color="#1f2937" /></mesh>
          <Box s={[0.46, 0.012, 0.012]} p={[0, 0, 0]} c="#cbd5e1" />
          <Box s={[0.012, 0.46, 0.012]} p={[0, 0, 0]} c="#cbd5e1" />
        </group>
      ))}
      <Box s={[0.5, 0.045, 0.045]} p={[-0.1, 0.38, 0]} c="#ef4444" r={[0, 0, 0.45]} />
      <Box s={[0.55, 0.045, 0.045]} p={[0.02, 0.55, 0]} c="#ef4444" />
      <Box s={[0.42, 0.045, 0.045]} p={[0.33, 0.45, 0]} c="#ef4444" r={[0, 0, -1.25]} />
      <Box s={[0.16, 0.05, 0.08]} p={[-0.24, 0.62, 0]} c="#111827" />
      <Box s={[0.04, 0.2, 0.3]} p={[0.28, 0.66, 0]} c="#334155" />
      <Light live={l} p={[0.36, 0.62, 0]} s={0.085} pool={0.6} />
    </>
  ),
  fan: (l) => (
    <>
      <Cyl a={[0.24, 0.27, 0.07, 24]} p={[0, 0.035, 0]} c="#334155" />
      <Post h={0.75} c="#94a3b8" />
      <Ball a={0.16} p={[0, 0.9, -0.02]} c="#e2e8f0" />
      <Spin live={l} p={[0, 0.9, 0.17]} speed={14}>
        <Blades r={0.34} c="#38bdf8" n={3} />
      </Spin>
      <mesh position={[0, 0.9, 0.18]}><torusGeometry args={[0.44, 0.014, 8, 36]} /><meshStandardMaterial color="#64748b" /></mesh>
    </>
  ),
  mixer: (l) => (
    <>
      <Cyl a={[0.36, 0.3, 0.6, 16]} p={[0, 0.3, 0]} c="#15803d" />
      <Cyl a={[0.33, 0.33, 0.02, 16]} p={[0, 0.61, 0]} c="#78350f" />
      <Spin live={l} p={[0, 0.66, 0]} axis="y" speed={5}>
        <Box s={[0.56, 0.05, 0.06]} p={[0, 0, 0]} c="#cbd5e1" />
        <Box s={[0.06, 0.45, 0.06]} p={[0, 0.2, 0]} c="#94a3b8" />
        {[-0.2, 0.2].map((x) => <Ball key={x} a={0.06} p={[x, 0.04, 0]} c="#a16207" />)}
      </Spin>
      <Box s={[0.2, 0.14, 0.2]} p={[0, 1.15, 0]} c="#f59e0b" />
      <Post h={1.1} x={-0.42} />
      <Box s={[0.42, 0.06, 0.06]} p={[-0.22, 1.12, 0]} c="#475569" />
    </>
  ),
  rover: (l) => (
    <>
      <Box s={[0.75, 0.2, 0.45]} p={[0, 0.3, 0]} c="#f59e0b" />
      <Box s={[0.34, 0.2, 0.34]} p={[-0.1, 0.5, 0]} c="#e2e8f0" />
      {[-0.27, 0.27].flatMap((x) => [-0.27, 0.27].map((z) => (
        <Spin key={`${x}${z}`} live={l} p={[x, 0.16, z]} speed={6}>
          <Cyl a={[0.15, 0.15, 0.08, 10]} p={[0, 0, 0]} c="#1f2937" r={[Math.PI / 2, 0, 0]} />
          <Box s={[0.2, 0.035, 0.09]} p={[0, 0, 0]} c="#cbd5e1" />
        </Spin>
      )))}
      <Post h={0.9} x={0.2} />
      <Box s={[0.18, 0.12, 0.14]} p={[0.2, 0.96, 0]} c="#334155" />
      {[0.15, 0.25].map((x) => <Light key={x} live={l} p={[x, 0.96, 0.09]} s={0.03} colour="#38bdf8" />)}
    </>
  ),
  doorbell: (l) => (
    <>
      <Box s={[0.55, 1.1, 0.14]} p={[0, 0.55, -0.1]} c="#b45309" />
      <Cyl a={[0.2, 0.2, 0.1, 24]} p={[0, 0.75, 0]} c="#fbbf24" r={[Math.PI / 2, 0, 0]} />
      <Ball a={0.17} p={[0, 0.75, 0.04]} c="#f59e0b" s={[1, 1, 0.6]} />
      <Cyl a={[0.1, 0.1, 0.08, 20]} p={[0, 0.33, 0]} c="#f8fafc" r={[Math.PI / 2, 0, 0]} />
      <Ball a={0.055} p={[0, 0.33, 0.05]} c="#ef4444" />
      <Notes live={l} y={1.15} />
    </>
  ),
  alarm: (l) => (
    <>
      <Box s={[0.62, 0.7, 0.32]} p={[0, 0.35, 0]} c="#e2e8f0" />
      <Box s={[0.66, 0.14, 0.34]} p={[0, 0.62, 0]} c="#dc2626" />
      {[0.34, 0.24, 0.14].map((y) => <Box key={y} s={[0.36, 0.04, 0.02]} p={[0, y, 0.17]} c="#334155" />)}
      <Siren live={l} p={[0, 0.82, 0]} s={1.2} />
      <Light live={l} p={[0.2, 0.47, 0.17]} s={0.045} colour="#ff4d4d" />
      <Notes live={l} y={1.1} />
    </>
  ),
  door: (l) => (
    <>
      <Box s={[0.09, 1.15, 0.12]} p={[-0.34, 0.58, 0]} c="#78350f" />
      <Box s={[0.09, 1.15, 0.12]} p={[0.34, 0.58, 0]} c="#78350f" />
      <Box s={[0.77, 0.09, 0.12]} p={[0, 1.17, 0]} c="#78350f" />
      <group position={[-0.29, 0, 0]} rotation={[0, -0.5, 0]}>
        <Box s={[0.56, 1.08, 0.05]} p={[0.29, 0.55, 0]} c="#d97706" />
        <Ball a={0.035} p={[0.48, 0.55, 0.05]} c="#fbbf24" />
        <Box s={[0.09, 0.14, 0.05]} p={[0.5, 0.95, 0.04]} c="#ef4444" />
      </group>
      <Siren live={l} p={[0, 1.32, 0]} />
      <Light live={l} p={[0.34, 1.0, 0.08]} s={0.05} />
      <Notes live={l} y={1.4} />
    </>
  ),
  tank: (l) => (
    <>
      {[-0.25, 0.25].flatMap((x) => [-0.18, 0.18].map((z) => <Post key={`${x}${z}`} h={0.35} x={x} z={z} />))}
      <Cyl a={[0.36, 0.36, 0.06, 20]} p={[0, 0.38, 0]} c="#475569" />
      <mesh position={[0, 0.76, 0]}><cylinderGeometry args={[0.34, 0.34, 0.7, 24, 1, true]} /><meshStandardMaterial color="#bae6fd" transparent opacity={0.35} side={THREE.DoubleSide} depthWrite={false} /></mesh>
      <Cyl a={[0.31, 0.31, 0.46, 24]} p={[0, 0.65, 0]} c="#38bdf8" />
      <Ball a={0.07} p={[0.08, 0.9, 0.08]} c="#f97316" />
      <Box s={[0.07, 0.6, 0.07]} p={[-0.45, 1.0, 0]} c="#64748b" />
      <Box s={[0.34, 0.07, 0.07]} p={[-0.28, 1.3, 0]} c="#64748b" />
      <Water live={l} from={[-0.12, 1.27, 0]} to={[-0.08, 0.9, 0]} down />
      <Siren live={l} p={[0.3, 1.22, 0]} s={0.8} />
      <Notes live={l} y={1.35} />
    </>
  ),
  fridge: (l) => (
    <>
      <Box s={[0.6, 1.3, 0.42]} p={[0, 0.65, 0]} c="#e2e8f0" />
      <Box s={[0.58, 0.012, 0.02]} p={[0, 0.85, 0.215]} c="#94a3b8" />
      {[1.05, 0.55].map((y) => <Box key={y} s={[0.04, 0.24, 0.05]} p={[0.2, y, 0.24]} c="#64748b" />)}
      <Box s={[0.14, 0.1, 0.02]} p={[-0.12, 1.1, 0.22]} c="#f87171" />
      <Siren live={l} p={[0, 1.41, 0]} />
      <Notes live={l} y={1.55} />
    </>
  ),
  medicine: (l) => (
    <>
      <Box s={[0.66, 0.66, 0.34]} p={[0, 0.55, 0]} c="#f8fafc" />
      <Post h={0.25} c="#94a3b8" />
      <Box s={[0.3, 0.09, 0.02]} p={[0, 0.55, 0.18]} c="#16a34a" />
      <Box s={[0.09, 0.3, 0.02]} p={[0, 0.55, 0.18]} c="#16a34a" />
      <Light live={l} p={[0.24, 0.8, 0.18]} s={0.05} colour="#34d058" />
      <Siren live={l} p={[0, 0.99, 0]} />
      <Notes live={l} y={1.2} />
    </>
  ),
  oven: (l) => (
    <>
      <Box s={[0.72, 0.62, 0.45]} p={[0, 0.31, 0]} c="#cbd5e1" />
      <Box s={[0.5, 0.28, 0.02]} p={[0, 0.28, 0.23]} c="#1f2937" />
      <Box s={[0.46, 0.03, 0.04]} p={[0, 0.47, 0.25]} c="#64748b" />
      {[-0.18, 0.18].map((x) => <Cyl key={x} a={[0.12, 0.12, 0.02, 20]} p={[x, 0.63, 0]} c="#1f2937" />)}
      <Cyl a={[0.12, 0.1, 0.16, 20]} p={[-0.18, 0.72, 0]} c="#ef4444" />
      <Screen live={l} p={[0, 1.08, -0.18]} w={0.5} h={0.24} />
      <Siren live={l} p={[0.3, 0.73, -0.1]} s={0.75} />
      <Notes live={l} y={1.3} />
    </>
  ),
  welcome: (l) => (
    <>
      {[-0.48, 0.48].map((x) => <Post key={x} h={1.15} c="#92400e" x={x} />)}
      <Box s={[1.08, 0.2, 0.1]} p={[0, 1.2, 0]} c="#f97316" />
      {[-0.26, -0.09, 0.09, 0.26].map((x) => <Box key={x} s={[0.09, 0.09, 0.02]} p={[x, 1.2, 0.06]} c="#fff7ed" />)}
      {[-1, 1].map((side) => (
        <Arm key={side} live={l} p={[side * 0.45, 0, 0]} axis="y" to={side * 1.45}>
          {[0.15, 0.35, 0.55].map((y) => <Box key={y} s={[0.4, 0.06, 0.04]} p={[-side * 0.21, y, 0]} c="#fbbf24" />)}
          {[0.1, 0.3].map((x) => <Box key={x} s={[0.05, 0.6, 0.04]} p={[-side * x, 0.33, 0]} c="#fbbf24" />)}
        </Arm>
      ))}
    </>
  ),
  barrier: (l) => (
    <>
      <Box s={[0.26, 0.75, 0.26]} p={[-0.4, 0.38, 0]} c="#475569" />
      <Light live={l} p={[-0.4, 0.82, 0]} s={0.07} colour="#34d058" />
      <Arm live={l} p={[-0.4, 0.66, 0.16]}>
        <Box s={[1.1, 0.1, 0.07]} p={[0.55, 0, 0]} c="#f8fafc" />
        {[0.25, 0.55, 0.85].map((x) => <Box key={x} s={[0.15, 0.105, 0.075]} p={[x, 0, 0]} c="#ef4444" />)}
      </Arm>
      <Screen live={l} p={[-0.4, 1.1, 0]} w={0.3} h={0.2} />
      <Notes live={l} y={1.3} />
    </>
  ),
  // a roof that swings shut over the washing or the bench
  shelter: (l) => (
    <>
      {[-0.45, 0.45].map((x) => <Post key={x} h={0.95} c="#92400e" x={x} z={-0.25} />)}
      <Box s={[0.7, 0.08, 0.25]} p={[0, 0.3, 0]} c="#a16207" />
      {[-0.3, 0.3].map((x) => <Box key={x} s={[0.07, 0.28, 0.2]} p={[x, 0.14, 0]} c="#78350f" />)}
      <Arm live={l} p={[0, 0.98, -0.28]} axis="x" to={1.5}>
        <group rotation={[-1.35, 0, 0]}>
          <Box s={[1.1, 0.06, 0.62]} p={[0, 0, 0.32]} c="#2563eb" />
          {[-0.28, 0.28].map((x) => <Box key={x} s={[0.2, 0.065, 0.62]} p={[x, 0.001, 0.32]} c="#f8fafc" />)}
        </group>
      </Arm>
      <Notes live={l} y={1.35} />
    </>
  ),
  greenhouse: (l) => (
    <>
      <mesh position={[0, 0.42, 0]}><boxGeometry args={[0.95, 0.6, 0.55]} /><meshStandardMaterial color="#a7f3d0" transparent opacity={0.3} depthWrite={false} /></mesh>
      <Box s={[0.98, 0.14, 0.58]} p={[0, 0.07, 0]} c="#78350f" />
      {[-0.28, 0, 0.28].map((x) => <group key={x}><Cyl a={[0.012, 0.012, 0.2]} p={[x, 0.23, 0]} c="#15803d" /><Ball a={0.1} p={[x, 0.37, 0]} c="#22c55e" s={[1, 0.8, 1]} /></group>)}
      {[-0.47, 0.47].map((x) => <Box key={x} s={[0.03, 0.62, 0.58]} p={[x, 0.42, 0]} c="#f8fafc" />)}
      {[-1, 1].map((side) => (
        <Arm key={side} live={l} p={[0, 0.74, side * 0.3]} axis="x" to={side * -0.95}>
          <Box s={[0.98, 0.03, 0.34]} p={[0, 0.08, -side * 0.15]} c="#6ee7b7" r={[side * 0.55, 0, 0]} />
        </Arm>
      ))}
    </>
  ),
  window: (l) => (
    <>
      <Box s={[0.95, 0.95, 0.08]} p={[0, 0.65, -0.05]} c="#8a5a2b" />
      <Box s={[0.8, 0.8, 0.02]} p={[0, 0.65, 0]} c="#7dd3fc" />
      <Ball a={0.1} p={[0.2, 0.85, 0.01]} c="#fde047" s={[1, 1, 0.1]} />
      {Array.from({ length: 6 }, (_, i) => (
        <Arm key={i} live={l} p={[0, 0.99 - i * 0.135, 0.07]} axis="x" to={1.3}>
          <Box s={[0.82, 0.12, 0.015]} p={[0, 0, 0]} c="#fef3c7" />
        </Arm>
      ))}
      <Screen live={l} p={[0, 1.3, 0]} w={0.36} h={0.18} />
    </>
  ),
  feeder: (l) => (
    <>
      <Post h={0.6} c="#92400e" />
      <Box s={[0.72, 0.08, 0.5]} p={[0, 0.62, 0]} c="#a16207" />
      <Box s={[0.34, 0.3, 0.26]} p={[0, 0.82, -0.08]} c="#fde68a" />
      <Cone a={[0.34, 0.24, 4]} p={[0, 1.09, -0.08]} c="#b91c1c" r={[0, Math.PI / 4, 0]} />
      <Arm live={l} p={[0, 0.74, 0.06]} axis="x" to={-1.6}><Box s={[0.2, 0.16, 0.03]} p={[0, 0, 0]} c="#475569" /></Arm>
      {[-0.1, -0.02, 0.07].map((x) => <Ball key={x} a={0.025} p={[x, 0.68, 0.13]} c="#f59e0b" />)}
      <Ball a={0.09} p={[0.24, 0.76, 0.12]} c="#3b82f6" />
      <Ball a={0.055} p={[0.3, 0.87, 0.14]} c="#60a5fa" />
    </>
  ),
  washing: (l) => (
    <>
      {[-0.55, 0.55].map((x) => <Post key={x} h={1.15} x={x} />)}
      <Box s={[1.1, 0.012, 0.012]} p={[0, 1.08, 0]} c="#1f2937" />
      <Arm live={l} p={[0, 1.07, 0]} axis="x" to={1.45}>
        {['#ef4444', '#38bdf8', '#facc15'].map((c, i) => <Box key={c} s={[0.26, 0.34, 0.02]} p={[-0.33 + i * 0.33, -0.18, 0]} c={c} />)}
      </Arm>
      <Box s={[0.18, 0.2, 0.18]} p={[0.55, 0.3, 0.1]} c="#64748b" />
      <Notes live={l} y={1.25} />
    </>
  ),
  turbine: (l) => (
    <>
      <Cyl a={[0.035, 0.08, 1.35]} p={[-0.25, 0.68, 0]} c="#e2e8f0" />
      <Spin live={l} p={[-0.25, 1.36, 0.09]} speed={3} always>
        <Blades r={0.42} c="#f8fafc" n={3} />
      </Spin>
      <Post h={0.45} c="#475569" x={0.35} />
      <Light live={l} p={[0.35, 0.6, 0]} s={0.16} pool={0.9} />
    </>
  ),
  solar: (l) => (
    <>
      <Post h={0.9} />
      <Box s={[0.24, 0.2, 0.24]} p={[0.2, 0.2, 0]} c="#64748b" />
      <Sunward live={l} p={[0, 0.98, 0]}>
        <Box s={[1.25, 0.06, 0.72]} p={[0, 0.05, 0]} c="#cbd5e1" />
        <Box s={[1.17, 0.02, 0.66]} p={[0, 0.09, 0]} c="#1d4ed8" />
        {[-0.39, 0, 0.39].map((x) => <Box key={x} s={[0.015, 0.012, 0.66]} p={[x, 0.105, 0]} c="#93c5fd" />)}
      </Sunward>
    </>
  ),
  sprinkler: (l) => (
    <>
      <Cyl a={[0.22, 0.2, 0.42, 20]} p={[-0.34, 0.21, -0.1]} c="#38bdf8" />
      <Box s={[0.07, 0.55, 0.07]} p={[-0.34, 0.68, -0.1]} c="#64748b" />
      <Box s={[0.3, 0.06, 0.06]} p={[-0.2, 0.95, -0.1]} c="#64748b" />
      <Box s={[0.62, 0.2, 0.42]} p={[0.22, 0.1, 0]} c="#92400e" />
      {[0.04, 0.22, 0.4].map((x, i) => (
        <group key={x}>
          <Cyl a={[0.012, 0.012, 0.24]} p={[x, 0.3, 0]} c="#15803d" />
          <Ball a={0.08} p={[x, 0.45, 0]} c={['#f472b6', '#facc15', '#fb7185'][i]} />
          <Ball a={0.07} p={[x + 0.05, 0.3, 0.02]} c="#22c55e" s={[1, 0.4, 0.6]} />
        </group>
      ))}
      <Water live={l} from={[-0.05, 0.95, -0.1]} to={[0.34, 0.4, 0]} />
      <Light live={l} p={[-0.34, 1.05, -0.1]} s={0.06} colour="#34d058" />
    </>
  ),
  pipe: (l) => (
    <>
      <Cyl a={[0.09, 0.09, 1.1, 16]} p={[0, 0.72, 0]} c="#64748b" r={[0, 0, Math.PI / 2]} />
      {[-0.45, 0.45].map((x) => <Post key={x} h={0.72} x={x} />)}
      <Cyl a={[0.115, 0.115, 0.1, 16]} p={[0, 0.72, 0]} c="#94a3b8" r={[0, 0, Math.PI / 2]} />
      {[0.52, 0.36, 0.22].map((y, i) => <Ball key={y} a={0.03 + i * 0.006} p={[0.01, y, 0]} c="#38bdf8" s={[1, 1.4, 1]} />)}
      <Cyl a={[0.22, 0.17, 0.14, 20]} p={[0, 0.07, 0]} c="#f59e0b" />
      <Light live={l} p={[0.26, 0.92, 0]} s={0.08} colour="#ff4d4d" />
    </>
  ),
  shower: (l) => (
    <>
      <Box s={[0.6, 0.06, 0.55]} p={[0, 0.03, 0]} c="#e2e8f0" />
      <Box s={[0.6, 1.35, 0.05]} p={[0, 0.7, -0.28]} c="#bae6fd" />
      <Box s={[0.05, 0.9, 0.05]} p={[0, 0.85, -0.23]} c="#94a3b8" />
      <Box s={[0.05, 0.05, 0.26]} p={[0, 1.3, -0.12]} c="#94a3b8" />
      <Cyl a={[0.12, 0.08, 0.07, 20]} p={[0, 1.27, 0.02]} c="#cbd5e1" />
      <Water live={l} from={[0, 1.22, 0.02]} to={[0, 0.08, 0.05]} down />
      <Screen live={l} p={[0.22, 0.72, -0.23]} w={0.14} h={0.12} />
    </>
  ),
  fish: (l) => (
    <>
      <Box s={[0.95, 0.12, 0.5]} p={[0, 0.06, 0]} c="#334155" />
      <mesh position={[0, 0.42, 0]}><boxGeometry args={[0.9, 0.6, 0.45]} /><meshStandardMaterial color="#7dd3fc" transparent opacity={0.35} depthWrite={false} /></mesh>
      <Box s={[0.86, 0.06, 0.41]} p={[0, 0.16, 0]} c="#fde68a" />
      <Spin live={l} p={[0, 0.42, 0]} axis="y" speed={0.8} always>
        {[[0.24, 0, '#f97316'], [-0.2, 0.09, '#facc15']].map(([x, y, c]) => (
          <group key={c as string} position={[x as number, y as number, 0]} rotation={[0, (x as number) > 0 ? Math.PI / 2 : -Math.PI / 2, 0]}>
            <Ball a={0.07} p={[0, 0, 0]} c={c as string} s={[1.4, 1, 0.6]} />
            <Cone a={[0.055, 0.09, 4]} p={[-0.13, 0, 0]} c={c as string} r={[0, 0, -Math.PI / 2]} />
          </group>
        ))}
      </Spin>
      <Box s={[0.95, 0.06, 0.5]} p={[0, 0.75, 0]} c="#334155" />
      <Light live={l} p={[0, 0.71, 0]} s={[0.6, 0.03, 0.08]} box colour="#a5f3fc" />
      <Water live={l} from={[0.34, 0.9, 0]} to={[0.3, 0.55, 0]} down />
    </>
  ),
  bin: (l) => (
    <>
      <Cyl a={[0.32, 0.26, 0.75, 20]} p={[0, 0.375, 0]} c="#16a34a" />
      {[0, 2.1, 4.2].map((a) => <Cone key={a} a={[0.05, 0.1, 3]} p={[Math.sin(a) * 0.09, 0.45 + Math.cos(a) * 0.09, 0.305]} c="#f8fafc" r={[0, 0, -a - Math.PI / 2]} />)}
      <Arm live={l} p={[0, 0.77, -0.32]} axis="x" to={-1.7}><Cyl a={[0.34, 0.34, 0.06, 20]} p={[0, 0, 0.32]} c="#14532d" /></Arm>
      <Light live={l} p={[0.36, 0.72, 0]} s={0.07} colour="#34d058" />
    </>
  ),
  talkbin: (l) => (
    <>
      <Cyl a={[0.32, 0.26, 0.8, 20]} p={[0, 0.4, 0]} c="#2563eb" />
      {[-0.11, 0.11].map((x) => <group key={x}><Ball a={0.07} p={[x, 0.66, 0.27]} c="#f8fafc" /><Ball a={0.03} p={[x, 0.66, 0.335]} c="#111827" /></group>)}
      <Screen live={l} p={[0, 0.42, 0.31]} w={0.24} h={0.1} />
      <Arm live={l} p={[0, 0.82, -0.32]} axis="x" to={-1.5}><Cyl a={[0.34, 0.34, 0.06, 20]} p={[0, 0, 0.32]} c="#1e3a8a" /></Arm>
      <Notes live={l} y={1.1} />
    </>
  ),
  screen: (l) => (
    <>
      <Post h={0.55} />
      <Screen live={l} p={[0, 0.82, 0]} />
      <Notes live={l} y={1.2} />
    </>
  ),
  hush: (l) => (
    <>
      <Post h={0.55} />
      <Screen live={l} p={[0, 0.85, 0]} />
      <Ball a={0.14} p={[0, 1.36, 0]} c="#fde047" />
      <Box s={[0.028, 0.17, 0.03]} p={[0, 1.34, 0.14]} c="#92400e" />
      <Ball a={0.022} p={[-0.05, 1.4, 0.13]} c="#1f2937" />
      <Ball a={0.022} p={[0.05, 1.4, 0.13]} c="#1f2937" />
    </>
  ),
  // a traffic light for noise
  meter: (l) => (
    <>
      <Post h={0.45} />
      <Box s={[0.34, 0.85, 0.2]} p={[0, 0.86, 0]} c="#1f2937" />
      <Light live={l} p={[0, 1.12, 0.11]} s={0.1} colour="#ff3b30" />
      <Ball a={0.1} p={[0, 0.86, 0.09]} c="#713f12" s={[1, 1, 0.5]} />
      <Ball a={0.1} p={[0, 0.6, 0.09]} c="#14532d" s={[1, 1, 0.5]} />
      {[0.34, 0.5].map((x, i) => <Box key={x} s={[0.09, 0.2 + i * 0.2, 0.09]} p={[x, 0.1 + i * 0.1, 0]} c={i ? '#f97316' : '#22c55e'} />)}
      <Notes live={l} y={1.4} />
    </>
  ),
  eco: (l) => (
    <>
      <Box s={[0.95, 0.66, 0.4]} p={[0, 0.33, -0.1]} c="#fef3c7" />
      <Box s={[1.05, 0.09, 0.5]} p={[0, 0.71, -0.1]} c="#15803d" />
      <Box s={[0.34, 0.03, 0.24]} p={[-0.24, 0.8, -0.1]} c="#1d4ed8" r={[0.35, 0, 0]} />
      {[-0.3, 0.3].map((x) => <Light key={x} live={l} p={[x, 0.42, 0.11]} s={[0.2, 0.2, 0.02]} box />)}
      <Box s={[0.17, 0.34, 0.02]} p={[0, 0.17, 0.11]} c="#92400e" />
      <Screen live={l} p={[0.22, 0.98, -0.1]} w={0.4} h={0.24} />
    </>
  ),
  stretch: (l) => (
    <>
      <Post h={0.5} />
      <Screen live={l} p={[0, 0.82, 0]} w={0.5} h={0.5} />
      <group position={[0, 0.82, 0.05]}>
        <Ball a={0.055} p={[0, 0.13, 0]} c="#f8fafc" />
        <Box s={[0.035, 0.18, 0.02]} p={[0, -0.02, 0]} c="#f8fafc" />
        {[-1, 1].map((s) => <group key={s}><Box s={[0.16, 0.03, 0.02]} p={[s * 0.08, 0.07, 0]} c="#f8fafc" r={[0, 0, s * 0.75]} /><Box s={[0.03, 0.16, 0.02]} p={[s * 0.05, -0.17, 0]} c="#f8fafc" r={[0, 0, s * 0.4]} /></group>)}
      </group>
      <Notes live={l} y={1.2} />
    </>
  ),
  crossing: (l) => (
    <>
      <Box s={[1.1, 0.02, 0.6]} p={[0, 0.01, 0]} c="#334155" />
      {[-0.4, -0.2, 0, 0.2, 0.4].map((x) => <Box key={x} s={[0.1, 0.01, 0.5]} p={[x, 0.025, 0]} c="#f8fafc" />)}
      <Post h={1.0} x={-0.5} z={-0.2} />
      <Box s={[0.24, 0.5, 0.16]} p={[-0.5, 1.15, -0.2]} c="#111827" />
      <Light live={l} p={[-0.5, 1.26, -0.11]} s={0.08} colour="#34d058" />
      <Ball a={0.075} p={[-0.5, 1.04, -0.13]} c="#7f1d1d" s={[1, 1, 0.5]} />
    </>
  ),
  flag: (l) => (
    <>
      <Cyl a={[0.3, 0.24, 0.6, 20]} p={[-0.15, 0.3, 0]} c="#64748b" />
      <Cyl a={[0.32, 0.32, 0.05, 20]} p={[-0.15, 0.62, 0]} c="#475569" />
      <Post h={1.2} c="#cbd5e1" x={0.34} />
      <Box s={[0.32, 0.22, 0.02]} p={[0.51, 1.05, 0]} c="#ef4444" />
      <Light live={l} p={[0.34, 1.26, 0]} s={0.08} colour="#34d058" />
    </>
  ),
  station: (l) => (
    <>
      <Post h={1.35} c="#cbd5e1" />
      <Spin live={l} p={[0, 1.4, 0]} axis="y" speed={4} always>
        {[0, 1, 2].map((i) => (
          <group key={i} rotation={[0, (i * Math.PI * 2) / 3, 0]}>
            <Box s={[0.28, 0.018, 0.018]} p={[0.14, 0, 0]} c="#94a3b8" />
            <Ball a={0.07} p={[0.3, 0, 0]} c="#0ea5e9" />
          </group>
        ))}
      </Spin>
      <Box s={[0.4, 0.03, 0.03]} p={[0.2, 1.1, 0]} c="#94a3b8" />
      <Cyl a={[0.09, 0.05, 0.16, 14]} p={[0.4, 1.16, 0]} c="#7dd3fc" />
      <Screen live={l} p={[0, 0.62, 0.1]} w={0.5} h={0.3} />
      <Light live={l} p={[-0.34, 0.9, 0]} s={0.07} colour="#38bdf8" />
    </>
  ),
  speaker: (l) => (
    <>
      <Box s={[0.6, 0.9, 0.36]} p={[0, 0.45, 0]} c="#1e293b" />
      {[[0.62, 0.19], [0.26, 0.12]].map(([y, r]) => (
        <group key={y}>
          <Cyl a={[r, r, 0.04, 24]} p={[0, y, 0.19]} c="#64748b" r={[Math.PI / 2, 0, 0]} />
          <Ball a={r * 0.45} p={[0, y, 0.2]} c="#0f172a" s={[1, 1, 0.5]} />
        </group>
      ))}
      <Notes live={l} y={1.05} />
    </>
  ),
  quiz: (l) => (
    <>
      <Box s={[1.0, 0.3, 0.45]} p={[0, 0.15, 0]} c="#4c1d95" />
      {[[-0.28, '#ef4444'], [0.28, '#3b82f6']].map(([x, c]) => (
        <group key={c as string}>
          <Cyl a={[0.17, 0.19, 0.08, 24]} p={[x as number, 0.34, 0]} c="#1f2937" />
          <Ball a={0.14} p={[x as number, 0.39, 0]} c={c as string} s={[1, 0.55, 1]} />
        </group>
      ))}
      <Post h={0.75} z={-0.2} />
      <Box s={[0.34, 0.34, 0.14]} p={[0, 0.9, -0.2]} c="#f59e0b" />
      <Notes live={l} y={1.2} />
    </>
  ),
  bird: (l) => (
    <>
      <Post h={0.8} c="#92400e" />
      <Box s={[0.5, 0.05, 0.08]} p={[0.18, 0.62, 0]} c="#92400e" />
      <Ball a={0.2} p={[0.02, 1.0, 0]} c="#38bdf8" s={[1.2, 1, 1]} />
      <Ball a={0.13} p={[0.19, 1.19, 0]} c="#7dd3fc" />
      <Cone a={[0.05, 0.12, 8]} p={[0.35, 1.18, 0]} c="#f97316" r={[0, 0, -Math.PI / 2]} />
      <Ball a={0.022} p={[0.22, 1.23, 0.11]} c="#111827" />
      <Box s={[0.22, 0.04, 0.12]} p={[-0.26, 1.04, 0]} c="#0284c7" r={[0, 0, -0.3]} />
      <Notes live={l} y={1.4} />
    </>
  ),
  timer: (l) => (
    <>
      <Box s={[0.6, 0.5, 0.2]} p={[0, 0.25, 0]} c="#e2e8f0" />
      <group position={[0, 0.78, 0]}>
        <Cone a={[0.2, 0.26, 20]} p={[0, 0.13, 0]} c="#fbbf24" r={[Math.PI, 0, 0]} />
        <Cone a={[0.2, 0.26, 20]} p={[0, -0.13, 0]} c="#fbbf24" />
        {[0.28, -0.28].map((y) => <Cyl key={y} a={[0.24, 0.24, 0.04, 20]} p={[0, y, 0]} c="#92400e" />)}
      </group>
      <Light live={l} p={[0, 0.3, 0.11]} s={0.05} />
      <Notes live={l} y={1.2} />
    </>
  ),
  clock: (l) => (
    <>
      <Cyl a={[0.4, 0.4, 0.2, 32]} p={[0, 0.55, 0]} c="#ef4444" r={[Math.PI / 2, 0, 0]} />
      <Cyl a={[0.32, 0.32, 0.22, 32]} p={[0, 0.55, 0]} c="#f8fafc" r={[Math.PI / 2, 0, 0]} />
      <Box s={[0.03, 0.2, 0.01]} p={[0, 0.64, 0.12]} c="#111827" />
      <Box s={[0.15, 0.03, 0.01]} p={[0.06, 0.55, 0.12]} c="#111827" />
      {[-0.27, 0.27].map((x) => <Ball key={x} a={0.14} p={[x, 0.92, 0]} c="#fbbf24" s={[1, 0.7, 1]} />)}
      {[-0.2, 0.2].map((x) => <Box key={x} s={[0.07, 0.22, 0.07]} p={[x, 0.12, 0]} c="#991b1b" r={[0, 0, x * 1.4]} />)}
      <Light live={l} p={[0, 1.04, 0]} s={0.08} />
      <Notes live={l} y={1.2} />
    </>
  ),
  stage: (l) => (
    <>
      <Box s={[1.15, 0.2, 0.62]} p={[0, 0.1, 0]} c="#7c2d12" />
      <Box s={[1.15, 0.85, 0.05]} p={[0, 0.62, -0.28]} c="#4c1d95" />
      {[-0.4, -0.2, 0, 0.2, 0.4].map((x, i) => <Light key={x} live={l} p={[x, 1.1, -0.24]} s={0.05} colour={i % 2 ? '#f472b6' : '#fde047'} />)}
      {[-0.3, 0.3].map((x) => <group key={x}><Box s={[0.26, 0.34, 0.2]} p={[x, 0.37, 0]} c="#f59e0b" /><Ball a={0.08} p={[x, 0.57, 0]} c="#ef4444" s={[1, 0.5, 1]} /></group>)}
      <Notes live={l} y={1.25} />
    </>
  ),
  scarecrow: (l) => (
    <>
      <Post h={0.9} c="#8a5a2b" />
      <Box s={[0.95, 0.07, 0.07]} p={[0, 0.85, 0]} c="#8a5a2b" />
      <Box s={[0.38, 0.42, 0.18]} p={[0, 0.76, 0]} c="#2563eb" />
      <Ball a={0.17} p={[0, 1.14, 0]} c="#fde68a" />
      <Cyl a={[0.28, 0.28, 0.03, 20]} p={[0, 1.28, 0]} c="#a16207" />
      <Cyl a={[0.14, 0.17, 0.18, 20]} p={[0, 1.38, 0]} c="#a16207" />
      {[-0.06, 0.06].map((x) => <Light key={x} live={l} p={[x, 1.16, 0.15]} s={0.032} colour="#ff4d4d" />)}
      {[-0.48, 0.48].map((x) => <Ball key={x} a={0.08} p={[x, 0.85, 0]} c="#facc15" />)}
      <Notes live={l} y={1.5} />
    </>
  ),
}

/** the real parts of the project, along the front of its base, doing what the program says */
function Parts({ goods, live }: { goods: string[]; live: LiveRef }) {
  const gap = Math.min(0.3, 1.15 / Math.max(1, goods.length))
  return (
    <>
      {goods.map((good, i) => (
        <group key={i} position={[(i - (goods.length - 1) / 2) * gap, 0, 0.52]} scale={0.62}>
          <LivePart good={good} live={live} />
        </group>
      ))}
    </>
  )
}

export const DOES: Record<string, Act[]> = { led: ['on', 'blink'], bulb: ['on', 'blink'], strip: ['on', 'blink'], rgb: ['red', 'green'], buzzer: ['beep'], speaker: ['play'], display: ['show'], motor: ['spin', 'turn'], servo: ['open', 'turn'], pump: ['pump'], vibrator: ['shake'], micro: ['on', 'blink', 'red', 'green', 'beep', 'play', 'show', 'spin', 'turn', 'open', 'pump', 'shake'] }

function LivePart({ good, live }: { good: string; live: LiveRef }) {
  const [now, setNow] = useState('')
  useFrame(() => {
    const mine = DOES[good]?.filter((a) => live.current.acts.includes(a)).join() ?? ''
    if (mine !== now) setNow(mine)
  })
  return <PartModel good={good} on={!!now} blink={now === 'blink'} color={good === 'rgb' && now ? (now.includes('red') ? '#ef4444' : '#22c55e') : undefined} />
}

/** which parts to show on the base: everything with a job to do or something to sense */
export const shownParts = (def: ProjectDef) => def.parts.map((p) => p.good).filter((g) => g !== 'resistor').slice(0, 6)

export function YardModel({ def, live }: { def: ProjectDef; live: LiveRef }) {
  const look = def.look ?? LOOKS[def.id]?.[0]
  const goods = shownParts(def)
  return (
    <group>
      {/* the base board everything is mounted on */}
      <Box s={[1.3, 0.1, 1.25]} p={[0, 0.05, 0.06]} c="#166534" />
      {[-0.58, 0.58].flatMap((x) => [-0.5, 0.62].map((z) => <Cyl key={`${x}${z}`} a={[0.03, 0.03, 0.02, 10]} p={[x, 0.11, z]} c="#d4a017" />))}
      <group position={[0, 0.1, -0.08]}>{look && MODELS[look](live)}</group>
      <group position={[0, 0.1, 0]}>
        <Parts goods={goods} live={live} />
      </group>
    </group>
  )
}
