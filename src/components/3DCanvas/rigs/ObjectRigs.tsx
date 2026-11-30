/** The machines made of objects: root stones, grove bells, singing stones, the Sun Tower, the urns and the beam */
import { useEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { torque, type Of } from '../../../state/puzzles'
import { SONG_LEAD, useStory } from '../../../state/story'
import { playNote } from '../../../audio/audio'
import { Decal, Plinth, Tag, Tap, textTexture, useGlideTo, type V3 } from './kit'
import type { RigProps } from './TurningRigs'

/* ------------------------------- root stones ------------------------------- */

const RING = (i: number, n: number, r: number): [number, number] => {
  const a = (i / n) * Math.PI * 2 + Math.PI / n
  return [Math.sin(a) * r, Math.cos(a) * r]
}

function RootStone({ icon, name, order, live, solved, onTap }: { icon: string; name: string; order: number; live: boolean; solved: boolean; onTap: () => void }) {
  const lit = order >= 0 || solved
  const ref = useGlideTo(() => ({ y: lit ? 0.34 : 0 }), 7)
  return (
    <Tap on={live} onTap={onTap} lift={0.12}>
      <mesh position={[0, 0.06, 0]} receiveShadow>
        <cylinderGeometry args={[0.55, 0.62, 0.12, 7]} />
        <meshStandardMaterial color="#44403c" roughness={1} />
      </mesh>
      <group ref={ref}>
        <mesh position={[0, 0.5, 0]} castShadow>
          <cylinderGeometry args={[0.3, 0.42, 0.85, 6]} />
          <meshStandardMaterial color={lit ? '#a3b18a' : '#78716c'} roughness={0.95} flatShading />
        </mesh>
        <mesh position={[0, 0.94, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.31, 0.045, 8, 24]} />
          <meshStandardMaterial color={lit ? '#4ade80' : '#57534e'} emissive="#22c55e" emissiveIntensity={lit ? 1.3 : 0} />
        </mesh>
        <Tag text={icon} size={0.66} position={[0, 1.42, 0]} bg={lit ? '#14532d' : 'rgba(28,25,23,0.85)'} />
        {order >= 0 && !solved && <Tag text={String(order + 1)} size={0.4} position={[0.42, 1.76, 0]} bg="#fde047" fg="#1c1917" />}
        {live && <Decal text={name.split(' ')[0]} size={0.62} position={[0, 0.2, 0.62]} fg="#fef9c3" />}
      </group>
    </Tap>
  )
}

function Bell({ i, icon, name, order, live, solved, onTap }: { i: number; icon: string; name: string; order: number; live: boolean; solved: boolean; onTap: () => void }) {
  const swing = useRef<THREE.Group>(null)
  const struck = useRef(-10)
  const before = useRef(order)
  const clockNow = useRef(0)
  useEffect(() => {
    if (order >= 0 && before.current < 0) {
      struck.current = clockNow.current
      playNote(i, true)
    }
    before.current = order
  }, [order, i])
  useFrame(({ clock }) => {
    clockNow.current = clock.elapsedTime
    const age = clock.elapsedTime - struck.current
    if (swing.current) swing.current.rotation.z = Math.sin(age * 9) * 0.55 * Math.exp(-age * 1.3) + (solved ? Math.sin(clock.elapsedTime * 2.2 + i) * 0.16 : 0)
  })
  const lit = order >= 0 || solved
  return (
    <Tap on={live} onTap={onTap} lift={0.1}>
      {[-0.55, 0.55].map((x) => (
        <mesh key={x} position={[x, 0.95, 0]} castShadow>
          <cylinderGeometry args={[0.08, 0.11, 1.9, 7]} />
          <meshStandardMaterial color="#6b4423" roughness={1} />
        </mesh>
      ))}
      <mesh position={[0, 1.88, 0]} castShadow>
        <boxGeometry args={[1.4, 0.16, 0.18]} />
        <meshStandardMaterial color="#4d3319" roughness={1} />
      </mesh>
      <group ref={swing} position={[0, 1.8, 0]}>
        <mesh position={[0, -0.52, 0]} castShadow>
          <cylinderGeometry args={[0.2, 0.42, 0.62, 18, 1, true]} />
          <meshStandardMaterial color={lit ? '#fbbf24' : '#92704a'} metalness={0.85} roughness={0.28} emissive="#f59e0b" emissiveIntensity={lit ? 0.5 : 0} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, -0.2, 0]}>
          <sphereGeometry args={[0.2, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color={lit ? '#fbbf24' : '#92704a'} metalness={0.85} roughness={0.28} />
        </mesh>
        <mesh position={[0, -0.86, 0]}>
          <sphereGeometry args={[0.09, 10, 8]} />
          <meshStandardMaterial color="#44403c" metalness={0.6} />
        </mesh>
      </group>
      <Tag text={icon} size={0.62} position={[0, 2.32, 0]} />
      {order >= 0 && !solved && <Tag text={String(order + 1)} size={0.4} position={[0.55, 2.55, 0]} bg="#fde047" fg="#1c1917" />}
      {live && <Decal text={name.split(' ')[0]} size={0.66} position={[0, 0.1, 0.5]} fg="#fef9c3" />}
      <mesh position={[0, 1.2, 0]} visible={false}>
        <boxGeometry args={[1.2, 1.9, 0.7]} />
      </mesh>
    </Tap>
  )
}

export function SequenceRig({ def, state, live, solved, onTap, bells }: RigProps<Of<'sequence'>> & { bells: boolean }) {
  const n = def.pieces.length
  return (
    <group>
      <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <ringGeometry args={[bells ? 2.2 : 1.9, bells ? 3.7 : 3.3, 48]} />
        <meshStandardMaterial color="#8a8178" roughness={1} />
      </mesh>
      {def.pieces.map((p, i) => {
        const [x, z] = RING(i, n, bells ? 2.9 : 2.6)
        const order = solved ? -1 : state.indexOf(i)
        return (
          <group key={p.label} position={[x, 0, z]}>
            {bells ? (
              <Bell i={i} icon={p.icon ?? ''} name={p.label} order={order} live={live} solved={solved} onTap={() => onTap(i)} />
            ) : (
              <RootStone icon={p.icon ?? ''} name={p.label} order={order} live={live} solved={solved} onTap={() => onTap(i)} />
            )}
          </group>
        )
      })}
    </group>
  )
}

/* ------------------------------ singing stones ----------------------------- */

const SONG_COLORS = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#3b82f6', '#a855f7']

export function MemoryRig({ def, state, live, solved, onTap }: RigProps<Of<'memory'>>) {
  const stones = useRef<(THREE.Group | null)[]>([])
  const mats = useRef<(THREE.MeshStandardMaterial | null)[]>([])
  const flash = useRef<number[]>(def.pieces.map(() => 0))
  const sung = useRef('')
  useFrame(({ clock }, dt) => {
    const play = useStory.getState().play
    // the stones sing the current round, one note every three quarters of a second
    if (live && play && !play.winning) {
      const song = def.rounds[play.state[0]]?.song ?? []
      const t = (performance.now() - play.songAt) / 1000 - SONG_LEAD
      const k = Math.floor(t / 0.75)
      if (t >= 0 && k < song.length) {
        const id = `${play.songAt}:${k}`
        if (sung.current !== id) {
          sung.current = id
          flash.current[song[k]] = 1
          playNote(song[k])
        }
      }
    }
    flash.current.forEach((v, i) => {
      flash.current[i] = Math.max(0, v - dt * 1.9)
      const m = mats.current[i]
      if (m) m.emissiveIntensity = 0.12 + flash.current[i] * 2.4 + (solved ? 0.7 + Math.sin(clock.elapsedTime * 3 + i) * 0.4 : 0)
      const s = stones.current[i]
      if (s) s.position.y = flash.current[i] * 0.45
    })
  })
  const press = (i: number) => {
    const play = useStory.getState().play
    if (!play) return
    const before = play.moves
    onTap(i)
    if ((useStory.getState().play?.moves ?? before) !== before) {
      flash.current[i] = 1
      playNote(i)
    }
  }
  return (
    <group>
      <mesh position={[0, 0.04, 0]} receiveShadow>
        <cylinderGeometry args={[3.3, 3.4, 0.08, 36]} />
        <meshStandardMaterial color="#57534e" roughness={1} />
      </mesh>
      {def.pieces.map((p, i) => {
        const [x, z] = RING(i, def.pieces.length, 2.3)
        return (
          <group key={p.label} position={[x, 0, z]}>
            <Tap on={live} onTap={() => press(i)} lift={0.1}>
              <group ref={(g) => void (stones.current[i] = g)}>
                <mesh position={[0, 0.62, 0]} rotation={[0, i, 0]} scale={[1, 1.45, 0.85]} castShadow>
                  <dodecahedronGeometry args={[0.46, 0]} />
                  <meshStandardMaterial ref={(m) => void (mats.current[i] = m)} color={SONG_COLORS[i]} emissive={SONG_COLORS[i]} emissiveIntensity={0.12} roughness={0.55} flatShading />
                </mesh>
              </group>
            </Tap>
          </group>
        )
      })}
      {/* a lamp for each song learned */}
      {def.rounds.map((_, i) => (
        <mesh key={i} position={[(i - 1) * 0.5, 0.3, 0]}>
          <octahedronGeometry args={[0.19, 0]} />
          <meshStandardMaterial color={state[0] > i || solved ? '#fde047' : '#57534e'} emissive="#f59e0b" emissiveIntensity={state[0] > i || solved ? 1.5 : 0} />
        </mesh>
      ))}
    </group>
  )
}

/* ------------------------------- the Sun Tower ----------------------------- */

const PEG = [-2.05, 0, 2.05]

function Disc({ d, discs, x, y, live }: { d: number; discs: number; x: number; y: number; live: boolean }) {
  const ref = useRef<THREE.Group>(null)
  const first = useRef(true)
  useFrame((_, dt) => {
    const g = ref.current
    if (!g) return
    if (first.current) {
      g.position.set(x, y, 0)
      first.current = false
      return
    }
    // lift clear first, then travel, then settle: the stone never passes through a tower
    const travelling = Math.abs(g.position.x - x) > 0.06
    const wantY = travelling ? 3.1 : y
    g.position.y += (wantY - g.position.y) * Math.min(1, dt * 12)
    if (!travelling || g.position.y > 2.7) g.position.x += (x - g.position.x) * Math.min(1, dt * 8)
    g.rotation.y += dt * (travelling && live ? 3 : 0)
  })
  const r = 0.94 - (d / discs) * 0.58
  return (
    <group ref={ref}>
      <mesh castShadow receiveShadow>
        <cylinderGeometry args={[r * 0.92, r, 0.34, 8]} />
        <meshStandardMaterial color={['#78716c', '#a8a29e', '#c8a96a', '#fbbf24'][d % 4]} roughness={0.75} metalness={d === discs - 1 ? 0.6 : 0.1} flatShading />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[r * 0.97, 0.045, 8, 8]} />
        <meshStandardMaterial color="#92400e" metalness={0.7} />
      </mesh>
    </group>
  )
}

export function TowerRig({ def, state, live, solved, onTap }: RigProps<Of<'hanoi'>>) {
  const held = state[def.discs]
  return (
    <group>
      <mesh position={[0, 0.2, 0]} receiveShadow castShadow>
        <boxGeometry args={[6.4, 0.4, 2.5]} />
        <meshStandardMaterial color="#57534e" roughness={0.95} />
      </mesh>
      {PEG.map((x, peg) => (
        <group key={peg} position={[x, 0, 0]}>
          <Tap on={live} onTap={() => onTap(peg)} lift={0.04}>
            <mesh position={[0, 0.48, 0]} receiveShadow>
              <cylinderGeometry args={[1, 1.05, 0.16, 8]} />
              <meshStandardMaterial color={peg === 2 ? '#a16207' : '#8a8178'} roughness={0.8} />
            </mesh>
            <mesh position={[0, 1.4, 0]} castShadow>
              <cylinderGeometry args={[0.09, 0.11, 1.7, 8]} />
              <meshStandardMaterial color="#44403c" metalness={0.6} />
            </mesh>
            <mesh position={[0, 1.6, 0]} visible={false}>
              <boxGeometry args={[1.9, 2.6, 1.9]} />
            </mesh>
          </Tap>
          <Decal text={peg === 0 ? 'I' : peg === 1 ? 'II' : '★'} size={0.6} position={[0, 0.42, 1.12]} fg="#fde68a" />
        </group>
      ))}
      {state.slice(0, def.discs).map((peg, d) => {
        const below = state.slice(0, d).filter((p, j) => p === peg && j !== held).length
        return <Disc key={d} d={d} discs={def.discs} x={PEG[peg]} y={held === d ? 2.75 : 0.74 + below * 0.35} live={live} />
      })}
      {solved && (
        <mesh position={[PEG[2], 2.9, 0]}>
          <octahedronGeometry args={[0.34, 0]} />
          <meshStandardMaterial color="#fde047" emissive="#f59e0b" emissiveIntensity={1.6} />
        </mesh>
      )}
    </group>
  )
}

/* --------------------------------- the urns -------------------------------- */

const URN_X = [-2.1, 0.15, 2.1]

function Urn({ i, capacity, amount, picked, pourFrom, name, live, onTap }: { i: number; capacity: number; amount: number; picked: boolean; pourFrom: number; name: string; live: boolean; onTap: () => void }) {
  const h = 0.55 + capacity * 0.22
  const r = 0.4 + capacity * 0.035
  const water = useRef<THREE.Mesh>(null)
  const level = useRef(amount / capacity)
  const body = useGlideTo(() => ({ y: picked ? 0.55 : 0, rz: picked ? (pourFrom < 0 ? 0.14 : 0) : 0 }), 9)
  useFrame((_, dt) => {
    level.current += (amount / capacity - level.current) * Math.min(1, dt * 3.2)
    if (!water.current) return
    water.current.visible = level.current > 0.01
    water.current.scale.y = Math.max(0.001, level.current)
    water.current.position.y = 0.06 + (level.current * (h - 0.14)) / 2
  })
  return (
    <group position={[URN_X[i], 0.86, 0]}>
      <Tap on={live} onTap={onTap} lift={0.08}>
        <group ref={body}>
          <mesh ref={water} position={[0, 0.1, 0]}>
            <cylinderGeometry args={[r * 0.88, r * 0.72, h - 0.14, 24]} />
            <meshStandardMaterial color="#0ea5e9" emissive="#0369a1" emissiveIntensity={0.45} />
          </mesh>
          <mesh position={[0, h / 2, 0]}>
            <cylinderGeometry args={[r, r * 0.8, h, 24, 1, true]} />
            <meshStandardMaterial color="#c2703d" transparent opacity={0.36} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
          {[0, h].map((y) => (
            <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[y ? r : r * 0.8, 0.075, 10, 28]} />
              <meshStandardMaterial color={picked ? '#fde047' : '#9a4f24'} emissive="#f59e0b" emissiveIntensity={picked ? 0.9 : 0} roughness={0.6} />
            </mesh>
          ))}
          <mesh position={[0, h / 2, 0]} visible={false}>
            <cylinderGeometry args={[r + 0.1, r + 0.1, h + 0.4, 10]} />
          </mesh>
        </group>
      </Tap>
      <Tag text={`${amount}`} size={0.62} position={[0, h + 0.95, 0]} bg="#0c4a6e" fg="#e0f2fe" />
      <Decal text={name} size={0.62} position={[0, 0.02, 1.05]} fg="#fef3c7" />
    </group>
  )
}

export function JarRig({ def, state, live, onTap }: RigProps<Of<'jars'>>) {
  const picked = state[def.sizes.length]
  return (
    <group>
      <Plinth w={6.2} d={2.4} />
      {def.sizes.map((capacity, i) => (
        <Urn key={i} i={i} capacity={capacity} amount={state[i]} picked={picked === i} pourFrom={-1} name={`/${capacity}`} live={live} onTap={() => onTap(i)} />
      ))}
    </group>
  )
}

/* ------------------------------- the great beam ---------------------------- */

const HOOK = 1.15

function Weight({ w, i, hook, slot, tilt, live, onTap }: { w: number; i: number; hook: number; slot: number; tilt: () => number; live: boolean; onTap: () => void }) {
  const ref = useRef<THREE.Group>(null)
  const first = useRef(true)
  const s = 0.34 + w * 0.035
  useFrame((_, dt) => {
    const g = ref.current
    if (!g) return
    const a = tilt()
    // hung stones swing with the beam; the others wait on the floor in front
    const to: V3 = hook ? [slot * HOOK * Math.cos(a), 3 + slot * HOOK * Math.sin(a) - 1.1, 0] : [(i - 1.5) * 1.25, s / 2 + 0.12, 2.1]
    const k = first.current ? 1 : Math.min(1, dt * 7)
    first.current = false
    g.position.x += (to[0] - g.position.x) * k
    g.position.y += (to[1] - g.position.y) * k
    g.position.z += (to[2] - g.position.z) * k
  })
  return (
    <group ref={ref}>
      <Tap on={live} onTap={onTap} lift={0.1}>
        <mesh castShadow>
          <boxGeometry args={[s * 1.6, s * 1.4, s * 1.3]} />
          <meshStandardMaterial color="#a8a29e" roughness={0.85} flatShading />
        </mesh>
        <mesh position={[0, 0, s * 0.66]}>
          <planeGeometry args={[s * 1.1, s * 1.1]} />
          <meshBasicMaterial map={textTexture(String(w), { bg: '#fef3c7' })} toneMapped={false} />
        </mesh>
        {hook > 0 && (
          <mesh position={[0, s * 0.7 + (1.1 - s * 0.7) / 2, 0]}>
            <cylinderGeometry args={[0.025, 0.025, 1.1 - s * 0.7, 6]} />
            <meshStandardMaterial color="#44403c" metalness={0.7} />
          </mesh>
        )}
      </Tap>
    </group>
  )
}

export function BeamRig({ def, state, live, solved, onTap }: RigProps<Of<'levers'>>) {
  const beam = useRef<THREE.Group>(null)
  const angle = useRef<number | null>(null)
  const target = -THREE.MathUtils.clamp(torque(def, state) * 0.006, -0.22, 0.22)
  useFrame((_, dt) => {
    angle.current = angle.current === null ? target : angle.current + (target - angle.current) * Math.min(1, dt * 3.5)
    if (beam.current) beam.current.rotation.z = angle.current
  })
  const level = solved || torque(def, state) === 0
  return (
    <group>
      <mesh position={[0, 1.3, -0.45]} castShadow>
        <coneGeometry args={[0.95, 2.9, 4]} />
        <meshStandardMaterial color="#57534e" roughness={0.95} flatShading />
      </mesh>
      <group ref={beam} position={[0, 3, 0]}>
        <mesh castShadow>
          <boxGeometry args={[HOOK * 6.6, 0.24, 0.34]} />
          <meshStandardMaterial color={level ? '#d97706' : '#7c4a21'} metalness={0.55} roughness={0.45} emissive="#b45309" emissiveIntensity={solved ? 0.6 : 0} />
        </mesh>
        {[-3, -2, -1, 1, 2, 3].map((slot) => (
          <group key={slot} position={[slot * HOOK, 0, 0]}>
            <mesh position={[0, -0.19, 0]} rotation={[0, 0, 0]}>
              <torusGeometry args={[0.09, 0.025, 6, 14]} />
              <meshStandardMaterial color="#fbbf24" metalness={0.9} />
            </mesh>
            <Tag text={String(Math.abs(slot))} size={0.34} position={[0, 0.4, 0]} />
          </group>
        ))}
        <mesh position={[0, 0, 0.22]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.2, 0.2, 0.14, 16]} />
          <meshStandardMaterial color="#fbbf24" metalness={0.9} roughness={0.25} />
        </mesh>
      </group>
      {/* the iron heart */}
      <IronHeart weight={def.fixed.weight} slot={def.fixed.slot} tilt={() => angle.current ?? 0} />
      {def.weights.map((w, i) => (
        <Weight key={w} w={w} i={i} hook={state[i]} slot={state[i] ? def.slots[state[i] - 1] : 0} tilt={() => angle.current ?? 0} live={live} onTap={() => onTap(i)} />
      ))}
    </group>
  )
}

function IronHeart({ weight, slot, tilt }: { weight: number; slot: number; tilt: () => number }) {
  const ref = useRef<THREE.Group>(null)
  useFrame(() => {
    const a = tilt()
    ref.current?.position.set(slot * HOOK * Math.cos(a), 3 + slot * HOOK * Math.sin(a) - 1.1, 0)
  })
  return (
    <group ref={ref}>
      <mesh castShadow>
        <dodecahedronGeometry args={[0.55, 0]} />
        <meshStandardMaterial color="#1f2937" metalness={0.85} roughness={0.35} flatShading />
      </mesh>
      <mesh position={[0, 0.72, 0]}>
        <cylinderGeometry args={[0.035, 0.035, 0.8, 6]} />
        <meshStandardMaterial color="#44403c" metalness={0.7} />
      </mesh>
      <Tag text={String(weight)} size={0.5} position={[0, 0, 0.62]} bg="#7f1d1d" />
    </group>
  )
}
