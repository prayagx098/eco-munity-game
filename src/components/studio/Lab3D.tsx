/** What is on the chemistry bench: the beaker and whatever is happening in it, plus the tools the character uses */
import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { Group, Mesh } from 'three'
import { REACTIVE, SUB, colorOf, type Action, type Fx } from '../../state/lab'
import { sfx } from '../../audio/audio'
import { BENCH_Y, type V3 } from './Studio'

export const BEAKER: V3 = [0, BENCH_Y, 0.14]
/** where the scientist stands: beside the beaker, turned towards it */
export const STAND = { x: 0.5, z: -0.34, turn: -0.8 }
const R = 0.22
const H = 0.46

export interface Pour {
  sub: string
  id: number
}

/** a bottle (or scoop) flies over, tips up and pours */
function Pouring({ pour }: { pour: Pour }) {
  const tool = useRef<Group>(null)
  const stream = useRef<Group>(null)
  const t = useRef(0)
  const s = SUB[pour.sub]
  useFrame((_, dt) => {
    t.current += dt
    const p = t.current
    const g = tool.current
    if (!g) return
    const go = THREE.MathUtils.smoothstep(p, 0, 0.4) - THREE.MathUtils.smoothstep(p, 1.05, 1.4)
    g.position.set(0.34 - go * 0.06, 0.24 + go * 0.53, -0.24 + go * 0.24)
    g.rotation.z = (THREE.MathUtils.smoothstep(p, 0.35, 0.55) - THREE.MathUtils.smoothstep(p, 0.95, 1.1)) * 1.9
    g.visible = p < 1.45
    if (stream.current) {
      stream.current.visible = p > 0.5 && p < 1.05
      stream.current.children.forEach((c, i) => {
        const f = (p * 2.6 + i / stream.current!.children.length) % 1
        c.position.set(0.09 - f * 0.07 + (s.solid ? Math.sin(i * 7) * 0.035 : 0), 0.66 - f * 0.55, s.solid ? Math.cos(i * 5) * 0.035 : 0)
      })
    }
  })
  return (
    <group>
      <group ref={tool}>
        {s.solid ? (
          <>
            <mesh>
              <cylinderGeometry args={[0.11, 0.08, 0.13, 14]} />
              <meshStandardMaterial color="#e2e8f0" />
            </mesh>
            <mesh position={[0, 0.07, 0]}>
              <sphereGeometry args={[0.09, 12, 8]} />
              <meshStandardMaterial color={s.color} />
            </mesh>
          </>
        ) : (
          <>
            <mesh>
              <cylinderGeometry args={[0.1, 0.1, 0.26, 16]} />
              <meshStandardMaterial color={s.color} roughness={0.15} />
            </mesh>
            <mesh position={[0, 0.18, 0]}>
              <cylinderGeometry args={[0.038, 0.06, 0.11, 10]} />
              <meshStandardMaterial color="#e2e8f0" />
            </mesh>
          </>
        )}
      </group>
      <group ref={stream}>
        {Array.from({ length: s.solid ? 14 : 18 }, (_, i) => (
          <mesh key={i}>
            <sphereGeometry args={[s.solid ? 0.022 : 0.02, 6, 5]} />
            <meshStandardMaterial color={s.color} emissive={s.color} emissiveIntensity={0.3} />
          </mesh>
        ))}
      </group>
    </group>
  )
}

/** things that rise, spread or flicker, moved every frame */
function Particles({ n, r, color, size, from, to, speed, opacity = 0.8 }: { n: number; r: number; color: string; size: number; from: number; to: number; speed: number; opacity?: number }) {
  const g = useRef<Group>(null)
  useFrame(({ clock }) => {
    g.current?.children.forEach((c, i) => {
      const f = (clock.elapsedTime * speed * (0.7 + (i % 5) * 0.14) + i / n) % 1
      const a = i * 2.4
      const d = r * (0.25 + ((i * 7) % 10) / 13)
      c.position.set(Math.cos(a) * d, from + (to - from) * f, Math.sin(a) * d)
      c.scale.setScalar(0.5 + f * 0.8)
    })
  })
  return (
    <group ref={g}>
      {Array.from({ length: n }, (_, i) => (
        <mesh key={i}>
          <sphereGeometry args={[size, 8, 6]} />
          <meshStandardMaterial color={color} transparent opacity={opacity} />
        </mesh>
      ))}
    </group>
  )
}

/** scattered pieces at fixed places */
const scatter = (n: number, r: number, y: (i: number) => number): V3[] => Array.from({ length: n }, (_, i) => [Math.cos(i * 2.4) * r * (((i * 7) % 10) / 10 + 0.1), y(i), Math.sin(i * 2.4) * r * (((i * 3) % 10) / 10 + 0.1)])

/** a flickering flame of any colour, with its glow */
function Flame({ color, size = 1 }: { color: string; size?: number }) {
  const g = useRef<Group>(null)
  useFrame(({ clock }) => {
    if (!g.current) return
    const t = clock.elapsedTime
    g.current.scale.set(size * (1 + Math.sin(t * 17) * 0.1), size * (1 + Math.sin(t * 23) * 0.2), size)
  })
  return (
    <group ref={g}>
      <mesh position={[0, 0.09, 0]}>
        <coneGeometry args={[0.07, 0.24, 10]} />
        <meshBasicMaterial color={color} transparent opacity={0.85} />
      </mesh>
      <mesh position={[0, 0.06, 0]}>
        <coneGeometry args={[0.035, 0.13, 8]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.9} />
      </mesh>
      <pointLight position={[0, 0.12, 0.1]} color={color} intensity={2.5} distance={1.8} />
    </group>
  )
}

/**
 * A water-loving metal: a silver ball that skates about, hisses, catches fire (sodium after a moment, potassium at
 * once, lithium not at all), spits sparks, shrinks and ends with a pop.
 */
function Skater({ level, going, flame, delay, trail }: { level: number; going: boolean; flame?: string; delay: number; trail?: boolean }) {
  const g = useRef<Group>(null)
  const fire = useRef<Group>(null)
  const sparks = useRef<Group>(null)
  const pink = useRef<Group>(null)
  const burst = useRef<Mesh>(null)
  const t = useRef(0)
  const heard = useRef(0)
  const dropped = useRef(0)
  useFrame((_, dt) => {
    const ball = g.current
    if (!ball) return
    if (!going) {
      t.current = 0
      heard.current = 0
      ball.visible = true
      ball.position.set(0, level > 0 ? level + 0.02 : 0.05, 0)
      ball.scale.setScalar(1)
      return
    }
    t.current += dt
    const p = t.current
    if (heard.current === 0) (heard.current = 1), sfx('fizz')
    if (heard.current === 1 && flame && p > delay) (heard.current = 2), sfx('ignite')
    if (heard.current < 3 && p > 9) (heard.current = 3), sfx('pop')
    const speed = Math.min(1, p / 1.6)
    const x = Math.sin(p * 4.3) * R * 0.66 * speed
    const z = Math.sin(p * 3.1 + 1) * R * 0.66 * speed
    const gone = p > 9
    ball.position.set(x, level + 0.025 + (flame && p > delay ? Math.abs(Math.sin(p * 17)) * 0.018 : 0), z)
    ball.scale.setScalar(Math.max(0.3, 1 - p / 12))
    ball.visible = !gone
    if (fire.current) fire.current.visible = !!flame && p > delay && !gone
    if (sparks.current) {
      sparks.current.visible = !!flame && p > delay && p < 9.6
      sparks.current.children.forEach((c, i) => {
        const f = (p * 1.9 + i / 18) % 1
        const a = i * 2.4 + Math.floor(p * 1.9 + i / 18) * 1.7
        const out = f * (p > 9 ? 0.75 : 0.34)
        c.position.set(x + Math.cos(a) * out, level + 0.04 + f * 0.7 - f * f * 0.62, z + Math.sin(a) * out)
        c.scale.setScalar(1 - f)
      })
    }
    if (burst.current) {
      const k = (p - 9) / 0.35
      burst.current.visible = !!flame && k > 0 && k < 1
      burst.current.position.set(x, level + 0.05, z)
      burst.current.scale.setScalar(Math.max(0.01, k))
      ;(burst.current.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - k)
    }
    // a pink trail where alkali has formed
    if (pink.current && p < 9 && p > dropped.current * 0.28) {
      const spot = pink.current.children[dropped.current % pink.current.children.length]
      spot.position.set(x, level + 0.008, z)
      spot.visible = true
      dropped.current++
    }
  })
  return (
    <>
      <group ref={g}>
        <mesh castShadow>
          <dodecahedronGeometry args={[0.05]} />
          <meshStandardMaterial color="#e4e4e7" metalness={0.85} roughness={0.25} />
        </mesh>
        <group ref={fire} visible={false}>
          {flame && <Flame color={flame} size={2.1} />}
        </group>
      </group>
      <group ref={sparks} visible={false}>
        {Array.from({ length: 18 }, (_, i) => (
          <mesh key={i}>
            <sphereGeometry args={[0.013, 6, 4]} />
            <meshBasicMaterial color={i % 3 ? (flame ?? '#fbbf24') : '#ffffff'} />
          </mesh>
        ))}
      </group>
      <mesh ref={burst} visible={false}>
        <sphereGeometry args={[0.3, 16, 12]} />
        <meshBasicMaterial color={flame ?? '#ffffff'} transparent depthWrite={false} />
      </mesh>
      {trail && (
        <group ref={pink}>
          {Array.from({ length: 26 }, (_, i) => (
            <mesh key={i} visible={false} rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[0.038, 12]} />
              <meshBasicMaterial color="#ec4899" transparent opacity={0.75} />
            </mesh>
          ))}
        </group>
      )}
    </>
  )
}

/** cold white fog spilling over the rim */
function Fog() {
  const g = useRef<Group>(null)
  useFrame(({ clock }) => {
    g.current?.children.forEach((c, i) => {
      const f = (clock.elapsedTime * 0.22 + i / 30) % 1
      const a = i * 2.4
      const out = R * 0.5 + f * 0.55
      c.position.set(Math.cos(a) * out, f < 0.25 ? H - 0.1 + f * 0.6 : Math.max(0.04, H + 0.05 - (f - 0.25) * 0.75), Math.sin(a) * out * 0.7)
      c.scale.setScalar(0.5 + f * 1.3)
      ;((c as Mesh).material as THREE.MeshStandardMaterial).opacity = 0.45 * (1 - f)
    })
  })
  return (
    <group ref={g}>
      {Array.from({ length: 30 }, (_, i) => (
        <mesh key={i}>
          <sphereGeometry args={[0.07, 8, 6]} />
          <meshStandardMaterial color="#f8fafc" transparent depthWrite={false} />
        </mesh>
      ))}
    </group>
  )
}

/** a solid forming: flakes drifting down and a layer building up at the bottom */
function Deposit({ color, level }: { color: string; level: number }) {
  const layer = useRef<Mesh>(null)
  const t = useRef(0)
  useFrame((_, dt) => {
    t.current += dt
    if (layer.current) layer.current.scale.y = Math.max(0.01, Math.min(1, t.current / 3))
  })
  return (
    <group>
      <mesh ref={layer} position={[0, 0.045, 0]}>
        <cylinderGeometry args={[R - 0.02, R - 0.02, 0.07, 24]} />
        <meshStandardMaterial color={color} roughness={1} />
      </mesh>
      {level > 0 && <Particles n={30} r={R - 0.04} color={color} size={0.012} from={level} to={0.07} speed={0.3} opacity={1} />}
    </group>
  )
}

/** food colouring chased round the top of the milk by soap */
function Swirl({ level }: { level: number }) {
  const g = useRef<Group>(null)
  const t = useRef(0)
  useFrame((_, dt) => {
    t.current += dt
    const out = 0.35 + Math.min(0.65, t.current / 4)
    g.current?.children.forEach((c, i) => {
      const a = i * 0.9 + t.current * (0.9 - (i % 5) * 0.12)
      const r = (R - 0.04) * out * (0.45 + ((i * 7) % 10) / 18)
      c.position.set(Math.cos(a) * r, level + 0.018, Math.sin(a) * r)
    })
  })
  return (
    <group ref={g}>
      {Array.from({ length: 36 }, (_, i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.022, 10]} />
          <meshBasicMaterial color={['#ef4444', '#3b82f6', '#facc15', '#22c55e'][i % 4]} />
        </mesh>
      ))}
    </group>
  )
}

/** colour leaving the crystals at the bottom and thinning out as it goes */
function Spread({ level }: { level: number }) {
  const cloud = useRef<Mesh>(null)
  const t = useRef(0)
  useFrame((_, dt) => {
    t.current += dt
    const k = Math.min(1, t.current / 6)
    cloud.current?.scale.set(1 + k * 2.2, 1 + k * (level / 0.06 - 1), 1 + k * 2.2)
    if (cloud.current) (cloud.current.material as THREE.MeshStandardMaterial).opacity = 0.95 * (1 - k)
  })
  return (
    <mesh ref={cloud} position={[0, 0.045, 0]}>
      <sphereGeometry args={[0.065, 16, 12]} />
      <meshStandardMaterial color="#581c87" transparent depthWrite={false} />
    </mesh>
  )
}

/** pieces of metal: ribbon curls, turnings or granules */
function Metal({ id, y, dissolving }: { id: string; y: number; dissolving?: boolean }) {
  const g = useRef<Group>(null)
  const left = useRef(1)
  useFrame((_, dt) => {
    left.current = dissolving ? Math.max(0, left.current - dt / 6) : 1
    g.current?.children.forEach((c) => c.scale.setScalar(Math.max(0.001, left.current)))
  })
  const color = SUB[id].color
  const curly = id === 'magnesium' || id === 'cumetal'
  return (
    <group ref={g} position={[0, y, 0]}>
      {scatter(curly ? 5 : 8, R * 0.55, (i) => 0.035 + (i % 3) * 0.018).map((p, i) => (
        <mesh key={i} position={p} rotation={[i, i * 1.7, i * 0.6]} castShadow>
          {curly ? <torusGeometry args={[0.04, 0.009, 6, 16, Math.PI * 1.6]} /> : <dodecahedronGeometry args={[0.03]} />}
          <meshStandardMaterial color={color} metalness={0.8} roughness={0.3} />
        </mesh>
      ))}
    </group>
  )
}

/** a dry powder or solid turning, little by little, into what heat makes of it */
function Charred({ from, to }: { from: string; to: string }) {
  const mat = useRef<THREE.MeshStandardMaterial>(null)
  const t = useRef(0)
  useFrame((_, dt) => {
    t.current += dt
    mat.current?.color.set(from).lerp(new THREE.Color(to), Math.min(1, t.current / 2.5))
  })
  return (
    <mesh position={[0, 0.035, 0]} scale={[1.15, 0.42, 1.15]}>
      <sphereGeometry args={[0.12, 16, 10]} />
      <meshStandardMaterial ref={mat} color={from} roughness={1} />
    </mesh>
  )
}

const SOLUBLE = ['salt', 'sugar', 'soda', 'epsom', 'turmeric', 'washsoda', 'cacl2', 'kcl', 'licl', 'srcl', 'cucl', 'nh4cl', 'borax']
/** solids that have a shape of their own below */
const SHAPED = ['nail', 'potato', 'apple', 'eggshell', 'chalk', 'ice', 'raisins', 'pepper', 'filings', 'dryice', 'magnesium', 'zinc', 'cumetal', 'calcium', ...REACTIVE]

function Solids({ items, fx, action, level, deposit }: { items: string[]; fx: Fx[]; action?: Action; level: number; deposit?: string }) {
  const has = (f: Fx) => fx.includes(f)
  const raisins = useRef<Group>(null)
  const pepper = useRef<Group>(null)
  const spread = useRef(0)
  useFrame(({ clock }, dt) => {
    const dance = items.includes('fizzy')
    raisins.current?.children.forEach((c, i) => {
      c.position.y = dance ? 0.04 + Math.abs(Math.sin(clock.elapsedTime * (0.8 + i * 0.17) + i)) * Math.max(0, level - 0.06) : 0.035
    })
    const flee = items.includes('pepper') && items.includes('soap')
    spread.current = THREE.MathUtils.damp(spread.current, flee ? 1 : 0, 3, dt)
    pepper.current?.scale.set(1 + spread.current * 0.9, 1, 1 + spread.current * 0.9)
  })
  const liquid = level > 0
  const mounds = items.filter((i) => SUB[i].solid && !SHAPED.includes(i) && !(liquid && SOLUBLE.includes(i) && !has('crystals')))
  // cut apple browns in air, not under a liquid
  const browned = has('browned') || (action === 'wait' && !liquid)
  if (has('char')) return <Charred from={SUB[items.find((i) => SUB[i].solid) ?? 'sugar'].color} to={deposit ?? '#18181b'} />
  return (
    <group>
      {(has('filtered') ? [] : mounds).map((id, n) => (
        <mesh key={id} position={[(n % 3) * 0.05 - 0.05, 0.035, (n % 2) * 0.06 - 0.03]} scale={[1, 0.42, 1]}>
          <sphereGeometry args={[0.12, 16, 10]} />
          <meshStandardMaterial color={SUB[id].color} roughness={1} />
        </mesh>
      ))}
      {['magnesium', 'zinc', 'cumetal', 'calcium'].filter((i) => items.includes(i)).map((id) => (
        <Metal key={id} id={id} y={0} dissolving={id === 'magnesium' && action !== 'splint' && has('bubbles') && (items.includes('hcl') || items.includes('h2so4'))} />
      ))}
      {items.includes('dryice') &&
        [[-0.07, 0.03], [0.07, -0.03], [0, 0.08]].map(([x, z], i) => (
          <mesh key={i} position={[x, 0.05, z]} rotation={[i, i * 2, 0]}>
            <boxGeometry args={[0.08, 0.08, 0.08]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.9} />
          </mesh>
        ))}
      {items.includes('nail') && action !== 'magnet' && (
        <mesh position={[0.02, 0.16, 0]} rotation={[0, 0, 0.55]}>
          <cylinderGeometry args={[0.022, 0.006, 0.36, 8]} />
          <meshStandardMaterial color={has('copper') ? '#c2621f' : has('rust') ? '#9a3412' : '#a1a1aa'} metalness={0.6} roughness={has('rust') ? 0.9 : 0.35} />
        </mesh>
      )}
      {items.includes('potato') && (
        <mesh position={[0.04, 0.035, 0]}>
          <cylinderGeometry args={[0.11, 0.11, 0.05, 18]} />
          <meshStandardMaterial color={items.includes('iodine') && !items.includes('lemon') ? '#312e81' : '#fde68a'} />
        </mesh>
      )}
      {items.includes('apple') && (
        <mesh position={[0, 0.09, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.13, 0.13, 0.07, 3]} />
          <meshStandardMaterial color={browned ? '#a16207' : '#fef3c7'} />
        </mesh>
      )}
      {items.includes('eggshell') && (
        <mesh position={[0, 0.06, 0]} scale={has('soften') ? 0.7 : 1}>
          <sphereGeometry args={[0.1, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.65]} />
          <meshStandardMaterial color={has('soften') ? '#fff7ed' : '#e8c39a'} side={THREE.DoubleSide} />
        </mesh>
      )}
      {items.includes('chalk') && (
        <mesh position={[-0.02, 0.04, 0]} rotation={[0, 0.5, Math.PI / 2]}>
          <cylinderGeometry args={[0.03, 0.03, 0.22, 10]} />
          <meshStandardMaterial color="#f5f5f4" />
        </mesh>
      )}
      {items.includes('ice') &&
        action !== 'heat' &&
        !(has('melt') && !items.includes('salt')) &&
        [[-0.08, 0.02], [0.08, -0.04], [0.01, 0.09]].map(([x, z], i) => (
          <mesh key={i} position={[x, Math.max(0.05, level - 0.02) + i * 0.015, z]} rotation={[i, i * 2, 0]}>
            <boxGeometry args={[0.09, 0.09, 0.09]} />
            <meshStandardMaterial color="#e0f2fe" transparent opacity={0.75} roughness={0.05} />
          </mesh>
        ))}
      {items.includes('raisins') && (
        <group ref={raisins}>
          {scatter(6, R * 0.7, () => 0.035).map((p, i) => (
            <mesh key={i} position={p} scale={[1, 0.75, 0.8]}>
              <sphereGeometry args={[0.032, 8, 6]} />
              <meshStandardMaterial color="#5b1d3a" roughness={1} />
            </mesh>
          ))}
        </group>
      )}
      {items.includes('pepper') && (
        <group ref={pepper} position={[0, level + 0.006, 0]}>
          {scatter(46, R * 0.46, () => 0).map((p, i) => (
            <mesh key={i} position={p}>
              <sphereGeometry args={[0.008, 5, 4]} />
              <meshStandardMaterial color="#292524" />
            </mesh>
          ))}
        </group>
      )}
      {items.includes('filings') && action !== 'magnet' &&
        scatter(30, R * 0.8, (i) => 0.02 + (i % 4) * 0.012).map((p, i) => (
          <mesh key={i} position={p} rotation={[i, i, i]}>
            <boxGeometry args={[0.028, 0.008, 0.008]} />
            <meshStandardMaterial color="#3f3f46" metalness={0.7} />
          </mesh>
        ))}
      {has('curds') &&
        !has('filtered') &&
        scatter(26, R * 0.85, (i) => (has('filtered') ? 0.03 + (i % 3) * 0.02 : 0.05 + ((i * 29) % 100) / 100 * Math.max(0.05, level - 0.08))).map((p, i) => (
          <mesh key={i} position={p}>
            <sphereGeometry args={[0.022 + (i % 3) * 0.006, 8, 6]} />
            <meshStandardMaterial color="#fffbeb" roughness={1} />
          </mesh>
        ))}
      {has('crystals') &&
        scatter(16, R * 0.8, (i) => 0.03 + (i % 3) * 0.012).map((p, i) => (
          <mesh key={i} position={p} rotation={[i, i * 1.7, 0]} scale={items.includes('epsom') ? [0.45, 2.4, 0.45] : [1, 1, 1]}>
            <octahedronGeometry args={[0.035]} />
            <meshStandardMaterial color="#ffffff" emissive="#bae6fd" emissiveIntensity={0.5} />
          </mesh>
        ))}
      {has('rust') &&
        scatter(18, R * 0.7, (i) => 0.02 + (i % 5) * 0.04).map((p, i) => (
          <mesh key={i} position={p}>
            <sphereGeometry args={[0.012, 6, 5]} />
            <meshStandardMaterial color="#9a3412" />
          </mesh>
        ))}
    </group>
  )
}

/** the magnet sweeping in and lifting the iron out */
function Magnet({ iron, nail }: { iron: boolean; nail: boolean }) {
  const g = useRef<Group>(null)
  const t = useRef(0)
  useFrame((_, dt) => {
    t.current += dt
    const down = THREE.MathUtils.smoothstep(t.current, 0, 0.8)
    const up = THREE.MathUtils.smoothstep(t.current, 1.1, 1.9)
    g.current?.position.set(0, 0.85 - down * 0.62 + up * 0.36, 0)
    const load = g.current?.children[3]
    if (load) load.visible = t.current > 0.85
  })
  return (
    <group ref={g}>
      {[-0.07, 0.07].map((x) => (
        <mesh key={x} position={[x, 0.1, 0]}>
          <boxGeometry args={[0.06, 0.2, 0.07]} />
          <meshStandardMaterial color="#dc2626" />
        </mesh>
      ))}
      <mesh position={[0, 0.23, 0]}>
        <boxGeometry args={[0.2, 0.07, 0.07]} />
        <meshStandardMaterial color="#dc2626" />
      </mesh>
      <group>
        {nail && (
          <mesh position={[0, -0.02, 0]} rotation={[0, 0, 1.45]}>
            <cylinderGeometry args={[0.022, 0.006, 0.36, 8]} />
            <meshStandardMaterial color="#a1a1aa" metalness={0.6} />
          </mesh>
        )}
        {iron && scatter(34, 0.11, (i) => -((i % 6) * 0.014)).map((p, i) => (
          <mesh key={i} position={p} rotation={[0, i, 1.4]}>
            <boxGeometry args={[0.04, 0.008, 0.008]} />
            <meshStandardMaterial color="#27272a" metalness={0.7} />
          </mesh>
        ))}
      </group>
    </group>
  )
}

export function Lab3D({ items, color, fx, action, temp, pour, flame: burning, deposit, preheat, stirAt }: { /** how far the burner knob is being turned */ preheat?: number; /** where the spoon is while the student stirs */ stirAt?: number; items: string[]; color: string; fx: Fx[]; action?: Action; temp: number; pour: Pour | null; flame?: string; deposit?: string }) {
  const has = (f: Fx) => fx.includes(f)
  const liquids = items.filter((i) => !SUB[i].solid)
  const melted = items.includes('ice') && (action === 'heat' || has('melt'))
  const count = liquids.length + (melted ? 1 : 0)
  const want = count ? Math.min(H - 0.08, 0.14 + count * 0.07) : 0
  // oil keeps to itself the moment it is poured, unless soap or something else joins in
  const unmixed = items.includes('oil') && liquids.every((i) => i === 'oil' || i === 'water' || i === 'honey')
  const layers = has('layers') || unmixed ? (['honey', 'water', 'oil'] as const).filter((i) => items.includes(i)) : []
  // heated to crystals, the water really goes
  const fill = has('crystals') ? 0.03 : want
  const liquid = useRef<Mesh>(null)
  const surface = useRef<Mesh>(null)
  const rod = useRef<Group>(null)
  const flame = useRef<Group>(null)
  const foam = useRef<Group>(null)
  const merc = useRef<Mesh>(null)
  const level = useRef(0)
  const mercury = useRef(0.3)
  const tint = useRef(new THREE.Color('#e0f2fe'))
  const since = useRef({ key: '', t: 0 })
  useFrame(({ clock }, dt) => {
    const key = `${action}-${items.join()}`
    if (since.current.key !== key) {
      since.current = { key, t: 0 }
      if (has('spread')) tint.current.set('#e0f2fe')
    }
    since.current.t += dt
    level.current = THREE.MathUtils.damp(level.current, fill, has('crystals') ? 0.55 : 4, dt)
    const h = Math.max(0.001, level.current)
    // a metal's base only colours an indicator once it has been at work for a while
    const early = has('skate') && since.current.t < 7
    tint.current.lerp(new THREE.Color(early ? colorOf(items) : color), 1 - Math.exp(-dt * (has('spread') ? 0.45 : 3)))
    if (liquid.current) {
      liquid.current.scale.y = h
      liquid.current.position.y = h / 2 + 0.012
      ;(liquid.current.material as THREE.MeshStandardMaterial).color.copy(tint.current)
    }
    if (surface.current) {
      surface.current.position.y = h + 0.014
      ;(surface.current.material as THREE.MeshStandardMaterial).color.copy(tint.current)
    }
    const stirring = action === 'stir' && since.current.t < 1.6
    if (rod.current) {
      rod.current.visible = stirring || stirAt !== undefined
      // under the student's hand the spoon goes where the finger goes
      const a = stirAt !== undefined ? stirAt - Math.PI / 2 : clock.elapsedTime * 11
      rod.current.position.set(Math.cos(a) * 0.09, 0.34, Math.sin(a) * 0.09)
    }
    if (flame.current) flame.current.scale.y = 0.85 + Math.sin(clock.elapsedTime * 23) * 0.18
    if (foam.current) {
      const grow = Math.min(1, since.current.t / 2.2)
      foam.current.scale.setScalar(Math.max(0.01, grow))
    }
    mercury.current = THREE.MathUtils.damp(mercury.current, THREE.MathUtils.clamp((temp + 20) / 200, 0.04, 1), 2, dt)
    if (merc.current) {
      merc.current.scale.y = mercury.current * 0.46
      merc.current.position.y = 0.04 + (mercury.current * 0.46) / 2
    }
  })
  return (
    <group position={BEAKER}>
      {(action === 'heat' || preheat !== undefined) && (
        <group position={[0, 0, 0]} scale={preheat !== undefined ? 0.25 + preheat * 0.75 : 1}>
          <group ref={flame} position={[0, 0.02, 0.24]}>
            {[-0.1, 0, 0.1].map((x, i) => (
              <mesh key={x} position={[x, 0.05, 0]}>
                <coneGeometry args={[0.04, i === 1 ? 0.14 : 0.1, 8]} />
                <meshBasicMaterial color={i === 1 ? '#fde047' : '#f97316'} />
              </mesh>
            ))}
          </group>
          <pointLight position={[0, 0.1, 0.25]} color="#f97316" intensity={1.4} distance={1.4} />
          <mesh position={[0, 0.006, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[R, R + 0.09, 24]} />
            <meshBasicMaterial color="#ea580c" />
          </mesh>
        </group>
      )}
      {/* the liquid */}
      {layers.length > 1 ? (
        layers.map((l, i) => (
          <mesh key={l} position={[0, 0.012 + (0.3 / layers.length) * (i + 0.5), 0]}>
            <cylinderGeometry args={[R - 0.012, R - 0.012, 0.3 / layers.length, 28]} />
            <meshStandardMaterial color={SUB[l].color} transparent opacity={0.88} />
          </mesh>
        ))
      ) : (
        <>
          <mesh ref={liquid} visible={count > 0 && action !== 'burn'}>
            <cylinderGeometry args={[R - 0.012, R - 0.012, 1, 28]} />
            <meshStandardMaterial transparent opacity={has('cloudy') ? 0.97 : 0.72} roughness={has('cloudy') ? 0.9 : 0.1} />
          </mesh>
          <mesh ref={surface} visible={count > 0 && action !== 'burn'} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[R - 0.014, 28]} />
            <meshStandardMaterial roughness={0.05} />
          </mesh>
        </>
      )}
      {/* what is held in the flame is not lying in the beaker */}
      <Solids items={action === 'burn' ? [] : items} fx={fx} action={action} level={want} deposit={deposit} />
      {has('swirl') && want > 0 && <Swirl level={want} />}
      {has('spread') && want > 0 && <Spread key={items.join()} level={want} />}
      {/* gas escaping from a dry powder or a melt */}
      {has('char') && has('bubbles') && <Particles n={14} r={0.1} color="#ffffff" size={0.012} from={0.07} to={0.2} speed={0.8} />}
      {items.filter((i) => REACTIVE.includes(i)).map((i) => (
        <Skater key={`${i}-${has('skate')}`} level={want} going={has('skate')} flame={has('flame') ? burning : undefined} delay={i === 'sodium' ? 3.4 : 0.5} trail={items.includes('phenol')} />
      ))}
      {items.some((i) => REACTIVE.includes(i)) && (
        <mesh position={[0, 0.34, 0.36]}>
          <boxGeometry args={[0.8, 0.68, 0.012]} />
          <meshStandardMaterial color="#bae6fd" transparent opacity={0.14} depthWrite={false} roughness={0.02} />
        </mesh>
      )}
      {has('precip') && <Deposit key={items.join()} color={deposit ?? '#f8fafc'} level={want} />}
      {has('fog') && <Fog />}
      {has('tree') && (
        <group>
          {scatter(34, R * 0.6, (i) => 0.04 + (i % 7) * 0.022).map((p, i) => (
            <mesh key={i} position={p} rotation={[Math.sin(i) * 1.1, i, Math.cos(i * 2) * 1.1]}>
              <coneGeometry args={[0.008, 0.09, 5]} />
              <meshStandardMaterial color="#f8fafc" metalness={0.9} roughness={0.15} />
            </mesh>
          ))}
        </group>
      )}
      {has('slime') && (
        <mesh position={[0, 0.14, 0]} scale={[1.45, 0.95, 1.45]}>
          <icosahedronGeometry args={[0.12, 1]} />
          <meshStandardMaterial color="#4ade80" roughness={0.15} flatShading />
        </mesh>
      )}
      {action === 'electric' && (
        <group>
          {[-0.11, 0.11].map((x) => (
            <group key={x}>
              <mesh position={[x, 0.32, 0]}>
                <cylinderGeometry args={[0.018, 0.018, 0.55, 8]} />
                <meshStandardMaterial color="#27272a" metalness={0.5} />
              </mesh>
              <mesh position={[(x + 0.46 + (x > 0 ? 0.05 : -0.05)) / 2, 0.595 - (x > 0 ? 0 : 0.02), 0]}>
                <boxGeometry args={[0.46 + (x > 0 ? 0.05 : -0.05) - x, 0.012, 0.012]} />
                <meshStandardMaterial color={x > 0 ? '#ef4444' : '#1d4ed8'} />
              </mesh>
              <group position={[x, 0, 0]}>{has('bubbles') && want > 0 && <Particles n={x > 0 ? 9 : 18} r={0.035} color="#ffffff" size={0.012} from={0.06} to={want} speed={0.9} />}</group>
            </group>
          ))}
          <group position={[0.5, 0, 0]}>
            <mesh position={[0, 0.3, 0]} castShadow>
              <boxGeometry args={[0.14, 0.6, 0.14]} />
              <meshStandardMaterial color="#1f2937" />
            </mesh>
            <mesh position={[0, 0.5, 0]}>
              <boxGeometry args={[0.145, 0.14, 0.145]} />
              <meshStandardMaterial color="#f59e0b" />
            </mesh>
          </group>
        </group>
      )}
      {action === 'splint' && (
        <group position={[0.1, H + 0.04, 0]}>
          <mesh position={[0.2, 0.08, 0]} rotation={[0, 0, -1.2]}>
            <cylinderGeometry args={[0.012, 0.012, 0.45, 8]} />
            <meshStandardMaterial color="#d6a868" />
          </mesh>
          <Flame color={burning ?? '#f97316'} size={has('flame') ? 1.5 : 0.5} />
        </group>
      )}
      {action === 'burn' && (
        <group position={[0, H + 0.08, 0]}>
          <mesh position={[0.24, 0.1, 0]} rotation={[0, 0, -1.15]}>
            <cylinderGeometry args={[0.012, 0.012, 0.5, 8]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.8} />
          </mesh>
          <mesh position={[0, 0, 0]}>
            <sphereGeometry args={[0.05, 12, 8]} />
            <meshStandardMaterial color={items.map((i) => SUB[i]).find((s) => s.solid)?.color ?? '#e2e8f0'} />
          </mesh>
          <group position={[0, 0.02, 0]}>{has('flame') && <Flame color={burning ?? '#f97316'} size={1.5} />}</group>
          {items.includes('filings') && <Particles n={30} r={0.3} color="#fbbf24" size={0.008} from={0} to={0.4} speed={1.4} opacity={1} />}
          {/* the burner underneath */}
          <mesh position={[0, -0.36, 0]}>
            <cylinderGeometry args={[0.05, 0.08, 0.3, 14]} />
            <meshStandardMaterial color="#64748b" metalness={0.7} />
          </mesh>
          <group position={[0, -0.21, 0]}>
            <Flame color="#60a5fa" size={0.6} />
          </group>
        </group>
      )}
      {/* the glass, put aside while something is held in the flame */}
      <group visible={action !== 'burn'}>
      <mesh position={[0, H / 2, 0]}>
        <cylinderGeometry args={[R, R, H, 32, 1, true]} />
        <meshStandardMaterial color="#e0f2fe" transparent opacity={0.2} side={THREE.DoubleSide} depthWrite={false} roughness={0.02} />
      </mesh>
      {[0.008, H].map((y) => (
        <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[R, 0.012, 8, 36]} />
          <meshStandardMaterial color="#f1f5f9" />
        </mesh>
      ))}
      {[0.12, 0.2, 0.28, 0.36].map((y) => (
        <mesh key={y} position={[-0.06, y, R - 0.002]}>
          <boxGeometry args={[0.07, 0.006, 0.004]} />
          <meshBasicMaterial color="#f8fafc" />
        </mesh>
      ))}

      </group>

      {(has('bubbles') || has('foam')) && want > 0 && <Particles n={26} r={R - 0.03} color="#ffffff" size={0.014} from={0.04} to={want} speed={0.9} />}
      {has('steam') && <Particles n={16} r={R - 0.05} color="#f8fafc" size={0.045} from={H} to={H + 0.65} speed={0.35} opacity={0.35} />}
      {has('foam') && (
        <group position={[0, H - 0.04, 0]}>
          <group ref={foam}>
            {Array.from({ length: 46 }, (_, i) => {
              const up = (i % 9) / 9
              const spread = R * (1.15 - up * 0.8)
              return (
                <mesh key={i} position={[Math.cos(i * 2.4) * spread * ((i % 4) / 4 + 0.3), up * 0.42 + (i % 3) * 0.015, Math.sin(i * 2.4) * spread * ((i % 5) / 5 + 0.3)]}>
                  <sphereGeometry args={[0.055 + (i % 4) * 0.014, 10, 8]} />
                  <meshStandardMaterial color={color} roughness={1} />
                </mesh>
              )
            })}
          </group>
        </group>
      )}
      <group ref={rod} visible={false}>
        <mesh rotation={[0, 0, -0.16]}>
          <cylinderGeometry args={[0.016, 0.016, 0.62, 10]} />
          <meshStandardMaterial color="#e2e8f0" transparent opacity={0.85} />
        </mesh>
      </group>
      {action === 'blow' && (
        <mesh position={[0.16, 0.38, -0.08]} rotation={[0.35, 0, -0.55]}>
          <cylinderGeometry args={[0.016, 0.016, 0.66, 10]} />
          <meshStandardMaterial color="#f472b6" />
        </mesh>
      )}
      {action === 'paper' && (
        <group position={[0, 0.36, 0]}>
          <mesh>
            <boxGeometry args={[0.11, 0.56, 0.008]} />
            <meshStandardMaterial color="#fefce8" />
          </mesh>
          {(has('chroma') ? (['#06b6d4', '#ec4899', '#facc15', '#111827'] as const) : (['#d6d3d1'] as const)).map((c, i) => (
            <mesh key={c} position={[0, has('chroma') ? 0.16 - i * 0.11 : -0.1, 0.008]}>
              <circleGeometry args={[0.038, 16]} />
              <meshBasicMaterial color={c} />
            </mesh>
          ))}
        </group>
      )}
      {action === 'magnet' && <Magnet key={items.join()} iron={items.includes('filings') && !has('char')} nail={items.includes('nail') && !has('char')} />}
      {has('filtered') && (
        <group position={[0, H + 0.2, 0]}>
          <mesh>
            <cylinderGeometry args={[0.2, 0.035, 0.24, 24, 1, true]} />
            <meshStandardMaterial color="#f8fafc" side={THREE.DoubleSide} transparent opacity={0.92} />
          </mesh>
          <mesh position={[0, -0.18, 0]}>
            <cylinderGeometry args={[0.03, 0.03, 0.14, 10]} />
            <meshStandardMaterial color="#cbd5e1" />
          </mesh>
          <mesh position={[0, 0.05, 0]} scale={[1, 0.4, 1]}>
            <sphereGeometry args={[0.12, 12, 8]} />
            <meshStandardMaterial color={has('curds') ? '#fef9c3' : '#a16207'} roughness={1} />
          </mesh>
        </group>
      )}

      {/* a thermometer standing beside the beaker */}
      <group position={[-0.42, 0, 0.02]}>
        <mesh position={[0, 0.3, 0]}>
          <cylinderGeometry args={[0.032, 0.032, 0.56, 12]} />
          <meshStandardMaterial color="#f8fafc" transparent opacity={0.45} />
        </mesh>
        <mesh ref={merc}>
          <cylinderGeometry args={[0.012, 0.012, 1, 8]} />
          <meshBasicMaterial color="#ef4444" />
        </mesh>
        <mesh position={[0, 0.045, 0]}>
          <sphereGeometry args={[0.045, 14, 10]} />
          <meshStandardMaterial color="#ef4444" />
        </mesh>
      </group>

      {pour && <Pouring key={pour.id} pour={pour} />}
    </group>
  )
}
