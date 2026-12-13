import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type * as THREE from 'three'
import { useGame } from '../../state/gameStore'
import { player } from '../../state/sceneRegistry'
import { MAKER_WORKSHOP, PARTS_COUNTER, PARTS_STAND, WORK_BENCH } from '../../state/world'
import { Block, Label, Marker, Near, Sign3D } from './primitives'
import { Counter } from './Store'

const G = MAKER_WORKSHOP
const WALL = '#fff3e2'
const TRIM = '#c2410c'
const WOOD = '#b45309'
const STEEL = '#94a3b8'

/** a cog that turns slowly on the wall */
function Cog({ position, r, speed, color }: { position: [number, number, number]; r: number; speed: number; color: string }) {
  const g = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    if (g.current) g.current.rotation.z = clock.elapsedTime * speed
  })
  return (
    <group ref={g} position={position}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[r, r, 0.12, 20]} />
        <meshStandardMaterial color={color} metalness={0.5} roughness={0.4} />
      </mesh>
      {Array.from({ length: 8 }, (_, i) => (
        <Block key={i} position={[Math.cos((i * Math.PI) / 4) * r, Math.sin((i * Math.PI) / 4) * r, 0]} size={[r * 0.34, r * 0.34, 0.11]} color={color} rotation={[0, 0, (i * Math.PI) / 4]} cast={false} />
      ))}
      <mesh position={[0, 0, 0.08]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[r * 0.28, r * 0.28, 0.06, 12]} />
        <meshStandardMaterial color="#334155" />
      </mesh>
    </group>
  )
}

/** opens the parts counter when you walk up to it (and again only after you step away) */
function PartsTrigger() {
  const armed = useRef(true)
  useFrame(() => {
    const r = PARTS_STAND
    if (!(player.x > r.x0 && player.x < r.x1 && player.z > r.z0 && player.z < r.z1)) {
      armed.current = true
      return
    }
    const s = useGame.getState()
    if (!armed.current || s.screen !== 'playing' || s.shopOpen || s.goodsCounter || s.invOpen || s.workshopOpen || s.chatWith || s.bigMap) return
    armed.current = false
    s.setGoodsCounter(PARTS_COUNTER.id)
  })
  return null
}

/** The Maker Workshop: the workbench on one side, counter 2 and its shelves on the other, open at the front */
export function MakerWorkshop() {
  const cx = (G.x0 + G.x1) / 2
  const cz = (G.z0 + G.z1) / 2
  const w = G.x1 - G.x0
  const d = G.z1 - G.z0
  const [bx, bz] = WORK_BENCH
  return (
    <group>
      <PartsTrigger />
      {/* plank floor, with a path out to the road */}
      <Block position={[cx, 0.04, cz]} size={[w, 0.08, d]} color="#e7c9a0" tex="brick" texScale={3} cast={false} />
      <Block position={[cx, 0.03, -56.4]} size={[2.6, 0.06, 7.2]} color="#cbd5e1" tex="paving" texScale={1} cast={false} />

      {/* back and east walls */}
      <Block position={[cx, 1.9, G.z0 + 0.2]} size={[w, 3.8, 0.4]} color={WALL} />
      <Block position={[G.x1 - 0.2, 1.9, cz]} size={[0.4, 3.8, d]} color={WALL} />
      <Block position={[cx, 3.9, G.z0 + 0.2]} size={[w + 0.3, 0.28, 0.6]} color={TRIM} />
      <Block position={[G.x1 - 0.2, 3.9, cz]} size={[0.6, 0.28, d + 0.3]} color={TRIM} />
      <Sign3D text="MAKER WORKSHOP" position={[cx, 4.55, G.z0 + 0.45]} width={7} height={0.85} bg={TRIM} border="#fed7aa" />

      {/* two planters mark the way in */}
      {[-2, 2].map((x) => (
        <group key={x} position={[cx + x, 0, G.z1 + 0.5]}>
          <Block position={[0, 0.25, 0]} size={[0.8, 0.5, 0.8]} color={TRIM} />
          <Block position={[0, 0.72, 0]} size={[0.6, 0.45, 0.6]} color="#2f9a3a" tex="grass" texScale={1} />
        </group>
      ))}

      {/* the workbench, with a half-built circuit on it */}
      <group position={[bx, 0, -65.2]}>
        {[-2.45, 2.45].flatMap((x) => [-0.45, 0.45].map((z) => <Block key={`${x}${z}`} position={[x, 0.45, z]} size={[0.18, 0.9, 0.18]} color="#334155" />))}
        <Block position={[0, 0.96, 0]} size={[5.4, 0.14, 1.3]} color={WOOD} />
        <Block position={[0, 0.3, 0]} size={[5, 0.08, 0.9]} color="#475569" />
        {/* board, battery, bulb and motor */}
        <Block position={[-1.2, 1.06, 0]} size={[1.1, 0.06, 0.8]} color="#0f766e" cast={false} />
        <Block position={[-2.1, 1.2, 0]} size={[0.34, 0.36, 0.28]} color="#1f2937" />
        <Block position={[-2.1, 1.36, 0]} size={[0.35, 0.1, 0.29]} color="#f59e0b" cast={false} />
        <mesh position={[0.1, 1.3, 0]} castShadow>
          <sphereGeometry args={[0.17, 14, 12]} />
          <meshStandardMaterial color="#fde047" emissive="#fde047" emissiveIntensity={1.6} />
        </mesh>
        <Block position={[0.1, 1.1, 0]} size={[0.14, 0.14, 0.14]} color={STEEL} cast={false} />
        <Block position={[-1, 1.07, 0.34]} size={[2.2, 0.03, 0.03]} color="#ef4444" cast={false} />
        <Block position={[-1, 1.07, -0.34]} size={[2.2, 0.03, 0.03]} color="#2563eb" cast={false} />
        {/* toolbox */}
        <Block position={[1.6, 1.2, 0]} size={[0.9, 0.34, 0.45]} color="#dc2626" />
        <Block position={[1.6, 1.46, 0]} size={[0.5, 0.06, 0.06]} color="#1f2937" cast={false} />
      </group>

      {/* the tool board above the bench */}
      <group position={[bx, 2.4, G.z0 + 0.45]}>
        <Block position={[0, 0, 0]} size={[4.6, 1.9, 0.06]} color="#fbbf24" cast={false} />
        {/* spanner, hammer, screwdrivers and coils of wire */}
        <Block position={[-1.8, 0, 0.06]} size={[0.14, 1.1, 0.05]} color="#64748b" cast={false} />
        <Block position={[-1.8, 0.6, 0.06]} size={[0.38, 0.24, 0.05]} color="#64748b" cast={false} />
        <Block position={[-1.1, -0.1, 0.06]} size={[0.12, 1, 0.05]} color="#78350f" cast={false} />
        <Block position={[-1.1, 0.48, 0.06]} size={[0.56, 0.22, 0.08]} color="#475569" cast={false} />
        {['#ef4444', '#3b82f6'].map((c, i) => (
          <group key={c} position={[-0.4 + i * 0.42, 0, 0.06]}>
            <Block position={[0, -0.25, 0]} size={[0.16, 0.45, 0.06]} color={c} cast={false} />
            <Block position={[0, 0.24, 0]} size={[0.05, 0.55, 0.04]} color="#94a3b8" cast={false} />
          </group>
        ))}
        {['#ef4444', '#111827', '#22c55e'].map((c, i) => (
          <mesh key={c} position={[0.75 + i * 0.6, 0.15, 0.08]}>
            <torusGeometry args={[0.22, 0.06, 8, 20]} />
            <meshStandardMaterial color={c} />
          </mesh>
        ))}
      </group>
      <Cog position={[G.x1 - 5.5, 3.1, G.z0 + 0.5]} r={0.42} speed={0.5} color="#94a3b8" />

      {/* a shelf of spare parts in the west corner */}
      <group position={[33.6, 0, -67.1]}>
        {[0.55, 1.25, 1.95].map((y, row) => (
          <group key={y} position={[0, y, 0]}>
            <Block position={[0, 0, 0]} size={[2, 0.08, 0.8]} color={WOOD} />
            {[-0.65, 0, 0.65].map((x, i) => (
              <Block key={x} position={[x, 0.24, 0]} size={[0.5, 0.4, 0.55]} color={['#0ea5e9', '#f43f5e', '#84cc16', '#a855f7'][(row + i) % 4]} cast={false} />
            ))}
          </group>
        ))}
        {[-0.98, 0.98].map((x) => (
          <Block key={x} position={[x, 1.1, 0]} size={[0.1, 2.2, 0.8]} color="#334155" />
        ))}
      </group>

      {/* a robot arm welcoming visitors */}
      <group position={[G.x1 - 1.4, 0, -62]}>
        <Block position={[0, 0.3, 0]} size={[0.8, 0.6, 0.8]} color="#334155" />
        <Block position={[0, 1, 0]} size={[0.24, 0.9, 0.24]} color="#f59e0b" rotation={[0, 0, 0.3]} />
        <Block position={[-0.45, 1.5, 0]} size={[0.9, 0.2, 0.2]} color="#f59e0b" rotation={[0, 0, -0.25]} />
        <Block position={[-0.92, 1.6, 0]} size={[0.16, 0.3, 0.3]} color="#64748b" />
      </group>

      {/* counter 2 */}
      <Counter c={PARTS_COUNTER} z={PARTS_COUNTER.z} standZ={PARTS_COUNTER.standZ} />
      <Sign3D text={`${PARTS_COUNTER.emoji} 2 · ${PARTS_COUNTER.name}`} position={[PARTS_COUNTER.x, 3, G.z0 + 0.46]} width={3.4} height={0.7} bg={PARTS_COUNTER.color} border="#ffffff" />

      <Near x={bx} z={bz} r={26}>
        <Label position={[bx, 2.5, -64.6]}>
          <Marker emoji="🔧" text="Build!" color="bg-orange-200" />
        </Label>
      </Near>
    </group>
  )
}
