import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useStory } from '../../state/story'
import { PUZZLES, traceBeam, type MirrorDef, type PuzzleDef } from '../../state/puzzles'
import { watcherDials } from '../../state/storySites'
import { useSettings } from '../../state/settings'
import { sfx } from '../../audio/audio'

type Of<T extends PuzzleDef['type']> = Extract<PuzzleDef, { type: T }>
interface Play<T extends PuzzleDef['type']> {
  def: Of<T>
  /** call with whether the answer is right */
  check: (right: boolean) => void
}

const TILE = 'rounded-xl border-2 px-2 py-2 text-center font-sans transition active:scale-95'
const IDLE = 'border-stone-700 bg-stone-800 hover:border-amber-400'
const PICKED = 'border-amber-400 bg-amber-900/50'

function CheckButton({ onClick, label = 'Try it', disabled }: { onClick: () => void; label?: string; disabled?: boolean }) {
  return (
    <button onClick={onClick} disabled={disabled} className="mt-3 w-full rounded-xl bg-amber-500 py-2.5 font-sans text-sm font-extrabold text-stone-950 hover:bg-amber-400 disabled:opacity-40">
      {label}
    </button>
  )
}

function Wheels({ def, check }: Play<'wheels'>) {
  const [at, setAt] = useState(() => def.wheels.map(() => 0))
  const turn = (i: number, by: number) => {
    sfx('switch')
    setAt((a) => a.map((v, j) => (j === i ? (v + by + def.wheels[i].length) % def.wheels[i].length : v)))
  }
  return (
    <>
      <div className="flex justify-center gap-2">
        {def.wheels.map((w, i) => (
          <div key={i} className="flex flex-col items-center gap-1">
            <button aria-label={`Letter ${i + 1} up`} onClick={() => turn(i, -1)} className={`${TILE} ${IDLE} w-12`}>▲</button>
            <div aria-live="polite" className="flex h-14 w-12 items-center justify-center rounded-lg border-2 border-amber-500 bg-stone-950 text-3xl font-extrabold text-amber-200">{w[at[i]]}</div>
            <button aria-label={`Letter ${i + 1} down`} onClick={() => turn(i, 1)} className={`${TILE} ${IDLE} w-12`}>▼</button>
          </div>
        ))}
      </div>
      <CheckButton label="Try the lock" onClick={() => check(def.wheels.map((w, i) => w[at[i]]).join('') === def.answer)} />
    </>
  )
}

const ARROWS = ['⬆️', '➡️', '⬇️', '⬅️']

function Dials({ def, check }: Play<'dials'>) {
  const [vals, setVals] = useState(() => [...watcherDials])
  const turn = (i: number) => {
    sfx('switch')
    const next = vals.map((v, j) => (j === i ? (v + 1) % def.choices.length : v))
    watcherDials.splice(0, next.length, ...next) // the guardians in the plaza turn with you
    setVals(next)
  }
  return (
    <>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {def.dials.map((d, i) => (
          <button key={d.id} onClick={() => turn(i)} className={`${TILE} ${IDLE}`}>
            <div className="text-3xl">{d.icon}</div>
            <div className="text-[11px] text-stone-300">{d.label}</div>
            <div className="mt-1 text-sm font-bold text-amber-200">{ARROWS[vals[i]]} {def.choices[vals[i]]}</div>
          </button>
        ))}
      </div>
      <p className="mt-2 text-center font-sans text-[11px] text-stone-400">Tap a guardian to rotate its dial.</p>
      <CheckButton label="Lock them in place" onClick={() => check(def.answer.every((a, i) => vals[i] === a))} />
    </>
  )
}

function Sequence({ def, check }: Play<'sequence'>) {
  const [order, setOrder] = useState<string[]>([])
  const press = (id: string) => {
    if (order.includes(id)) return
    sfx('switch')
    const next = [...order, id]
    if (next.length < def.answer.length) return setOrder(next)
    const right = def.answer.every((a, i) => next[i] === a)
    setOrder(right ? next : [])
    check(right)
  }
  return (
    <>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {def.tiles.map((t) => {
          const n = order.indexOf(t.id)
          return (
            <button key={t.id} onClick={() => press(t.id)} className={`${TILE} ${n >= 0 ? PICKED : IDLE} relative`}>
              {n >= 0 && <span className="absolute top-1 left-1 flex h-5 w-5 items-center justify-center rounded-full bg-amber-400 text-[11px] font-extrabold text-stone-950">{n + 1}</span>}
              <div className="text-3xl">{t.icon}</div>
              <div className="text-[11px] leading-tight text-stone-200">{t.label}</div>
            </button>
          )
        })}
      </div>
      <button onClick={() => setOrder([])} disabled={!order.length} className="mt-2 w-full rounded-lg py-1.5 font-sans text-xs text-stone-300 hover:bg-white/10 disabled:opacity-30">
        ↺ Start the order again
      </button>
    </>
  )
}

function Mirrors({ def, check }: { def: MirrorDef; check: (right: boolean) => void }) {
  const [angles, setAngles] = useState(() => def.mirrors.map((m) => m.start))
  const { path, hit } = traceBeam(def, angles)
  useEffect(() => {
    if (!hit) return
    const t = window.setTimeout(() => check(true), 900)
    return () => window.clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hit])
  const lit = new Set(path.map((p) => `${p.r},${p.c}`))
  return (
    <div className="flex items-center justify-center gap-1">
      <div className="flex flex-col gap-1">
        {Array.from({ length: def.size }, (_, r) => (
          <span key={r} className="flex h-11 w-7 items-center justify-center text-xl sm:h-12">{r === def.entryRow ? '☀️' : ''}</span>
        ))}
      </div>
      <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${def.size}, minmax(0, 1fr))` }}>
        {Array.from({ length: def.size * def.size }, (_, n) => {
          const r = Math.floor(n / def.size)
          const c = n % def.size
          const i = def.mirrors.findIndex((m) => m.r === r && m.c === c)
          const rock = def.rocks.some(([a, b]) => a === r && b === c)
          const goal = def.target.r === r && def.target.c === c
          const on = lit.has(`${r},${c}`)
          return (
            <button
              key={n}
              disabled={i < 0 || hit}
              aria-label={i >= 0 ? `Mirror, row ${r + 1}, column ${c + 1}, leaning ${angles[i] === '/' ? 'right' : 'left'}${on ? ', lit' : ''}` : rock ? 'Rock' : goal ? 'The stone' : undefined}
              onClick={() => {
                sfx('switch')
                setAngles((a) => a.map((v, j) => (j === i ? (v === '/' ? '\\' : '/') : v)))
              }}
              className={`relative flex h-11 w-11 items-center justify-center rounded-lg border-2 text-xl sm:h-12 sm:w-12 ${on ? 'border-yellow-300 bg-yellow-500/40' : i >= 0 ? 'border-amber-800 bg-stone-800 hover:border-amber-400' : 'border-stone-800 bg-stone-950'}`}
            >
              {i >= 0 && <span className="absolute h-1.5 w-12 rounded-full bg-gradient-to-r from-amber-600 to-amber-300" style={{ transform: `rotate(${angles[i] === '/' ? -45 : 45}deg)` }} />}
              {rock && '🪨'}
              {goal && (hit ? '✨' : '🗿')}
            </button>
          )
        })}
      </div>
    </div>
  )
}

function Pick({ def, check }: Play<'pick'>) {
  const [on, setOn] = useState<string[]>([])
  return (
    <>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {def.tiles.map((t) => (
          <button
            key={t.id}
            aria-pressed={on.includes(t.id)}
            onClick={() => {
              sfx('switch')
              setOn((o) => (o.includes(t.id) ? o.filter((x) => x !== t.id) : [...o, t.id]))
            }}
            className={`${TILE} ${on.includes(t.id) ? PICKED : IDLE}`}
          >
            <div className="text-3xl">{t.icon}</div>
            <div className="text-[11px] text-stone-200">{t.label}</div>
          </button>
        ))}
      </div>
      <CheckButton label={`Wake the stones (${on.length}/${def.answer.length})`} disabled={on.length !== def.answer.length} onClick={() => check(def.answer.every((a) => on.includes(a)))} />
    </>
  )
}

function Plates({ def, check }: Play<'plates'>) {
  // 0 = still on the floor, 1 = left plate, 2 = right plate
  const [at, setAt] = useState(() => def.weights.map(() => 0))
  const load = (side: number) => def.weights.reduce((sum, w, i) => sum + (at[i] === side ? w : 0), 0)
  const left = load(1)
  const right = load(2)
  const tilt = Math.max(-10, Math.min(10, (right - left) * 1.5))
  const placed = at.every((a) => a > 0)
  return (
    <>
      <div className="relative mx-auto mb-3 h-20 max-w-xs font-sans" aria-live="polite">
        <div className="absolute inset-x-0 top-6 flex justify-between border-t-4 border-amber-700 transition-transform duration-300" style={{ transform: `rotate(${tilt}deg)` }}>
          {[left, right].map((v, i) => (
            <div key={i} className="-mt-1 w-24 rounded-b-xl bg-stone-700 py-2 text-center text-xs">
              {i ? 'Right' : 'Left'} plate: <b className="text-base text-amber-200">{v}</b>
            </div>
          ))}
        </div>
        <div className="absolute top-8 left-1/2 h-0 w-0 -translate-x-1/2 border-x-[14px] border-b-[40px] border-x-transparent border-b-stone-600" />
      </div>
      <div className="grid grid-cols-3 gap-2">
        {def.weights.map((w, i) => (
          <button
            key={w}
            aria-label={`Stone ${w}, ${['on the floor', 'on the left plate', 'on the right plate'][at[i]]}`}
            onClick={() => {
              sfx('switch')
              setAt((a) => a.map((v, j) => (j === i ? (v + 1) % 3 : v)))
            }}
            className={`${TILE} ${at[i] ? PICKED : IDLE}`}
          >
            <div className="text-xl font-extrabold text-amber-100">🪨 {w}</div>
            <div className="text-[10px] text-stone-300">{['On the floor', '⬅ Left plate', 'Right plate ➡'][at[i]]}</div>
          </button>
        ))}
      </div>
      <p className="mt-2 text-center font-sans text-[11px] text-stone-400">Tap a stone to move it: left, right, then back to the floor.</p>
      <CheckButton label="Release the plates" disabled={!placed} onClick={() => check(left === right)} />
    </>
  )
}

function Questions({ def, check }: Play<'questions'>) {
  const [i, setI] = useState(0)
  const q = def.questions[i]
  return (
    <div className="font-sans">
      <p className="mb-1 text-[11px] font-bold text-amber-400">Promise {i + 1} of {def.questions.length}</p>
      <p className="mb-2 text-sm font-bold">{q.q}</p>
      <div className="space-y-2">
        {q.options.map((o, n) => (
          <button
            key={`${i}-${o}`}
            onClick={() => {
              if (n !== q.answer) return check(false)
              if (i + 1 < def.questions.length) {
                sfx('correct')
                setI(i + 1)
              } else check(true)
            }}
            className={`${TILE} ${IDLE} w-full text-left text-sm`}
          >
            {o}
          </button>
        ))}
      </div>
    </div>
  )
}

function Body({ def, check }: { def: PuzzleDef; check: (right: boolean) => void }) {
  switch (def.type) {
    case 'wheels':
      return <Wheels def={def} check={check} />
    case 'dials':
      return <Dials def={def} check={check} />
    case 'sequence':
      return <Sequence def={def} check={check} />
    case 'mirrors':
      return <Mirrors def={def} check={check} />
    case 'pick':
      return <Pick def={def} check={check} />
    case 'plates':
      return <Plates def={def} check={check} />
    case 'questions':
      return <Questions def={def} check={check} />
  }
}

function Window({ puzzle }: { puzzle: keyof typeof PUZZLES }) {
  const close = useStory((s) => s.closePuzzle)
  const solve = useStory((s) => s.solvePuzzle)
  const calm = useSettings((s) => s.access.reducedMotion)
  const [misses, setMisses] = useState(0)
  const [hintOn, setHintOn] = useState(false)
  const card = useRef<HTMLDivElement>(null)
  const def = PUZZLES[puzzle]
  const check = (right: boolean) => {
    if (right) return solve(puzzle)
    sfx('wrong')
    // a little shake, without remounting the puzzle (so the player's answer stays put)
    if (!calm) card.current?.animate([{ translate: '0' }, { translate: '-10px' }, { translate: '9px' }, { translate: '-5px' }, { translate: '0' }], { duration: 350 })
    setMisses((m) => m + 1)
  }
  return (
    <motion.div className="pointer-events-auto absolute inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-2 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <div
        ref={card}
        className="max-h-[94vh] w-full max-w-md overflow-y-auto rounded-2xl border-2 border-amber-600/60 bg-stone-900 p-3 font-serif text-stone-100 shadow-2xl sm:p-4"
        role="dialog"
        aria-modal="true"
        aria-label={def.title}
      >
        <div className="mb-2 flex items-start justify-between gap-2 border-b border-amber-600/30 pb-2">
          <h2 className="text-lg font-bold text-amber-300">{def.title}</h2>
          <button onClick={close} aria-label="Close puzzle" className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-stone-400 hover:bg-stone-800">✕</button>
        </div>
        <p className="mb-3 rounded-xl bg-amber-950/40 p-2.5 text-sm leading-snug text-amber-100 italic">{def.clue}</p>
        <Body def={def} check={check} />
        <div className="mt-2 min-h-5 text-center font-sans text-xs" aria-live="polite">
          {misses > 0 && <p className="text-rose-300">Not yet. Read the clue again.</p>}
          {hintOn ? (
            <p className="mt-1 text-sky-200">💡 {def.hint}</p>
          ) : (
            misses >= 2 && <button onClick={() => setHintOn(true)} className="mt-1 rounded-lg px-2 py-1 font-bold text-sky-300 hover:bg-white/10">💡 Show a hint</button>
          )}
        </div>
      </div>
    </motion.div>
  )
}

export function PuzzleModal() {
  const puzzle = useStory((s) => s.openPuzzle)
  return <AnimatePresence>{puzzle && <Window key={puzzle} puzzle={puzzle} />}</AnimatePresence>
}
