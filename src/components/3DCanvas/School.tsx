import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { Group } from 'three'
import { useGame } from '../../state/gameStore'
import { ball, ballNet, emitBurst, player, remotePlayers } from '../../state/sceneRegistry'
import { bridge } from '../../state/netBridge'
import { FOOTBALL_SPOT, GOALS, SCHOOL_BUILDING, SCHOOL_E, SCHOOL_FIELD, SCHOOL_GATE, SCHOOL_INNER, SCHOOL_S, SCHOOL_W, SCHOOL_WALLS, collides, surfaceY, type Rect } from '../../state/world'
import { Block, Label, Near, Sign3D, sharedMaterials } from './primitives'
import { Many, type Instance } from './ruinKit'
import { ballTextures, netTexture } from './footballTextures'

const BRICK = '#f3d9a4'
const ROOF = '#2563eb'

const mid = (r: Rect): [number, number, number, number] => [(r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2, r.x1 - r.x0, r.z1 - r.z0]

function Pitch() {
  const f = SCHOOL_FIELD
  const [cx, cz, w, d] = mid(f)
  const stripes = 6
  const white = '#f8fafc'
  const line = (x: number, z: number, lw: number, ld: number, key: string) => <Block key={key} position={[x, 0.075, z]} size={[lw, 0.02, ld]} color={white} cast={false} receive={false} />
  const ins = 0.55
  return (
    <group>
      <Block position={[cx, 0.03, cz]} size={[w, 0.06, d]} color="#3fa83a" cast={false} tex="grass" texScale={3} />
      {Array.from({ length: stripes }, (_, i) =>
        i % 2 ? null : <Block key={i} position={[cx, 0.062, f.z0 + ((i + 0.5) * d) / stripes]} size={[w, 0.02, d / stripes]} color="#58c14a" cast={false} receive={false} tex="grass" texScale={3} />,
      )}
      {/* touch lines, goal lines, halfway line */}
      {line(cx, f.z0 + ins, w - 2 * ins, 0.1, 'n')}
      {line(cx, f.z1 - ins, w - 2 * ins, 0.1, 's')}
      {line(f.x0 + ins, cz, 0.1, d - 2 * ins, 'w')}
      {line(f.x1 - ins, cz, 0.1, d - 2 * ins, 'e')}
      {line(cx, FOOTBALL_SPOT[1], w - 2 * ins, 0.1, 'mid')}
      <mesh position={[cx, 0.08, FOOTBALL_SPOT[1]]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.5, 1.6, 40]} />
        <meshBasicMaterial color={white} />
      </mesh>
      {/* penalty boxes */}
      {[f.z0 + ins, f.z1 - ins].map((gz, i) => {
        const dir = i === 0 ? 1 : -1
        const bz = gz + dir * 2.4
        return (
          <group key={i}>
            {line(cx, bz, 5.2, 0.1, `b${i}`)}
            {line(cx - 2.6, (gz + bz) / 2, 0.1, 2.4, `l${i}`)}
            {line(cx + 2.6, (gz + bz) / 2, 0.1, 2.4, `r${i}`)}
          </group>
        )
      })}
    </group>
  )
}

const BALL_R = 0.26
const GOAL_H = 1.6
const POST_R = 0.07
/** how far the goal frames stand from the ends of the pitch */
const GOAL_INSET = 0.6
const GOAL_POSTS = [SCHOOL_FIELD.z0 + GOAL_INSET, SCHOOL_FIELD.z1 - GOAL_INSET].flatMap((z) => [GOALS[0].x0, GOALS[0].x1].map((x) => ({ x, z })))

/** one round length of goal frame between two points */
function Bar({ from, to, r = POST_R }: { from: [number, number, number]; to: [number, number, number]; r?: number }) {
  const { mid, quat, len } = useMemo(() => {
    const a = new THREE.Vector3(...from)
    const b = new THREE.Vector3(...to)
    const along = b.clone().sub(a)
    return { mid: a.add(b).multiplyScalar(0.5), quat: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), along.clone().normalize()), len: along.length() }
  }, [from, to])
  return (
    <mesh position={mid} quaternion={quat} castShadow>
      <cylinderGeometry args={[r, r, len, 14]} />
      <meshStandardMaterial color="#f8fafc" roughness={0.35} metalness={0.15} />
    </mesh>
  )
}

/** a flat piece of netting through four corners, with squares of the same size on every piece */
function Netting({ corners, w, h }: { corners: [number, number, number][]; w: number; h: number }) {
  const geometry = useMemo(() => {
    const geo = new THREE.BufferGeometry()
    const [a, b, c, d] = corners
    geo.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3))
    geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2))
    geo.computeVertexNormals()
    return geo
  }, [corners])
  const map = useMemo(() => netTexture(w, h), [w, h])
  return (
    <mesh geometry={geometry}>
      <meshBasicMaterial map={map} transparent opacity={0.8} alphaTest={0.05} side={THREE.DoubleSide} depthWrite={false} />
    </mesh>
  )
}

/** a goal with round posts, a net that slopes down to the ground behind, and netted sides */
function Goal({ z, dir }: { z: number; dir: 1 | -1 }) {
  const g = GOALS[0]
  const half = (g.x1 - g.x0) / 2
  const cx = (g.x0 + g.x1) / 2
  const H = GOAL_H
  const top = dir * 0.4
  const foot = dir * 0.95
  return (
    <group position={[cx, 0.07, z]}>
      {[-half, half].map((x) => (
        <group key={x}>
          <Bar from={[x, 0, 0]} to={[x, H, 0]} />
          <Bar from={[x, H, 0]} to={[x, H, top]} r={0.035} />
          <Bar from={[x, H, top]} to={[x, 0.04, foot]} r={0.035} />
          <Bar from={[x, 0.04, 0]} to={[x, 0.04, foot]} r={0.035} />
          <mesh position={[x, H, 0]}>
            <sphereGeometry args={[POST_R, 14, 10]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.35} metalness={0.15} />
          </mesh>
          <Netting corners={[[x, 0.04, 0], [x, 0.04, foot], [x, H, top], [x, H, 0]]} w={0.9} h={H} />
        </group>
      ))}
      <Bar from={[-half, H, 0]} to={[half, H, 0]} />
      <Bar from={[-half, H, top]} to={[half, H, top]} r={0.035} />
      <Bar from={[-half, 0.04, foot]} to={[half, 0.04, foot]} r={0.035} />
      <Netting corners={[[-half, H, 0], [half, H, 0], [half, H, top], [-half, H, top]]} w={half * 2} h={0.4} />
      <Netting corners={[[-half, H, top], [half, H, top], [half, 0.04, foot], [-half, 0.04, foot]]} w={half * 2} h={1.7} />
    </group>
  )
}

const ROWS = 4
const ROW_RISE = 0.42
const BACK_T = 0.32
/** height of the floor of row i, counted from the pitch side */
const rowTop = (i: number) => 0.32 + i * ROW_RISE
const BACK_H = rowTop(ROWS - 1) + 0.95
const SEAT_COLORS = ['#ef4444', '#f8fafc', '#2563eb', '#facc15']

/** the side wall that closes each end of a stand: low beside the pitch, rising in one clean slope to the back wall */
function Cheek({ width, face, z }: { width: number; face: 1 | -1; z: number }) {
  const { geometry, slope, tilt } = useMemo(() => {
    const front = (face * width) / 2
    const back = -front
    const low = rowTop(0) + 0.55
    const shape = new THREE.Shape()
    shape.moveTo(front, 0)
    shape.lineTo(front, low)
    shape.lineTo(back, BACK_H)
    shape.lineTo(back, 0)
    shape.closePath()
    const geometry = new THREE.ExtrudeGeometry(shape, { depth: 0.3, bevelEnabled: false }).translate(0, 0, -0.15)
    return { geometry, slope: Math.hypot(width, BACK_H - low), tilt: Math.atan2((BACK_H - low) * -face, width) }
  }, [width, face])
  return (
    <group position={[0, 0, z]}>
      <mesh geometry={geometry} castShadow receiveShadow>
        <meshStandardMaterial color={BRICK} roughness={0.9} />
      </mesh>
      {/* a stone coping that follows the slope */}
      <mesh position={[0, (rowTop(0) + 0.55 + BACK_H) / 2 + 0.05, 0]} rotation={[0, 0, tilt]} castShadow>
        <boxGeometry args={[slope + 0.06, 0.12, 0.44]} />
        <meshStandardMaterial color="#e7e5e4" roughness={0.8} />
      </mesh>
    </group>
  )
}

/**
 * A spectator gallery: rows of seats with two aisles of steps, a back wall and sloping end walls.
 * `face` is the side the seats look towards (+1 = east): the lowest row is on that side.
 */
function Stand({ rect, face }: { rect: Rect; face: 1 | -1 }) {
  const [cx, cz, w, d] = mid(rect)
  const rowW = (w - BACK_T) / ROWS
  /** the middle of row i, across the stand */
  const rowX = (i: number) => face * (w / 2 - rowW * (i + 0.5))
  const length = d - 0.3
  const aisles = useMemo(() => [-d / 4, d / 4], [d])
  const parts = useMemo(() => {
    const seats: Instance[] = []
    const backs: Instance[] = []
    const steps: Instance[] = []
    const count = Math.floor((length - 0.5) / 0.62)
    const first = -((count - 1) * 0.62) / 2
    for (let i = 0; i < ROWS; i++) {
      const x = face * (w / 2 - rowW * (i + 0.5))
      for (let k = 0; k < count; k++) {
        const z = first + k * 0.62
        if (aisles.some((a) => Math.abs(z - a) < 0.72)) continue
        seats.push({ p: [x - face * 0.05, rowTop(i) + 0.17, z], s: [rowW * 0.55, 0.1, 0.48], c: SEAT_COLORS[i] })
        backs.push({ p: [x - face * rowW * 0.33, rowTop(i) + 0.38, z], s: [0.09, 0.4, 0.48], r: [0, 0, face * 0.14], c: SEAT_COLORS[i] })
      }
      // two small steps up each aisle for every row
      for (const a of aisles) {
        steps.push({ p: [x + face * rowW * 0.22, rowTop(i) - ROW_RISE / 4, a], s: [rowW * 0.5, ROW_RISE / 2 + 0.02, 1.05], c: '#f1f5f9' })
        steps.push({ p: [x + face * rowW * 0.45, rowTop(i) + 0.012, a], s: [0.07, 0.03, 1.05], c: '#f59e0b' })
      }
    }
    return { seats, backs, steps }
  }, [aisles, face, length, rowW, w])

  return (
    <group position={[cx, 0, cz]}>
      {Array.from({ length: ROWS }, (_, i) => (
        <group key={i}>
          <Block position={[rowX(i), rowTop(i) / 2, 0]} size={[rowW, rowTop(i), length]} color={i % 2 ? '#cbd5e1' : '#d6dde6'} />
          {/* the pale front edge of each row */}
          <Block position={[rowX(i) + face * (rowW / 2 - 0.03), rowTop(i) + 0.015, 0]} size={[0.08, 0.04, length]} color="#f8fafc" cast={false} />
        </group>
      ))}
      <Many items={parts.seats} cast>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial roughness={0.55} />
      </Many>
      <Many items={parts.backs} cast>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial roughness={0.55} />
      </Many>
      <Many items={parts.steps}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial roughness={0.85} />
      </Many>
      {/* back wall with a coping and evenly spaced piers */}
      <Block position={[-face * (w / 2 - BACK_T / 2), BACK_H / 2, 0]} size={[BACK_T, BACK_H, length]} color={BRICK} tex="brick" texScale={1.4} />
      <Block position={[-face * (w / 2 - BACK_T / 2), BACK_H + 0.06, 0]} size={[BACK_T + 0.14, 0.12, length]} color="#e7e5e4" />
      {Array.from({ length: 7 }, (_, i) => (
        <Block key={i} position={[-face * (w / 2 - 0.04), (BACK_H + 0.1) / 2, -length / 2 + 0.4 + (i * (length - 0.8)) / 6]} size={[0.14, BACK_H + 0.1, 0.4]} color="#e7e5e4" />
      ))}
      <Cheek width={w} face={face} z={-d / 2 + 0.15} />
      <Cheek width={w} face={face} z={d / 2 - 0.15} />
    </group>
  )
}

/** a square tower that turns the corner neatly where a gallery meets the clubhouse */
function CornerTower({ x, z, size }: { x: number; z: number; size: number }) {
  const h = BACK_H + 0.75
  return (
    <group position={[x, 0, z]}>
      <Block position={[0, h / 2, 0]} size={[size, h, size]} color={BRICK} tex="brick" texScale={1.4} />
      <Block position={[0, 0.16, 0]} size={[size + 0.12, 0.32, size + 0.12]} color="#a8a29e" />
      <Block position={[0, h + 0.1, 0]} size={[size + 0.24, 0.2, size + 0.24]} color="#e7e5e4" />
      <mesh position={[0, h + 0.78, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[(size + 0.2) / Math.SQRT2, 1.16, 4]} />
        <meshStandardMaterial color="#15803d" roughness={0.75} flatShading />
      </mesh>
      <mesh position={[0, h + 1.46, 0]}>
        <sphereGeometry args={[0.13, 12, 10]} />
        <meshStandardMaterial color="#f59e0b" metalness={0.8} roughness={0.25} />
      </mesh>
      {/* a window on each of the two faces you can see */}
      <Block position={[0, h * 0.62, size / 2 + 0.02]} size={[0.8, 0.9, 0.06]} material={sharedMaterials.windowGlow} color="" />
      <Block position={[size / 2 + 0.02, h * 0.62, 0]} size={[0.06, 0.9, 0.8]} material={sharedMaterials.windowGlow} color="" />
    </group>
  )
}

function Clubhouse({ rect }: { rect: Rect }) {
  const [cx, cz, w, d] = mid(rect)
  return (
    <group position={[cx, 0, cz]}>
      <Block position={[0, 1.3, 0]} size={[w, 2.6, d]} color={BRICK} tex="brick" texScale={1.6} />
      <Block position={[0, 2.75, 0]} size={[w, 0.3, d + 0.4]} color="#15803d" tex="roof" texScale={2} />
      {[-5, -1.5, 1.5, 5].map((x) => (
        <Block key={x} position={[x, 1.5, -d / 2 - 0.02]} size={[1.5, 0.9, 0.08]} material={sharedMaterials.windowGlow} color="" />
      ))}
    </group>
  )
}

function FootballScoreboard() {
  const match = useGame((s) => s.footballMatch)
  const red = match?.red ?? 0
  const blue = match?.blue ?? 0
  const timeLeft = Math.max(0, Math.floor(match?.timeLeft ?? 120))
  const minutes = Math.floor(timeLeft / 60)
  const seconds = timeLeft % 60
  const timeStr = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
  const celebration = match?.celebration

  useFrame((_, dt) => {
    useGame.getState().tickFootballTimer(dt)
  })

  const cx = -46.5
  const cz = 10.9
  return (
    <group position={[cx, 3.8, cz]} rotation={[0, Math.PI, 0]}>
      <Block position={[0, 0, 0]} size={[5.2, 1.8, 0.2]} color="#090d16" />
      <Block position={[0, 0, 0.1]} size={[4.9, 1.55, 0.04]} color="#030712" />
      <Block position={[0, 0.88, 0.05]} size={[5.2, 0.14, 0.22]} color="#eab308" />
      {/* the score is drawn only when someone is near the pitch */}
      <Near x={cx} z={cz} r={45}>
        <Label position={[0, 0, 0.16]}>
          <div className="flex min-w-[220px] flex-col items-center justify-center rounded-xl border-2 border-amber-400 bg-slate-950/95 px-4 py-2 shadow-[0_0_25px_rgba(245,158,11,0.6)]">
            <div className="flex w-full items-center justify-between gap-4 border-b border-white/10 pb-1 text-[11px] font-black tracking-widest text-amber-400">
              <span>⚽ DERBY</span>
              <span className="font-mono text-emerald-400 drop-shadow-[0_0_8px_rgba(52,211,153,0.8)]">⏱️ {timeStr}</span>
              <span>MATCH</span>
            </div>
            {celebration ? (
              <div className={`my-1 animate-bounce text-sm font-black tracking-wider ${celebration === 'red' ? 'text-red-500 drop-shadow-[0_0_12px_rgba(239,68,68,0.9)]' : 'text-blue-400 drop-shadow-[0_0_12px_rgba(59,130,246,0.9)]'}`}>
                🎉 GOAL FOR {celebration.toUpperCase()}! 🎉
              </div>
            ) : (
              <div className="flex items-center gap-4 pt-1 font-mono text-lg font-black">
                <span className="text-red-500 drop-shadow-[0_0_10px_rgba(239,68,68,0.9)]">RED {red}</span>
                <span className="text-slate-500">:</span>
                <span className="text-blue-400 drop-shadow-[0_0_10px_rgba(59,130,246,0.9)]">{blue} BLUE</span>
              </div>
            )}
          </div>
        </Label>
      </Near>
    </group>
  )
}

/** The old school lot is now a public sports ground: stands, a clubhouse, a walkway around the pitch and one gate */
export function SportsGround() {
  const G = SCHOOL_GATE
  const gx = G.x
  const I = SCHOOL_INNER
  return (
    <group>
      {/* spectator stands on the west and east sides, a clubhouse on the south side */}
      {/* each gallery ends where the clubhouse begins; a tower fills the corner */}
      {[SCHOOL_W, SCHOOL_E].map((side, i) => {
        const size = side.x1 - side.x0
        return (
          <group key={i}>
            <Stand rect={{ ...side, z1: SCHOOL_S.z0 }} face={i ? -1 : 1} />
            <CornerTower x={(side.x0 + side.x1) / 2} z={SCHOOL_S.z0 + (SCHOOL_S.z1 - SCHOOL_S.z0) / 2} size={size} />
          </group>
        )
      })}
      <Clubhouse rect={SCHOOL_S} />
      {/* north wall with the single gate */}
      {SCHOOL_WALLS.map(({ x0: a, x1: b }) => (
        <group key={a}>
          <Block position={[(a + b) / 2, 0.8, G.z]} size={[b - a, 1.6, 0.6]} color={BRICK} tex="brick" texScale={1.2} />
          <Block position={[(a + b) / 2, 1.7, G.z]} size={[b - a + 0.1, 0.2, 0.75]} color="#b45309" />
        </group>
      ))}
      {[gx - G.w / 2, gx + G.w / 2].map((x) => (
        <Block key={x} position={[x, 1.4, G.z]} size={[0.5, 2.8, 0.7]} color="#e7c98e" tex="brick" texScale={1} />
      ))}
      <Block position={[gx, 3.05, G.z]} size={[G.w + 0.9, 0.35, 0.8]} color="#1d4ed8" />
      <Block position={[gx, 3.75, G.z]} size={[G.w + 2.4, 1.0, 0.18]} color="#1e3a8a" />
      <Sign3D text="⚽ SPORTS GROUND" position={[gx, 3.75, G.z - 0.12]} rotation={[0, Math.PI, 0]} width={G.w + 2.2} height={0.85} bg="#1e3a8a" border="#fbbf24" />

      {/* benches and planters along the walkway */}
      {[-9, 2].map((z) => (
        <group key={z} position={[I.x0 + 0.6, 0, z]} rotation={[0, Math.PI / 2, 0]}>
          <Block position={[0, 0.35, 0]} size={[1.6, 0.1, 0.5]} color="#c0703a" tex="wood" texScale={1.2} />
          <Block position={[0, 0.65, -0.22]} size={[1.6, 0.4, 0.08]} color="#c0703a" tex="wood" texScale={1.2} />
          {[-0.65, 0.65].map((x) => (
            <Block key={x} position={[x, 0.17, 0]} size={[0.1, 0.34, 0.45]} color="#2a2e38" />
          ))}
        </group>
      ))}
      {[
        [I.x0 + 0.8, I.z0 + 0.8],
        [I.x1 - 0.8, I.z0 + 0.8],
        [I.x0 + 0.8, I.z1 - 0.8],
        [I.x1 - 0.8, I.z1 - 0.8],
      ].map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <Block position={[0, 0.25, 0]} size={[0.8, 0.5, 0.8]} color="#a4643a" tex="wood" texScale={1} />
          <Block position={[0, 0.8, 0]} size={[0.6, 0.6, 0.6]} color="#3fa63a" tex="grass" texScale={0.8} />
        </group>
      ))}

      <Pitch />
      <Goal z={SCHOOL_FIELD.z0 + 0.6} dir={-1} />
      <Goal z={SCHOOL_FIELD.z1 - 0.6} dir={1} />
      <FootballScoreboard />

      {/* referee whistle stand at sideline */}
      <group position={[-39.5, 0, -3.2]}>
        <Block position={[0, 0.45, 0]} size={[0.15, 0.9, 0.15]} color="#475569" />
        <Block position={[0, 0.95, 0]} size={[0.4, 0.2, 0.3]} color="#f59e0b" />
        <Sign3D text="📢 REFEREE DESK" position={[0, 1.3, 0]} rotation={[0, -Math.PI / 2, 0]} width={1.8} height={0.45} bg="#0f172a" border="#f59e0b" />
      </group>

      {/* flag pole */}
      <group position={[SCHOOL_FIELD.x1 - 0.6, 0, SCHOOL_FIELD.z0 + 1]}>
        <Block position={[0, 2.4, 0]} size={[0.08, 4.8, 0.08]} color="#e2e8f0" />
        <Block position={[0.45, 4.3, 0]} size={[0.9, 0.55, 0.03]} color="#22c55e" />
      </group>
      <Football />
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* The football                                                          */
/* ------------------------------------------------------------------ */

/** A ball you can dribble by walking into it, or kick hard with E. Score between the posts! */
export function Football() {
  const g = useRef<Group>(null)
  const spin = useRef<Group>(null)
  const shade = useRef<THREE.Mesh>(null)
  const tex = useMemo(ballTextures, [])
  const st = useRef({ resetAt: 0, outside: 0, sent: 0 })
  const axis = useMemo(() => new THREE.Vector3(), [])
  const R = BALL_R
  /** put the ball on top of whatever is under it, roll it the way it is travelling, and keep its shadow below */
  const draw = (dt: number) => {
    const b = ball
    const floor = surfaceY(b.x, b.z)
    g.current?.position.set(b.x, floor + b.y, b.z)
    const speed = Math.hypot(b.vx, b.vz)
    // it turns about the level line at right angles to its path: one full turn for each time round the ball
    if (spin.current && speed > 0.02) spin.current.rotateOnWorldAxis(axis.set(b.vz / speed, 0, -b.vx / speed), (speed * dt) / R)
    if (shade.current) {
      const lift = Math.max(0, b.y - R)
      shade.current.position.y = -b.y + 0.02
      shade.current.scale.setScalar(1 / (1 + lift * 0.7))
      ;(shade.current.material as THREE.MeshBasicMaterial).opacity = 0.32 / (1 + lift * 1.6)
    }
  }

  useFrame(({ clock }, rawDt) => {
    const dt = Math.min(rawDt, 0.05)
    const b = ball
    const now = clock.elapsedTime
    // Only the host plays the ball (so everybody sees the same ball and the same goals); the others glide towards it
    if (!bridge.isHost) {
      if (ballNet.at > 0) {
        const age = Math.min(0.3, (performance.now() - ballNet.at) / 1000)
        const k = Math.min(1, dt * 12)
        b.x += (ballNet.x + ballNet.vx * age - b.x) * k
        b.z += (ballNet.z + ballNet.vz * age - b.z) * k
        b.y += (ballNet.y - b.y) * k
        b.vx = ballNet.vx
        b.vz = ballNet.vz
      }
      draw(dt)
      return
    }
    if (st.current.resetAt && now > st.current.resetAt) {
      st.current.resetAt = 0
      b.x = FOOTBALL_SPOT[0]
      b.z = FOOTBALL_SPOT[1]
      b.vx = b.vz = b.vy = 0
      b.y = R
    }
    // dribbling: walk into the ball and it rolls ahead of you
    const dx = b.x - player.x
    const dz = b.z - player.z
    const d = Math.hypot(dx, dz) || 0.001
    if (!st.current.resetAt && d < 0.8 && player.moving && !player.vehicle) {
      const push = player.running ? 8 : 5.5
      b.vx = (dx / d) * push
      b.vz = (dz / d) * push
    } else if (d < 0.45) {
      b.x += (dx / d) * (0.45 - d)
      b.z += (dz / d) * (0.45 - d)
    }
    // other players can dribble it too
    if (!st.current.resetAt) {
      for (const r of remotePlayers.values()) {
        const rx = b.x - r.x
        const rz = b.z - r.z
        const rd = Math.hypot(rx, rz) || 0.001
        if (rd < 0.8 && r.moving && !r.vehicle) {
          const push = r.running ? 8 : 5.5
          b.vx = (rx / rd) * push
          b.vz = (rz / rd) * push
        }
      }
    }
    // physics
    const f = Math.exp(-1.5 * dt)
    b.vx *= f
    b.vz *= f
    const ox = b.x
    const oz = b.z
    b.x += b.vx * dt
    b.z += b.vz * dt
    b.vy -= 14 * dt
    b.y += b.vy * dt
    if (b.y < R) {
      b.y = R
      b.vy = Math.abs(b.vy) > 1 ? -b.vy * 0.5 : 0
    }
    const F = SCHOOL_FIELD
    const I = SCHOOL_INNER
    const G = SCHOOL_GATE
    const inside = (x: number, z: number) => x > I.x0 && x < I.x1 && z > I.z0 && z < I.z1
    const inGate = (x: number) => x > G.x - G.w / 2 + R && x < G.x + G.w / 2 - R
    if (inside(ox, oz)) {
      // inside the school: bounce off the buildings (the ball can roll out through the gate)
      if (b.x < I.x0 + R) (b.x = I.x0 + R), (b.vx = Math.abs(b.vx) * 0.7)
      if (b.x > I.x1 - R) (b.x = I.x1 - R), (b.vx = -Math.abs(b.vx) * 0.7)
      if (b.z > I.z1 - R) (b.z = I.z1 - R), (b.vz = -Math.abs(b.vz) * 0.7)
      if (b.z < I.z0 + R && !inGate(b.x)) (b.z = I.z0 + R), (b.vz = Math.abs(b.vz) * 0.7)
    }
    if (!inside(b.x, b.z)) {
      // outside the gate: ordinary world collisions
      if (collides(b.x, oz, R)) (b.x = ox), (b.vx *= -0.6)
      if (collides(b.x, b.z, R)) (b.z = oz), (b.vz *= -0.6)
      st.current.outside += dt
      if (st.current.outside > 14) st.current.resetAt = now
    } else st.current.outside = 0
    // the ball rebounds from the goal posts instead of passing through them
    for (const post of GOAL_POSTS) {
      const px = b.x - post.x
      const pz = b.z - post.z
      const pd = Math.hypot(px, pz)
      if (b.y > GOAL_H + R || pd >= R + POST_R || pd < 0.001) continue
      const nx = px / pd
      const nz = pz / pd
      const into = b.vx * nx + b.vz * nz
      b.x = post.x + nx * (R + POST_R)
      b.z = post.z + nz * (R + POST_R)
      if (into < 0) {
        b.vx -= 1.7 * into * nx
        b.vz -= 1.7 * into * nz
      }
    }
    // goals!
    const GL = GOALS[0]
    if (!st.current.resetAt && now - b.lastGoal > 2 && b.x > GL.x0 && b.x < GL.x1 && b.y < 1.7 && (b.z < F.z0 + 0.4 || b.z > F.z1 - 0.4) && inside(b.x, b.z)) {
      b.lastGoal = now
      st.current.resetAt = now + 1.8
      const isNorth = b.z < FOOTBALL_SPOT[1]
      const team = isNorth ? 'red' : 'blue'
      const gz = isNorth ? F.z0 + 0.6 : F.z1 - 0.6
      for (const c of ['#facc15', '#ef4444', '#3b82f6', '#22c55e', '#ffffff']) emitBurst({ x: b.x, z: gz, y: 1.2, color: c, n: 8, spread: 2.6, size: 0.08 })
      useGame.getState().dispatch({ kind: 'goal' })
      useGame.getState().scoreFootballGoal(team)
      b.vx = b.vz = 0
    }
    // tell the others where the ball is (often while it moves, now and then while it rests)
    const speed = Math.hypot(b.vx, b.vz) + Math.abs(b.vy)
    if (now - st.current.sent > (speed > 0.05 ? 0.1 : 1)) {
      st.current.sent = now
      bridge.send({ t: 'ball', x: Math.round(b.x * 100) / 100, z: Math.round(b.z * 100) / 100, y: Math.round(b.y * 100) / 100, vx: Math.round(b.vx * 100) / 100, vz: Math.round(b.vz * 100) / 100, vy: Math.round(b.vy * 100) / 100 })
    }
    draw(dt)
  })

  return (
    <group ref={g} position={[FOOTBALL_SPOT[0], R, FOOTBALL_SPOT[1]]}>
      <group ref={spin}>
        <mesh castShadow>
          <sphereGeometry args={[R, 48, 32]} />
          <meshStandardMaterial map={tex.map} bumpMap={tex.bump} bumpScale={1.6} roughness={0.38} metalness={0.02} />
        </mesh>
      </group>
      {/* a soft patch of shade that shows where the ball is, even in the air */}
      <mesh ref={shade} position={[0, -R + 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[R * 1.15, 28]} />
        <meshBasicMaterial color="#052e16" transparent opacity={0.32} depthWrite={false} />
      </mesh>
      <Near x={FOOTBALL_SPOT[0]} z={FOOTBALL_SPOT[1]} r={9}>
        <Label position={[0, 0.9, 0]}>
          <div className="whitespace-nowrap rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-semibold text-slate-700 shadow">⚽ walk into it or press E to kick</div>
        </Label>
      </Near>
    </group>
  )
}

/** The CYBERSQUARE school: one long building north of the plaza with a central entrance and a flag */
export function School() {
  const R = SCHOOL_BUILDING
  const [cx, cz, w, d] = mid(R)
  const front = d / 2 + 0.02
  const winX = [-7.2, -4.8, 4.8, 7.2]
  return (
    <group position={[cx, 0, cz]}>
      <Block position={[0, 0.12, 0]} size={[w + 0.4, 0.24, d + 0.4]} color="#b45309" tex="brick" texScale={1.2} />
      <Block position={[0, 2.2, 0]} size={[w, 4, d]} color={BRICK} tex="brick" texScale={1.6} />
      <Block position={[0, 4.35, 0]} size={[w + 0.6, 0.3, d + 0.6]} color={ROOF} tex="roof" texScale={2} />
      <Block position={[0, 4.7, 0]} size={[w - 0.6, 0.4, d - 0.6]} color="#1d4ed8" tex="roof" texScale={2} />
      {/* central entrance block */}
      <Block position={[0, 2.9, front + 0.5]} size={[5.2, 5.8, 1.0]} color="#e7c98e" tex="brick" texScale={1.2} />
      <Block position={[0, 5.9, front + 0.5]} size={[5.6, 0.35, 1.3]} color={ROOF} />
      <Block position={[0, 1.35, front + 1.02]} size={[2.4, 2.5, 0.1]} color="#7fc8f8" roughness={0.1} />
      <Block position={[0, 0.2, front + 1.6]} size={[3.4, 0.4, 1.2]} color="#cbd5e1" tex="brick" texScale={1} />
      <Sign3D text="🏫 CYBERSQUARE" position={[0, 4.45, front + 1.06]} width={4.8} height={0.85} bg="#1e3a8a" border="#fbbf24" />
      {/* windows on both long sides */}
      {[1.55, 3.0].flatMap((y) =>
        winX.flatMap((x) => [
          <Block key={`s${x}${y}`} position={[x, y, front]} size={[1.4, 0.9, 0.08]} material={sharedMaterials.windowGlow} color="" />,
          <Block key={`n${x}${y}`} position={[x, y, -front]} size={[1.4, 0.9, 0.08]} material={sharedMaterials.windowGlow} color="" />,
        ]),
      )}
      {/* flag pole */}
      <group position={[w / 2 + 0.8, 0, d / 2 + 0.8]}>
        <Block position={[0, 2.8, 0]} size={[0.08, 5.6, 0.08]} color="#e2e8f0" />
        <Block position={[0.5, 5.1, 0]} size={[1.0, 0.6, 0.03]} color="#22c55e" />
      </group>
      {/* planters either side of the steps */}
      {[-3.6, 3.6].map((x) => (
        <group key={x} position={[x, 0, front + 1.9]}>
          <Block position={[0, 0.25, 0]} size={[1.0, 0.5, 0.8]} color="#a4643a" tex="wood" texScale={1} />
          <Block position={[0, 0.7, 0]} size={[0.8, 0.5, 0.6]} color="#3fa63a" tex="grass" texScale={0.8} />
        </group>
      ))}

      {/* Quiz Bowl Podium Station */}
      <group position={[-6, 0, front + 1.6]}>
        <Block position={[0, 0.45, 0]} size={[1.2, 0.9, 1.0]} color="#1e1b4b" />
        <Block position={[0, 0.95, 0]} size={[1.4, 0.1, 1.2]} color="#4338ca" />
        <mesh position={[0, 1.25, 0]}>
          <cylinderGeometry args={[0.18, 0.1, 0.4, 8]} />
          <meshStandardMaterial color="#f59e0b" metalness={0.8} roughness={0.2} />
        </mesh>
        <mesh position={[0, 1.5, 0]}>
          <sphereGeometry args={[0.12, 8, 6]} />
          <meshStandardMaterial color="#fbbf24" metalness={0.9} roughness={0.1} />
        </mesh>
        <Sign3D text="🏆 ECO QUIZ BOWL" position={[0, 1.85, 0]} width={2.2} height={0.5} bg="#312e81" border="#fbbf24" />
        <Near x={-6} z={-15.4} r={6}>
          <Label position={[0, 2.3, 0]}>
            <div className="whitespace-nowrap rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-black text-slate-900 shadow">
              🏆 Press E to play Kahoot Quiz!
            </div>
          </Label>
        </Near>
      </group>
    </group>
  )
}
