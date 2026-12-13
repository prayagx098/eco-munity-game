/**
 * The Chemistry Research Centre and the Physics Lab. From the street each is a closed building with sliding doors;
 * step inside and the roof and front wall lift away, the town is left behind and the camera looks round the room.
 */
import { memo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useGame } from '../../state/gameStore'
import { player, remotePlayers } from '../../state/sceneRegistry'
import { useView } from '../../state/viewMode'
import { DOOR_HALF, HALLS, PARTS_COUNTER, PARTS_STAND, PROFESSOR, TABLE, TEACHER, WALL_T, hallAt, middle, tables, type Hall, type Table } from '../../state/halls'
import { Block, Label, Marker, Near, Sign3D, sharedMaterials } from './primitives'
import { Minifig, SpeechBubble, type MinifigAnim } from './NPCs'
import { Counter } from './Store'

const H = 7
const LOOK = {
  chem: { wall: '#eef6fb', inner: '#dcecf5', trim: '#0e7490', floor: '#d7e3ee', top: '#1e293b', sign: 'CHEMISTRY RESEARCH CENTRE', emoji: '🧪', edge: '#a5f3fc' },
  physics: { wall: '#fff1df', inner: '#f6e4cc', trim: '#c2410c', floor: '#d9b98f', top: '#b45309', sign: 'PHYSICS LAB', emoji: '⚡', edge: '#fed7aa' },
}

type P = [number, number, number]
const Cyl = ({ p, r, h, c, glow, clear, r2 }: { p: P; r: number; h: number; c: string; glow?: number; clear?: number; r2?: number }) => (
  <mesh position={p}>
    <cylinderGeometry args={[r, r2 ?? r, h, 12]} />
    <meshStandardMaterial color={c} emissive={c} emissiveIntensity={glow ?? 0} transparent={clear !== undefined} opacity={clear ?? 1} roughness={0.2} />
  </mesh>
)

/* ------------------------------------------------------------ the tables */

/** what is laid out on a chemistry table: burner, beaker, flask, test tubes and a little sink */
function Glassware({ n }: { n: number }) {
  const tint = ['#a855f7', '#22c55e', '#f59e0b', '#38bdf8', '#f43f5e', '#14b8a6'][n % 6]
  return (
    <group position={[0, 1.02, 0]}>
      <Cyl p={[-1.05, 0.05, 0]} r={0.14} h={0.1} c="#334155" />
      <Cyl p={[-1.05, 0.18, 0]} r={0.04} h={0.18} c="#94a3b8" />
      <mesh position={[-1.05, 0.34, 0]}>
        <coneGeometry args={[0.06, 0.18, 10]} />
        <meshStandardMaterial color="#60a5fa" emissive="#60a5fa" emissiveIntensity={1.4} transparent opacity={0.8} />
      </mesh>
      <Cyl p={[-0.35, 0.1, 0.1]} r={0.15} h={0.2} c={tint} glow={0.25} />
      <Cyl p={[-0.35, 0.18, 0.1]} r={0.17} h={0.36} c="#e0f2fe" clear={0.35} />
      <mesh position={[0.2, 0.16, -0.1]}>
        <coneGeometry args={[0.18, 0.32, 14]} />
        <meshStandardMaterial color={tint} emissive={tint} emissiveIntensity={0.3} roughness={0.15} />
      </mesh>
      <Cyl p={[0.2, 0.38, -0.1]} r={0.05} h={0.18} c="#e0f2fe" clear={0.6} />
      <Block position={[0.82, 0.06, 0]} size={[0.62, 0.06, 0.22]} color="#b45309" cast={false} />
      {['#ef4444', '#facc15', '#3b82f6'].map((c, i) => (
        <Cyl key={c} p={[0.62 + i * 0.2, 0.25, 0]} r={0.045} h={0.36} c={c} glow={0.3} />
      ))}
      <Block position={[1.38, 0.02, 0]} size={[0.34, 0.03, 0.6]} color="#94a3b8" cast={false} />
      <Cyl p={[1.38, 0.2, -0.3]} r={0.03} h={0.36} c="#cbd5e1" />
    </group>
  )
}

/** what is laid out on a physics table: a circuit board, battery, lamp, leads and a meter */
function Circuits({ n }: { n: number }) {
  return (
    <group position={[0, 1.02, 0]}>
      <Block position={[0, 0.03, 0]} size={[1.3, 0.05, 0.8]} color="#0f766e" cast={false} />
      <Block position={[-1.15, 0.17, 0]} size={[0.34, 0.34, 0.26]} color="#1f2937" />
      <Block position={[-1.15, 0.31, 0]} size={[0.35, 0.09, 0.27]} color="#f59e0b" cast={false} />
      <Cyl p={[0.2, 0.12, 0]} r={0.07} h={0.14} c="#9ca3af" />
      <mesh position={[0.2, 0.28, 0]}>
        <sphereGeometry args={[0.11, 12, 10]} />
        <meshStandardMaterial color="#fde047" emissive="#fde047" emissiveIntensity={n % 3 ? 0.2 : 1.6} />
      </mesh>
      <Block position={[-0.55, 0.07, 0.3]} size={[1.1, 0.03, 0.03]} color="#ef4444" cast={false} />
      <Block position={[-0.55, 0.07, -0.3]} size={[1.1, 0.03, 0.03]} color="#2563eb" cast={false} />
      <Block position={[1.05, 0.09, 0]} size={[0.42, 0.16, 0.34]} color="#facc15" />
      <Block position={[1.05, 0.18, -0.03]} size={[0.3, 0.01, 0.16]} color="#14532d" cast={false} />
    </group>
  )
}

/** "In use" over a table while another player is working at it */
function InUse({ table }: { table: Table }) {
  const tag = useRef<THREE.Group>(null)
  useFrame(() => {
    if (tag.current) tag.current.visible = [...remotePlayers.values()].some((r) => Math.hypot(r.x - table.stand[0], r.z - table.stand[1]) < 1.2)
  })
  return (
    <group ref={tag} visible={false}>
      <Block position={[table.x, 1.9, table.z]} size={[0.9, 0.3, 0.06]} color="#f43f5e" cast={false} />
    </group>
  )
}

function TrialTable({ hall, table }: { hall: Hall; table: Table }) {
  const look = LOOK[hall.id]
  return (
    <>
      <group position={[table.x, 0, table.z]}>
        <Block position={[0, 0.46, 0]} size={[TABLE.w - 0.3, 0.86, TABLE.d - 0.25]} color="#f8fafc" />
        <Block position={[0, 0.96, 0]} size={[TABLE.w, 0.12, TABLE.d]} color={look.top} />
        {[-0.95, 0, 0.95].map((x) => (
          <Block key={x} position={[x, 0.55, TABLE.d / 2 - 0.11]} size={[0.3, 0.06, 0.03]} color={look.trim} cast={false} />
        ))}
        {hall.id === 'chem' ? <Glassware n={table.n} /> : <Circuits n={table.n} />}
        {/* the stool to sit on and the table's number */}
        <Cyl p={[1.15, 0.3, 1.1]} r={0.05} h={0.6} c="#64748b" />
        <Cyl p={[1.15, 0.62, 1.1]} r={0.3} h={0.09} c={look.trim} />
        <Sign3D text={`${table.n}`} position={[-TABLE.w / 2 + 0.32, 0.55, TABLE.d / 2 - 0.1]} width={0.46} height={0.42} bg={look.trim} border="#ffffff" />
      </group>
      {/* where to stand */}
      <mesh position={[table.stand[0], 0.1, table.stand[1]]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.36, 0.48, 24]} />
        <meshBasicMaterial color={look.trim} transparent opacity={0.45} />
      </mesh>
      <InUse table={table} />
    </>
  )
}

/* ------------------------------------------------------------ the people */

/** turns to watch whoever comes up to the front of the room */
function Person({ x, z, sit, coat, hair, name, id, tips, quiet }: { x: number; z: number; sit?: boolean; coat: string; hair: string; name: string; id: string; tips: string[]; quiet?: boolean }) {
  const g = useRef<THREE.Group>(null)
  const anim = useRef<MinifigAnim>({ speed: 0, ride: sit, rideKind: sit ? 'bike' : undefined })
  const near = useRef(false)
  const said = useRef(0)
  useFrame((_, dt) => {
    if (!g.current || quiet) return
    const dx = player.x - x
    const dz = player.z - z
    const close = Math.hypot(dx, dz) < 7
    const turn = close ? THREE.MathUtils.clamp(Math.atan2(dx, dz), -0.9, 0.9) : 0
    g.current.rotation.y += (turn - g.current.rotation.y) * Math.min(1, dt * 4)
    const s = useGame.getState()
    anim.current.talk = !!s.bubbles[id]
    // a word of advice each time you walk up
    if (close && !near.current && tips.length) s.say(id, tips[said.current++ % tips.length], false)
    near.current = close
  })
  return (
    <group ref={g} position={[x, sit ? 0.28 : 0.06, z]} scale={1.15}>
      <Minifig shirt={coat} pants="#334155" hair={hair} anim={anim} />
      {!quiet && (
        <>
          <SpeechBubble id={id} y={2.5} />
          <Label position={[0, 1.95, 0]}>
            <div className="rounded-full bg-amber-100 px-2 text-[11px] font-bold whitespace-nowrap text-amber-900 shadow ring-2 ring-white">{name}</div>
          </Label>
        </>
      )}
    </group>
  )
}

/* ------------------------------------------------------------ the rooms */

/** a shelf along a side wall: bottles of chemicals, or boxes of parts */
function WallShelf({ hall, x, z }: { hall: Hall; x: number; z: number }) {
  const colours = ['#f43f5e', '#06b6d4', '#84cc16', '#eab308', '#a855f7']
  return (
    <group position={[x, 0, z]}>
      {[0.6, 1.5, 2.4].map((y, row) => (
        <group key={y} position={[0, y, 0]}>
          <Block position={[0, 0, 0]} size={[0.7, 0.1, 4]} color="#94a3b8" cast={false} />
          {[-1.4, -0.45, 0.5, 1.45].map((dz, i) =>
            hall.id === 'chem' ? (
              <Cyl key={dz} p={[0, 0.3, dz]} r={0.2} h={0.5} c={colours[(row + i) % 5]} clear={0.85} />
            ) : (
              <Block key={dz} position={[0, 0.28, dz]} size={[0.55, 0.45, 0.7]} color={colours[(row + i) % 5]} cast={false} />
            ),
          )}
        </group>
      ))}
      {[-2, 2].map((dz) => (
        <Block key={dz} position={[0, 1.35, dz]} size={[0.7, 2.7, 0.14]} color="#475569" />
      ))}
    </group>
  )
}

const TEACHER_TIPS = ['Welcome! Pick any free table and press E to start your trial.', 'Goggles on first. Then read the research question before you mix.', 'Predict what will happen, then test it. Were you right?', 'Sodium and potassium are only ever handled behind the safety screen.']
const PROF_TIPS = ['Welcome to the Physics Lab! Buy your parts here, then take any free table.', 'Two bulbs in a row share the push. Side by side, each gets all of it.', 'An LED always wants a resistor in its loop.', 'Stuck? Clip the meter on and see where the voltage goes.']

/** furniture and decoration that only needs drawing while you are in the room */
export const Inside = memo(function Inside({ hall, skip, quiet }: { hall: Hall; /** a table left out: you are looking from it */ skip?: number; quiet?: boolean }) {
  const look = LOOK[hall.id]
  const cx = middle(hall)
  const back = hall.z0 + WALL_T + 0.05
  return (
    <group>
      {tables(hall)
        .filter((t) => t.n !== skip)
        .map((t) => (
          <TrialTable key={t.n} hall={hall} table={t} />
        ))}
      {/* the aisle down the middle */}
      <Block position={[cx, 0.085, (hall.z0 + hall.z1) / 2 + 2]} size={[3.6, 0.01, hall.z1 - hall.z0 - 5]} color={hall.id === 'chem' ? '#a5d8e6' : '#e9a86a'} cast={false} />
      {[-67.5, -79].map((z) => (
        <group key={z}>
          <WallShelf hall={hall} x={hall.x0 + WALL_T + 0.4} z={z} />
          <WallShelf hall={hall} x={hall.x1 - WALL_T - 0.4} z={z} />
        </group>
      ))}
      {hall.id === 'chem' ? (
        <>
          {/* the chart of the elements behind the teacher */}
          <group position={[cx, 3.5, back]}>
            <Block position={[0, 0, 0]} size={[9, 3.4, 0.08]} color="#f8fafc" cast={false} />
            {Array.from({ length: 72 }, (_, i) => (
              <Block key={i} position={[-4.05 + (i % 18) * 0.476, 0.95 - Math.floor(i / 18) * 0.6, 0.06]} size={[0.4, 0.48, 0.03]} color={['#fca5a5', '#fcd34d', '#86efac', '#93c5fd', '#c4b5fd', '#f9a8d4'][Math.floor((i % 18) / 3)]} cast={false} />
            ))}
          </group>
          {/* the teacher's desk, books, flask and chair */}
          <group position={[TEACHER.x, 0, TEACHER.deskZ]}>
            <Block position={[0, 0.55, 0]} size={[3.6, 1.05, 1.1]} color="#8b5a2b" />
            <Block position={[0, 1.12, 0]} size={[3.8, 0.1, 1.3]} color="#b9773e" />
            {['#dc2626', '#2563eb', '#16a34a'].map((c, i) => (
              <Block key={c} position={[-1.2, 1.22 + i * 0.1, 0]} size={[0.6, 0.09, 0.45]} color={c} cast={false} />
            ))}
            <Cyl p={[1.2, 1.37, 0]} r={0.05} r2={0.22} h={0.4} c="#22c55e" glow={0.4} />
          </group>
          <Block position={[TEACHER.x, 0.45, TEACHER.z - 0.15]} size={[0.9, 0.12, 0.8]} color="#1f2937" />
          <Block position={[TEACHER.x, 1.1, TEACHER.z - 0.55]} size={[0.9, 1.3, 0.14]} color="#1f2937" />
          <Person x={TEACHER.x} z={TEACHER.z} sit id={TEACHER.id} name={TEACHER.name} coat="#f8fafc" hair="#3b2314" tips={TEACHER_TIPS} quiet={quiet} />
          {/* first aid and the fire extinguisher by the door */}
          <Block position={[hall.x0 + WALL_T + 0.06, 2.2, -61]} size={[0.08, 1.3, 1.3]} color="#16a34a" cast={false} />
          <Block position={[hall.x0 + WALL_T + 0.12, 2.2, -61]} size={[0.04, 0.85, 0.26]} color="#f8fafc" cast={false} />
          <Block position={[hall.x0 + WALL_T + 0.12, 2.2, -61]} size={[0.04, 0.26, 0.85]} color="#f8fafc" cast={false} />
          <Block position={[hall.x0 + WALL_T + 0.3, 0.65, -59.6]} size={[0.34, 1.1, 0.34]} color="#dc2626" />
        </>
      ) : (
        <>
          {/* the parts wall behind the counter */}
          <group position={[cx, 2.6, back]}>
            <Block position={[0, 0, 0]} size={[9, 3.8, 0.08]} color="#fbbf24" cast={false} />
            {Array.from({ length: 32 }, (_, i) => (
              <Block key={i} position={[-3.85 + (i % 8) * 1.1, 1.3 - Math.floor(i / 8) * 0.75, 0.24]} size={[0.85, 0.55, 0.45]} color={['#0ea5e9', '#f43f5e', '#84cc16', '#a855f7'][(i + Math.floor(i / 8)) % 4]} cast={false} />
            ))}
          </group>
          <Counter c={PARTS_COUNTER} z={PARTS_COUNTER.z} standZ={PARTS_COUNTER.standZ} />
          <Sign3D text="🔌 2 · Electronics & Parts" position={[cx, 5.2, back + 0.1]} width={5} height={0.8} bg={PARTS_COUNTER.color} border="#ffffff" />
          <Person x={PROFESSOR.x} z={PROFESSOR.z} id={PROFESSOR.id} name={PROFESSOR.name} coat="#4c1d95" hair="#cbd5e1" tips={PROF_TIPS} quiet={quiet} />
          <Sign3D text="V = I × R" position={[cx - 8.6, 3.6, back]} width={4} height={1.3} bg="#14532d" border="#a16207" />
          <Sign3D text="Series shares · Parallel gives all" position={[cx + 8.6, 3.6, back]} width={6.4} height={0.9} bg="#14532d" border="#a16207" />
        </>
      )}
      <Sign3D text={look.sign} position={[cx, 6.15, back + 0.05]} width={11} height={0.9} bg={look.trim} border={look.edge} />
    </group>
  )
})

/** the front wall as seen from in the room: windows, a clock and the way out */
export function FrontWall({ hall }: { hall: Hall }) {
  const look = LOOK[hall.id]
  const cx = middle(hall)
  const side = (hall.x1 - hall.x0) / 2 - DOOR_HALF
  const z = hall.z1 - WALL_T / 2
  const face = hall.z1 - WALL_T - 0.03
  return (
    <group>
      {[-1, 1].map((s) => (
        <group key={s}>
          <Block position={[cx + s * (DOOR_HALF + side / 2), H / 2, z]} size={[side, H, WALL_T]} color={look.inner} />
          {[2.4, 7].map((dx) => (
            <group key={dx} position={[cx + s * (DOOR_HALF + dx), 3, face]}>
              <Block position={[0, 0, 0]} size={[3.3, 2.5, 0.06]} color={look.trim} cast={false} />
              <Block position={[0, 0, -0.04]} size={[3, 2.2, 0.02]} color="#bae6fd" cast={false} />
              <Block position={[0, -0.7, -0.06]} size={[3, 0.8, 0.02]} color="#86efac" cast={false} />
              <Block position={[0, 0, -0.07]} size={[0.1, 2.2, 0.02]} color="#f8fafc" cast={false} />
            </group>
          ))}
        </group>
      ))}
      <Block position={[cx, (H + 3.5) / 2, z]} size={[DOOR_HALF * 2, H - 3.5, WALL_T]} color={look.inner} />
      {/* glass doors to the street */}
      {[-1, 1].map((s) => (
        <group key={s} position={[cx + (s * DOOR_HALF) / 2, 0, face]}>
          <Block position={[0, 1.75, 0]} size={[DOOR_HALF - 0.08, 3.5, 0.06]} color={look.trim} cast={false} />
          <Block position={[0, 1.9, -0.05]} size={[DOOR_HALF - 0.6, 2.6, 0.02]} color="#e0f2fe" cast={false} />
          <Block position={[-s * (DOOR_HALF / 2 - 0.35), 1.6, -0.1]} size={[0.1, 0.7, 0.06]} color="#f8fafc" cast={false} />
        </group>
      ))}
      <Sign3D text="EXIT ➜" position={[cx, 4.15, face - 0.05]} rotation={[0, Math.PI, 0]} width={2.4} height={0.7} bg="#15803d" border="#bbf7d0" />
      {/* the clock */}
      <group position={[cx, 5.5, face - 0.04]} rotation={[Math.PI / 2, 0, 0]}>
        <Cyl p={[0, 0, 0]} r={0.75} h={0.08} c="#f8fafc" />
        <Block position={[0, -0.06, 0.18]} size={[0.07, 0.03, 0.45]} color="#111827" cast={false} />
        <Block position={[0.22, -0.06, 0]} size={[0.5, 0.03, 0.07]} color="#111827" cast={false} />
      </group>
    </group>
  )
}

/** ceiling with its lamps */
export function Ceiling({ hall }: { hall: Hall }) {
  const cx = middle(hall)
  return (
    <group>
      <mesh position={[cx, H, (hall.z0 + hall.z1) / 2]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[hall.x1 - hall.x0, hall.z1 - hall.z0]} />
        <meshStandardMaterial color="#f8fafc" emissive="#94a3b8" emissiveIntensity={0.45} />
      </mesh>
      {[-7, 0, 7].flatMap((dx) => [-63, -73, -83].map((z) => <Block key={`${dx}${z}`} position={[cx + dx, H - 0.06, z]} size={[2.6, 0.08, 1]} material={sharedMaterials.lampGlow} color="" cast={false} />))}
    </group>
  )
}

/** the front wall and ceiling are there whenever the camera is in the room, and step aside when it looks in from outside */
function Enclosure({ hall }: { hall: Hall }) {
  const wall = useRef<THREE.Group>(null)
  const stubs = useRef<THREE.Group>(null)
  const roof = useRef<THREE.Group>(null)
  const look = LOOK[hall.id]
  const cx = middle(hall)
  const side = (hall.x1 - hall.x0) / 2 - DOOR_HALF
  useFrame(({ camera }) => {
    const within = camera.position.z < hall.z1 - 0.2 && camera.position.y < H
    if (wall.current) wall.current.visible = within
    if (roof.current) roof.current.visible = within
    if (stubs.current) stubs.current.visible = !within
  })
  return (
    <>
      <group ref={wall}>
        <FrontWall hall={hall} />
      </group>
      <group ref={roof}>
        <Ceiling hall={hall} />
      </group>
      {/* seen from above and behind, the front wall is cut down low, with the yard and street beyond */}
      <group ref={stubs}>
        {[-1, 1].map((s) => (
          <Block key={s} position={[cx + s * (DOOR_HALF + side / 2), 0.3, hall.z1 - WALL_T / 2]} size={[side, 0.6, WALL_T]} color={look.trim} />
        ))}
      </group>
      <Block position={[cx, -0.05, hall.z1 + 9]} size={[80, 0.06, 18]} color="#b7c3b0" tex="paving" texScale={2} cast={false} />
      <Block position={[cx, -0.01, hall.z1 + 9]} size={[80, 0.02, 7]} color="#64748b" cast={false} />
    </>
  )
}

/** two panels that slide apart as you walk up */
function Doors({ hall }: { hall: Hall }) {
  const left = useRef<THREE.Group>(null)
  const right = useRef<THREE.Group>(null)
  const open = useRef(0)
  const cx = middle(hall)
  useFrame((_, dt) => {
    const want = Math.hypot(player.x - cx, player.z - hall.z1) < 5.5 ? 1 : 0
    open.current += (want - open.current) * Math.min(1, dt * 5)
    const shift = DOOR_HALF / 2 + open.current * (DOOR_HALF - 0.15)
    if (left.current) left.current.position.x = cx - shift
    if (right.current) right.current.position.x = cx + shift
  })
  return (
    <>
      {[left, right].map((ref, i) => (
        <group key={i} ref={ref} position={[cx + (i ? 1 : -1) * (DOOR_HALF / 2), 0, hall.z1 - 0.12]}>
          <Block position={[0, 1.75, 0]} size={[DOOR_HALF, 3.5, 0.14]} color={LOOK[hall.id].trim} />
          <Block position={[0, 1.95, 0.08]} size={[DOOR_HALF - 0.6, 2.4, 0.04]} color="#bae6fd" cast={false} />
          <Block position={[(i ? -1 : 1) * (DOOR_HALF / 2 - 0.3), 1.6, 0.14]} size={[0.1, 0.7, 0.08]} color="#f8fafc" cast={false} />
        </group>
      ))}
    </>
  )
}

/** the floor and the back and side walls, which are always standing */
export function Shell({ hall, lit = true }: { hall: Hall; lit?: boolean }) {
  const look = LOOK[hall.id]
  const cx = middle(hall)
  const cz = (hall.z0 + hall.z1) / 2
  const w = hall.x1 - hall.x0
  const d = hall.z1 - hall.z0
  return (
    <group>
      <Block position={[cx, 0.04, cz]} size={[w, 0.08, d]} color={look.floor} tex={hall.id === 'chem' ? 'paving' : 'brick'} texScale={2.5} cast={false} />
      <Block position={[cx, H / 2, hall.z0 + WALL_T / 2]} size={[w, H, WALL_T]} color={lit ? look.inner : look.wall} />
      {[hall.x0 + WALL_T / 2, hall.x1 - WALL_T / 2].map((x) => (
        <group key={x}>
          <Block position={[x, H / 2, cz]} size={[WALL_T, H, d]} color={lit ? look.inner : look.wall} />
          {[-9, -3, 3, 9].map((dz) => (
            <Block key={dz} position={[x, 4.6, cz + dz]} size={[WALL_T + 0.08, 1.6, 2.6]} material={sharedMaterials.windowGlow} color="" cast={false} />
          ))}
          <Block position={[x, H + 0.1, cz]} size={[WALL_T + 0.2, 0.3, d]} color={look.trim} cast={false} />
        </group>
      ))}
      <Block position={[cx, H + 0.1, hall.z0 + WALL_T / 2]} size={[w, 0.3, WALL_T + 0.2]} color={look.trim} cast={false} />
    </group>
  )
}

function Building({ hall }: { hall: Hall }) {
  const inside = useView((s) => s.inside === hall.id)
  const look = LOOK[hall.id]
  const cx = middle(hall)
  const cz = (hall.z0 + hall.z1) / 2
  const w = hall.x1 - hall.x0
  const d = hall.z1 - hall.z0
  const side = w / 2 - DOOR_HALF
  return (
    <group>
      <Shell hall={hall} lit={inside} />

      {inside ? (
        <>
          <Inside hall={hall} />
          <Enclosure hall={hall} />
        </>
      ) : (
        <>
          {[-1, 1].map((s) => (
            <group key={s}>
              <Block position={[cx + s * (DOOR_HALF + side / 2), H / 2, hall.z1 - WALL_T / 2]} size={[side, H, WALL_T]} color={look.wall} tex="brick" texScale={2} />
              {[2.4, 7].map((dx) => (
                <group key={dx}>
                  <Block position={[cx + s * (DOOR_HALF + dx), 2.4, hall.z1 + 0.02]} size={[3, 2.2, 0.1]} material={sharedMaterials.windowGlow} color="" cast={false} />
                  <Block position={[cx + s * (DOOR_HALF + dx), 3.6, hall.z1 + 0.2]} size={[3.3, 0.16, 0.5]} color={look.trim} cast={false} />
                </group>
              ))}
            </group>
          ))}
          <Block position={[cx, (H + 3.5) / 2, hall.z1 - WALL_T / 2]} size={[DOOR_HALF * 2, H - 3.5, WALL_T]} color={look.wall} />
          <Doors hall={hall} />
          <Block position={[cx, H + 0.25, cz]} size={[w + 0.8, 0.4, d + 0.8]} color={look.trim} tex="roof" texScale={3} />
          <Block position={[cx, H + 0.7, cz]} size={[w - 4, 0.5, d - 4]} color={look.trim} tex="roof" texScale={3} />
          <Sign3D text={`${look.emoji} ${look.sign}`} position={[cx, 5, hall.z1 + 0.06]} width={14} height={1.3} bg={look.trim} border={look.edge} />
          <Near x={cx} z={hall.z1 + 1} r={30}>
            <Label position={[cx, 4, hall.z1 + 0.6]}>
              <Marker emoji={look.emoji} text="Come in" color={hall.id === 'chem' ? 'bg-cyan-200' : 'bg-orange-200'} />
            </Label>
          </Near>
        </>
      )}
      {/* the path out to the road */}
      <Block position={[cx, 0.03, (hall.z1 - 53) / 2]} size={[DOOR_HALF * 2, 0.06, -53 - hall.z1 + 0.4]} color="#cbd5e1" tex="paving" texScale={1} cast={false} />
    </group>
  )
}

/** notices you walking in and out, and opens the parts counter when you stand at it */
function Watch() {
  const armed = useRef(true)
  useFrame(() => {
    const id = hallAt(player.x, player.z)?.id ?? null
    if (useView.getState().inside !== id) useView.setState({ inside: id })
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

export function Halls() {
  return (
    <group>
      <Watch />
      {HALLS.map((h) => (
        <Building key={h.id} hall={h} />
      ))}
    </group>
  )
}

