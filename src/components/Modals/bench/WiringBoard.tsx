import { useRef, useState } from 'react'
import { PartArt } from '../../art/PartArt'
import { judgeWiring, linkKey, type CircuitPart, type ProjectDef } from '../../../state/projects'
import { sfx } from '../../../audio/audio'

const W = 660
const CW = 120
const rows = (p: CircuitPart) => Math.max(p.l?.length ?? 0, p.r?.length ?? 0, 1)
const cardH = (p: CircuitPart) => 44 + rows(p) * 28

type Side = 'l' | 'r'
interface Term {
  x: number
  y: number
  side: Side
  part: string
}

const WIRE = { '+': '#f87171', '−': '#60a5fa', signal: '#fbbf24', bad: '#f43f5e' }

/**
 * The lab bench. Drag (or tap one, then the other) between terminals to lay a wire, drag a part by its title to move it,
 * and tap a wire to take it away. Current flows along the wires once the circuit is right.
 */
export function WiringBoard({ def, links, setLinks, onHint }: { def: ProjectDef; links: string[]; setLinks: (l: string[]) => void; onHint?: () => void }) {
  const svg = useRef<SVGSVGElement>(null)
  const [moved, setMoved] = useState<Record<string, { x: number; y: number }>>({})
  const [drag, setDrag] = useState<{ from: string; x: number; y: number } | null>(null)
  const [carry, setCarry] = useState<{ id: string; dx: number; dy: number } | null>(null)
  const [armed, setArmed] = useState<string | null>(null)
  const [picked, setPicked] = useState<string | null>(null)
  const [checked, setChecked] = useState(false)
  const [ghost, setGhost] = useState<[string, string] | null>(null)

  const judged = judgeWiring(def, links)
  const H = Math.max(280, ...def.parts.map((p) => p.y + cardH(p) + 12))
  const at = (p: CircuitPart) => moved[p.id] ?? { x: p.x, y: p.y }
  const terms: Record<string, Term> = {}
  for (const p of def.parts) {
    const { x, y } = at(p)
    for (const side of ['l', 'r'] as const) p[side]?.forEach((t, i) => (terms[`${p.id}.${t}`] = { x: x + (side === 'r' ? CW : 0), y: y + 48 + i * 28, side, part: p.id }))
  }

  const toSvg = (e: React.PointerEvent) => {
    const el = svg.current!
    const pt = el.createSVGPoint()
    pt.x = e.clientX
    pt.y = e.clientY
    const q = pt.matrixTransform(el.getScreenCTM()!.inverse())
    return { x: q.x, y: q.y }
  }
  const nearest = (x: number, y: number, from: string) => {
    let best: string | null = null
    let bd = 26
    for (const [id, t] of Object.entries(terms)) {
      if (t.part === terms[from]?.part) continue
      const d = Math.hypot(t.x - x, t.y - y)
      if (d < bd) (bd = d), (best = id)
    }
    return best
  }
  const connect = (a: string, b: string) => {
    const k = linkKey(a, b)
    if (!links.includes(k)) {
      setLinks([...links, k])
      sfx(judgeWiring(def, [...links, k]).ok ? 'fanfare' : 'drop')
    }
    setGhost(null)
    setChecked(false)
    setPicked(null)
  }
  const path = (a: Term, b: { x: number; y: number; side: Side | null }) => {
    const bend = Math.max(34, Math.min(110, Math.abs(b.x - a.x) * 0.5))
    const ax = a.x + (a.side === 'r' ? bend : -bend)
    const bx = b.side === null ? b.x : b.x + (b.side === 'r' ? bend : -bend)
    return `M${a.x},${a.y} C${ax},${a.y} ${bx},${b.y} ${b.x},${b.y}`
  }
  const mid = (a: Term, b: Term) => {
    const bend = Math.max(34, Math.min(110, Math.abs(b.x - a.x) * 0.5))
    const ax = a.x + (a.side === 'r' ? bend : -bend)
    const bx = b.x + (b.side === 'r' ? bend : -bend)
    return { x: (a.x + 3 * ax + 3 * bx + b.x) / 8, y: (a.y + b.y) / 2 }
  }

  const made = judged.total - judged.missing.length
  const from = drag?.from ?? armed
  const hover = drag ? nearest(drag.x, drag.y, drag.from) : null
  const showBad = (k: string) => (checked || judged.short) && judged.bad.has(k)
  const status = judged.short
    ? { text: 'Short circuit! The + and − of the supply are joined. Remove that wire.', tone: 'bg-rose-500 text-white' }
    : judged.ok
      ? { text: 'The circuit is complete and current is flowing.', tone: 'bg-emerald-500 text-white' }
      : checked && judged.bad.size
        ? { text: `${judged.bad.size} wire${judged.bad.size > 1 ? 's join' : ' joins'} the wrong things together (shown in red).`, tone: 'bg-rose-100 text-rose-700' }
        : checked
          ? { text: `${judged.missing.length} connection${judged.missing.length > 1 ? 's are' : ' is'} still missing.`, tone: 'bg-amber-100 text-amber-800' }
          : armed
            ? { text: 'Now tap the terminal to join it to.', tone: 'bg-sky-100 text-sky-800' }
            : { text: 'Drag from one dot to another, or tap one and then the other.', tone: 'bg-slate-100 text-slate-600' }
  const tool = 'rounded-lg px-3 py-1.5 text-xs font-bold transition active:scale-95 disabled:opacity-40'

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <div className="min-w-[9rem] flex-1">
          <div className="mb-1 flex justify-between text-[11px] font-bold text-slate-500">
            <span>Connections</span>
            <span>
              {made} / {judged.total}
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-slate-200">
            <div className={`h-full rounded-full transition-all duration-300 ${judged.ok ? 'bg-emerald-500' : 'bg-amber-400'}`} style={{ width: `${(made / Math.max(1, judged.total)) * 100}%` }} />
          </div>
        </div>
        <button className={`${tool} bg-slate-100 text-slate-600 hover:bg-slate-200`} disabled={!links.length} onClick={() => (setLinks(links.slice(0, -1)), setChecked(false))}>
          ↶ Undo
        </button>
        <button className={`${tool} bg-slate-100 text-slate-600 hover:bg-slate-200`} disabled={!links.length} onClick={() => (setLinks([]), setChecked(false), setGhost(null), setArmed(null))}>
          Clear
        </button>
        <button className={`${tool} bg-slate-100 text-slate-600 hover:bg-slate-200`} disabled={judged.ok || !judged.missing.length} onClick={() => (setGhost(judged.missing[0]), onHint?.())}>
          Show me one wire
        </button>
        <button className={`${tool} bg-amber-400 text-slate-900 hover:bg-amber-300`} onClick={() => setChecked(true)}>
          Test circuit
        </button>
      </div>
      <div className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${status.tone}`}>{status.text}</div>

      <div className="rounded-2xl bg-[#0b1f1a] p-1.5 shadow-inner ring-1 ring-emerald-900">
        <svg
          ref={svg}
          viewBox={`0 0 ${W} ${H}`}
          className="w-full touch-none select-none"
          style={{ maxHeight: 'max(300px, calc(92vh - 360px))' }}
          role="application"
          aria-label="Circuit board"
          onPointerMove={(e) => {
            const q = toSvg(e)
            if (carry) {
              const p = def.parts.find((x) => x.id === carry.id)!
              setMoved({ ...moved, [carry.id]: { x: Math.min(W - CW - 10, Math.max(10, q.x - carry.dx)), y: Math.min(H - cardH(p) - 4, Math.max(4, q.y - carry.dy)) } })
            } else if (drag) setDrag({ ...drag, ...q })
          }}
          onPointerUp={(e) => {
            setCarry(null)
            if (!drag) return
            const q = toSvg(e)
            const t = nearest(q.x, q.y, drag.from)
            const start = terms[drag.from]
            if (t) {
              connect(drag.from, t)
              setArmed(null)
            } else if (Math.hypot(q.x - start.x, q.y - start.y) < 14) {
              // a tap rather than a drag
              if (armed && terms[armed].part !== start.part) {
                connect(armed, drag.from)
                setArmed(null)
              } else setArmed(armed === drag.from ? null : drag.from)
            }
            setDrag(null)
          }}
          onPointerLeave={() => (setDrag(null), setCarry(null))}
          onClick={(e) => e.target === e.currentTarget && (setPicked(null), setArmed(null))}
        >
          <defs>
            <pattern id="holes" width="18" height="18" patternUnits="userSpaceOnUse">
              <circle cx="9" cy="9" r="1.6" fill="#1f4d40" />
            </pattern>
            <linearGradient id="card" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#ffffff" />
              <stop offset="1" stopColor="#e2e8f0" />
            </linearGradient>
          </defs>
          <rect width={W} height={H} rx="12" fill="url(#holes)" pointerEvents="none" />

          {def.parts.map((p) => {
            const { x, y } = at(p)
            const powered = judged.ok && !def.sources.includes(p.id)
            return (
              <g key={p.id}>
                <rect x={x} y={y + 4} width={CW} height={cardH(p)} rx="14" fill="#000" opacity="0.35" />
                <rect x={x} y={y} width={CW} height={cardH(p)} rx="14" fill="url(#card)" stroke={powered ? '#34d399' : '#94a3b8'} strokeWidth={powered ? 3 : 1} />
                <g
                  className="cursor-grab"
                  onPointerDown={(e) => {
                    const q = toSvg(e)
                    setCarry({ id: p.id, dx: q.x - x, dy: q.y - y })
                  }}
                >
                  <rect x={x} y={y} width={CW} height="32" fill="transparent" />
                  <PartArt good={p.good} x={x + 6} y={y + 4} size={26} />
                  <text x={x + 34} y={y + 21} fontSize={p.name.length > 16 ? 7.5 : p.name.length > 12 ? 8.5 : 11} fill="#0f172a" fontWeight="700">
                    {p.name}
                  </text>
                </g>
              </g>
            )
          })}

          {/* wires lie on top of the parts, so none of them can be hidden */}
          {links.map((k) => {
            const [a, b] = k.split('~')
            const pa = terms[a]
            const pb = terms[b]
            if (!pa || !pb) return null
            const color = showBad(k) ? WIRE.bad : WIRE[judged.role(k)]
            const d = path(pa, pb)
            const m = mid(pa, pb)
            const sel = picked === k
            return (
              <g key={k}>
                <path d={d} stroke="#000" strokeWidth="7" opacity="0.35" fill="none" pointerEvents="none" />
                <path d={d} stroke={color} strokeWidth={sel ? 6 : 4} strokeLinecap="round" fill="none" opacity="0.95" pointerEvents="none" />
                {judged.ok && (
                  <path d={d} stroke="#fff" strokeWidth="2" strokeDasharray="2 12" strokeLinecap="round" fill="none" pointerEvents="none">
                    <animate attributeName="stroke-dashoffset" from="14" to="0" dur="0.6s" repeatCount="indefinite" />
                  </path>
                )}
                <path d={d} stroke="transparent" strokeWidth="16" fill="none" className="cursor-pointer" onClick={() => setPicked(sel ? null : k)} />
                {sel && (
                  <g className="cursor-pointer" onClick={() => (setLinks(links.filter((x) => x !== k)), setPicked(null), setChecked(false))}>
                    <circle cx={m.x} cy={m.y} r="13" fill="#ef4444" stroke="#fff" strokeWidth="2" />
                    <text x={m.x} y={m.y + 4.5} textAnchor="middle" fontSize="13" fill="#fff" fontWeight="800">
                      ✕
                    </text>
                  </g>
                )}
              </g>
            )
          })}
          {ghost && terms[ghost[0]] && terms[ghost[1]] && (
            <path d={path(terms[ghost[0]], terms[ghost[1]])} stroke="#e2e8f0" strokeWidth="3" strokeDasharray="3 8" strokeLinecap="round" fill="none" pointerEvents="none">
              <animate attributeName="opacity" values="1;0.3;1" dur="1.2s" repeatCount="indefinite" />
            </path>
          )}
          {drag && terms[drag.from] && <path d={path(terms[drag.from], { x: drag.x, y: drag.y, side: null })} stroke="#fde68a" strokeWidth="3.5" strokeDasharray="7 6" strokeLinecap="round" fill="none" pointerEvents="none" />}

          {def.parts.flatMap((p) =>
            (['l', 'r'] as const).flatMap((side) =>
              (p[side] ?? []).map((t) => {
                const id = `${p.id}.${t}`
                const q = terms[id]
                const active = from === id || hover === id
                const target = !!from && terms[from]?.part !== p.id
                const color = t === '+' || t === 'V+' || t === 'VCC' ? '#ef4444' : t === '−' || t === 'GND' ? '#3b82f6' : '#d97706'
                return (
                  <g
                    key={id}
                    data-term={id}
                    className="cursor-crosshair"
                    onPointerDown={(e) => {
                      e.preventDefault()
                      e.stopPropagation()
                      setDrag({ from: id, ...toSvg(e) })
                    }}
                  >
                    <circle cx={q.x} cy={q.y} r="17" fill="transparent" />
                    {target && <circle cx={q.x} cy={q.y} r="13" fill="none" stroke="#fde68a" strokeWidth="1.5" opacity="0.55" />}
                    <circle cx={q.x} cy={q.y} r={active ? 11 : 8.5} fill={active ? '#fbbf24' : '#f8fafc'} stroke={color} strokeWidth="3.5" />
                    <text x={q.x + (side === 'l' ? 15 : -15)} y={q.y + 4} textAnchor={side === 'l' ? 'start' : 'end'} fontSize="11" fontWeight="700" fill="#334155" pointerEvents="none">
                      {t}
                    </text>
                  </g>
                )
              }),
            ),
          )}
        </svg>
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] font-medium text-slate-500">
        {(
          [
            ['+', 'supply +'],
            ['−', 'supply −'],
            ['signal', 'signal / other'],
          ] as const
        ).map(([k, label]) => (
          <span key={k} className="flex items-center gap-1.5">
            <span className="h-1.5 w-5 rounded-full" style={{ background: WIRE[k] }} />
            {label}
          </span>
        ))}
        <span>Tap a wire to remove it · drag a part’s title to move it</span>
      </div>
    </div>
  )
}
