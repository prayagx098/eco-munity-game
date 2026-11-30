/** The machines laid out on a grid: the water table and aqueduct, the mirrors, the braziers and the broken mural */
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { pipeFlow, pipeOpenings, slideAt, traceBeam, type Of } from '../../../state/puzzles'
import { Flame, Plinth, Tap, textTexture, useGlideTo, useWheelAngle, type V3 } from './kit'
import type { RigProps } from './TurningRigs'

/** where grid square (r, c) sits: row 0 is at the back (north), column 0 on the left (west) */
const cell = (n: number, size: number, r: number, c: number): [number, number] => [(c - (n - 1) / 2) * size, (r - (n - 1) / 2) * size]

/* ------------------------------- water channels ---------------------------- */

/** the straight, bent and three-way stones before any turning: which arms they have */
const ARMS: Record<string, V3[]> = {
  I: [[0, 0, -1], [0, 0, 1]],
  L: [[0, 0, -1], [1, 0, 0]],
  T: [[0, 0, -1], [1, 0, 0], [0, 0, 1]],
}

function Channel({ size, shape, turn, wet, delay, live, onTap }: { size: number; shape: string; turn: number; wet: boolean; delay: number; live: boolean; onTap: () => void }) {
  const angle = useWheelAngle(turn, 4, -Math.PI / 2)
  const ref = useGlideTo(() => ({ ry: angle }), 12)
  const water = useRef<THREE.MeshStandardMaterial>(null)
  const since = useRef<number | null>(null)
  useFrame(({ clock }) => {
    const m = water.current
    if (!m) return
    // water creeps along the channel one stone after another
    if (!wet) since.current = null
    else since.current ??= clock.elapsedTime
    const k = since.current === null ? 0 : THREE.MathUtils.clamp((clock.elapsedTime - since.current - delay * 0.07) * 4, 0, 1)
    m.color.set('#57534e').lerp(new THREE.Color('#38bdf8'), k)
    m.emissive.set('#0284c7')
    m.emissiveIntensity = k * (0.55 + Math.sin(clock.elapsedTime * 5 - delay) * 0.2)
  })
  const s = size * 0.92
  return (
    <Tap on={live} onTap={onTap} lift={0.12}>
      <group ref={ref}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[s, 0.2, s]} />
          <meshStandardMaterial color="#a8a29e" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.115, 0]}>
          <boxGeometry args={[s * 0.34, 0.04, s * 0.34]} />
          <meshStandardMaterial ref={water} color="#57534e" roughness={0.3} />
        </mesh>
        {ARMS[shape].map(([dx, , dz], i) => (
          <group key={i}>
            <mesh position={[dx * s * 0.33, 0.115, dz * s * 0.33]}>
              <boxGeometry args={[dx ? s * 0.34 : s * 0.26, 0.036, dz ? s * 0.34 : s * 0.26]} />
              <WaterLike source={water} />
            </mesh>
            {[-1, 1].map((side) => (
              <mesh key={side} position={[dx * s * 0.33 + (dz ? side * s * 0.19 : 0), 0.15, dz * s * 0.33 + (dx ? side * s * 0.19 : 0)]}>
                <boxGeometry args={[dx ? s * 0.34 : s * 0.08, 0.1, dz ? s * 0.34 : s * 0.08]} />
                <meshStandardMaterial color="#e7e5e4" roughness={0.8} />
              </mesh>
            ))}
          </group>
        ))}
      </group>
    </Tap>
  )
}

/** a material that copies the colour and glow of the tile's middle, so a whole channel fills together */
function WaterLike({ source }: { source: React.RefObject<THREE.MeshStandardMaterial | null> }) {
  const ref = useRef<THREE.MeshStandardMaterial>(null)
  useFrame(() => {
    if (!ref.current || !source.current) return
    ref.current.color.copy(source.current.color)
    ref.current.emissive.copy(source.current.emissive)
    ref.current.emissiveIntensity = source.current.emissiveIntensity
  })
  return <meshStandardMaterial ref={ref} color="#57534e" roughness={0.3} />
}

/** drops flying from places where the water is spilling */
function Spill({ position }: { position: V3 }) {
  const ref = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    ref.current?.children.forEach((d, i) => {
      const life = (clock.elapsedTime * 1.6 + i / 6) % 1
      const a = i * 2.4
      d.position.set(Math.cos(a) * life * 0.3, life * 0.8 - life * life * 0.9, Math.sin(a) * life * 0.3)
    })
  })
  return (
    <group ref={ref} position={position}>
      {Array.from({ length: 6 }, (_, i) => (
        <mesh key={i}>
          <sphereGeometry args={[0.055, 6, 5]} />
          <meshBasicMaterial color="#fb923c" />
        </mesh>
      ))}
    </group>
  )
}

const SIDE: Record<number, [number, number]> = { 1: [0, -1], 2: [1, 0], 4: [0, 1], 8: [-1, 0] }

export function PipeRig({ def, state, live, solved, onTap }: RigProps<Of<'pipes'>>) {
  const n = def.size
  const size = n > 4 ? 0.82 : 0.9
  const flow = pipeFlow(def, state)
  // open ends of wet stones that lead nowhere
  const spills: V3[] = []
  for (const i of flow.wet) {
    const open = pipeOpenings(def, state, i)
    const r = Math.floor(i / n)
    const c = i % n
    for (const bit of [1, 2, 4, 8]) {
      if (!(open & bit)) continue
      const [dx, dz] = SIDE[bit]
      const nr = r + dz
      const nc = c + dx
      const gate =
        (i === (def.source[1] === 'W' ? def.source[0] * n : def.source[0]) && bit === (def.source[1] === 'W' ? 8 : 1)) ||
        def.outlets.some(([at, side]) => (side === 'E' ? bit === 2 && r === at && c === n - 1 : bit === 4 && c === at && r === n - 1))
      if (gate) continue
      const back = bit === 1 ? 4 : bit === 4 ? 1 : bit === 2 ? 8 : 2
      if (nr < 0 || nc < 0 || nr >= n || nc >= n || !(pipeOpenings(def, state, nr * n + nc) & back)) {
        const [x, z] = cell(n, size, r, c)
        spills.push([x + dx * size * 0.5, 1.2, z + dz * size * 0.5])
      }
    }
  }
  const edge = (n * size) / 2 + 0.28
  const mouth = (row: number) => cell(n, size, row, 0)[1]
  const column = (col: number) => cell(n, size, 0, col)[0]
  return (
    <group>
      <Plinth w={n * size + 0.35} d={n * size + 0.35} />
      {state.map((turn, i) => {
        const [x, z] = cell(n, size, Math.floor(i / n), i % n)
        const order = flow.wet.indexOf(i)
        return (
          <group key={i} position={[x, 0.98, z]}>
            <Channel size={size} shape={def.tiles[i]} turn={turn} wet={order >= 0} delay={Math.max(0, order)} live={live} onTap={() => onTap(i)} />
          </group>
        )
      })}
      {/* the spring mouth */}
      <group position={[-edge, 1.12, mouth(def.source[0])]}>
        <mesh castShadow>
          <boxGeometry args={[0.45, 0.45, 0.6]} />
          <meshStandardMaterial color="#0369a1" roughness={0.5} />
        </mesh>
        <mesh position={[0.25, 0, 0]}>
          <boxGeometry args={[0.14, 0.14, 0.26]} />
          <meshBasicMaterial color="#7dd3fc" toneMapped={false} />
        </mesh>
      </group>
      {def.outlets.map(([at, side], i) => (
        <group key={i} position={side === 'E' ? [edge, 1.12, mouth(at)] : [column(at), 1.12, edge]}>
          <mesh castShadow>
            <boxGeometry args={[0.5, 0.4, 0.5]} />
            <meshStandardMaterial color={flow.fed[i] ? '#16a34a' : '#b45309'} emissive={flow.fed[i] ? '#22c55e' : '#000000'} emissiveIntensity={solved || flow.fed[i] ? 0.7 : 0} />
          </mesh>
          <mesh position={[0, 0.42, 0]}>
            <octahedronGeometry args={[0.16, 0]} />
            <meshBasicMaterial color={flow.fed[i] ? '#86efac' : '#fdba74'} toneMapped={false} />
          </mesh>
        </group>
      ))}
      {live && spills.slice(0, 6).map((p, i) => <Spill key={i} position={p} />)}
    </group>
  )
}

/* ---------------------------------- mirrors -------------------------------- */

function Mirror({ lean, live, lit, onTap }: { lean: number; live: boolean; lit: boolean; onTap: () => void }) {
  // '/' runs from front-left to back-right, '\' the other way
  const ref = useGlideTo(() => ({ ry: lean === 0 ? Math.PI / 4 : -Math.PI / 4 }), 12)
  return (
    <Tap on={live} onTap={onTap} lift={0.1}>
      <mesh position={[0, 0.16, 0]} castShadow>
        <cylinderGeometry args={[0.13, 0.2, 0.32, 8]} />
        <meshStandardMaterial color="#57534e" />
      </mesh>
      <group ref={ref} position={[0, 0.62, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.8, 0.55, 0.07]} />
          <meshStandardMaterial color="#d97706" metalness={0.95} roughness={0.12} emissive="#f59e0b" emissiveIntensity={lit ? 0.75 : 0.06} />
        </mesh>
        {[-0.42, 0.42].map((x) => (
          <mesh key={x} position={[x, 0, 0]}>
            <boxGeometry args={[0.07, 0.65, 0.12]} />
            <meshStandardMaterial color="#78350f" metalness={0.6} />
          </mesh>
        ))}
      </group>
      {/* an easy target to tap */}
      <mesh position={[0, 0.5, 0]} visible={false}>
        <boxGeometry args={[0.68, 0.9, 0.68]} />
      </mesh>
    </Tap>
  )
}

/** a straight piece of sunbeam between two points on the floor grid */
function Beam({ a, b }: { a: [number, number]; b: [number, number] }) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1])
  const turn = Math.atan2(b[0] - a[0], b[1] - a[1])
  const glow = useRef<THREE.MeshBasicMaterial>(null)
  useFrame(({ clock }) => {
    if (glow.current) glow.current.opacity = 0.28 + Math.sin(clock.elapsedTime * 6 + a[0] * 3) * 0.08
  })
  return (
    <group position={[(a[0] + b[0]) / 2, 0.62, (a[1] + b[1]) / 2]} rotation={[0, turn, 0]}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.04, 0.04, len, 8]} />
        <meshBasicMaterial color="#fef08a" toneMapped={false} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.13, 0.13, len, 8, 1, true]} />
        <meshBasicMaterial ref={glow} color="#fbbf24" transparent opacity={0.3} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
    </group>
  )
}

function Crystal({ lit }: { lit: boolean }) {
  const ref = useRef<THREE.Mesh>(null)
  useFrame(({ clock }) => {
    if (!ref.current) return
    ref.current.rotation.y = clock.elapsedTime * (lit ? 2.2 : 0.4)
    ref.current.position.y = 0.66 + (lit ? 0.12 + Math.sin(clock.elapsedTime * 4) * 0.06 : 0)
  })
  return (
    <group>
      <mesh position={[0, 0.12, 0]}>
        <cylinderGeometry args={[0.24, 0.3, 0.24, 6]} />
        <meshStandardMaterial color="#44403c" />
      </mesh>
      <mesh ref={ref} scale={[1, 1.5, 1]}>
        <octahedronGeometry args={[0.24, 0]} />
        <meshStandardMaterial color={lit ? '#a5f3fc' : '#475569'} emissive="#22d3ee" emissiveIntensity={lit ? 1.6 : 0.05} roughness={0.1} metalness={0.3} />
      </mesh>
      {lit && (
        <mesh position={[0, 0.7, 0]}>
          <sphereGeometry args={[0.5, 12, 10]} />
          <meshBasicMaterial color="#67e8f9" transparent opacity={0.2} depthWrite={false} blending={THREE.AdditiveBlending} />
        </mesh>
      )}
    </group>
  )
}

const MIRROR_CELL = 0.72

export function MirrorRig({ def, state, live, solved, onTap }: RigProps<Of<'mirrors'>>) {
  const n = def.size
  const { path, lit, exit } = traceBeam(def, state)
  const at = (r: number, c: number) => cell(n, MIRROR_CELL, r, c)
  const points: [number, number][] = [at(def.entryRow, -1.2), ...path.map(([r, c]) => at(r, c))]
  const last = path[path.length - 1]
  // carry the beam off the board if it left it (a rock simply stops it)
  if (last && (exit[0] < 0 || exit[1] < 0 || exit[0] >= n || exit[1] >= n)) points.push(at((last[0] + exit[0]) / 2, (last[1] + exit[1]) / 2))
  const showBeam = live || solved
  return (
    <group>
      <mesh position={[0, 0.05, 0]} receiveShadow>
        <boxGeometry args={[n * MIRROR_CELL + 0.3, 0.08, n * MIRROR_CELL + 0.3]} />
        <meshStandardMaterial color="#57534e" roughness={0.95} />
      </mesh>
      {Array.from({ length: n * n }, (_, i) => {
        const [x, z] = at(Math.floor(i / n), i % n)
        return (
          <mesh key={i} position={[x, 0.1, z]} receiveShadow>
            <boxGeometry args={[MIRROR_CELL - 0.06, 0.04, MIRROR_CELL - 0.06]} />
            <meshStandardMaterial color={(Math.floor(i / n) + i) % 2 ? '#a8a29e' : '#bdb5ac'} roughness={0.95} />
          </mesh>
        )
      })}
      {def.mirrors.map((m, i) => {
        const [x, z] = at(m.r, m.c)
        return (
          <group key={i} position={[x, 0.12, z]}>
            <Mirror lean={state[i]} live={live} lit={showBeam && path.some(([r, c]) => r === m.r && c === m.c)} onTap={() => onTap(i)} />
          </group>
        )
      })}
      {def.rocks.map(([r, c]) => {
        const [x, z] = at(r, c)
        return (
          <mesh key={`${r}-${c}`} position={[x, 0.42, z]} rotation={[r, c, r + c]} castShadow>
            <dodecahedronGeometry args={[0.3, 0]} />
            <meshStandardMaterial color="#6b625a" roughness={1} flatShading />
          </mesh>
        )
      })}
      {def.targets.map(([r, c], i) => {
        const [x, z] = at(r, c)
        return (
          <group key={i} position={[x, 0.12, z]}>
            <Crystal lit={showBeam && lit[i]} />
          </group>
        )
      })}
      {/* the sun lens the light comes from */}
      <group position={[points[0][0], 0, points[0][1]]}>
        <mesh position={[0, 0.3, 0]} castShadow>
          <boxGeometry args={[0.32, 0.6, 0.32]} />
          <meshStandardMaterial color="#78350f" />
        </mesh>
        <mesh position={[0, 0.65, 0]}>
          <sphereGeometry args={[0.23, 16, 12]} />
          <meshBasicMaterial color="#fde047" toneMapped={false} />
        </mesh>
      </group>
      {showBeam && points.slice(1).map((p, i) => <Beam key={`${i}-${p[0]}-${p[1]}`} a={points[i]} b={p} />)}
    </group>
  )
}

/* --------------------------------- braziers -------------------------------- */

export function LightsRig({ def, state, live, onTap }: RigProps<Of<'lights'>>) {
  const n = def.size
  return (
    <group>
      <mesh position={[0, 0.05, 0]} receiveShadow>
        <cylinderGeometry args={[3.2, 3.35, 0.1, 8]} />
        <meshStandardMaterial color="#78716c" roughness={0.95} />
      </mesh>
      {state.map((v, i) => {
        const [x, z] = cell(n, 1.45, Math.floor(i / n), i % n)
        return (
          <group key={i} position={[x, 0.1, z]}>
            <Tap on={live} onTap={() => onTap(i)} lift={0.1}>
              {[-0.2, 0.2].map((l) => (
                <mesh key={l} position={[l, 0.24, 0]} rotation={[0, 0, l * 0.9]} castShadow>
                  <boxGeometry args={[0.09, 0.55, 0.09]} />
                  <meshStandardMaterial color="#292524" metalness={0.6} />
                </mesh>
              ))}
              <mesh position={[0, 0.56, 0]} castShadow>
                <cylinderGeometry args={[0.42, 0.2, 0.26, 10]} />
                <meshStandardMaterial color={v ? '#b45309' : '#44403c'} metalness={0.75} roughness={0.35} />
              </mesh>
              <mesh position={[0, 0.7, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.42, 0.045, 8, 24]} />
                <meshStandardMaterial color="#d97706" metalness={0.85} />
              </mesh>
              <Flame on={v === 1} position={[0, 0.68, 0]} size={1.15} />
            </Tap>
          </group>
        )
      })}
    </group>
  )
}

/* ------------------------------- broken mural ------------------------------ */

/** the painting: a sunrise over the valley with the river along the bottom */
function paintMural() {
  const c = document.createElement('canvas')
  c.width = c.height = 600
  const g = c.getContext('2d')!
  const sky = g.createLinearGradient(0, 0, 0, 340)
  sky.addColorStop(0, '#1e3a8a')
  sky.addColorStop(0.55, '#f59e0b')
  sky.addColorStop(1, '#fde68a')
  g.fillStyle = sky
  g.fillRect(0, 0, 600, 600)
  g.fillStyle = '#fef08a'
  g.beginPath()
  g.arc(300, 205, 78, 0, Math.PI * 2)
  g.fill()
  g.strokeStyle = '#fef9c3'
  g.lineWidth = 9
  for (let i = 0; i < 11; i++) {
    const a = Math.PI + (i / 10) * Math.PI
    g.beginPath()
    g.moveTo(300 + Math.cos(a) * 98, 205 + Math.sin(a) * 98)
    g.lineTo(300 + Math.cos(a) * (135 + (i % 2) * 40), 205 + Math.sin(a) * (135 + (i % 2) * 40))
    g.stroke()
  }
  const hill = (color: string, pts: number[]) => {
    g.fillStyle = color
    g.beginPath()
    g.moveTo(0, 600)
    for (let i = 0; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1])
    g.lineTo(600, 600)
    g.fill()
  }
  hill('#6b4a8f', [0, 250, 90, 160, 190, 300, 300, 270, 430, 310, 520, 180, 600, 260])
  hill('#3f7d3a', [0, 340, 150, 290, 280, 380, 420, 320, 600, 350])
  hill('#65a30d', [0, 430, 190, 400, 360, 450, 600, 405])
  // temple steps and trees
  g.fillStyle = '#e7d3a8'
  for (let i = 0; i < 4; i++) g.fillRect(392 + i * 18, 372 - i * 26, 150 - i * 36, 28)
  for (const [x, y] of [[70, 405], [130, 430], [40, 460], [548, 455], [230, 420]]) {
    g.fillStyle = '#5b3a1e'
    g.fillRect(x - 5, y, 10, 34)
    g.fillStyle = '#166534'
    g.beginPath()
    g.arc(x, y - 6, 30, 0, Math.PI * 2)
    g.fill()
  }
  g.strokeStyle = '#38bdf8'
  g.lineWidth = 46
  g.beginPath()
  g.moveTo(-20, 560)
  g.bezierCurveTo(160, 480, 260, 610, 400, 520)
  g.bezierCurveTo(480, 470, 560, 560, 640, 500)
  g.stroke()
  g.strokeStyle = '#e0f2fe'
  g.lineWidth = 6
  g.stroke()
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

function MuralTile({ piece, n, size, map, x, z, live, solved, canMove, onTap }: { piece: number; n: number; size: number; map: THREE.Texture; x: number; z: number; live: boolean; solved: boolean; canMove: boolean; onTap: () => void }) {
  const ref = useGlideTo(() => ({ x, z }), 14)
  const own = useMemo(() => {
    const t = map.clone()
    t.repeat.set(1 / n, 1 / n)
    t.offset.set((piece % n) / n, 1 - (Math.floor(piece / n) + 1) / n)
    t.needsUpdate = true
    return t
  }, [map, n, piece])
  return (
    <group ref={ref}>
      <Tap on={live && canMove} onTap={onTap} lift={0.14}>
        <mesh castShadow>
          <boxGeometry args={[size * 0.96, 0.18, size * 0.96]} />
          <meshStandardMaterial color={canMove && live ? '#fbbf24' : '#78716c'} />
        </mesh>
        <mesh position={[0, 0.095, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[size * 0.9, size * 0.9]} />
          <meshBasicMaterial map={own} toneMapped={false} />
        </mesh>
        {!solved && (
          <mesh position={[size * 0.32, 0.1, size * 0.32]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[size * 0.2, size * 0.2]} />
            <meshBasicMaterial map={textTexture(String(piece + 1), { bg: '#fef3c7' })} toneMapped={false} />
          </mesh>
        )}
      </Tap>
    </group>
  )
}

export function MuralRig({ def, state, live, solved, onTap }: RigProps<Of<'slide'>>) {
  const n = def.size
  const size = 1.1
  const map = useMemo(() => paintMural(), [])
  const blank = n * n - 1
  return (
    <group>
      <Plinth w={n * size + 0.3} d={n * size + 0.3} />
      {Array.from({ length: n * n }, (_, piece) => {
        // the last piece is the gap; it only appears once the picture is whole
        if (piece === blank && !solved) return null
        const i = state.indexOf(piece)
        const [x, z] = cell(n, size, Math.floor(i / n), i % n)
        return (
          <group key={piece} position={[0, 0.98, 0]}>
            <MuralTile piece={piece} n={n} size={size} map={map} x={x} z={z} live={live} solved={solved} canMove={!solved && !!slideAt(n, state, i)} onTap={() => onTap(i)} />
          </group>
        )
      })}
    </group>
  )
}
