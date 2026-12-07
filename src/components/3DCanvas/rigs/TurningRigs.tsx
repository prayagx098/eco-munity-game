/** The machines that turn: the cipher drums, the sundial guardians, the star rings and the Solarium rings */
import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { Of } from '../../../state/puzzles'
import { WATCHER_OFFSETS } from '../../../state/world'
import { useGame, dayPhase } from '../../../state/gameStore'
import { Decal, Tag, Tap, textTexture, useGlideTo, useWheelAngle, type V3 } from './kit'

export interface RigProps<D> {
  def: D
  state: number[]
  /** the player has this puzzle open and may tap it */
  live: boolean
  solved: boolean
  onTap: (i: number) => void
  onCheck: () => void
}

const BRASS = '#b45309'

/* ------------------------------ cipher drums ------------------------------ */

/** the angle (up from the front) at which a drum's letter faces the puzzle camera */
const WINDOW = 0.92

function Drum({ letters, at, x, live, onTap }: { letters: string[]; at: number; x: number; live: boolean; onTap: () => void }) {
  const step = (Math.PI * 2) / letters.length
  const angle = useWheelAngle(at, letters.length, step)
  // turning the drum by -angle brings letter `at` into the window (+angle would show a different one from the panel)
  const ref = useGlideTo(() => ({ rx: -angle }), 10)
  return (
    <Tap on={live} onTap={onTap} position={[x, 0, 0]} lift={0.06}>
      <group ref={ref}>
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.46, 0.46, 0.52, letters.length]} />
          <meshStandardMaterial color="#a16207" metalness={0.75} roughness={0.35} />
        </mesh>
        {letters.map((letter, i) => {
          const a = WINDOW - i * step
          return (
            <group key={i} rotation={[-a, 0, 0]}>
              <mesh position={[0, 0, 0.45]}>
                <planeGeometry args={[0.42, 0.4]} />
                {/* only the letter in the window is lit, so the word is easy to read */}
                <meshBasicMaterial map={textTexture(letter, i === at ? { bg: '#fef9c3', fg: '#1c1917' } : { bg: '#7c5a2e', fg: '#d6c39a' })} transparent toneMapped={false} />
              </mesh>
            </group>
          )
        })}
      </group>
    </Tap>
  )
}

export function DrumRig({ def, state, live, solved, onTap, onCheck }: RigProps<Of<'wheels'>>) {
  const n = def.wheels.length
  return (
    <group position={[0, 1.25, 0]}>
      {def.wheels.map((w, i) => (
        <Drum key={i} letters={w} at={state[i] ?? 0} x={(i - (n - 1) / 2) * 0.62} live={live} onTap={() => onTap(i)} />
      ))}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (n * 0.31 + 0.1), -0.25, 0]} castShadow>
          <boxGeometry args={[0.18, 0.95, 0.7]} />
          <meshStandardMaterial color="#57534e" roughness={0.8} />
        </mesh>
      ))}
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.07, 0.07, n * 0.62 + 0.35, 10]} />
        <meshStandardMaterial color="#44403c" metalness={0.8} />
      </mesh>
      {/* the window frame the word is read in */}
      {[WINDOW + 0.36, WINDOW - 0.36].map((a) => (
        <mesh key={a} position={[0, Math.sin(a) * 0.53, Math.cos(a) * 0.53]}>
          <boxGeometry args={[n * 0.62 + 0.1, 0.05, 0.05]} />
          <meshStandardMaterial color={solved ? '#22c55e' : '#fbbf24'} emissive={solved ? '#16a34a' : '#b45309'} emissiveIntensity={0.7} />
        </mesh>
      ))}
      <Tap on={live} onTap={onCheck} position={[n * 0.31 + 0.42, 0.1, 0]}>
        <mesh rotation={[0, 0, -0.5]} position={[0.08, 0.18, 0]}>
          <cylinderGeometry args={[0.04, 0.04, 0.5, 8]} />
          <meshStandardMaterial color="#d6d3d1" metalness={0.8} />
        </mesh>
        <mesh position={[0.2, 0.4, 0]}>
          <sphereGeometry args={[0.12, 12, 10]} />
          <meshStandardMaterial color="#dc2626" emissive="#991b1b" emissiveIntensity={0.5} />
        </mesh>
      </Tap>
    </group>
  )
}

/* ---------------------------- sundial guardians --------------------------- */

/** turn (radians) that points a guardian's +z face north, east, south, west */
const YAW = [Math.PI, Math.PI / 2, 0, -Math.PI / 2]

function Stone({ color, args, position, rotation }: { color: string; args: V3; position: V3; rotation?: V3 }) {
  return (
    <mesh position={position} rotation={rotation} castShadow>
      <boxGeometry args={args} />
      <meshStandardMaterial color={color} roughness={0.75} metalness={0.15} />
    </mesh>
  )
}

/** carved animals: each faces +z */
function Beast({ kind, color }: { kind: number; color: string }) {
  const dark = '#44403c'
  const ball = (p: V3, r: number, c = color, s: V3 = [1, 1, 1]) => (
    <mesh position={p} scale={s} castShadow>
      <dodecahedronGeometry args={[r, 1]} />
      <meshStandardMaterial color={c} roughness={0.7} metalness={0.15} flatShading />
    </mesh>
  )
  const eyes = (y: number, z: number, dx = 0.09, r = 0.035) =>
    [-dx, dx].map((x) => (
      <mesh key={x} position={[x, y, z]}>
        <sphereGeometry args={[r, 8, 6]} />
        <meshBasicMaterial color="#1c1917" />
      </mesh>
    ))
  if (kind === 0)
    return (
      <group>
        {ball([0, 0.34, 0], 0.27, color, [1, 1.25, 1])}
        {ball([0, 0.76, 0.08], 0.18)}
        <mesh position={[0, 0.72, 0.3]} rotation={[Math.PI / 2 + 0.35, 0, 0]} castShadow>
          <coneGeometry args={[0.07, 0.24, 6]} />
          <meshStandardMaterial color="#d97706" />
        </mesh>
        {eyes(0.8, 0.23)}
        {[-1, 1].map((s) => (
          <group key={s} position={[s * 0.24, 0.5, -0.02]} rotation={[0, 0, s * -0.55]}>
            {[0, 1, 2].map((i) => (
              <Stone key={i} color={color} args={[0.5 - i * 0.09, 0.07, 0.22]} position={[s * (0.22 - i * 0.03), -i * 0.11, -i * 0.04]} />
            ))}
          </group>
        ))}
        <Stone color={dark} args={[0.22, 0.06, 0.3]} position={[0, 0.16, -0.3]} rotation={[0.4, 0, 0]} />
      </group>
    )
  if (kind === 1)
    return (
      <group>
        {ball([0, 0.26, -0.05], 0.36, '#4d7c0f', [1, 0.62, 1.12])}
        {ball([0, 0.36, -0.05], 0.22, '#65a30d', [1, 0.55, 1.1])}
        {ball([0, 0.28, 0.43], 0.15)}
        {eyes(0.34, 0.55, 0.07, 0.03)}
        {[-1, 1].flatMap((x) => [-0.24, 0.18].map((z) => <Stone key={`${x}${z}`} color={color} args={[0.18, 0.13, 0.2]} position={[x * 0.3, 0.09, z]} rotation={[0, x * 0.4, 0]} />))}
        <mesh position={[0, 0.2, -0.52]} rotation={[-Math.PI / 2, 0, 0]}>
          <coneGeometry args={[0.07, 0.2, 6]} />
          <meshStandardMaterial color={color} />
        </mesh>
      </group>
    )
  if (kind === 2)
    return (
      <group>
        {ball([0, 0.32, -0.06], 0.24, color, [0.85, 1.05, 1.25])}
        {ball([0, 0.67, 0.2], 0.19)}
        <mesh position={[0, 0.62, 0.42]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <coneGeometry args={[0.1, 0.28, 4]} />
          <meshStandardMaterial color="#fed7aa" />
        </mesh>
        {eyes(0.72, 0.36)}
        {[-0.13, 0.13].map((x) => (
          <mesh key={x} position={[x, 0.9, 0.16]} castShadow>
            <coneGeometry args={[0.08, 0.26, 4]} />
            <meshStandardMaterial color={color} />
          </mesh>
        ))}
        <mesh position={[0, 0.36, -0.46]} rotation={[-1.1, 0, 0]} scale={[1, 1, 1]} castShadow>
          <capsuleGeometry args={[0.12, 0.4, 4, 10]} />
          <meshStandardMaterial color={color} />
        </mesh>
        {ball([0, 0.52, -0.72], 0.11, '#fff7ed')}
        {[-0.12, 0.12].map((x) => (
          <Stone key={x} color={dark} args={[0.1, 0.24, 0.12]} position={[x, 0.12, 0.16]} />
        ))}
      </group>
    )
  return (
    <group>
      {ball([0, 0.34, 0], 0.28, color, [1, 1.2, 0.95])}
      {ball([0, 0.76, 0.03], 0.25, color, [1.1, 0.9, 0.9])}
      {[-0.11, 0.11].map((x) => (
        <group key={x} position={[x, 0.78, 0.23]}>
          <mesh>
            <circleGeometry args={[0.11, 18]} />
            <meshBasicMaterial color="#fef9c3" />
          </mesh>
          <mesh position={[0, 0, 0.012]}>
            <circleGeometry args={[0.05, 12]} />
            <meshBasicMaterial color="#1c1917" />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0.69, 0.3]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.05, 0.13, 4]} />
        <meshStandardMaterial color="#d97706" />
      </mesh>
      {[-0.18, 0.18].map((x) => (
        <mesh key={x} position={[x, 1.01, 0.02]} rotation={[0, 0, -x * 1.6]} castShadow>
          <coneGeometry args={[0.07, 0.2, 4]} />
          <meshStandardMaterial color={color} />
        </mesh>
      ))}
      {[-1, 1].map((s) => (
        <Stone key={s} color={dark} args={[0.08, 0.38, 0.3]} position={[s * 0.28, 0.34, -0.02]} rotation={[0, 0, s * 0.18]} />
      ))}
    </group>
  )
}

function Guardian({ i, face, name, icon, at, live, solved, onTap }: { i: number; face: number; name: string; icon: string; at: [number, number]; live: boolean; solved: boolean; onTap: () => void }) {
  const angle = useWheelAngle(face, 4, -Math.PI / 2)
  const ref = useGlideTo(() => ({ ry: YAW[0] + angle }), 6)
  const stone = solved ? '#f59e0b' : ['#a8a29e', '#8fa876', '#c2783f', '#94a3b8'][i]
  return (
    <Tap on={live} onTap={onTap} position={[at[0], 0, at[1]]}>
      <mesh position={[0, 0.14, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[0.62, 0.7, 0.28, 8]} />
        <meshStandardMaterial color="#57534e" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.5, 0]} castShadow>
        <cylinderGeometry args={[0.4, 0.46, 0.46, 8]} />
        <meshStandardMaterial color="#d6d3d1" roughness={0.8} />
      </mesh>
      <group ref={ref} position={[0, 0.76, 0]}>
        <mesh position={[0, 0, 0]}>
          <cylinderGeometry args={[0.48, 0.48, 0.08, 24]} />
          <meshStandardMaterial color={BRASS} metalness={0.8} roughness={0.3} />
        </mesh>
        <Beast kind={i} color={stone} />
        {/* the gaze: a pointer of light on the ground in front */}
        <mesh position={[0, 0.07, 0.66]} rotation={[Math.PI / 2, 0, 0]}>
          <coneGeometry args={[0.14, 0.36, 3]} />
          <meshBasicMaterial color={solved ? '#fde047' : '#38bdf8'} toneMapped={false} />
        </mesh>
      </group>
      <Tag text={icon} size={0.46} position={[0, 2.15, 0]} />
      <group visible={live}>
        <Tag text={name} size={0.9} position={[0, 0.5, 0.85]} bg="rgba(28,25,23,0.9)" />
      </group>
    </Tap>
  )
}

/** the great sundial under the Sun-Disc: marble steps, a bronze hour ring and a shadow that follows the town clock */
export function Sundial({ solved }: { solved: boolean }) {
  const shadow = useRef<THREE.Group>(null)
  const sun = useRef<THREE.Group>(null)
  useFrame(() => {
    const day = dayPhase(useGame.getState().clock)
    const a = (day - 0.3) * Math.PI * 2
    if (shadow.current) shadow.current.rotation.y = -a
    if (sun.current) sun.current.position.set(Math.sin(a + Math.PI) * 2.1, 2.6 + Math.cos(a) * 0.5, -Math.cos(a + Math.PI) * 2.1)
  })
  return (
    <group>
      {[
        [2.15, 0.12, '#78716c'],
        [1.75, 0.24, '#d6d3d1'],
        [1.35, 0.36, '#f5f5f4'],
      ].map(([r, y, c]) => (
        <mesh key={r as number} position={[0, (y as number) - 0.06, 0]} receiveShadow castShadow>
          <cylinderGeometry args={[r as number, (r as number) + 0.12, 0.12, 40]} />
          <meshStandardMaterial color={c as string} roughness={0.65} />
        </mesh>
      ))}
      <mesh position={[0, 0.375, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.92, 1.27, 48]} />
        <meshStandardMaterial color={BRASS} metalness={0.85} roughness={0.28} />
      </mesh>
      {['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].map((h, i) => {
        const a = (i / 12) * Math.PI * 2
        return <Decal key={h} text={h} size={0.34} position={[Math.sin(a) * 1.1, 0.39, -Math.cos(a) * 1.1]} fg="#fef3c7" />
      })}
      {['N', 'E', 'S', 'W'].map((d, i) => {
        const a = (i / 4) * Math.PI * 2
        return <Decal key={d} text={d} size={0.62} position={[Math.sin(a) * 1.92, 0.2, -Math.cos(a) * 1.92]} fg={d === 'N' ? '#b91c1c' : '#292524'} />
      })}
      {/* the shadow cast by the dagger */}
      <group ref={shadow} position={[0, 0.382, 0]}>
        <mesh position={[0, 0, -0.55]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.13, 1.1]} />
          <meshBasicMaterial color="#1c1917" transparent opacity={0.45} depthWrite={false} />
        </mesh>
      </group>
      {/* gnomon: the sun-dagger */}
      <mesh position={[0, 0.9, 0]} castShadow>
        <coneGeometry args={[0.2, 1.1, 4]} />
        <meshStandardMaterial color="#fbbf24" metalness={0.9} roughness={0.2} emissive="#b45309" emissiveIntensity={solved ? 0.8 : 0.15} />
      </mesh>
      <mesh position={[0, 0.5, 0]}>
        <torusGeometry args={[0.32, 0.06, 8, 28]} />
        <meshStandardMaterial color={BRASS} metalness={0.85} roughness={0.3} />
      </mesh>
      <group ref={sun}>
        <mesh>
          <sphereGeometry args={[0.16, 16, 12]} />
          <meshBasicMaterial color="#fde047" toneMapped={false} />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.32, 16, 12]} />
          <meshBasicMaterial color="#fbbf24" transparent opacity={0.22} depthWrite={false} blending={THREE.AdditiveBlending} />
        </mesh>
      </group>
    </group>
  )
}

export function GuardianRig({ def, state, live, solved, onTap, onCheck }: RigProps<Of<'rotors'>>) {
  return (
    <group>
      {def.pieces.map((p, i) => (
        <Guardian key={p.label} i={i} face={state[i]} name={p.label} icon={p.icon ?? ''} at={WATCHER_OFFSETS[i]} live={live} solved={solved} onTap={() => onTap(i)} />
      ))}
      {/* tap the golden dagger to lock the meridian */}
      <Tap on={live} onTap={onCheck}>
        <mesh position={[0, 1.2, 0]} visible={false}>
          <sphereGeometry args={[0.7, 8, 6]} />
        </mesh>
      </Tap>
    </group>
  )
}

/* ------------------------------- turning rings ----------------------------- */

/** one flat ring that carries marks and turns about the middle */
function Ring({ radius, width, y, color, face, notches, labels, live, solved, onTap }: { radius: number; width: number; y: number; color: string; face: number; notches: number; labels: string[]; live: boolean; solved: boolean; onTap: () => void }) {
  const angle = useWheelAngle(face, notches, -(Math.PI * 2) / notches)
  const ref = useGlideTo(() => ({ ry: angle }), 6)
  return (
    <Tap on={live} onTap={onTap} position={[0, y, 0]} lift={0.1}>
      <group ref={ref}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <ringGeometry args={[radius - width / 2, radius + width / 2, 64]} />
          <meshStandardMaterial color={color} metalness={0.7} roughness={0.35} side={THREE.DoubleSide} />
        </mesh>
        {[radius - width / 2, radius + width / 2].map((r) => (
          <mesh key={r} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[r, 0.035, 8, 64]} />
            <meshStandardMaterial color="#fde68a" metalness={0.9} roughness={0.25} emissive="#b45309" emissiveIntensity={solved ? 0.9 : 0.1} />
          </mesh>
        ))}
        {labels.map((label, i) => {
          // mark i starts behind the others, so that turning the ring by `face` brings mark `face` to the front
          const a = (i / labels.length) * Math.PI * 2
          return (
            <group key={i} rotation={[0, a, 0]}>
              <Decal text={label} size={width * 0.85} position={[0, 0.02, radius]} fg="#fffbeb" />
            </group>
          )
        })}
      </group>
    </Tap>
  )
}

/** the star rings: one bright marker on each ring points along the compass */
export function StarRig({ state, live, solved, onTap }: RigProps<Of<'rotors'>>) {
  const rings: [number, string][] = [[2.5, '#854d0e'], [1.8, '#1e40af'], [1.1, '#166534']]
  return (
    <group position={[0, 0.9, 0]}>
      <mesh position={[0, -0.45, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[3, 3.2, 0.8, 40]} />
        <meshStandardMaterial color="#44403c" roughness={0.9} />
      </mesh>
      <mesh position={[0, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[2.95, 48]} />
        <meshStandardMaterial color="#0f172a" roughness={0.4} metalness={0.4} />
      </mesh>
      {['N', 'E', 'S', 'W'].map((d, i) => {
        const a = (i / 4) * Math.PI * 2
        return <Decal key={d} text={d} size={0.5} position={[Math.sin(a) * 3, 0.05, -Math.cos(a) * 3]} fg="#fde047" />
      })}
      {Array.from({ length: 40 }, (_, i) => (
        <mesh key={i} position={[Math.sin(i * 2.4) * (0.4 + (i % 9) * 0.28), 0.01, Math.cos(i * 2.4) * (0.4 + (i % 9) * 0.28)]}>
          <octahedronGeometry args={[0.035, 0]} />
          <meshBasicMaterial color="#e0f2fe" />
        </mesh>
      ))}
      {rings.map(([r, color], i) => (
        <StarRing key={r} radius={r} color={color} y={0.08 + i * 0.07} face={state[i]} live={live} solved={solved} onTap={() => onTap(i)} />
      ))}
      <mesh position={[0, 0.5, 0]}>
        <icosahedronGeometry args={[0.3, 0]} />
        <meshStandardMaterial color="#fde047" emissive="#f59e0b" emissiveIntensity={solved ? 1.8 : 0.4} />
      </mesh>
      {solved && (
        <mesh position={[0, 5, 0]}>
          <cylinderGeometry args={[0.08, 0.3, 10, 10, 1, true]} />
          <meshBasicMaterial color="#c7d2fe" transparent opacity={0.4} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} />
        </mesh>
      )}
    </group>
  )
}

function StarRing({ radius, color, y, face, live, solved, onTap }: { radius: number; color: string; y: number; face: number; live: boolean; solved: boolean; onTap: () => void }) {
  const angle = useWheelAngle(face, 8, -Math.PI / 4)
  const ref = useGlideTo(() => ({ ry: angle }), 6)
  return (
    <Tap on={live} onTap={onTap} position={[0, y, 0]} lift={0.1}>
      <group ref={ref}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[radius - 0.3, radius + 0.3, 64]} />
          <meshStandardMaterial color={color} metalness={0.65} roughness={0.35} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[radius + 0.3, 0.04, 8, 64]} />
          <meshStandardMaterial color="#fde68a" metalness={0.9} roughness={0.25} />
        </mesh>
        {/* the marker: it starts pointing north (-z) */}
        <mesh position={[0, 0.16, -radius]} rotation={[-Math.PI / 2, 0, 0]}>
          <coneGeometry args={[0.24, 0.56, 3]} />
          <meshBasicMaterial color={solved ? '#4ade80' : '#fef08a'} toneMapped={false} />
        </mesh>
        {Array.from({ length: 7 }, (_, i) => {
          const a = ((i + 1) / 8) * Math.PI * 2
          return (
            <mesh key={i} position={[Math.sin(a) * radius, 0.05, -Math.cos(a) * radius]}>
              <octahedronGeometry args={[0.07, 0]} />
              <meshBasicMaterial color="#bae6fd" />
            </mesh>
          )
        })}
      </group>
    </Tap>
  )
}

export function SolariumRig({ def, state, live, solved, onTap }: RigProps<Of<'rotors'>>) {
  const icons = def.faces.map((f) => f.split(' ')[0])
  const rings: [number, number, string][] = [[2.05, 0.74, '#92400e'], [2.75, 0.62, '#047857'], [3.45, 0.5, '#9a3412']]
  return (
    <group>
      {rings.map(([r, y, c], i) => (
        <Ring key={r} radius={r} width={0.62} y={y} color={c} face={state[i]} notches={6} labels={icons} live={live} solved={solved} onTap={() => onTap(i)} />
      ))}
      {/* the keeper's mark that every symbol must come to */}
      <group position={[0, 0, 4.05]}>
        <mesh position={[0, 0.7, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <coneGeometry args={[0.28, 0.6, 3]} />
          <meshBasicMaterial color="#fde047" toneMapped={false} />
        </mesh>
        {live && ['Brass', 'Jade', 'Copper'].map((n, i) => <Tag key={n} text={n} size={0.75} position={[(i - 1) * 0.8, 0.5, 0.55]} />)}
      </group>
    </group>
  )
}
