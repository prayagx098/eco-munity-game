/** The apparatus standing on the bench: tap a tool in 3D to use it on the beaker */
import { useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Group } from 'three'
import type { Action } from '../../state/lab'
import { BENCH_Y } from './Studio'

/** where each tool stands, clear of the beaker and the scientist */
export const TOOL_SPOTS: Record<Action, [number, number]> = {
  stir: [-0.58, 0.72], heat: [-0.95, 0.72], burn: [-1.32, 0.72], filter: [-0.8, 0.3], wait: [-1.22, 0.3],
  electric: [0.58, 0.72], splint: [0.95, 0.72], magnet: [1.32, 0.72], blow: [0.9, 0.3], paper: [1.3, 0.3],
}

const M = ({ c, metal }: { c: string; metal?: boolean }) => <meshStandardMaterial color={c} metalness={metal ? 0.7 : 0} roughness={metal ? 0.3 : 0.55} />

function Shape({ a }: { a: Action }) {
  switch (a) {
    case 'stir':
      return (
        <>
          <mesh position={[0, 0.06, 0]}><cylinderGeometry args={[0.06, 0.05, 0.12, 14]} /><meshStandardMaterial color="#e0f2fe" transparent opacity={0.45} /></mesh>
          <mesh position={[0.02, 0.17, 0]} rotation={[0, 0, -0.25]}><cylinderGeometry args={[0.012, 0.012, 0.3, 8]} /><M c="#e2e8f0" /></mesh>
        </>
      )
    case 'heat':
      return (
        <>
          <mesh position={[0, 0.015, 0]}><cylinderGeometry args={[0.09, 0.1, 0.03, 18]} /><M c="#475569" metal /></mesh>
          <mesh position={[0, 0.12, 0]}><cylinderGeometry args={[0.028, 0.028, 0.2, 12]} /><M c="#94a3b8" metal /></mesh>
          <mesh position={[0, 0.25, 0]}><coneGeometry args={[0.032, 0.09, 8]} /><meshBasicMaterial color="#60a5fa" /></mesh>
        </>
      )
    case 'burn':
      return (
        <>
          {[-0.035, 0.035].map((x) => (
            <mesh key={x} position={[x, 0.02, 0]} rotation={[Math.PI / 2, 0, x * 2]}><cylinderGeometry args={[0.012, 0.012, 0.3, 8]} /><M c="#cbd5e1" metal /></mesh>
          ))}
          <mesh position={[0, 0.03, -0.15]}><sphereGeometry args={[0.035, 10, 8]} /><meshStandardMaterial color="#f97316" emissive="#f97316" emissiveIntensity={0.9} /></mesh>
        </>
      )
    case 'electric':
      return (
        <>
          <mesh position={[0, 0.09, 0]}><boxGeometry args={[0.13, 0.18, 0.1]} /><M c="#1f2937" /></mesh>
          <mesh position={[0, 0.15, 0]}><boxGeometry args={[0.134, 0.06, 0.104]} /><M c="#f59e0b" /></mesh>
          {[-0.03, 0.03].map((x) => (
            <mesh key={x} position={[x, 0.2, 0]}><cylinderGeometry args={[0.014, 0.014, 0.04, 8]} /><M c="#d1d5db" metal /></mesh>
          ))}
        </>
      )
    case 'splint':
      return (
        <>
          <mesh position={[0, 0.02, 0]} rotation={[Math.PI / 2, 0, 0.3]}><cylinderGeometry args={[0.012, 0.012, 0.3, 8]} /><M c="#d6a868" /></mesh>
          <mesh position={[0.045, 0.06, -0.14]}><coneGeometry args={[0.025, 0.08, 8]} /><meshBasicMaterial color="#fb923c" /></mesh>
        </>
      )
    case 'filter':
      return (
        <>
          <mesh position={[0, 0.15, 0]}><cylinderGeometry args={[0.1, 0.02, 0.12, 18, 1, true]} /><meshStandardMaterial color="#f8fafc" side={2} /></mesh>
          <mesh position={[0, 0.05, 0]}><cylinderGeometry args={[0.018, 0.018, 0.1, 8]} /><M c="#cbd5e1" /></mesh>
        </>
      )
    case 'wait':
      return (
        <>
          <mesh position={[0, 0.17, 0]} rotation={[Math.PI, 0, 0]}><coneGeometry args={[0.06, 0.1, 14]} /><M c="#fbbf24" /></mesh>
          <mesh position={[0, 0.07, 0]}><coneGeometry args={[0.06, 0.1, 14]} /><M c="#fbbf24" /></mesh>
          {[0.012, 0.228].map((y) => (
            <mesh key={y} position={[0, y, 0]}><cylinderGeometry args={[0.075, 0.075, 0.022, 16]} /><M c="#92400e" /></mesh>
          ))}
        </>
      )
    case 'blow':
      return (
        <>
          <mesh position={[0, 0.02, 0]} rotation={[0, 0.4, Math.PI / 2]}><cylinderGeometry args={[0.018, 0.018, 0.34, 10]} /><M c="#f472b6" /></mesh>
          <mesh position={[0.02, 0.022, 0.07]} rotation={[0, -0.4, Math.PI / 2]}><cylinderGeometry args={[0.018, 0.018, 0.24, 10]} /><M c="#38bdf8" /></mesh>
        </>
      )
    case 'paper':
      return (
        <>
          <mesh position={[0, 0.012, 0]}><boxGeometry args={[0.11, 0.015, 0.28]} /><M c="#fefce8" /></mesh>
          {['#06b6d4', '#ec4899', '#facc15'].map((c, i) => (
            <mesh key={c} position={[0, 0.022, -0.07 + i * 0.07]}><cylinderGeometry args={[0.025, 0.025, 0.004, 12]} /><M c={c} /></mesh>
          ))}
        </>
      )
    case 'magnet':
      return (
        <>
          <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}><torusGeometry args={[0.07, 0.03, 10, 20, Math.PI]} /><M c="#dc2626" /></mesh>
          {[-0.07, 0.07].map((x) => (
            <mesh key={x} position={[x, 0.03, 0.04]}><boxGeometry args={[0.06, 0.06, 0.08]} /><M c="#e2e8f0" metal /></mesh>
          ))}
        </>
      )
  }
}

function Tool({ a, wanted, active, onUse }: { a: Action; wanted: boolean; active: boolean; onUse: (a: Action) => void }) {
  const g = useRef<Group>(null)
  const [over, setOver] = useState(false)
  useFrame(({ clock }) => {
    if (!g.current) return
    g.current.position.y = BENCH_Y + (wanted ? 0.04 + Math.abs(Math.sin(clock.elapsedTime * 3.5)) * 0.09 : over ? 0.05 : 0)
    g.current.scale.setScalar(over || wanted ? 1.15 : 1)
    // the one in use has left its place for the beaker
    g.current.visible = !active
  })
  const [x, z] = TOOL_SPOTS[a]
  return (
    <group
      ref={g}
      position={[x, BENCH_Y, z]}
      onClick={(e) => (e.stopPropagation(), onUse(a))}
      onPointerOver={(e) => (e.stopPropagation(), setOver(true), (document.body.style.cursor = 'pointer'))}
      onPointerOut={() => (setOver(false), (document.body.style.cursor = ''))}
    >
      <mesh visible={false} position={[0, 0.13, 0]}>
        <boxGeometry args={[0.3, 0.28, 0.34]} />
      </mesh>
      <Shape a={a} />
      {wanted && (
        <mesh position={[0, 0.006, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.15, 0.19, 28]} />
          <meshBasicMaterial color="#fde047" />
        </mesh>
      )}
    </group>
  )
}

export function LabTools({ used, wanted, onUse }: { used?: Action; wanted?: Action; onUse: (a: Action) => void }) {
  return (
    <>
      {(Object.keys(TOOL_SPOTS) as Action[]).map((a) => (
        <Tool key={a} a={a} wanted={wanted === a} active={used === a} onUse={onUse} />
      ))}
    </>
  )
}
