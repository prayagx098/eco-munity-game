/**
 * The 3D maker bench: drag parts out of the tray onto the bench, then join their terminals with wires
 * (drag from one dot to another, or tap one and then the other). Used for the set projects and for free building.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import * as THREE from 'three'
import { linkKey } from '../../state/projects'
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

function Wire({ a, b, color, glow, onPick, picked }: { a: V3; b: V3; color: string; glow?: boolean; onPick?: () => void; picked?: boolean }) {
  const [curve, key] = useMemo(() => {
    const from = new THREE.Vector3(...a)
    const to = new THREE.Vector3(...b)
    const mid = from.clone().add(to).multiplyScalar(0.5)
    mid.y += 0.16 + from.distanceTo(to) * 0.14
    return [new THREE.QuadraticBezierCurve3(from, mid, to), `${a}${b}`]
  }, [a, b])
  return (
    <group>
      <mesh castShadow key={key}>
        <tubeGeometry args={[curve, 28, picked ? 0.022 : 0.014, 8, false]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={glow ? 0.9 : picked ? 0.5 : 0.12} />
      </mesh>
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
  overlay?: ReactNode
  trayNote?: ReactNode
  className?: string
}

export function Bench3D({ parts, spots, setSpot, links, setLinks, wireColor, live, blinking, colors, closed, onTap, tray, onPlace, onRemovePart, hint, action, overlay, trayNote, className = '' }: BenchProps) {
  const [view, setView] = useState<ViewId>('top')
  const api = useRef<StudioApi | null>(null)
  const anchors = useAnchors()
  const busy = useRef(false)
  const [armed, setArmed] = useState<string | null>(null)
  const [pull, setPull] = useState<{ from: string; to: V3 } | null>(null)
  const [picked, setPicked] = useState<string | null>(null)
  const [ghost, setGhost] = useState<{ good: string; x: number; y: number } | null>(null)

  const placed = parts.filter((p) => spots[p.id])
  const terms = new Map<string, V3>()
  for (const p of placed) for (const side of ['l', 'r'] as const) p[side].forEach((t, i) => terms.set(`${p.id}.${t}`, terminal(p, spots[p.id], side, i)))

  const wires = links
    .map((k) => {
      const [a, b] = k.split('~')
      return { k, a: terms.get(a), b: terms.get(b) }
    })
    .filter((w): w is { k: string; a: V3; b: V3 } => !!w.a && !!w.b)

  useEffect(() => {
    const points = anchors.current.points
    points.clear()
    for (const [id, v] of terms) points.set(id, v)
    for (const p of placed) points.set(`name:${p.id}`, [spots[p.id].x, BENCH_Y, spots[p.id].z + 0.24])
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
        const hit = api.current?.onBench(e.clientX, e.clientY)
        if (hit) setPull({ from, to: [hit.x, BENCH_Y + 0.08, hit.z] })
      },
      (e) => {
        setPull(null)
        const to = (document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-term]') as HTMLElement | null)?.dataset.term
        if (to && to !== from) {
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
      () => !moved && onTap?.(id),
    )
  }

  const startFromTray = (item: TrayItem, down: React.PointerEvent) => {
    down.preventDefault()
    const start = { x: down.clientX, y: down.clientY }
    track(
      (e) => setGhost({ good: item.good, x: e.clientX, y: e.clientY }),
      (e) => {
        setGhost(null)
        if (Math.hypot(e.clientX - start.x, e.clientY - start.y) < 8) return onPlace(item.key, null)
        const hit = api.current?.onBench(e.clientX, e.clientY)
        if (hit) onPlace(item.key, clampSpot(hit))
      },
    )
  }

  const pullFrom = pull && terms.get(pull.from)
  const suggest = hint && terms.get(hint[0]) && terms.get(hint[1])

  return (
    <div className={`flex min-h-0 flex-col ${className}`}>
      <Studio
        className="min-h-[18rem] flex-1"
        views={['top', 'front', 'shoulder', 'first']}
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
              <div key={p.id} ref={anchor(`name:${p.id}`)} className="pointer-events-none absolute top-0 left-0 rounded-md bg-slate-900/80 px-1.5 py-0.5 text-[10px] font-bold whitespace-nowrap text-white">
                {p.name}
                {onRemovePart && (
                  <button aria-label={`Take ${p.name} off the bench`} onClick={() => onRemovePart(p.id)} className="pointer-events-auto ml-1 text-slate-400 hover:text-rose-300">
                    ✕
                  </button>
                )}
              </div>
            ))}
            {[...terms.keys()].map((id) => {
              const t = id.slice(id.indexOf('.') + 1)
              const plus = t === '+' || t === 'V+' || t === 'VCC'
              const minus = t === '−' || t === 'GND'
              return (
                <button
                  key={id}
                  ref={anchor(id)}
                  data-term={id}
                  aria-label={id}
                  onPointerDown={(e) => startWire(id, e)}
                  className={`absolute top-0 left-0 flex h-6 min-w-6 touch-none items-center justify-center rounded-full border-[3px] px-0.5 text-[9px] font-extrabold shadow ${armed === id ? 'border-slate-900 bg-amber-300 text-slate-900 ring-4 ring-amber-200/70' : plus ? 'border-rose-500 bg-white text-rose-700' : minus ? 'border-blue-500 bg-white text-blue-700' : 'border-amber-500 bg-white text-amber-800'}`}
                >
                  {t}
                </button>
              )
            })}
            {picked && (
              <button
                ref={anchor('cut')}
                onClick={() => (setLinks(links.filter((x) => x !== picked)), setPicked(null))}
                className="absolute top-0 left-0 rounded-full bg-rose-500 px-2.5 py-1 text-[11px] font-extrabold whitespace-nowrap text-white shadow-lg"
              >
                Remove wire
              </button>
            )}
            {overlay}
          </>
        }
      >
        {placed.map((p) => (
          <group
            key={p.id}
            position={[spots[p.id].x, BENCH_Y, spots[p.id].z]}
            onPointerDown={(e) => {
              e.stopPropagation()
              busy.current = true
              startMove(p.id, e.nativeEvent)
            }}
          >
            {/* an easy thing to grab */}
            <mesh position={[0, 0.12, 0]} visible={false}>
              <boxGeometry args={[0.36, 0.26, 0.34]} />
            </mesh>
            <PartModel good={p.good} on={live.has(p.id)} blink={blinking?.has(p.id)} closed={closed?.[p.id]} color={colors?.[p.id]} />
          </group>
        ))}
        {[...terms].map(([id, v]) => (
          <mesh key={id} position={[v[0], BENCH_Y + 0.025, v[2]]}>
            <cylinderGeometry args={[0.03, 0.035, 0.05, 10]} />
            <meshStandardMaterial color="#d4a017" metalness={0.8} roughness={0.3} />
          </mesh>
        ))}
        {wires.map((w) => (
          <Wire key={w.k} a={w.a} b={w.b} color={wireColor(w.k)} glow={live.size > 0} picked={picked === w.k} onPick={() => setPicked(picked === w.k ? null : w.k)} />
        ))}
        {pullFrom && <Wire a={pullFrom} b={pull!.to} color="#fde68a" />}
        {suggest && <Wire a={terms.get(hint![0])!} b={terms.get(hint![1])!} color="#ffffff" />}
      </Studio>

      {/* the parts tray */}
      <div className="flex shrink-0 items-stretch gap-2 overflow-x-auto border-t border-slate-700 bg-slate-900 p-2" data-tray>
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
      </div>
      {ghost && (
        <div className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-1/2 opacity-90 drop-shadow-xl" style={{ left: ghost.x, top: ghost.y }}>
          <PartArt good={ghost.good} size={72} />
        </div>
      )}
    </div>
  )
}
