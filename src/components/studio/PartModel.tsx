/** Small 3D models of the electronic parts. `on` means it is working right now: it glows, spins or shakes. */
import { createContext, useContext, useRef, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Group, MeshStandardMaterial } from 'three'
import type { V3 } from './Studio'

const Box = ({ s, p, c, r, m }: { s: V3; p: V3; c: string; r?: V3; m?: number }) => (
  <mesh position={p} rotation={r} castShadow>
    <boxGeometry args={s} />
    <meshStandardMaterial color={c} metalness={m ?? 0} roughness={m ? 0.35 : 0.6} />
  </mesh>
)
const Cyl = ({ a, p, c, r, m }: { a: [number, number, number, number?]; p: V3; c: string; r?: V3; m?: number }) => (
  <mesh position={p} rotation={r} castShadow>
    <cylinderGeometry args={a} />
    <meshStandardMaterial color={c} metalness={m ?? 0} roughness={m ? 0.35 : 0.55} />
  </mesh>
)
const Ball = ({ a, p, c, s }: { a: number; p: V3; c: string; s?: V3 }) => (
  <mesh position={p} scale={s} castShadow>
    <sphereGeometry args={[a, 16, 12]} />
    <meshStandardMaterial color={c} />
  </mesh>
)

/** how hard the part is working, 0…1: two bulbs in series really do look dim */
const Power = createContext(1)

/** something that lights up: brightens and throws a little light on the bench */
function Glow({ on, color, children, blink }: { on: boolean; color: string; children: ReactNode; blink?: boolean }) {
  const mat = useRef<MeshStandardMaterial>(null)
  const level = useContext(Power)
  useFrame(({ clock }) => {
    if (mat.current) mat.current.emissiveIntensity = on && (!blink || Math.floor(clock.elapsedTime * 3) % 2 === 0) ? 0.1 + 2.3 * level ** 1.3 : 0.06
  })
  return (
    <>
      <mesh position={[0, 0, 0]}>
        {children}
        <meshStandardMaterial ref={mat} color={color} emissive={color} transparent opacity={0.92} roughness={0.2} />
      </mesh>
      {on && <pointLight color={color} intensity={1.1 * level ** 1.5} distance={0.9} position={[0, 0.12, 0]} />}
    </>
  )
}

function Spin({ on, speed = 14, axis = 'y', children, position }: { on: boolean; speed?: number; axis?: 'y' | 'z'; children: ReactNode; position?: V3 }) {
  const g = useRef<Group>(null)
  const v = useRef(0)
  const level = useContext(Power)
  useFrame((_, dt) => {
    v.current += ((on ? speed * (0.2 + 0.8 * level) : 0) - v.current) * Math.min(1, dt * 3)
    if (g.current) g.current.rotation[axis] += v.current * dt
  })
  return (
    <group ref={g} position={position}>
      {children}
    </group>
  )
}

/** sound rings spreading out */
function Ring({ on, y = 0.14 }: { on: boolean; y?: number }) {
  const g = useRef<Group>(null)
  useFrame(({ clock }) => {
    if (!g.current) return
    g.current.visible = on
    g.current.children.forEach((c, i) => c.scale.setScalar(0.5 + ((clock.elapsedTime * 1.4 + i / 3) % 1)))
  })
  return (
    <group ref={g} position={[0, y, 0]}>
      {[0, 1, 2].map((i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.15, 0.006, 6, 32]} />
          <meshBasicMaterial color="#c4b5fd" transparent opacity={0.7} />
        </mesh>
      ))}
    </group>
  )
}

function Shake({ on, children }: { on: boolean; children: ReactNode }) {
  const g = useRef<Group>(null)
  useFrame(({ clock }) => {
    if (g.current) g.current.position.x = on ? Math.sin(clock.elapsedTime * 80) * 0.012 : 0
  })
  return <group ref={g}>{children}</group>
}

const SENSOR_BOARD: Record<string, string> = { ldr: '#1e40af', pir: '#166534', temp: '#b91c1c', mic: '#7c2d12', smoke: '#1d4ed8', touch: '#be123c', rainsensor: '#b91c1c', soil: '#1e40af', windsensor: '#334155' }

/** smoke and an angry flicker: this part is taking more than it can stand */
function Smoke() {
  const g = useRef<Group>(null)
  useFrame(({ clock }) => {
    g.current?.children.forEach((c, i) => {
      const t = (clock.elapsedTime * 0.8 + i / 4) % 1
      c.position.set(Math.sin((t + i) * 7) * 0.04, 0.26 + t * 0.34, 0)
      c.scale.setScalar(0.4 + t)
    })
  })
  return (
    <group ref={g}>
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i}>
          <sphereGeometry args={[0.04, 8, 8]} />
          <meshBasicMaterial color="#94a3b8" transparent opacity={0.45} depthWrite={false} />
        </mesh>
      ))}
    </group>
  )
}

interface PartProps {
  good: string
  on?: boolean
  closed?: boolean
  blink?: boolean
  color?: string
  level?: number
  over?: boolean
  /** burnt out: sooty and dark until it is replaced */
  dead?: boolean
}

export function PartModel({ level = 1, over, dead, ...props }: PartProps) {
  return (
    <Power.Provider value={level}>
      <Shape {...props} on={props.on && !dead} />
      {over && !dead && <Smoke />}
      {dead && (
        <group>
          <mesh position={[0, 0.13, 0]} scale={[1, 0.85, 1]}>
            <icosahedronGeometry args={[0.11, 1]} />
            <meshStandardMaterial color="#1c1917" roughness={1} transparent opacity={0.82} flatShading />
          </mesh>
          <mesh position={[0, 0.006, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.2, 20]} />
            <meshBasicMaterial color="#1c1917" transparent opacity={0.45} />
          </mesh>
        </group>
      )}
    </Power.Provider>
  )
}

function Shape({ good, on = false, closed = false, blink = false, color }: Omit<PartProps, 'level' | 'over' | 'dead'>) {
  switch (good) {
    case 'battery':
      return (
        <group>
          <Box s={[0.26, 0.26, 0.2]} p={[0, 0.13, 0]} c="#1f2937" />
          <Box s={[0.265, 0.09, 0.205]} p={[0, 0.215, 0]} c="#f59e0b" />
          <Cyl a={[0.03, 0.03, 0.05]} p={[-0.06, 0.285, 0]} c="#d1d5db" m={0.8} />
          <Cyl a={[0.042, 0.042, 0.035, 6]} p={[0.06, 0.28, 0]} c="#9ca3af" m={0.8} />
        </group>
      )
    case 'coincell':
      return (
        <group>
          <Cyl a={[0.13, 0.13, 0.06, 28]} p={[0, 0.03, 0]} c="#d1d5db" m={0.9} />
          <Box s={[0.1, 0.005, 0.02]} p={[0, 0.063, 0]} c="#6b7280" />
          <Box s={[0.02, 0.005, 0.1]} p={[0, 0.063, 0]} c="#6b7280" />
        </group>
      )
    case 'usb':
      return (
        <group>
          <Box s={[0.2, 0.09, 0.26]} p={[0, 0.045, 0.03]} c="#334155" />
          <Box s={[0.13, 0.05, 0.11]} p={[0, 0.045, -0.15]} c="#cbd5e1" m={0.8} />
        </group>
      )
    case 'solar':
      return (
        <group>
          <Cyl a={[0.02, 0.02, 0.14]} p={[0, 0.07, 0]} c="#64748b" />
          <group position={[0, 0.17, 0]} rotation={[0.55, 0, 0]}>
            <Box s={[0.36, 0.03, 0.26]} p={[0, 0, 0]} c="#cbd5e1" />
            <Box s={[0.32, 0.012, 0.22]} p={[0, 0.02, 0]} c="#1d4ed8" m={0.5} />
            {[-0.053, 0.053].map((x) => (
              <Box key={x} s={[0.006, 0.014, 0.22]} p={[x, 0.022, 0]} c="#93c5fd" />
            ))}
          </group>
        </group>
      )
    case 'windgen':
      return (
        <group>
          <Cyl a={[0.015, 0.035, 0.36]} p={[0, 0.18, 0]} c="#e2e8f0" />
          <Spin on speed={5} axis="z" position={[0, 0.36, 0.045]}>
            {[0, 1, 2].map((i) => (
              <group key={i} rotation={[0, 0, (i * Math.PI * 2) / 3]}>
                <Box s={[0.035, 0.17, 0.008]} p={[0, 0.09, 0]} c="#f8fafc" />
              </group>
            ))}
            <Ball a={0.028} p={[0, 0, 0]} c="#64748b" />
          </Spin>
        </group>
      )
    case 'crank':
      return (
        <group>
          <Box s={[0.26, 0.15, 0.2]} p={[0, 0.075, 0]} c="#0ea5e9" />
          <Spin on speed={6} position={[0, 0.17, 0]}>
            <Box s={[0.16, 0.025, 0.035]} p={[0.07, 0, 0]} c="#64748b" />
            <Cyl a={[0.024, 0.024, 0.07]} p={[0.14, 0.04, 0]} c="#f97316" />
          </Spin>
        </group>
      )
    case 'led':
    case 'rgb': {
      const c = color ?? (good === 'rgb' ? '#e2e8f0' : '#ef4444')
      return (
        <group>
          {[-0.04, 0.04].map((x) => (
            <Cyl key={x} a={[0.008, 0.008, 0.1]} p={[x, 0.05, 0]} c="#9ca3af" m={0.9} />
          ))}
          <Cyl a={[0.095, 0.095, 0.03, 24]} p={[0, 0.11, 0]} c={c} />
          <group position={[0, 0.19, 0]}>
            <Glow on={on} color={c} blink={blink}>
              <capsuleGeometry args={[0.075, 0.07, 8, 16]} />
            </Glow>
          </group>
        </group>
      )
    }
    case 'bulb':
      return (
        <group>
          <Cyl a={[0.065, 0.065, 0.09, 16]} p={[0, 0.045, 0]} c="#9ca3af" m={0.8} />
          <group position={[0, 0.19, 0]}>
            <Glow on={on} color="#fde047" blink={blink}>
              <sphereGeometry args={[0.11, 20, 16]} />
            </Glow>
          </group>
        </group>
      )
    case 'strip':
      return (
        <group>
          <Box s={[0.44, 0.025, 0.09]} p={[0, 0.013, 0]} c="#f8fafc" />
          {['#f43f5e', '#facc15', '#22c55e', '#38bdf8', '#a855f7'].map((c, i) => (
            <group key={c} position={[-0.17 + i * 0.085, 0.045, 0]}>
              <Glow on={on} color={c} blink={blink && i % 2 === 0}>
                <boxGeometry args={[0.045, 0.035, 0.045]} />
              </Glow>
            </group>
          ))}
        </group>
      )
    case 'display':
      return (
        <group>
          <Box s={[0.38, 0.22, 0.05]} p={[0, 0.14, 0]} c="#166534" r={[-0.35, 0, 0]} />
          <group position={[0, 0.142, 0.032]} rotation={[-0.35, 0, 0]}>
            <Glow on={on} color={on ? '#4ade80' : '#0f172a'}>
              <boxGeometry args={[0.31, 0.15, 0.008]} />
            </Glow>
            {on && [0.035, -0.005, -0.045].map((y, i) => <Box key={y} s={[0.22 - i * 0.05, 0.016, 0.004]} p={[-0.02 - i * 0.02, y, 0.008]} c="#052e16" />)}
          </group>
        </group>
      )
    case 'buzzer':
      return (
        <group>
          <Cyl a={[0.12, 0.12, 0.13, 24]} p={[0, 0.065, 0]} c="#111827" />
          <Cyl a={[0.03, 0.03, 0.01, 16]} p={[0, 0.134, 0]} c="#000000" />
          <Ring on={on} />
        </group>
      )
    case 'speaker':
      return (
        <group>
          <Cyl a={[0.17, 0.17, 0.08, 28]} p={[0, 0.04, 0]} c="#475569" />
          <Cyl a={[0.13, 0.11, 0.015, 28]} p={[0, 0.088, 0]} c="#1f2937" />
          <Ball a={0.05} p={[0, 0.085, 0]} c="#9ca3af" s={[1, 0.5, 1]} />
          <Ring on={on} y={0.13} />
        </group>
      )
    case 'motor':
      return (
        <group>
          <Box s={[0.2, 0.05, 0.14]} p={[0, 0.025, 0]} c="#475569" />
          <Cyl a={[0.09, 0.09, 0.22, 20]} p={[0, 0.14, -0.02]} c="#cbd5e1" r={[Math.PI / 2, 0, 0]} m={0.8} />
          <Cyl a={[0.093, 0.093, 0.07, 20]} p={[0, 0.14, -0.02]} c="#f59e0b" r={[Math.PI / 2, 0, 0]} />
          <Spin on={on} axis="z" position={[0, 0.14, 0.12]}>
            {[0, 1, 2].map((i) => (
              <group key={i} rotation={[0, 0, (i * Math.PI * 2) / 3]}>
                <Box s={[0.07, 0.15, 0.012]} p={[0, 0.085, 0]} c="#38bdf8" r={[0, 0.35, 0]} />
              </group>
            ))}
            <Ball a={0.03} p={[0, 0, 0]} c="#0c4a6e" />
          </Spin>
        </group>
      )
    case 'servo':
      return (
        <group>
          <Box s={[0.26, 0.17, 0.14]} p={[0, 0.085, 0]} c="#2563eb" />
          <Cyl a={[0.045, 0.045, 0.04]} p={[-0.06, 0.19, 0]} c="#1e3a8a" />
          <group position={[-0.06, 0.22, 0]} rotation={[0, 0, on ? 0.95 : 0]}>
            <Box s={[0.26, 0.025, 0.05]} p={[0.11, 0, 0]} c="#f8fafc" />
          </group>
        </group>
      )
    case 'pump':
      return (
        <Shake on={on}>
          <Cyl a={[0.11, 0.11, 0.18, 20]} p={[0, 0.09, 0]} c="#1f2937" />
          <Cyl a={[0.085, 0.085, 0.07, 20]} p={[0, 0.215, 0]} c="#e5e7eb" />
          <Cyl a={[0.03, 0.03, 0.14]} p={[0.11, 0.21, 0]} c="#38bdf8" r={[0, 0, Math.PI / 2]} />
          {on && <Ball a={0.028} p={[0.22, 0.17, 0]} c="#38bdf8" />}
        </Shake>
      )
    case 'vibrator':
      return (
        <Shake on={on}>
          <Cyl a={[0.12, 0.12, 0.07, 24]} p={[0, 0.035, 0]} c="#9ca3af" m={0.8} />
          <Cyl a={[0.075, 0.075, 0.02, 24]} p={[0, 0.08, 0]} c="#f59e0b" />
        </Shake>
      )
    case 'resistor':
      return (
        <group position={[0, 0.07, 0]}>
          <Cyl a={[0.008, 0.008, 0.36]} p={[0, 0, 0]} c="#9ca3af" r={[0, 0, Math.PI / 2]} m={0.9} />
          <Cyl a={[0.05, 0.05, 0.19, 16]} p={[0, 0, 0]} c="#e7c38f" r={[0, 0, Math.PI / 2]} />
          {['#92400e', '#111827', '#ef4444', '#eab308'].map((c, i) => (
            <Cyl key={c} a={[0.052, 0.052, 0.018, 16]} p={[-0.06 + i * 0.038, 0, 0]} c={c} r={[0, 0, Math.PI / 2]} />
          ))}
        </group>
      )
    case 'button':
      return (
        <group>
          <Box s={[0.24, 0.09, 0.2]} p={[0, 0.045, 0]} c="#d1d5db" />
          <Cyl a={[0.07, 0.07, 0.07, 24]} p={[0, closed ? 0.095 : 0.125, 0]} c="#ef4444" />
        </group>
      )
    case 'switch':
      return (
        <group>
          <Box s={[0.28, 0.08, 0.18]} p={[0, 0.04, 0]} c="#9ca3af" m={0.6} />
          <group position={[0, 0.08, 0]} rotation={[0, 0, closed ? -0.45 : 0.45]}>
            <Cyl a={[0.028, 0.028, 0.17]} p={[0, 0.075, 0]} c="#111827" />
          </group>
        </group>
      )
    case 'magnet':
      return (
        <group>
          <Box s={[0.11, 0.09, 0.24]} p={[-0.07, 0.045, 0]} c="#f1f5f9" />
          <Box s={[0.11, 0.09, 0.24]} p={[closed ? 0.14 : 0.055, 0.045, 0]} c="#cbd5e1" />
          <Box s={[0.05, 0.095, 0.1]} p={[-0.07, 0.047, 0]} c="#ef4444" />
          <Box s={[0.05, 0.095, 0.1]} p={[closed ? 0.14 : 0.055, 0.047, 0]} c="#3b82f6" />
        </group>
      )
    case 'level':
      return (
        <group>
          <Box s={[0.3, 0.04, 0.22]} p={[0, 0.02, 0]} c="#7dd3fc" />
          <Cyl a={[0.015, 0.015, 0.2]} p={[0, 0.12, 0]} c="#64748b" />
          <Ball a={0.065} p={[0, closed ? 0.17 : 0.085, 0]} c="#f97316" s={[1, 0.75, 1]} />
        </group>
      )
    case 'micro':
      return (
        <group>
          <Box s={[0.38, 0.035, 0.52]} p={[0, 0.02, 0]} c="#0f766e" />
          <Box s={[0.16, 0.04, 0.16]} p={[0, 0.055, 0.02]} c="#111827" />
          <Box s={[0.12, 0.05, 0.09]} p={[0, 0.06, -0.22]} c="#cbd5e1" m={0.8} />
          {[-0.15, 0.15].flatMap((x) => [-0.14, -0.07, 0, 0.07, 0.14].map((z) => <Box key={`${x}${z}`} s={[0.03, 0.045, 0.025]} p={[x, 0.055, z]} c="#1f2937" />))}
          <group position={[0.1, 0.045, 0.2]}>
            <Glow on={on} color="#22c55e">
              <boxGeometry args={[0.035, 0.02, 0.035]} />
            </Glow>
          </group>
        </group>
      )
    default:
      // the sensors: a little circuit board with the sensing element on top
      return (
        <group>
          <Box s={[0.3, 0.035, 0.3]} p={[0, 0.02, 0]} c={SENSOR_BOARD[good] ?? '#334155'} />
          {good === 'pir' && <Ball a={0.1} p={[0, 0.04, 0]} c="#f8fafc" />}
          {good === 'ldr' && <Cyl a={[0.075, 0.075, 0.05, 24]} p={[0, 0.06, 0]} c="#fca5a5" />}
          {good === 'temp' && <Box s={[0.11, 0.13, 0.07]} p={[0, 0.1, 0]} c="#111827" />}
          {good === 'mic' && <Cyl a={[0.085, 0.085, 0.09, 24]} p={[0, 0.08, 0]} c="#cbd5e1" m={0.7} />}
          {good === 'smoke' && <Cyl a={[0.1, 0.11, 0.1, 24]} p={[0, 0.085, 0]} c="#9ca3af" m={0.6} />}
          {good === 'touch' && <Cyl a={[0.1, 0.1, 0.012, 28]} p={[0, 0.045, 0]} c="#fecdd3" />}
          {good === 'rainsensor' && [-0.09, -0.03, 0.03, 0.09].map((z) => <Box key={z} s={[0.24, 0.012, 0.02]} p={[0, 0.045, z]} c="#e5e7eb" m={0.8} />)}
          {good === 'soil' && [-0.05, 0.05].map((x) => <Box key={x} s={[0.04, 0.02, 0.3]} p={[x, 0.04, 0.2]} c="#d4a017" m={0.8} />)}
          {good === 'windsensor' && (
            <>
              <Cyl a={[0.012, 0.012, 0.22]} p={[0, 0.13, 0]} c="#94a3b8" />
              <Spin on speed={4} position={[0, 0.25, 0]}>
                {[0, 1, 2].map((i) => (
                  <group key={i} rotation={[0, (i * Math.PI * 2) / 3, 0]}>
                    <Box s={[0.11, 0.008, 0.008]} p={[0.055, 0, 0]} c="#94a3b8" />
                    <Ball a={0.033} p={[0.12, 0, 0]} c="#0ea5e9" />
                  </group>
                ))}
              </Spin>
            </>
          )}
        </group>
      )
  }
}
