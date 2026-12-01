/** The wider Ancient Valley: the Great Temple, the Watching Heads, the lost village and the carved obelisks */
import { useMemo } from 'react'
import { OBELISKS, STONE_HEADS, TEMPLE, TEMPLE_BASE, VILLAGE_HOUSES, houseWalls } from '../../state/world'
import { useStory } from '../../state/story'
import { Many, Pillar, RuinWall, seededRandom, type Instance } from './ruinKit'
import { Block, Sign3D } from './primitives'

const STONE = ['#a8a29e', '#9c948c', '#b5ada3', '#8f877f']

/** five stepped terraces with a stairway up the north face and a shrine on top. It lights when the valley wakes */
function GreatTemple() {
  const awake = useStory((s) => s.puzzles.solarium)
  const tiers = [0, 1, 2, 3, 4]
  const depth = TEMPLE_BASE * 0.7
  const moss = useMemo(() => {
    const rnd = seededRandom(203)
    const out: Instance[] = []
    for (let i = 0; i < 90; i++) {
      const tier = Math.floor(rnd() * 5)
      const w = TEMPLE_BASE - tier * 4.4
      const d = depth - tier * 3.1
      const edge = rnd() < 0.5
      const x = edge ? (rnd() < 0.5 ? -w / 2 : w / 2) : (rnd() - 0.5) * w
      const z = edge ? (rnd() - 0.5) * d : -d / 2
      const s = 0.25 + rnd() * 0.5
      out.push({ p: [x, (tier + 1) * 1.1, z], s: [s, s * 0.55, s], r: [rnd(), rnd() * 3, 0], c: ['#4d7c0f', '#65a30d', '#3f6212'][i % 3] })
    }
    return out
  }, [depth])
  return (
    <group position={[TEMPLE[0], 0, TEMPLE[1]]}>
      {tiers.map((i) => (
        <Block key={i} position={[0, 0.55 + i * 1.1, 0]} size={[TEMPLE_BASE - i * 4.4, 1.1, depth - i * 3.1]} color={STONE[i % STONE.length]} tex="paving" texScale={3} />
      ))}
      {/* the great stair */}
      {Array.from({ length: 11 }, (_, i) => (
        <Block key={i} position={[0, 0.25 + i * 0.5, -depth / 2 + 0.2 + i * 0.58]} size={[5.2, 0.5, 0.7]} color={i % 2 ? '#cbc3b8' : '#b5ada3'} cast={false} />
      ))}
      {/* the shrine */}
      {[-2.4, 2.4].map((x) => (
        <Pillar key={x} position={[x, 5.5, -0.6]} height={2} radius={0.36} />
      ))}
      <Block position={[0, 8.7, -0.4]} size={[6.4, 0.5, 2.6]} color="#78716c" tex="paving" texScale={1.5} />
      <mesh position={[0, 6.9, -0.4]}>
        <octahedronGeometry args={[0.8, 0]} />
        <meshStandardMaterial color={awake ? '#fde047' : '#64748b'} emissive={awake ? '#f59e0b' : '#1e293b'} emissiveIntensity={awake ? 1.6 : 0.4} roughness={0.15} metalness={0.5} />
      </mesh>
      <Many items={moss}>
        <dodecahedronGeometry args={[1, 0]} />
        <meshStandardMaterial roughness={1} flatShading />
      </Many>
    </group>
  )
}

/** a giant carved head, half sunk into the grass */
function StoneHead({ x, z, size, turn }: { x: number; z: number; size: number; turn: number }) {
  return (
    <group position={[x, 0, z]} rotation={[0, turn, 0]} scale={size}>
      <Block position={[0, 1.45, 0]} size={[2, 2.9, 1.7]} color="#a39b91" roughness={1} />
      {/* long ears and a jutting chin */}
      {[-1.1, 1.1].map((ex) => (
        <Block key={ex} position={[ex, 1.65, 0.2]} size={[0.24, 1.3, 0.5]} color="#8f877f" />
      ))}
      <Block position={[0, 0.32, 0.88]} size={[1.3, 0.42, 0.32]} color="#948c82" />
      {/* brow, nose, eyes and mouth */}
      <Block position={[0, 2.35, 0.95]} size={[2.1, 0.36, 0.34]} color="#6b645c" />
      <Block position={[0, 1.6, 1.06]} size={[0.44, 1.15, 0.5]} color="#c3bbb0" />
      {[-0.55, 0.55].map((ex) => (
        <Block key={ex} position={[ex, 2.02, 0.87]} size={[0.46, 0.22, 0.08]} color="#1c1917" cast={false} />
      ))}
      <Block position={[0, 0.78, 0.9]} size={[0.95, 0.18, 0.14]} color="#44403c" cast={false} />
      {/* moss growing over the crown */}
      <mesh position={[-0.3, 3, -0.1]} scale={[1.25, 0.34, 1]} castShadow>
        <dodecahedronGeometry args={[0.9, 0]} />
        <meshStandardMaterial color="#4d7c0f" roughness={1} flatShading />
      </mesh>
    </group>
  )
}

function Village() {
  return (
    <group>
      {VILLAGE_HOUSES.map((h, i) => (
        <group key={i}>
          {houseWalls(h).map((r, side) => {
            const long = r.x1 - r.x0 > r.z1 - r.z0
            return <RuinWall key={side} position={[(r.x0 + r.x1) / 2, 0, (r.z0 + r.z1) / 2]} width={long ? r.x1 - r.x0 : r.z1 - r.z0} height={side === 0 ? 2.2 : 1.35} seed={300 + i * 3 + side} turn={long ? 0 : Math.PI / 2} />
          })}
          {/* the cold hearth and a water jar left behind */}
          <Block position={[h[0] - h[2] / 2 + 1.2, 0.16, h[1] - h[3] / 2 + 1]} size={[1, 0.32, 0.7]} color="#44403c" />
          <mesh position={[h[0] + h[2] / 2 - 1.1, 0.42, h[1] - h[3] / 2 + 1.1]} scale={[1, 1.3, 1]} castShadow>
            <sphereGeometry args={[0.32, 12, 10]} />
            <meshStandardMaterial color="#9a4f24" roughness={0.75} />
          </mesh>
        </group>
      ))}
      <Sign3D text="🏚️ The Lost Village" position={[66, 2.8, 143.4]} width={3.2} height={0.5} bg="#292524" border="#d6d3d1" />
    </group>
  )
}

function Obelisk({ x, z, h }: { x: number; z: number; h: number }) {
  return (
    <group position={[x, 0, z]}>
      <Block position={[0, 0.25, 0]} size={[1.3, 0.5, 1.3]} color="#78716c" tex="paving" texScale={1} />
      <mesh position={[0, 0.5 + h / 2, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <cylinderGeometry args={[0.28, 0.55, h, 4]} />
        <meshStandardMaterial color="#b5ada3" roughness={0.9} flatShading />
      </mesh>
      <mesh position={[0, 0.85 + h, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[0.28, 0.7, 4]} />
        <meshStandardMaterial color="#d97706" metalness={0.8} roughness={0.3} />
      </mesh>
      {[0.3, 0.5, 0.7].map((k) => (
        <Block key={k} position={[0, 0.5 + h * k, 0.34]} size={[0.28, 0.12, 0.06]} color="#44403c" cast={false} />
      ))}
    </group>
  )
}

export function LostCity() {
  return (
    <group>
      <GreatTemple />
      {STONE_HEADS.map(([x, z, size, turn]) => (
        <StoneHead key={`${x}${z}`} x={x} z={z} size={size} turn={turn} />
      ))}
      <Sign3D text="🗿 The Watching Heads" position={[-79, 3.9, 141.5]} width={3.4} height={0.5} bg="#292524" border="#d6d3d1" />
      <Village />
      {OBELISKS.map(([x, z, h]) => (
        <Obelisk key={`${x}${z}`} x={x} z={z} h={h} />
      ))}
    </group>
  )
}
