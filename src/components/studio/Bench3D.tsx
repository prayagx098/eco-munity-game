/**
 * The 3D maker bench: drag parts out of the tray onto the bench, then join their terminals with wires
 * (drag from one dot to another, or tap one and then the other). Used for the set projects and for free building.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { sfx } from '../../audio/audio'
import { linkKey } from '../../state/projects'
import type { Sim } from '../../state/circuit'
import { PartArt } from '../art/PartArt'
import { PartModel } from './PartModel'
import { BENCH_Y, Studio, useAnchors, type Gesture, type StudioApi, type V3, type ViewId } from './Studio'

export interface BenchPart {
  id: string
  good: string
  name: string
  l: string[]
  r: string[]
}
export interface Spot {
  x: number
  z: number
}
export interface TrayItem {
  key: string
  good: string
  name: string
  count?: number
}

export const clampSpot = (p: Spot): Spot => ({ x: THREE.MathUtils.clamp(p.x, -1.55, 1.55), z: THREE.MathUtils.clamp(p.z, -0.12, 0.84) })

const HALF = 0.24
/** where a terminal sits, beside its part */
function terminal(p: BenchPart, at: Spot, side: 'l' | 'r', i: number): V3 {
  const n = p[side].length
  return [at.x + (side === 'l' ? -HALF : HALF), BENCH_Y + 0.05, at.z + (i - (n - 1) / 2) * 0.115]
}

/** the little sparks of charge that run along a wire carrying current */
function Current({ curve, milliamps }: { curve: THREE.QuadraticBezierCurve3; milliamps: number }) {
  const g = useRef<THREE.Group>(null)
  const phase = useRef(0)
  const beads = Math.max(3, Math.round(curve.getLength() / 0.16))
  useFrame((_, dt) => {
    // more current, faster beads; the sign says which way round
    phase.current += dt * Math.sign(milliamps) * THREE.MathUtils.clamp(Math.abs(milliamps) / 500, 0.08, 0.7)
    g.current?.children.forEach((c, i) => curve.getPoint((((phase.current + i / beads) % 1) + 1) % 1, c.position))
  })
  return (
    <group ref={g}>
      {Array.from({ length: beads }, (_, i) => (
        <mesh key={i}>
          <sphereGeometry args={[0.022, 8, 8]} />
          <meshBasicMaterial color="#fffbe6" toneMapped={false} />
        </mesh>
      ))}
    </group>
  )
}

function Wire({ a, b, color, milliamps = 0, onPick, picked, faint, lift = 0 }: { a: V3; b: V3; color: string; milliamps?: number; onPick?: () => void; picked?: boolean; faint?: boolean; lift?: number }) {
  const [curve, key] = useMemo(() => {
    const from = new THREE.Vector3(...a)
    const to = new THREE.Vector3(...b)
    const mid = from.clone().add(to).multiplyScalar(0.5)
    mid.y += 0.14 + from.distanceTo(to) * 0.12 + lift
    return [new THREE.QuadraticBezierCurve3(from, mid, to), `${a}${b}${lift}`]
  }, [a, b, lift])
  return (
    <group>
      <mesh castShadow key={key}>
        <tubeGeometry args={[curve, 28, picked ? 0.024 : 0.013, 8, false]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={picked ? 0.8 : 0.22} roughness={0.35} transparent={faint} opacity={faint ? 0.45 : 1} />
      </mesh>
      {Math.abs(milliamps) > 1 && <Current curve={curve} milliamps={milliamps} />}
      {onPick && (
        <mesh
          key={`hit${key}`}
          visible={false}
          onClick={(e) => {
            e.stopPropagation()
            onPick()
          }}
        >
          <tubeGeometry args={[curve, 20, 0.05, 6, false]} />
        </mesh>
      )}
    </group>
  )
}

/** what a terminal is for: its colour on the bench and in the picture */
const kindOf = (t: string) => (t === '+' || t === 'V+' || t === 'VCC' ? 'plus' : t === '−' || t === 'GND' ? 'minus' : t === 'a' || t === 'b' ? 'either' : 'signal')
const POST = { plus: '#ef4444', minus: '#3b82f6', signal: '#f59e0b', either: '#cbd5e1' }
const DOT = { plus: 'bg-rose-500 text-white', minus: 'bg-blue-600 text-white', signal: 'bg-amber-400 text-slate-900', either: 'bg-slate-100 text-slate-700' }

/** the clip-on meter: a little yellow box with a red and a black lead */
function Meter({ at, to }: { at: V3; to: V3[] }) {
  return (
    <group>
      <group position={at}>
        <mesh position={[0, 0.05, 0]} castShadow>
          <boxGeometry args={[0.2, 0.09, 0.16]} />
          <meshStandardMaterial color="#facc15" />
        </mesh>
        <mesh position={[0, 0.097, -0.02]}>
          <boxGeometry args={[0.14, 0.006, 0.07]} />
          <meshStandardMaterial color="#0f172a" emissive="#4ade80" emissiveIntensity={0.35} />
        </mesh>
      </group>
      {to.slice(0, 2).map((end, i) => (
        <Wire key={i} a={[at[0] + (i ? 0.06 : -0.06), at[1] + 0.08, at[2] + 0.04]} b={[end[0], end[1] + 0.02, end[2]]} color={i ? '#111827' : '#dc2626'} lift={0.08} />
      ))}
    </group>
  )
}

export interface BenchProps {
  parts: BenchPart[]
  spots: Record<string, Spot>
  setSpot: (id: string, at: Spot) => void
  links: string[]
  setLinks: (l: string[]) => void
  /** colour of each wire */
  wireColor: (link: string) => string
  /** parts that are working right now */
  live: Set<string>
  blinking?: Set<string>
  colors?: Record<string, string>
  /** switches that are held closed, and what a tap on one does */
  closed?: Record<string, boolean>
  onTap?: (id: string) => void
  /** parts waiting to be put on the bench */
  tray: TrayItem[]
  onPlace: (key: string, at: Spot | null) => void
  onRemovePart?: (id: string) => void
  /** a wire to suggest, drawn faintly */
  hint?: [string, string] | null
  action?: Gesture | null
  /** what the circuit is really doing: brightness, current along each wire and meter readings */
  sim?: Sim
  /** buttons for under the bench, so nothing covers it */
  bar?: ReactNode
  overlay?: ReactNode
  trayNote?: ReactNode
  className?: string
  /** how much of each side floating cards cover */
  inset?: { left: number; right: number }
  /** parts that have burnt out, and putting a new one in */
  dead?: ReadonlySet<string>
  onReplace?: (id: string) => void
  /** marked places on the bench for the parts still in the tray */
  outlines?: { key: string; name: string; at: Spot }[]
}

export function Bench3D({ parts, spots, setSpot, links, setLinks, wireColor, live, blinking, colors, closed, onTap, tray, onPlace, onRemovePart, hint, action, sim, bar, overlay, trayNote, className = '', inset, outlines = [], dead, onReplace }: BenchProps) {
  const [view, setView] = useState<ViewId>('top')
  const api = useRef<StudioApi | null>(null)
  const anchors = useAnchors()
  const busy = useRef(false)
  const [armed, setArmed] = useState<string | null>(null)
  const [pull, setPull] = useState<{ from: string; to: V3 } | null>(null)
  const [picked, setPicked] = useState<string | null>(null)
  const [ghost, setGhost] = useState<{ good: string; x: number; y: number } | null>(null)
  const [metering, setMetering] = useState(false)
  const [probe, setProbe] = useState<string | null>(null)
  const [named, setNamed] = useState<string | null>(null)
  /** the part last handled: the close-up view looks at it */
  const [touched, setTouched] = useState<string | null>(null)
  /** the terminal a pulled wire is about to snap on to */
  const [snap, setSnap] = useState<string | null>(null)
  const snapped = useRef<string | null>(null)
  /** what is being brought from the tray, so its outline can light up */
  const [bringing, setBringing] = useState<string | null>(null)
  const near = (touched && spots[touched]) || { x: 0, z: 0.34 }

  const placed = parts.filter((p) => spots[p.id])
  const terms = new Map<string, V3>()
  for (const p of placed) for (const side of ['l', 'r'] as const) p[side].forEach((t, i) => terms.set(`${p.id}.${t}`, terminal(p, spots[p.id], side, i)))

  const wires = links
    .map((k) => {
      const [a, b] = k.split('~')
      return { k, a: terms.get(a), b: terms.get(b) }
    })
    .filter((w): w is { k: string; a: V3; b: V3 } => !!w.a && !!w.b)

  /** the terminal near enough to the pointer for a wire to jump to it */
  const nearest = (from: string, x: number, y: number) => {
    let best: string | null = null
    let reach = 46
    for (const [id, el] of anchors.current.els) {
      if (!terms.has(id) || id.split('.')[0] === from.split('.')[0]) continue
      const r = el.getBoundingClientRect()
      const d = Math.hypot(x - (r.left + r.width / 2), y - (r.top + r.height / 2))
      if (d < reach) {
        reach = d
        best = id
      }
    }
    return best
  }
  const catchOn = (id: string | null) => {
    if (id && id !== snapped.current) sfx('switch')
    snapped.current = id
    setSnap(id)
  }

  const probed = metering ? placed.find((p) => p.id === probe) : undefined
  const reading = probed && sim?.readings[probed.id]
  const meterAt: V3 | null = probed ? [THREE.MathUtils.clamp(spots[probed.id].x + 0.12, -1.5, 1.5), BENCH_Y, spots[probed.id].z > 0.5 ? spots[probed.id].z - 0.4 : spots[probed.id].z + 0.42] : null

  useEffect(() => {
    const points = anchors.current.points
    points.clear()
    for (const [id, v] of terms) points.set(id, v)
    for (const p of placed) points.set(`name:${p.id}`, [spots[p.id].x, BENCH_Y, spots[p.id].z + 0.22])
    for (const o of outlines) points.set(`outline:${o.key}`, [o.at.x, BENCH_Y, o.at.z])
    if (meterAt) points.set('meter', [meterAt[0], BENCH_Y, meterAt[2] + 0.28])
    for (const w of wires) if (w.k === picked) points.set('cut', [(w.a[0] + w.b[0]) / 2, BENCH_Y + 0.22, (w.a[2] + w.b[2]) / 2])
  })
  const anchor = (id: string) => (el: HTMLElement | null) => {
    if (el) anchors.current.els.set(id, el)
    else anchors.current.els.delete(id)
  }

  const connect = (a: string, b: string) => {
    if (a.split('.')[0] === b.split('.')[0]) return
    const k = linkKey(a, b)
    if (!links.includes(k)) setLinks([...links, k])
  }

  /** follow the pointer until it is let go */
  const track = (move: (e: PointerEvent) => void, up: (e: PointerEvent) => void) => {
    const end = (e: PointerEvent) => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', end)
      window.removeEventListener('pointercancel', end)
      busy.current = false
      up(e)
    }
    busy.current = true
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', end)
    window.addEventListener('pointercancel', end)
  }

  const startWire = (from: string, down: React.PointerEvent) => {
    down.preventDefault()
    down.stopPropagation()
    const at = { x: down.clientX, y: down.clientY }
    setPicked(null)
    track(
      (e) => {
        const near = nearest(from, e.clientX, e.clientY)
        catchOn(near)
        const hit = api.current?.onBench(e.clientX, e.clientY)
        if (near) setPull({ from, to: terms.get(near)! })
        else if (hit) setPull({ from, to: [hit.x, BENCH_Y + 0.08, hit.z] })
      },
      (e) => {
        setPull(null)
        const to = snapped.current ?? (document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-term]') as HTMLElement | null)?.dataset.term
        catchOn(null)
        if (to && to !== from) {
          sfx('plant')
          connect(from, to)
          setArmed(null)
        } else if (Math.hypot(e.clientX - at.x, e.clientY - at.y) < 8) {
          // a tap: join it to the terminal tapped before, or remember this one
          if (armed && armed !== from) {
            connect(armed, from)
            setArmed(null)
          } else setArmed(armed === from ? null : from)
        }
      },
    )
  }

  const startMove = (id: string, down: { clientX: number; clientY: number }) => {
    const start = { x: down.clientX, y: down.clientY }
    const from = spots[id]
    const grab = api.current?.onBench(start.x, start.y)
    let moved = false
    track(
      (e) => {
        const hit = api.current?.onBench(e.clientX, e.clientY)
        if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > 6) moved = true
        if (hit && grab && moved) setSpot(id, clampSpot({ x: from.x + hit.x - grab.x, z: from.z + hit.z - grab.z }))
      },
      () => {
        if (moved) return
        // the meter clips on whatever it can measure; switches still switch
        if (metering && sim?.readings[id]) setProbe(id)
        else onTap?.(id)
      },
    )
  }

  const startFromTray = (item: TrayItem, down: React.PointerEvent) => {
    down.preventDefault()
    const start = { x: down.clientX, y: down.clientY }
    setBringing(item.key)
    track(
      (e) => setGhost({ good: item.good, x: e.clientX, y: e.clientY }),
      (e) => {
        setGhost(null)
        setBringing(null)
        if (Math.hypot(e.clientX - start.x, e.clientY - start.y) < 8) return onPlace(item.key, null)
        const hit = api.current?.onBench(e.clientX, e.clientY)
        if (!hit) return
        // let go near its outline and it settles into it
        const home = outlines.find((o) => o.key === item.key)?.at
        onPlace(item.key, home && Math.hypot(home.x - hit.x, home.z - hit.z) < 0.4 ? home : clampSpot(hit))
      },
    )
  }

  const pullFrom = pull && terms.get(pull.from)
  const suggest = hint && terms.get(hint[0]) && terms.get(hint[1])

  return (
    <div className={`flex min-h-0 flex-col ${className}`}>
      <Studio
        className="min-h-[18rem] flex-1"
        views={['top', 'front', 'shoulder', 'first', 'close']}
        focus={[near.x, BENCH_Y + 0.1, near.z]}
        inset={inset}
        view={view}
        setView={setView}
        action={action}
        api={api}
        anchors={anchors}
        busy={busy}
        overlay={
          <>
            {/* names and terminal dots, pinned over their places on the bench */}
            {placed.map((p) => (
              <div key={p.id} ref={anchor(`name:${p.id}`)} className="pointer-events-none absolute top-0 left-0 flex items-center gap-1 whitespace-nowrap">
                <button onClick={() => setNamed(named === p.id ? null : p.id)} className="pointer-events-auto rounded-md bg-slate-900/55 px-1.5 text-[9px] leading-4 font-bold text-slate-100">
                  {p.name}
                </button>
                {dead?.has(p.id) && (
                  <button data-replace={p.id} onClick={() => onReplace?.(p.id)} className="pointer-events-auto animate-pulse rounded-md bg-amber-300 px-1.5 text-[10px] leading-4 font-extrabold text-slate-900">
                    Burnt out · put in a new one
                  </button>
                )}
                {onRemovePart && named === p.id && (
                  <button aria-label={`Take ${p.name} off the bench`} onClick={() => (onRemovePart(p.id), setNamed(null))} className="pointer-events-auto rounded-md bg-rose-500 px-1.5 text-[10px] leading-4 font-extrabold text-white">
                    ✕
                  </button>
                )}
              </div>
            ))}
            {outlines.map((o) => (
              <div key={o.key} ref={anchor(`outline:${o.key}`)} data-outline={o.key} className={`pointer-events-none absolute top-0 left-0 rounded-md border-2 border-dashed px-1.5 text-[10px] leading-4 font-extrabold whitespace-nowrap ${bringing === o.key ? 'border-amber-300 bg-amber-300 text-slate-900' : 'border-white/70 bg-slate-900/45 text-white'}`}>
                {o.name}
              </div>
            ))}
            {[...terms.keys()].map((id) => {
              const t = id.slice(id.indexOf('.') + 1)
              const kind = kindOf(t)
              const from = pull?.from ?? armed
              const target = !!from && from.split('.')[0] !== id.split('.')[0]
              return (
                <button
                  key={id}
                  ref={anchor(id)}
                  data-term={id}
                  aria-label={id}
                  onPointerDown={(e) => startWire(id, e)}
                  className={`absolute top-0 left-0 flex h-6 min-w-6 touch-none items-center justify-center rounded-full border-2 border-white px-1 text-[10px] leading-none font-extrabold shadow-md sm:h-8 sm:min-w-8 sm:text-xs ${DOT[kind]} ${snap === id ? 'z-10 ring-8 ring-emerald-300' : armed === id ? 'ring-4 ring-amber-300' : target ? 'ring-2 ring-emerald-300' : ''}`}
                >
                  {kind === 'either' ? '' : t}
                </button>
              )
            })}
            {probed && reading && (
              <div ref={anchor('meter')} data-reading className="absolute top-0 left-0 w-44 rounded-xl border-2 border-amber-300 bg-slate-950/95 p-2 text-center text-white shadow-2xl">
                <div className="flex items-center justify-between text-[10px] font-bold text-slate-400">
                  <span>Meter on {probed.name}</span>
                  <button aria-label="Take the meter off" onClick={() => setProbe(null)} className="px-1 text-slate-300">
                    ✕
                  </button>
                </div>
                <div className="mt-0.5 flex justify-center gap-3 font-mono text-base font-extrabold text-emerald-300">
                  <span>{reading.volts.toFixed(1)} V</span>
                  <span>{Math.round(reading.amps)} mA</span>
                </div>
                <div className="text-[10px] leading-snug text-slate-300">{reading.over ? (probed.l.length === 0 ? 'Short circuit! The supply is overheating.' : 'Too much! This part will burn out.') : probed.l.length === 0 ? 'Voltage and current this supply is giving' : 'Voltage across it · current through it'}</div>
              </div>
            )}
            {picked && (
              <button
                ref={anchor('cut')}
                onClick={() => (setLinks(links.filter((x) => x !== picked)), setPicked(null))}
                className="absolute top-0 left-0 rounded-full bg-rose-500 px-2.5 py-1 text-[11px] font-extrabold whitespace-nowrap text-white shadow-lg"
              >
                Remove wire
              </button>
            )}
            <div className="pointer-events-none absolute inset-y-0" style={{ left: inset?.left ?? 0, right: inset?.right ?? 0 }}>
              {overlay}
            </div>
          </>
        }
      >
        {outlines.map((o) => (
          <group key={o.key} position={[o.at.x, BENCH_Y + 0.004, o.at.z]}>
            {Array.from({ length: 16 }, (_, i) => (
              <mesh key={i} position={[Math.cos((i / 16) * Math.PI * 2) * 0.22, 0, Math.sin((i / 16) * Math.PI * 2) * 0.17]} rotation={[0, -(i / 16) * Math.PI * 2, 0]}>
                <boxGeometry args={[0.014, 0.006, 0.045]} />
                <meshBasicMaterial color={bringing === o.key ? '#fde047' : '#f8fafc'} toneMapped={false} />
              </mesh>
            ))}
          </group>
        ))}
        {placed.map((p) => (
          <group
            key={p.id}
            position={[spots[p.id].x, BENCH_Y, spots[p.id].z]}
            onPointerDown={(e) => {
              e.stopPropagation()
              busy.current = true
              setTouched(p.id)
              startMove(p.id, e.nativeEvent)
            }}
          >
            {/* an easy thing to grab */}
            <mesh position={[0, 0.12, 0]} visible={false}>
              <boxGeometry args={[0.36, 0.26, 0.34]} />
            </mesh>
            <PartModel good={p.good} on={live.has(p.id)} blink={blinking?.has(p.id)} closed={closed?.[p.id]} color={colors?.[p.id]} level={sim?.readings[p.id]?.level || 1} over={sim?.readings[p.id]?.over} dead={dead?.has(p.id)} />
          </group>
        ))}
        {[...terms].map(([id, v]) => (
          <mesh key={id} position={[v[0], BENCH_Y + 0.025, v[2]]}>
            <cylinderGeometry args={[0.032, 0.04, 0.05, 12]} />
            <meshStandardMaterial color={POST[kindOf(id.slice(id.indexOf('.') + 1))]} metalness={0.5} roughness={0.35} />
          </mesh>
        ))}
        {wires.map((w) => (
          <Wire key={w.k} a={w.a} b={w.b} color={wireColor(w.k)} milliamps={sim?.flows[w.k]} picked={picked === w.k} onPick={() => setPicked(picked === w.k ? null : w.k)} />
        ))}
        {pullFrom && <Wire a={pullFrom} b={pull!.to} color="#fde68a" />}
        {suggest && <Wire a={terms.get(hint![0])!} b={terms.get(hint![1])!} color="#ffffff" faint />}
        {probed && meterAt && <Meter at={meterAt} to={[...probed.l, ...probed.r].map((t) => terms.get(`${probed.id}.${t}`)!)} />}
      </Studio>

      {/* what you can do, kept under the bench */}
      <div className="flex shrink-0 flex-wrap items-center gap-1.5 border-t border-slate-700 bg-slate-900 px-2 py-1.5">
        {sim && (
          <button data-meter aria-pressed={metering} onClick={() => (setMetering(!metering), setProbe(null))} className={`rounded-lg px-3 py-1.5 text-[11px] font-extrabold ${metering ? 'bg-amber-300 text-slate-900' : 'bg-slate-700 text-white'}`}>
            {metering ? 'Meter on: tap a part' : 'Clip on the meter'}
          </button>
        )}
        <div className="mr-auto hidden items-center gap-2.5 px-1 text-[10px] font-bold text-slate-400 sm:flex">
          {(
            [
              ['bg-rose-500', '+'],
              ['bg-blue-500', '−'],
              ['bg-amber-400', 'signal'],
            ] as const
          ).map(([c, label]) => (
            <span key={label} className="flex items-center gap-1">
              <span className={`h-1 w-4 rounded-full ${c}`} />
              {label}
            </span>
          ))}
        </div>
        {bar}
      </div>

      {/* the parts tray */}
      {(tray.length > 0 || trayNote) && <div className="flex shrink-0 items-stretch gap-2 overflow-x-auto border-t border-slate-700 bg-slate-900 p-2" data-tray>
        {tray.map((item) => (
          <button
            key={item.key}
            data-part={item.key}
            onPointerDown={(e) => startFromTray(item, e)}
            onKeyDown={(e) => e.key === 'Enter' && onPlace(item.key, null)}
            className="relative flex w-20 shrink-0 cursor-grab touch-none flex-col items-center rounded-xl bg-slate-800 p-1.5 text-center hover:bg-slate-700"
          >
            <PartArt good={item.good} size={40} />
            <span className="mt-0.5 text-[10px] leading-tight font-semibold text-slate-200">{item.name}</span>
            {item.count !== undefined && <span className="absolute top-1 right-1 rounded-full bg-amber-300 px-1.5 text-[10px] font-extrabold text-amber-950">{item.count}</span>}
          </button>
        ))}
        <div className="flex min-w-40 flex-1 items-center px-2 text-xs font-semibold text-slate-400">{trayNote}</div>
      </div>}
      {ghost && (
        <div className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-1/2 opacity-90 drop-shadow-xl" style={{ left: ghost.x, top: ghost.y }}>
          <PartArt good={ghost.good} size={72} />
        </div>
      )}
    </div>
  )
}
