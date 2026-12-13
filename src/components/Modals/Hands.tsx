/** Things you do with your hand at the chemistry table: turn the burner knob, and stir by drawing circles. */
import { useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { sfx } from '../../audio/audio'

/** how far round the pointer is from the middle of the control, in radians (0 = straight up, clockwise) */
const angleIn = (e: PointerEvent) => {
  const r = e.currentTarget.getBoundingClientRect()
  return Math.atan2(e.clientX - (r.left + r.width / 2), r.top + r.height / 2 - e.clientY)
}

function Card({ title, note, onAuto, onCancel, children }: { title: string; note: string; onAuto: () => void; onCancel: () => void; children: ReactNode }) {
  return (
    <div data-hand className="pointer-events-auto flex w-60 flex-col items-center gap-2 rounded-3xl bg-slate-900/90 p-3 text-center text-white shadow-2xl ring-2 ring-amber-300/70">
      <div>
        <div className="text-sm font-extrabold">{title}</div>
        <div className="text-[11px] text-slate-300">{note}</div>
      </div>
      {children}
      <div className="flex gap-2">
        <button data-auto onClick={onAuto} className="rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold hover:bg-white/25">
          Do it for me
        </button>
        <button onClick={onCancel} className="rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold hover:bg-white/25">
          Cancel
        </button>
      </div>
    </div>
  )
}

/** the knob turns from shut (-135°) to fully open (+135°) */
const SWING = (Math.PI * 3) / 4
/** how far open counts as heating */
const HOT = 0.85

export function Knob({ onLevel, onDone, onCancel }: { onLevel: (v: number) => void; onDone: () => void; onCancel: () => void }) {
  const [v, setV] = useState(0)
  const held = useRef(false)
  const last = useRef(0)
  const at = useRef(0)
  const set = (n: number) => {
    const next = Math.max(0, Math.min(1, n))
    if (Math.floor(next * 6) !== Math.floor(at.current * 6)) sfx('switch')
    at.current = next
    setV(next)
    onLevel(next)
    if (next >= HOT) {
      held.current = false
      onDone()
    }
  }
  const down = (e: PointerEvent<HTMLDivElement>) => {
    held.current = true
    last.current = angleIn(e)
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (!held.current) return
    const a = angleIn(e)
    // the short way round, so crossing the bottom of the knob does not jump
    const d = Math.atan2(Math.sin(a - last.current), Math.cos(a - last.current))
    last.current = a
    set(at.current + d / (SWING * 2))
  }
  const key = (e: KeyboardEvent) => {
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowRight' && e.key !== 'ArrowDown' && e.key !== 'ArrowLeft') return
    e.preventDefault()
    e.stopPropagation()
    set(at.current + (e.key === 'ArrowUp' || e.key === 'ArrowRight' ? 0.15 : -0.15))
  }
  return (
    <Card title="Light the burner" note="Turn the knob to the right until the flame is strong." onAuto={() => set(1)} onCancel={onCancel}>
      <div data-knob role="slider" tabIndex={0} aria-label="Burner knob" aria-valuenow={Math.round(v * 100)} onKeyDown={key} onPointerDown={down} onPointerMove={move} onPointerUp={() => (held.current = false)} className="relative h-32 w-32 cursor-grab touch-none select-none rounded-full active:cursor-grabbing" style={{ background: `conic-gradient(from -135deg, #fb923c ${v * 270}deg, #334155 ${v * 270}deg 270deg, transparent 270deg)` }}>
        <div className="absolute inset-3 rounded-full bg-gradient-to-b from-slate-200 to-slate-500 shadow-lg" style={{ transform: `rotate(${-135 + v * 270}deg)` }}>
          <span className="absolute top-2 left-1/2 h-6 w-2 -translate-x-1/2 rounded-full bg-rose-600" />
        </div>
      </div>
    </Card>
  )
}

/** full circles of the spoon that mix the beaker */
const TURNS = 2

export function StirPad({ onStir, onDone, onCancel }: { onStir: (angle: number, halves: number) => void; onDone: () => void; onCancel: () => void }) {
  const [spun, setSpun] = useState(0)
  const [spot, setSpot] = useState(0)
  const held = useRef(false)
  const last = useRef(0)
  const total = useRef(0)
  const add = (d: number, angle: number) => {
    const before = Math.floor(total.current / Math.PI)
    total.current += Math.abs(d)
    const halves = Math.floor(total.current / Math.PI)
    if (halves !== before) sfx('splash')
    setSpot(angle)
    setSpun(Math.min(1, total.current / (TURNS * Math.PI * 2)))
    onStir(angle, halves)
    if (total.current >= TURNS * Math.PI * 2) {
      held.current = false
      onDone()
    }
  }
  return (
    <Card title="Stir the beaker" note="Hold and draw circles with your finger or mouse." onAuto={() => add(TURNS * Math.PI * 2, 0)} onCancel={onCancel}>
      <div
        data-stirpad
        onPointerDown={(e) => {
          held.current = true
          last.current = angleIn(e)
          e.currentTarget.setPointerCapture(e.pointerId)
        }}
        onPointerMove={(e) => {
          if (!held.current) return
          const a = angleIn(e)
          const d = Math.atan2(Math.sin(a - last.current), Math.cos(a - last.current))
          last.current = a
          add(d, a)
        }}
        onPointerUp={() => (held.current = false)}
        className="relative h-36 w-36 cursor-grab touch-none select-none rounded-full active:cursor-grabbing"
        style={{ background: `conic-gradient(#22d3ee ${spun * 360}deg, #334155 ${spun * 360}deg)` }}
      >
        <div className="absolute inset-2.5 rounded-full bg-slate-800" />
        <span className="absolute h-7 w-7 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-white bg-cyan-400 shadow-lg" style={{ left: `${50 + Math.sin(spot) * 34}%`, top: `${50 - Math.cos(spot) * 34}%` }} />
      </div>
    </Card>
  )
}
