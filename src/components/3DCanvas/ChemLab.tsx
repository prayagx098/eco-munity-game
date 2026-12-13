import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type * as THREE from 'three'
import { CHEM_LAB, LAB_BENCH } from '../../state/world'
import { Block, Label, Marker, Near, Sign3D } from './primitives'

const G = CHEM_LAB
const WALL = '#eef6fb'
const TRIM = '#0e7490'
const STEEL = '#94a3b8'

/** a round-bottomed or cone-shaped flask with something coloured in it */
function Flask({ position, color, s = 1, cone }: { position: [number, number, number]; color: string; s?: number; cone?: boolean }) {
  return (
    <group position={position} scale={s}>
      <mesh position={[0, 0.18, 0]} castShadow>
        {cone ? <coneGeometry args={[0.2, 0.36, 14]} /> : <sphereGeometry args={[0.19, 16, 12]} />}
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.35} roughness={0.15} />
      </mesh>
      <mesh position={[0, 0.42, 0]}>
        <cylinderGeometry args={[0.055, 0.065, 0.22, 10]} />
        <meshStandardMaterial color="#e0f2fe" transparent opacity={0.6} roughness={0.05} />
      </mesh>
    </group>
  )
}

/** bubbles rising out of the flask on the main bench */
function Bubbles({ position }: { position: [number, number, number] }) {
  const group = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    group.current?.children.forEach((c, i) => {
      const t = (clock.elapsedTime * 0.45 + i / 7) % 1
      c.position.set(Math.sin(i * 2.4 + t * 5) * 0.14, t * 1.3, Math.cos(i * 1.7) * 0.1)
      c.scale.setScalar(0.4 + t)
    })
  })
  return (
    <group position={position} ref={group}>
      {Array.from({ length: 7 }, (_, i) => (
        <mesh key={i}>
          <sphereGeometry args={[0.055, 8, 6]} />
          <meshStandardMaterial color="#a7f3d0" emissive="#34d399" emissiveIntensity={0.6} transparent opacity={0.75} />
        </mesh>
      ))}
    </group>
  )
}

/** a lab bench: white cupboards with a dark, chemical-proof top */
function Bench({ x, z, w, d = 1.1 }: { x: number; z: number; w: number; d?: number }) {
  return (
    <group position={[x, 0, z]}>
      <Block position={[0, 0.48, 0]} size={[w, 0.9, d]} color="#f8fafc" />
      <Block position={[0, 0.99, 0]} size={[w + 0.14, 0.12, d + 0.14]} color="#1e293b" />
      {Array.from({ length: Math.floor(w) }, (_, i) => (
        <Block key={i} position={[-w / 2 + 0.55 + i * (w / Math.floor(w)), 0.5, d / 2 + 0.01]} size={[0.3, 0.07, 0.03]} color={TRIM} cast={false} />
      ))}
    </group>
  )
}

/** The Chemistry Research Centre: white walls at the back and side, open at the front, benches full of glassware */
export function ChemLab() {
  const cx = (G.x0 + G.x1) / 2
  const cz = (G.z0 + G.z1) / 2
  const w = G.x1 - G.x0
  const d = G.z1 - G.z0
  return (
    <group>
      {/* tiled floor, with a path out to the road */}
      <Block position={[cx, 0.04, cz]} size={[w, 0.08, d]} color="#dbeafe" tex="paving" texScale={1} cast={false} />
      <Block position={[cx, 0.03, -56.4]} size={[2.6, 0.06, 7.2]} color="#cbd5e1" tex="paving" texScale={1} cast={false} />

      {/* back wall with windows, and the west wall */}
      <Block position={[cx, 1.9, G.z0 + 0.2]} size={[w, 3.8, 0.4]} color={WALL} />
      <Block position={[G.x0 + 0.2, 1.9, cz]} size={[0.4, 3.8, d]} color={WALL} />
      {[-5, 4.9].map((x) => (
        <Block key={x} position={[cx + x, 2.4, G.z0 + 0.42]} size={[2.4, 1.2, 0.05]} color="#7dd3fc" cast={false} />
      ))}
      <Block position={[cx, 3.9, G.z0 + 0.2]} size={[w + 0.3, 0.28, 0.6]} color={TRIM} />
      <Block position={[G.x0 + 0.2, 3.9, cz]} size={[0.6, 0.28, d + 0.3]} color={TRIM} />

      {/* the name over the back wall, where it hides nothing */}
      <Sign3D text="CHEMISTRY RESEARCH CENTRE" position={[cx, 4.55, G.z0 + 0.45]} width={9} height={0.85} bg={TRIM} border="#a5f3fc" />

      {/* the front is open: two planters mark the way in */}
      {[-2, 2].map((x) => (
        <group key={x} position={[cx + x, 0, G.z1 + 0.5]}>
          <Block position={[0, 0.25, 0]} size={[0.8, 0.5, 0.8]} color={TRIM} />
          <Block position={[0, 0.72, 0]} size={[0.6, 0.45, 0.6]} color="#2f9a3a" tex="grass" texScale={1} />
        </group>
      ))}

      {/* the main bench: burner, flasks and a rack of test tubes */}
      <Bench x={LAB_BENCH[0]} z={-65.2} w={5.2} />
      <Flask position={[19.3, 1.05, -65.2]} color="#a855f7" s={1.5} cone />
      <Flask position={[20.3, 1.05, -65.1]} color="#22c55e" s={1.2} />
      <Bubbles position={[20.3, 1.75, -65.1]} />
      <Flask position={[22.9, 1.05, -65.3]} color="#f59e0b" s={1.3} cone />
      <group position={[21.7, 1.05, -65.15]}>
        <Block position={[0, 0.1, 0]} size={[1, 0.08, 0.3]} color="#b45309" />
        {['#ef4444', '#3b82f6', '#facc15', '#14b8a6'].map((c, i) => (
          <mesh key={c} position={[-0.36 + i * 0.24, 0.34, 0]}>
            <cylinderGeometry args={[0.065, 0.065, 0.5, 10]} />
            <meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.3} roughness={0.1} />
          </mesh>
        ))}
      </group>

      {/* side benches: a microscope and the store bottles */}
      <Bench x={16} z={-66.8} w={3} />
      <group position={[15.5, 1.05, -66.8]}>
        <Block position={[0, 0.06, 0]} size={[0.6, 0.12, 0.45]} color="#334155" />
        <Block position={[-0.18, 0.38, 0]} size={[0.14, 0.55, 0.16]} color="#334155" />
        <mesh position={[0.02, 0.62, 0]} rotation={[0, 0, -0.5]} castShadow>
          <cylinderGeometry args={[0.09, 0.11, 0.5, 12]} />
          <meshStandardMaterial color={STEEL} metalness={0.6} roughness={0.3} />
        </mesh>
      </group>
      <Flask position={[17, 1.05, -66.8]} color="#2563eb" cone />
      <Bench x={26.2} z={-66.8} w={2.6} />
      {['#f43f5e', '#06b6d4', '#84cc16', '#eab308'].map((c, i) => (
        <Flask key={c} position={[25.2 + i * 0.66, 1.05, -66.8]} color={c} />
      ))}

      {/* a chart of the elements on the back wall, and the safety station */}
      <group position={[cx, 2.45, G.z0 + 0.45]}>
        <Block position={[0, 0, 0]} size={[4.6, 2, 0.06]} color="#f8fafc" cast={false} />
        {Array.from({ length: 40 }, (_, i) => (
          <Block key={i} position={[-2.02 + (i % 10) * 0.45, 0.66 - Math.floor(i / 10) * 0.44, 0.05]} size={[0.36, 0.34, 0.03]} color={['#fca5a5', '#fcd34d', '#86efac', '#93c5fd', '#c4b5fd'][(i % 10) >> 1]} cast={false} />
        ))}
      </group>
      <group position={[G.x0 + 0.45, 0, -62]}>
        <Block position={[0.02, 1.9, 0]} size={[0.08, 1.2, 1.2]} color="#16a34a" cast={false} />
        <Block position={[0.08, 1.9, 0]} size={[0.04, 0.8, 0.24]} color="#f8fafc" cast={false} />
        <Block position={[0.08, 1.9, 0]} size={[0.04, 0.24, 0.8]} color="#f8fafc" cast={false} />
        <Block position={[0.16, 0.6, 1.4]} size={[0.32, 1.0, 0.32]} color="#dc2626" />
      </group>

      {/* a chimney that carries fumes away */}
      <Block position={[G.x0 + 2, 4.6, G.z0 + 0.6]} size={[0.8, 1.3, 0.8]} color={STEEL} />
      <Block position={[G.x0 + 2, 5.35, G.z0 + 0.6]} size={[1.1, 0.2, 1.1]} color="#475569" />

      <Near x={LAB_BENCH[0]} z={LAB_BENCH[1]} r={26}>
        <Label position={[LAB_BENCH[0], 2.5, -64.6]}>
          <Marker emoji="🧪" text="Experiment!" color="bg-cyan-200" />
        </Label>
      </Near>
    </group>
  )
}
