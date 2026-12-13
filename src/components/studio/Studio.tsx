/**
 * The indoor 3D workshop shared by the maker bench and the chemistry lab: a room, a bench, your own character
 * standing behind it, and cameras you can switch between (buttons or V), drag to look around and scroll to zoom.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { useGame } from '../../state/gameStore'
import { useSettings } from '../../state/settings'
import { Minifig, type MinifigAnim } from '../3DCanvas/NPCs'

export type ViewId = 'front' | 'shoulder' | 'first' | 'close' | 'top'
const NAMES: Record<ViewId, string> = { front: 'Front', shoulder: 'Over shoulder', first: 'First person', close: 'Close-up', top: 'Top down' }
export const BENCH_Y = 0.78
export type V3 = [number, number, number]

/** a gesture for the character to make; the Studio runs it from start to finish */
export interface Gesture {
  kind: 'pour' | 'stir' | 'reach' | 'cheer'
  id: number
}
let gestures = 0
export const gesture = (kind: Gesture['kind']): Gesture => ({ kind, id: ++gestures })

export interface StudioApi {
  /** where the pointer meets the bench top, or null when it is not over the 3D view */
  onBench: (clientX: number, clientY: number) => { x: number; z: number } | null
}

/** where each labelled point is, and the page element that should follow it */
export interface Anchors {
  points: Map<string, V3>
  els: Map<string, HTMLElement>
}
export const useAnchors = () => useRef<Anchors>({ points: new Map(), els: new Map() })

function Cameras({ view, focus, look, aside }: { view: ViewId; focus: V3; look: RefObject<{ yaw: number; pitch: number; zoom: number }>; aside: boolean }) {
  const at = useRef(new THREE.Vector3())
  const first = useRef(true)
  useFrame(({ camera, size }, dt) => {
    const views: Record<ViewId, [V3, V3, number]> = {
      front: [[0, 1.95, 2.55], [0, 0.95, 0], 42],
      // over the other shoulder when the character stands to one side, so they never hide the work
      shoulder: aside ? [[-0.5, 2.15, -1.85], [0.18, 0.8, 0.2], 46] : [[1.05, 2.1, -1.85], [-0.1, 0.72, 0.45], 46],
      first: [[0, 1.62, -0.62], [0, 0.76, 0.3], 66],
      close: [[focus[0] + 0.12, focus[1] + 0.5, focus[2] + 1.15], [focus[0], focus[1] + 0.05, focus[2]], 40],
      top: [[0, 3.05, 1.2], [0, BENCH_Y, 0.34], 46],
    }
    const [p, l, fov] = views[view]
    const target = new THREE.Vector3(...l)
    const off = new THREE.Vector3(...p).sub(target)
    const s = look.current
    // narrow screens step back so the whole bench stays in view
    const fit = view === 'close' || view === 'first' ? 1 : Math.max(1, 1.35 / (size.width / size.height))
    const sph = new THREE.Spherical().setFromVector3(off)
    let wantPos: THREE.Vector3
    if (view === 'first') {
      wantPos = new THREE.Vector3(...p)
      const dir = target.clone().sub(wantPos).applyAxisAngle(new THREE.Vector3(0, 1, 0), s.yaw)
      dir.y += s.pitch
      target.copy(wantPos).add(dir)
    } else {
      sph.theta += s.yaw
      sph.phi = THREE.MathUtils.clamp(sph.phi - s.pitch, 0.15, 1.5)
      sph.radius *= s.zoom * fit
      wantPos = target.clone().add(off.setFromSpherical(sph))
    }
    const k = first.current ? 1 : 1 - Math.exp(-dt * 7)
    first.current = false
    camera.position.lerp(wantPos, k)
    at.current.lerp(target, k)
    camera.lookAt(at.current)
    const cam = camera as THREE.PerspectiveCamera
    if (Math.abs(cam.fov - fov) > 0.1) {
      cam.fov += (fov - cam.fov) * k
      cam.updateProjectionMatrix()
    }
  })
  return null
}

/** keeps labels and terminal dots on the page over their places in 3D, and answers "where on the bench is this?" */
function Bridge({ api, anchors }: { api?: RefObject<StudioApi | null>; anchors?: RefObject<Anchors> }) {
  const { camera, gl } = useThree()
  useEffect(() => {
    if (!api) return
    api.current = {
      onBench: (cx, cy) => {
        const r = gl.domElement.getBoundingClientRect()
        if (cx < r.left || cx > r.right || cy < r.top || cy > r.bottom) return null
        const ray = new THREE.Raycaster()
        ray.setFromCamera(new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, 1 - ((cy - r.top) / r.height) * 2), camera)
        const hit = ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -BENCH_Y), new THREE.Vector3())
        return hit && { x: hit.x, z: hit.z }
      },
    }
  }, [api, camera, gl])
  const v = useMemo(() => new THREE.Vector3(), [])
  useFrame(({ size }) => {
    if (!anchors) return
    for (const [id, el] of anchors.current.els) {
      const p = anchors.current.points.get(id)
      if (!p) continue
      v.set(...p).project(camera)
      el.style.visibility = v.z < 1 ? 'visible' : 'hidden'
      el.style.transform = `translate(-50%, -50%) translate(${((v.x + 1) / 2) * size.width}px, ${((1 - v.y) / 2) * size.height}px)`
    }
  })
  return null
}

function Character({ coat, action, stand }: { coat: boolean; action: Gesture | null; stand?: { x: number; z: number; turn: number } }) {
  const profile = useGame((s) => s.profile)
  const anim = useRef<MinifigAnim>({ speed: 0 })
  const run = useRef<{ id: number; t: number }>({ id: 0, t: 9 })
  useFrame((_, dt) => {
    const a = anim.current
    if (action && action.id !== run.current.id) run.current = { id: action.id, t: 0 }
    run.current.t += dt
    const len = action?.kind === 'cheer' ? 1.8 : action?.kind === 'stir' ? 1.7 : 1.25
    const p = run.current.t / len
    a.cheer = action?.kind === 'cheer' && p < 1
    a.act = action && action.kind !== 'cheer' && p < 1 ? { kind: action.kind, p } : null
    a.look = a.act ? 0 : undefined
  })
  return (
    <group position={[stand?.x ?? 0, 0, stand?.z ?? -0.55]} rotation={[0, stand?.turn ?? 0, 0]}>
      {coat ? (
        <Minifig shirt="#f8fafc" shirt2="#cbd5e1" pattern="band" pants={profile.pants} hair={profile.hair} hat={profile.hat} shoes={profile.shoes} anim={anim} />
      ) : (
        <Minifig shirt={profile.shirt} shirt2={profile.shirt2} shirtId={profile.shirtId} pantsId={profile.pantsId} pattern={profile.pattern} pants={profile.pants} hair={profile.hair} hat={profile.hat} glasses={profile.glasses} shoes={profile.shoes} anim={anim} />
      )}
      {coat && (
        // safety goggles
        <group position={[0, 1.215, 0.2]}>
          {[-0.08, 0.08].map((x) => (
            <mesh key={x} position={[x, 0, 0]}>
              <torusGeometry args={[0.066, 0.016, 8, 20]} />
              <meshStandardMaterial color="#f59e0b" />
            </mesh>
          ))}
          <mesh>
            <boxGeometry args={[0.3, 0.12, 0.02]} />
            <meshStandardMaterial color="#7dd3fc" transparent opacity={0.28} />
          </mesh>
        </group>
      )}
    </group>
  )
}

const BOTTLES = ['#f43f5e', '#f59e0b', '#22c55e', '#06b6d4', '#8b5cf6', '#e2e8f0']

function Room({ lab }: { lab: boolean }) {
  const wall = lab ? '#dbeafe' : '#e7d3b1'
  const walls: [V3, V3, number][] = [
    [[0, 1.8, -2.8], [0, 0, 0], 8],
    [[0, 1.8, 4.6], [0, Math.PI, 0], 8],
    [[-4, 1.8, 0.9], [0, Math.PI / 2, 0], 7.4],
    [[4, 1.8, 0.9], [0, -Math.PI / 2, 0], 7.4],
  ]
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0.9]} receiveShadow>
        <planeGeometry args={[8, 7.4]} />
        <meshStandardMaterial color={lab ? '#94a3b8' : '#a8763f'} />
      </mesh>
      {Array.from({ length: 7 }, (_, i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[-3 + i, 0, 0.9]}>
          <planeGeometry args={[0.015, 7.4]} />
          <meshBasicMaterial color={lab ? '#64748b' : '#7c5228'} />
        </mesh>
      ))}
      {walls.map(([p, r, w], i) => (
        <mesh key={i} position={p} rotation={r}>
          <planeGeometry args={[w, 3.6]} />
          <meshStandardMaterial color={wall} />
        </mesh>
      ))}
      {/* a window with the sky outside */}
      <group position={[-2.3, 1.9, -2.77]}>
        <mesh>
          <planeGeometry args={[1.5, 1.1]} />
          <meshBasicMaterial color="#7dd3fc" />
        </mesh>
        <mesh position={[0, -0.36, 0.005]}>
          <planeGeometry args={[1.5, 0.38]} />
          <meshBasicMaterial color="#4ade80" />
        </mesh>
        {[
          [0, 0.57, 1.6, 0.08],
          [0, -0.57, 1.6, 0.08],
          [-0.77, 0, 0.08, 1.2],
          [0.77, 0, 0.08, 1.2],
          [0, 0, 0.05, 1.1],
        ].map(([x, y, w, h], i) => (
          <mesh key={i} position={[x, y, 0.02]}>
            <boxGeometry args={[w, h, 0.04]} />
            <meshStandardMaterial color="#f8fafc" />
          </mesh>
        ))}
      </group>
      {/* shelves: bottles in the lab, parts drawers in the workshop */}
      {[1.55, 2.2].map((y, row) => (
        <group key={y} position={[1.7, y, -2.65]}>
          <mesh>
            <boxGeometry args={[2.6, 0.06, 0.28]} />
            <meshStandardMaterial color="#8a5a2b" />
          </mesh>
          {Array.from({ length: 8 }, (_, i) =>
            lab ? (
              <group key={i} position={[-1.1 + i * 0.31, 0.2, 0]}>
                <mesh>
                  <cylinderGeometry args={[0.09, 0.09, 0.3, 12]} />
                  <meshStandardMaterial color={BOTTLES[(i + row * 3) % BOTTLES.length]} roughness={0.2} />
                </mesh>
                <mesh position={[0, 0.19, 0]}>
                  <cylinderGeometry args={[0.035, 0.035, 0.09, 8]} />
                  <meshStandardMaterial color="#334155" />
                </mesh>
              </group>
            ) : (
              <group key={i} position={[-1.1 + i * 0.31, 0.16, 0]}>
                <mesh>
                  <boxGeometry args={[0.26, 0.24, 0.24]} />
                  <meshStandardMaterial color={BOTTLES[(i + row * 2) % BOTTLES.length]} />
                </mesh>
                <mesh position={[0, 0, 0.13]}>
                  <boxGeometry args={[0.12, 0.05, 0.02]} />
                  <meshStandardMaterial color="#f8fafc" />
                </mesh>
              </group>
            ),
          )}
        </group>
      ))}
      {/* the bench */}
      <group position={[0, 0, 0.34]}>
        <mesh position={[0, BENCH_Y - 0.05, 0]} receiveShadow>
          <boxGeometry args={[3.7, 0.1, 1.3]} />
          <meshStandardMaterial color={lab ? '#1e293b' : '#c08a4f'} roughness={lab ? 0.35 : 0.8} />
        </mesh>
        {[-1.7, 1.7].flatMap((x) =>
          [-0.5, 0.5].map((z) => (
            <mesh key={`${x}${z}`} position={[x, (BENCH_Y - 0.1) / 2, z]} castShadow>
              <boxGeometry args={[0.14, BENCH_Y - 0.1, 0.14]} />
              <meshStandardMaterial color={lab ? '#e2e8f0' : '#7c4a21'} />
            </mesh>
          )),
        )}
        <mesh position={[0, 0.24, -0.5]}>
          <boxGeometry args={[3.4, 0.05, 0.14]} />
          <meshStandardMaterial color={lab ? '#cbd5e1' : '#7c4a21'} />
        </mesh>
      </group>
    </group>
  )
}

export function Studio({
  views,
  view,
  setView,
  lab = false,
  focus = [0, BENCH_Y + 0.2, 0.4],
  action = null,
  stand,
  api,
  anchors,
  busy,
  overlay,
  children,
  className = '',
  onDropItem,
}: {
  views: ViewId[]
  view: ViewId
  setView: (v: ViewId) => void
  lab?: boolean
  focus?: V3
  action?: Gesture | null
  /** where the character stands (behind the middle of the bench when not given) */
  stand?: { x: number; z: number; turn: number }
  api?: RefObject<StudioApi | null>
  anchors?: RefObject<Anchors>
  /** set while something on the bench is being dragged, so the camera stays put */
  busy?: RefObject<boolean>
  /** page elements drawn over the 3D view */
  overlay?: ReactNode
  /** the things on the bench */
  children?: ReactNode
  className?: string
  onDropItem?: (data: string) => void
}) {
  const look = useRef({ yaw: 0, pitch: 0, zoom: 1 })
  const drag = useRef<{ x: number; y: number } | null>(null)
  const low = useSettings((s) => s.resolved) === 'low'
  const [ready, setReady] = useState(false)
  const pick = (v: ViewId) => {
    look.current = { yaw: 0, pitch: 0, zoom: 1 }
    setView(v)
  }
  const next = useRef(() => {})
  useEffect(() => {
    next.current = () => pick(views[(views.indexOf(view) + 1) % views.length])
  })
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null
      if (e.code === 'KeyV' && !e.repeat && el?.tagName !== 'INPUT') next.current()
    }
    window.addEventListener('keydown', down)
    return () => window.removeEventListener('keydown', down)
  }, [])
  return (
    <div
      data-studio
      data-ready={ready || undefined}
      className={`relative overflow-hidden bg-slate-800 ${className}`}
      onDragOver={(e) => onDropItem && e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault()
        onDropItem?.(e.dataTransfer.getData('text/plain'))
      }}
    >
      <div
        className="absolute inset-0 cursor-grab touch-none active:cursor-grabbing"
        onPointerDown={(e) => {
          if (!busy?.current) drag.current = { x: e.clientX, y: e.clientY }
        }}
        onPointerMove={(e) => {
          if (!drag.current || busy?.current) return
          const s = look.current
          s.yaw = THREE.MathUtils.clamp(s.yaw - (e.clientX - drag.current.x) * 0.006, -0.9, 0.9)
          s.pitch = THREE.MathUtils.clamp(s.pitch + (e.clientY - drag.current.y) * 0.004, -0.5, 0.5)
          drag.current = { x: e.clientX, y: e.clientY }
        }}
        onPointerUp={() => (drag.current = null)}
        onPointerLeave={() => (drag.current = null)}
        onWheel={(e) => (look.current.zoom = THREE.MathUtils.clamp(look.current.zoom * Math.exp(e.deltaY * 0.001), 0.6, 1.4))}
      >
        <Canvas dpr={low ? 1 : [1, 1.75]} shadows={!low} camera={{ fov: 42, position: [0, 2, 2.6], near: 0.05 }} onCreated={() => setReady(true)}>
          <color attach="background" args={[lab ? '#0f172a' : '#44332a']} />
          <hemisphereLight args={['#ffffff', '#64748b', 1.5]} />
          <directionalLight position={[2, 4, 3]} intensity={1.5} castShadow={!low} shadow-mapSize={[1024, 1024]} />
          <Cameras view={view} focus={focus} look={look} aside={!!stand} />
          <Bridge api={api} anchors={anchors} />
          <Room lab={lab} />
          <group visible={view !== 'first' && view !== 'top' && view !== 'close'}>
            <Character coat={lab} action={action} stand={stand} />
          </group>
          {children}
        </Canvas>
      </div>
      {overlay}
      <div className="absolute top-2 left-2 flex flex-wrap gap-1" role="group" aria-label="Camera view">
        {views.map((v) => (
          <button key={v} data-view={v} onClick={() => pick(v)} className={`rounded-full px-2.5 py-1 text-[11px] font-bold shadow ${v === view ? 'bg-amber-300 text-slate-900' : 'bg-slate-900/75 text-white hover:bg-slate-900'}`}>
            {NAMES[v]}
          </button>
        ))}
        <span className="hidden self-center pl-1 text-[10px] font-semibold text-white/70 sm:inline">V to switch · drag to look</span>
      </div>
    </div>
  )
}
