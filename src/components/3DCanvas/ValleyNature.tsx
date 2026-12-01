/** The overgrown Ancient Valley: old forest, long grass, stone trails and the great ruin behind each puzzle */
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { RUIN_BACKDROPS, VALLEY_TRAILS, VALLEY_TREES, WORLD_HALF, WORLD_MAX_Z, collides, trailDist } from '../../state/world'
import { SITES } from '../../state/storySites'
import { useStory } from '../../state/story'
import { usePreset } from '../../state/settings'
import { player } from '../../state/sceneRegistry'
import { Arch, Many, Pillar, RuinWall, seededRandom, type Instance } from './ruinKit'
import { Flame } from './rigs/kit'
import { LostCity } from './LostCity'

const pick = <T,>(list: T[], rnd: () => number) => list[Math.floor(rnd() * list.length)]

/* --------------------------------- plants ---------------------------------- */

function Forest() {
  const parts = useMemo(() => {
    const rnd = seededRandom(515)
    const trunks: Instance[] = []
    const roots: Instance[] = []
    const crowns: Instance[] = []
    const needles: Instance[] = []
    const vines: Instance[] = []
    for (const t of VALLEY_TREES) {
      const { x, z, s, kind } = t
      if (kind === 0) {
        // a great old tree: thick leaning trunk, spreading roots and a layered crown
        const h = 2.7 * s
        trunks.push({ p: [x, h / 2, z], s: [0.42 * s, h, 0.42 * s], r: [(rnd() - 0.5) * 0.1, rnd() * 3, (rnd() - 0.5) * 0.1], c: pick(['#5b3a1e', '#6b4423', '#4a2f18'], rnd) })
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2 + rnd()
          roots.push({ p: [x + Math.cos(a) * 0.5 * s, 0.12, z + Math.sin(a) * 0.5 * s], s: [0.12 * s, 0.9 * s, 0.12 * s], r: [Math.sin(a) * 1.25, 0, -Math.cos(a) * 1.25], c: '#5b3a1e' })
        }
        const green = pick([['#2f6b2a', '#3f8a33', '#5aa63e'], ['#1f5f3a', '#2f7d46', '#4a9c57'], ['#4d6b1f', '#6b8f2a', '#86ab38']], rnd)
        crowns.push({ p: [x, h + 0.35 * s, z], s: [1.55 * s, 1.0 * s, 1.55 * s], r: [0, rnd() * 3, 0], c: green[0] })
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2 + rnd()
          crowns.push({ p: [x + Math.cos(a) * 0.95 * s, h + (0.2 + rnd() * 0.5) * s, z + Math.sin(a) * 0.95 * s], s: [0.85 * s, 0.7 * s, 0.85 * s], r: [rnd(), rnd() * 3, 0], c: green[1] })
        }
        crowns.push({ p: [x, h + 1.15 * s, z], s: [0.9 * s, 0.75 * s, 0.9 * s], r: [0, rnd() * 3, 0], c: green[2] })
        if (rnd() < 0.6) for (let i = 0; i < 3; i++) vines.push({ p: [x + (rnd() - 0.5) * 2 * s, h - 0.5 * s, z + 0.7 * s * rnd()], s: [0.05, 0.9 * s * (0.5 + rnd()), 0.05], c: '#4d7c0f' })
      } else if (kind === 1) {
        trunks.push({ p: [x, 0.55 * s, z], s: [0.2 * s, 1.1 * s, 0.2 * s], c: '#4a2f18' })
        const green = pick(['#14532d', '#166534', '#1c5f43'], rnd)
        for (let i = 0; i < 3; i++) needles.push({ p: [x, (1.25 + i * 0.75) * s, z], s: [(1.15 - i * 0.27) * s, 1.35 * s, (1.15 - i * 0.27) * s], r: [0, i, 0], c: green })
      } else {
        trunks.push({ p: [x, 0.75 * s, z], s: [0.14 * s, 1.5 * s, 0.14 * s], r: [(rnd() - 0.5) * 0.2, 0, (rnd() - 0.5) * 0.2], c: '#7c5a3a' })
        const green = pick(['#65a30d', '#4d9a2a', '#84b52c', '#3f8a4a'], rnd)
        crowns.push({ p: [x, 1.75 * s, z], s: [0.78 * s, 0.85 * s, 0.78 * s], r: [rnd(), rnd() * 3, 0], c: green })
        crowns.push({ p: [x + 0.35 * s, 1.45 * s, z + 0.2 * s], s: [0.5 * s, 0.5 * s, 0.5 * s], r: [0, rnd() * 3, 0], c: green })
      }
    }
    return { trunks, roots, crowns, needles, vines }
  }, [])
  return (
    <group>
      <Many items={parts.trunks} cast>
        <cylinderGeometry args={[0.72, 1, 1, 8]} />
        <meshStandardMaterial roughness={1} flatShading />
      </Many>
      <Many items={parts.roots}>
        <cylinderGeometry args={[0.35, 1, 1, 6]} />
        <meshStandardMaterial roughness={1} flatShading />
      </Many>
      <Many items={parts.crowns} cast>
        <icosahedronGeometry args={[1, 1]} />
        <meshStandardMaterial roughness={0.9} flatShading />
      </Many>
      <Many items={parts.needles} cast>
        <coneGeometry args={[1, 1, 9]} />
        <meshStandardMaterial roughness={0.9} flatShading />
      </Many>
      <Many items={parts.vines}>
        <cylinderGeometry args={[1, 0.4, 1, 5]} />
        <meshStandardMaterial roughness={1} />
      </Many>
    </group>
  )
}

/** is this a good place for something to grow? (not on a trail, a puzzle court or the Sanctuary) */
function wild(x: number, z: number, room: number) {
  if (Math.abs(x) < 4.4 && z < 165) return false
  if (Math.abs(x) < 13 && z > 163.5 && z < 185) return false
  if (x > -36.5 && x < -21.5 && z > 124.5 && z < 137.5) return false
  if (collides(x, z, 0.25)) return false
  if (trailDist(x, z) < room) return false
  return Object.values(SITES).every((s) => Math.hypot(x - s.x, z - s.z) > s.view / 2 + 0.4)
}

function Undergrowth() {
  const { grass } = usePreset()
  const parts = useMemo(() => {
    const rnd = seededRandom(808)
    const scatter = (count: number, room: number, make: (x: number, z: number) => Instance[]) => {
      const out: Instance[] = []
      let placed = 0
      for (let tries = 0; placed < count && tries < count * 6; tries++) {
        const x = (rnd() * 2 - 1) * (WORLD_HALF - 1)
        const z = 93.5 + rnd() * (WORLD_MAX_Z - 94)
        if (!wild(x, z, room)) continue
        out.push(...make(x, z))
        placed++
      }
      return out
    }
    const tufts = scatter(grass ? 3800 : 1000, 1.4, (x, z) => {
      const color = pick(['#4f9a2f', '#6cb33f', '#3f8a28', '#87bf45'], rnd)
      return [0, 1, 2].map((i) => ({ p: [x + (i - 1) * 0.12, 0.17, z + (rnd() - 0.5) * 0.2] as [number, number, number], s: [1, 0.7 + rnd() * 0.9, 1] as [number, number, number], r: [(rnd() - 0.5) * 0.5, rnd() * 3, (i - 1) * 0.28] as [number, number, number], c: color }))
    })
    const bushes = scatter(grass ? 560 : 200, 2, (x, z) => {
      const s = 0.3 + rnd() * 0.38
      const color = pick(['#2f6b2a', '#3f7d2c', '#587f24', '#27613f'], rnd)
      return [
        { p: [x, s * 0.65, z], s: [s * 1.2, s, s * 1.1], r: [0, rnd() * 3, 0], c: color },
        { p: [x + s * 0.8, s * 0.45, z + s * 0.3], s: [s * 0.75, s * 0.65, s * 0.75], r: [0, rnd() * 3, 0], c: color },
      ]
    })
    const flowers = scatter(grass ? 700 : 0, 1.5, (x, z) => [{ p: [x, 0.24, z], s: [1, 1, 1], r: [0, rnd() * 3, 0], c: pick(['#f9a8d4', '#fde047', '#ffffff', '#c4b5fd', '#fdba74'], rnd) }])
    const rocks = scatter(300, 1.8, (x, z) => {
      const s = 0.18 + rnd() * 0.4
      return [{ p: [x, s * 0.45, z], s: [s * 1.3, s * 0.8, s], r: [rnd(), rnd() * 3, rnd()], c: pick(['#8f877f', '#a8a29e', '#78716c', '#7d8a68'], rnd) }]
    })
    // fallen column drums lying in the grass
    const drums = scatter(60, 3, (x, z) => [{ p: [x, 0.36, z], s: [0.38, 0.7 + rnd() * 1.1, 0.38], r: [0, rnd() * 3, Math.PI / 2], c: pick(['#c3bbb0', '#a8a29e'], rnd) }])
    return { tufts, bushes, flowers, rocks, drums }
  }, [grass])
  return (
    <group>
      <Many items={parts.tufts}>
        <coneGeometry args={[0.05, 0.42, 4]} />
        <meshStandardMaterial roughness={1} />
      </Many>
      <Many items={parts.bushes} cast>
        <icosahedronGeometry args={[1, 0]} />
        <meshStandardMaterial roughness={1} flatShading />
      </Many>
      <Many items={parts.flowers}>
        <cylinderGeometry args={[0.13, 0.04, 0.08, 5]} />
        <meshStandardMaterial roughness={0.7} />
      </Many>
      <Many items={parts.rocks} cast>
        <dodecahedronGeometry args={[1, 0]} />
        <meshStandardMaterial roughness={1} flatShading />
      </Many>
      <Many items={parts.drums} cast>
        <cylinderGeometry args={[1, 1, 1, 12]} />
        <meshStandardMaterial roughness={0.95} flatShading />
      </Many>
    </group>
  )
}

/** worn flagstones along the trails, with a torch now and then */
function Trails() {
  const { stones, torches } = useMemo(() => {
    const rnd = seededRandom(77)
    const stones: Instance[] = []
    const torches: [number, number][] = []
    VALLEY_TRAILS.forEach((line) => {
      let walked = 3
      line.slice(1).forEach((b, i) => {
        const a = line[i]
        const len = Math.hypot(b[0] - a[0], b[1] - a[1])
        const turn = Math.atan2(b[0] - a[0], b[1] - a[1])
        const nx = (b[1] - a[1]) / len
        const nz = -(b[0] - a[0]) / len
        for (let d = 0; d < len; d += 0.62, walked += 0.62) {
          const t = d / len
          for (const lane of [-0.55, 0.15, 0.8]) {
            const off = lane + (rnd() - 0.5) * 0.35
            stones.push({ p: [a[0] + (b[0] - a[0]) * t + nx * off, 0.025 + rnd() * 0.012, a[1] + (b[1] - a[1]) * t + nz * off], s: [0.42 + rnd() * 0.22, 0.05, 0.4 + rnd() * 0.18], r: [0, turn + (rnd() - 0.5) * 0.7, 0], c: pick(['#b5ada3', '#9c948c', '#c3bbb0', '#8f877f'], rnd) })
          }
          if (walked > 9) {
            walked = 0
            const x = a[0] + (b[0] - a[0]) * t + nx * 2
            const z = a[1] + (b[1] - a[1]) * t + nz * 2
            if (!collides(x, z, 0.5)) torches.push([x, z])
          }
        }
      })
    })
    return { stones, torches }
  }, [])
  return (
    <group>
      <Many items={stones}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial roughness={0.95} />
      </Many>
      {torches.map(([x, z]) => (
        <group key={`${x}${z}`} position={[x, 0, z]}>
          <mesh position={[0, 0.65, 0]} castShadow>
            <cylinderGeometry args={[0.09, 0.14, 1.3, 7]} />
            <meshStandardMaterial color="#57534e" roughness={1} />
          </mesh>
          <mesh position={[0, 1.36, 0]}>
            <cylinderGeometry args={[0.2, 0.11, 0.18, 8]} />
            <meshStandardMaterial color="#b45309" metalness={0.7} roughness={0.4} />
          </mesh>
          <Flame on position={[0, 1.36, 0]} size={0.7} />
        </group>
      ))}
    </group>
  )
}

/* -------------------------------- landmarks -------------------------------- */

function Landmark({ kind, w }: { kind: (typeof RUIN_BACKDROPS)[number]['kind']; w: number }) {
  const solved = useStory((s) => s.puzzles)
  if (kind === 'tower')
    return (
      <group>
        <RuinWall position={[0, 0, 0]} width={w} height={2.1} seed={11} />
        {[-1, 1].map((s) => (
          <group key={s} position={[s * (w / 2 - 0.7), 0, 0]}>
            {[0, 1, 2, s < 0 ? 3 : 2.4].map((level, i) => (
              <mesh key={i} position={[0, 0.7 + level * 1.15, -0.1]} rotation={[0, i * 0.4, 0]} castShadow>
                <cylinderGeometry args={[0.8 - level * 0.13, 0.95 - level * 0.13, 1.1, 8]} />
                <meshStandardMaterial color={['#8f877f', '#a8a29e', '#b5ada3', '#c3bbb0'][i]} roughness={1} flatShading />
              </mesh>
            ))}
          </group>
        ))}
        <Arch position={[0, 0, 0.15]} span={2.4} height={2.3} />
      </group>
    )
  if (kind === 'terrace')
    return (
      <group>
        {[0, 1, 2].map((i) => (
          <group key={i} position={[0, i * 0.85, -i * 0.45]}>
            <RuinWall position={[0, 0, 0]} width={w - i * 1.6} height={0.85} seed={21 + i} />
            {Array.from({ length: 7 - i * 2 }, (_, j) => (
              <mesh key={j} position={[(j - (6 - i * 2) / 2) * 0.95, 1.05, 0.1]} castShadow>
                <icosahedronGeometry args={[0.34, 0]} />
                <meshStandardMaterial color={['#4d7c0f', '#65a30d', '#2f7d46'][j % 3]} roughness={1} flatShading />
              </mesh>
            ))}
          </group>
        ))}
        {[-w / 2, w / 2].map((x) => (
          <Pillar key={x} position={[x, 0, 0.1]} height={3.2} radius={0.34} />
        ))}
      </group>
    )
  if (kind === 'mural')
    return (
      <group>
        <RuinWall position={[0, 0, -0.1]} width={w} height={3.4} seed={31} />
        <mesh position={[0, 1.7, 0.24]}>
          <boxGeometry args={[3.3, 2.1, 0.1]} />
          <meshStandardMaterial color={solved.mural ? '#f59e0b' : '#6b625a'} emissive="#b45309" emissiveIntensity={solved.mural ? 0.5 : 0} />
        </mesh>
        <mesh position={[0, 1.7, 0.3]}>
          <circleGeometry args={[0.62, 28]} />
          <meshStandardMaterial color={solved.mural ? '#fde047' : '#8f877f'} emissive="#f59e0b" emissiveIntensity={solved.mural ? 1.1 : 0} />
        </mesh>
        {[-w / 2, w / 2].map((x) => (
          <Pillar key={x} position={[x, 0, 0.1]} height={3.6} radius={0.4} broken={x > 0} />
        ))}
      </group>
    )
  if (kind === 'grove')
    return (
      <group>
        <mesh position={[0, 2.2, -0.2]} castShadow>
          <cylinderGeometry args={[0.7, 1.35, 4.4, 9]} />
          <meshStandardMaterial color="#5b3a1e" roughness={1} flatShading />
        </mesh>
        {[[-1.7, 4.4, 1.5], [1.6, 4.6, 1.6], [0, 5.5, 1.8], [-0.4, 4.2, 1.3]].map(([x, y, r], i) => (
          <mesh key={i} position={[x, y, -0.4]} castShadow>
            <icosahedronGeometry args={[r, 1]} />
            <meshStandardMaterial color={['#2f6b2a', '#3f8a33', '#5aa63e', '#27613f'][i]} roughness={0.95} flatShading />
          </mesh>
        ))}
        {[-2.2, 2.2].map((x) => (
          <Pillar key={x} position={[x, 0, 0.1]} height={1.9} radius={0.28} broken />
        ))}
      </group>
    )
  if (kind === 'observatory')
    return (
      <group>
        <RuinWall position={[0, 0, 0]} width={w} height={1.7} seed={41} />
        {[0, 1, 2].map((i) => (
          <mesh key={i} position={[0, 1.6, -0.1]} rotation={[0, (i - 1) * 0.7, 0]} castShadow>
            <torusGeometry args={[2.5, 0.12, 8, 32, Math.PI]} />
            <meshStandardMaterial color="#b45309" metalness={0.8} roughness={0.35} />
          </mesh>
        ))}
        <group position={[2.3, 2.1, 0.1]} rotation={[0, 0, solved.stars ? 0.75 : 0.25]}>
          <mesh position={[0, 0.7, 0]} castShadow>
            <cylinderGeometry args={[0.22, 0.33, 1.7, 14]} />
            <meshStandardMaterial color="#a16207" metalness={0.85} roughness={0.28} />
          </mesh>
          <mesh position={[0, 1.58, 0]}>
            <circleGeometry args={[0.21, 18]} />
            <meshBasicMaterial color="#bae6fd" />
          </mesh>
        </group>
        {[-w / 2, w / 2].map((x) => (
          <Pillar key={x} position={[x, 0, 0.1]} height={2.6} radius={0.32} />
        ))}
      </group>
    )
  if (kind === 'aqueduct')
    return (
      <group>
        {[-3, 0, 3].map((x) => (
          <Arch key={x} position={[x, 0, 0]} span={2.5} height={2.2} />
        ))}
        <mesh position={[0, 3.65, 0]} castShadow>
          <boxGeometry args={[w + 0.6, 0.3, 0.9]} />
          <meshStandardMaterial color="#a8a29e" roughness={0.95} />
        </mesh>
        {[-0.45, 0.45].map((z) => (
          <mesh key={z} position={[0, 3.95, z]}>
            <boxGeometry args={[w + 0.6, 0.35, 0.14]} />
            <meshStandardMaterial color="#c3bbb0" roughness={0.95} />
          </mesh>
        ))}
        {solved.aqueduct && <Waterfall width={w + 0.5} />}
      </group>
    )
  return <Cavern w={w} lit={solved.crystal} />
}

function Waterfall({ width }: { width: number }) {
  const drops = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    drops.current?.children.forEach((d, i) => (d.position.y = 3.8 - ((clock.elapsedTime * 2.4 + i * 0.47) % 3.7)))
  })
  return (
    <group>
      <mesh position={[0, 3.95, 0]}>
        <boxGeometry args={[width, 0.16, 0.74]} />
        <meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={0.5} />
      </mesh>
      {[-width / 2 - 0.15, width / 2 + 0.15].map((x) => (
        <mesh key={x} position={[x, 1.98, 0]}>
          <boxGeometry args={[0.18, 3.95, 0.6]} />
          <meshStandardMaterial color="#7dd3fc" emissive="#0284c7" emissiveIntensity={0.55} transparent opacity={0.7} depthWrite={false} />
        </mesh>
      ))}
      <group ref={drops}>
        {Array.from({ length: 20 }, (_, i) => (
          <mesh key={i} position={[(i % 2 ? 1 : -1) * (width / 2 + 0.15) + ((i % 5) - 2) * 0.07, 2, 0.34]}>
            <sphereGeometry args={[0.06, 6, 5]} />
            <meshBasicMaterial color="#e0f2fe" />
          </mesh>
        ))}
      </group>
    </group>
  )
}

function Cavern({ w, lit }: { w: number; lit: boolean }) {
  const rocks = useMemo(() => {
    const rnd = seededRandom(91)
    const out: Instance[] = []
    for (let i = 0; i < 46; i++) {
      const a = (i / 45) * Math.PI
      const r = w / 2 - 0.4 + (rnd() - 0.5) * 0.7
      const s = 0.55 + rnd() * 0.6
      out.push({ p: [Math.cos(a) * r, Math.sin(a) * 3.4 * (0.85 + rnd() * 0.3), -0.2 - rnd() * 0.5], s: [s, s, s * 0.8], r: [rnd() * 3, rnd() * 3, rnd()], c: pick(['#57534e', '#44403c', '#6b625a'], rnd) })
    }
    return out
  }, [w])
  return (
    <group>
      <Many items={rocks} cast>
        <dodecahedronGeometry args={[1, 0]} />
        <meshStandardMaterial roughness={1} flatShading />
      </Many>
      <mesh position={[0, 1.2, -0.75]}>
        <circleGeometry args={[w / 2 - 0.9, 24, 0, Math.PI]} />
        <meshBasicMaterial color="#0c0a09" />
      </mesh>
      {[[-2.6, 0.7, 0.5], [-1.5, 1.5, 0.3], [1.7, 1.8, 0.35], [2.7, 0.8, 0.55], [0.4, 2.7, 0.3], [-0.6, 0.5, 0.4]].map(([x, y, r], i) => (
        <mesh key={i} position={[x, y, -0.05]} rotation={[0, 0, x * 0.25]} scale={[1, 2.1, 1]}>
          <octahedronGeometry args={[r, 0]} />
          <meshStandardMaterial color={['#67e8f9', '#a78bfa', '#f0abfc'][i % 3]} emissive={['#06b6d4', '#7c3aed', '#c026d3'][i % 3]} emissiveIntensity={lit ? 1.5 : 0.3} roughness={0.12} metalness={0.3} />
        </mesh>
      ))}
    </group>
  )
}

export function ValleyNature() {
  const ref = useRef<THREE.Group>(null)
  // nothing here can be seen from the middle of town
  useFrame(() => {
    if (ref.current) ref.current.visible = player.z > 38
  })
  return (
    <group ref={ref}>
      <Forest />
      <Undergrowth />
      <Trails />
      {RUIN_BACKDROPS.map((b) => (
        <group key={b.kind} position={[b.x, 0, b.z]}>
          <Landmark kind={b.kind} w={b.w} />
        </group>
      ))}
      <LostCity />
      {/* gateway arches over the roads into the west and east ruins, and broken walls beside the avenue */}
      <Arch position={[-13, 0, 113.5]} span={3.6} height={2.8} turn={1.35} />
      <Arch position={[12, 0, 111.6]} span={3.6} height={2.8} turn={1.5} />
      <Arch position={[0, 0, 160.5]} span={6.4} height={3.6} />
      {[[-11.5, 104, 5], [11.5, 106, 6], [-11, 122, 4], [11, 124, 5], [-11, 146, 6], [11, 140, 4]].map(([x, z, wide], i) => (
        <RuinWall key={i} position={[x, 0, z]} width={wide} height={1.4 + (i % 2) * 0.5} seed={60 + i} turn={Math.PI / 2} />
      ))}
    </group>
  )
}
