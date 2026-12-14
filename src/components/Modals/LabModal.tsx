import { useEffect, useRef, useState } from 'react'
import { useGame } from '../../state/gameStore'
import { sfx } from '../../audio/audio'
import { ACTIONS, ALKALI, EXPERIMENTS, EXPERIMENT_COINS, lasting, GROUPS, REACTIVE, SUB, SUBSTANCES, colorOf, findExperiment, needsWasteJar, phOf, unsafe, unsafeMix, stagesOf, formulaOf, hazardOf, HAZARD_LABEL, type Hazard, type Action, type Experiment, type Fx, type Substance } from '../../state/lab'
import { Icon } from '../UI/Icons'
import { Jar, SafetyArt } from '../art/LabArt'
import { LabBook } from './LabBook'
import { Knob, StirPad } from './Hands'
import { useSeated } from './seated'
import { motion } from 'framer-motion'
import { BEAKER, Lab3D, STAND, type Pour } from '../studio/Lab3D'
import { LabTools, TOOL_SPOTS } from '../studio/LabTools'
import { BENCH_Y, Studio, gesture, useAnchors, type Gesture, type ViewId } from '../studio/Studio'

const GEAR = [
  { id: 'goggles', name: 'Safety goggles', why: 'Protect your eyes from splashes.' },
  { id: 'gloves', name: 'Gloves', why: 'Keep chemicals off your skin.' },
  { id: 'coat', name: 'Lab coat', why: 'Protects your clothes and arms.' },
] as const
const PH_COLORS = ['#dc2626', '#ef4444', '#f97316', '#fb923c', '#facc15', '#d9f99d', '#86efac', '#22c55e', '#14b8a6', '#06b6d4', '#3b82f6', '#6366f1', '#7c3aed', '#6d28d9', '#4c1d95']
/** most things the beaker holds */
const FULL = 5

let pours = 0
const HAZARD_TONE: Record<Hazard, string> = { safe: 'bg-emerald-400', care: 'bg-amber-400', teacher: 'bg-rose-500' }

/** a running commentary of what there is to see, one line at a time */
function Observe({ exp }: { exp: Experiment }) {
  const stages = stagesOf(exp)
  const [shown, setShown] = useState(1)
  useEffect(() => {
    const timers = stages.slice(1).map(([at], i) => window.setTimeout(() => setShown(i + 2), at * 1000))
    return () => timers.forEach((t) => window.clearTimeout(t))
    // the stages only depend on which experiment this is
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exp.id])
  return (
    <div data-observe className="pointer-events-none absolute top-11 left-2 w-56 max-w-[45%] rounded-2xl bg-slate-900/85 p-2.5">
      <div className="text-[10px] font-extrabold tracking-wide text-cyan-300 uppercase">What you see</div>
      <ol className="mt-1 space-y-1">
        {stages.slice(0, shown).map(([, text], i) => (
          <li key={text} className={`flex gap-1.5 text-[11px] leading-snug ${i === shown - 1 ? 'font-bold text-white' : 'text-slate-400'}`}>
            <span className="text-cyan-400">{i + 1}.</span>
            {text}
          </li>
        ))}
      </ol>
    </div>
  )
}
/** the three answers in an order that stays the same for this experiment */
const shuffled = (e: Experiment) => {
  const n = [...e.id].reduce((a, c) => a + c.charCodeAt(0), 0) % 3
  const list = [1, 2, 3].map((i) => [e.quiz[i as 1], i] as const)
  return [...list.slice(n), ...list.slice(0, n)]
}

/** dressed once, ready for the rest of the visit */
let dressed = false

function Gear({ onReady }: { onReady: () => void }) {
  const [on, setOn] = useState<string[]>([])
  const all = on.length === GEAR.length
  return (
    <div className="flex h-full items-center justify-center overflow-y-auto p-4">
      <div className="w-full max-w-2xl text-center">
        <h2 className="text-2xl font-extrabold text-white">Safety first</h2>
        <p className="mt-1 text-sm text-slate-300">No scientist starts an experiment without protection. Put on all three.</p>
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          {GEAR.map((g) => {
            const worn = on.includes(g.id)
            return (
              <button key={g.id} data-gear={g.id} onClick={() => (sfx('plant'), setOn(worn ? on : [...on, g.id]))} className={`rounded-2xl border-2 p-4 transition ${worn ? 'border-emerald-400 bg-emerald-500/15' : 'border-slate-700 bg-slate-800 hover:border-cyan-400'}`}>
                <SafetyArt kind={g.id} className="mx-auto h-24 w-24" />
                <div className="mt-2 text-sm font-bold text-white">{g.name}</div>
                <div className="text-xs text-slate-400">{g.why}</div>
                <div className={`mt-2 text-xs font-extrabold ${worn ? 'text-emerald-300' : 'text-cyan-300'}`}>{worn ? '✓ On' : 'Tap to wear'}</div>
              </button>
            )
          })}
        </div>
        <button disabled={!all} onClick={onReady} className={`mt-5 rounded-2xl px-8 py-3 text-base font-extrabold ${all ? 'bg-emerald-500 text-white hover:bg-emerald-600' : 'cursor-not-allowed bg-slate-800 text-slate-500'}`}>
          Enter the lab
        </button>
      </div>
    </div>
  )
}

function Lab() {
  const lab = useGame((s) => s.wallet.lab)
  const done = EXPERIMENTS.filter((e) => lab.includes(e.id)).map((e) => e.id)
  const discover = useGame((s) => s.labDiscover)
  const answer = useGame((s) => s.labQuiz)
  const [items, setItems] = useState<string[]>([])
  const [action, setAction] = useState<Action | undefined>()
  const [exp, setExp] = useState<Experiment | undefined>()
  /** the last thing that really happened in this beaker: what it left behind stays */
  const [kept, setKept] = useState<Experiment | undefined>()
  const [fresh, setFresh] = useState(false)
  const [warn, setWarn] = useState<string | null>(null)
  const [strip, setStrip] = useState(false)
  const [picked, setPicked] = useState<number | null>(null)
  const [folded, setFolded] = useState(false)
  const [view, setView] = useState<ViewId>('front')
  const [move, setMove] = useState<Gesture | null>(null)
  const [pour, setPour] = useState<Pour | null>(null)
  const [notes, setNotes] = useState(false)
  const [shelf, setShelf] = useState<(typeof GROUPS)[number]>(GROUPS[0])
  const [find, setFind] = useState('')
  const [about, setAbout] = useState<Substance>(SUB.water as Substance)
  /** how many experiments have been shown, so the commentary starts again each time */
  const [shows, setRun] = useState(0)
  const q = find.trim().toLowerCase()
  const jars = SUBSTANCES.filter((s) => (q ? s.name.toLowerCase().includes(q) : s.group === shelf))
  /** an experiment being set up step by step */
  const [mission, setMission] = useState<Experiment | null>(null)
  const anchors = useAnchors()
  /** a jar being carried from the shelf to the bench */
  const [carry, setCarry] = useState<{ sub: Substance; x: number; y: number; pour: number } | null>(null)
  const carried = useRef(false)
  /** the ring over the beaker where a carried jar is tipped */
  const mouth = useRef<HTMLDivElement | null>(null)
  /** what the student's own hand is busy doing */
  const [hand, setHand] = useState<'heat' | 'stir' | null>(null)
  const [turned, setTurned] = useState(0)
  const [spoon, setSpoon] = useState<number | undefined>()
  const halves = useRef(0)

  const missing = mission?.needs.find((n) => !n.split('|').some((i) => items.includes(i)))
  const wantSub = missing?.split('|')[0]
  const wantAction = mission && !missing && mission.action !== action ? mission.action : undefined
  const complete = !!mission && exp?.id === mission.id
  const nextMission = () => {
    const open = [...EXPERIMENTS].sort((a, b) => a.level - b.level).filter((e) => !done.includes(e.id) && e.id !== mission?.id)
    return open[0] ?? EXPERIMENTS[(EXPERIMENTS.findIndex((e) => e.id === mission?.id) + 1) % EXPERIMENTS.length]
  }
  // open the shelf that holds the next thing needed
  useEffect(() => {
    if (!wantSub) return
    setShelf(SUB[wantSub].group)
    setFind('')
    setAbout(SUB[wantSub])
  }, [wantSub])
  useEffect(() => {
    for (const [id, [x, z]] of Object.entries(TOOL_SPOTS)) anchors.current.points.set(id, [x, BENCH_Y, z + 0.17])
    anchors.current.points.set('mouth', [BEAKER[0], BEAKER[1] + 0.34, BEAKER[2]])
  }, [anchors])

  /** carry a jar with a finger or the mouse, and hold it over the beaker until it has poured */
  const lift = (s: Substance, down: React.PointerEvent) => {
    const start = { x: down.clientX, y: down.clientY }
    carried.current = false
    const at = { x: start.x, y: start.y, pour: 0 }
    let tick = 0
    const over = () => {
      const r = mouth.current?.getBoundingClientRect()
      return !!r && Math.hypot(at.x - (r.left + r.width / 2), at.y - (r.top + r.height / 2)) < Math.max(70, r.width)
    }
    const move = (e: PointerEvent) => {
      if (!carried.current && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 8) return
      if (!carried.current) {
        carried.current = true
        // the jar fills the beaker only while it is held over it
        tick = window.setInterval(() => {
          at.pour = over() ? at.pour + 0.06 : Math.max(0, at.pour - 0.12)
          if (at.pour >= 1) {
            stop()
            addRef.current(s)
          } else setCarry({ sub: s, ...at })
        }, 60)
      }
      at.x = e.clientX
      at.y = e.clientY
      setCarry({ sub: s, ...at })
    }
    const stop = () => {
      window.clearInterval(tick)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      setCarry(null)
    }
    const up = () => {
      stop()
      if (carried.current && at.pour > 0) setWarn('Keep holding the jar over the beaker until the ring is full.')
      else if (carried.current) setWarn('Hold the jar over the beaker to pour it in, or just tap the jar.')
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
  }

  // what the beaker will do once the character has finished pouring or stirring
  const pending = useRef<{ run: () => void; timer: number } | null>(null)
  const contents = useRef<string[]>([])
  const finish = () => {
    const p = pending.current
    if (!p) return
    window.clearTimeout(p.timer)
    pending.current = null
    p.run()
  }
  useEffect(() => () => window.clearTimeout(pending.current?.timer), [])

  const putDown = () => {
    setHand(null)
    setSpoon(undefined)
  }
  /** see what the beaker does now */
  const react = (next: string[], act: Action | undefined, after: number) => {
    finish()
    contents.current = next
    setExp(undefined)
    setFresh(false)
    setPicked(null)
    const run = () => {
      const e = findExperiment(next, act)
      setItems(next)
      setAction(act)
      setExp(e)
      // salt and sand can be wetted again; everything else stays as it was made
      setKept((k) => e ?? (!act && lasting(k).some((f) => f === 'crystals' || f === 'filtered') ? undefined : k))
      if (e?.id === 'pop') sfx('pop')
      setFolded(false)
      setRun((n) => n + 1)
      setFresh(!!e && discover(e.id))
      if (e) {
        sfx('splash')
        setMove(gesture('cheer'))
      }
    }
    pending.current = { run, timer: window.setTimeout(finish, after) }
  }
  const add = (s: Substance) => {
    putDown()
    setStrip(false)
    setAbout(s)
    if (contents.current.includes(s.id)) return setWarn(`${s.name} is already in the beaker.`)
    if (contents.current.length >= FULL) return setWarn('The beaker is full. Empty it to start a new experiment.')
    const no = unsafeMix([...contents.current, s.id])
    if (no) return (sfx('wrong'), setWarn(no))
    setWarn(REACTIVE.includes(s.id) ? `Teacher demonstration: real ${s.name.toLowerCase()} is only handled by a teacher, with tongs, behind a safety screen. Never touch it.` : null)
    sfx('plant')
    setPour({ sub: s.id, id: ++pours })
    setMove(gesture('pour'))
    react([...contents.current, s.id], undefined, 850)
  }
  const addRef = useRef(add)
  useEffect(() => {
    addRef.current = add
  })
  const act = (a: Action, byHand = false) => {
    if (!contents.current.length) return setWarn('Put something in the beaker first.')
    const stop = unsafe(contents.current, a)
    if (stop) return (sfx('wrong'), setWarn(stop))
    const spent = contents.current.find((i) => REACTIVE.includes(i))
    if (spent && contents.current.includes('water')) return setWarn(`The ${SUB[spent].name.toLowerCase()} has all reacted. Empty the beaker to try again.`)
    setWarn(null)
    // the burner and the spoon are the student's to work
    if (!byHand && (a === 'heat' || a === 'stir')) {
      setStrip(false)
      setExp(undefined)
      setAction(undefined)
      setTurned(0)
      halves.current = 0
      setHand(a)
      return
    }
    putDown()
    setPour(null)
    setMove(gesture(a === 'stir' || a === 'magnet' ? 'stir' : 'reach'))
    setStrip(false)
    setItems(contents.current)
    setAction(a)
    react(contents.current, a, 1100)
  }
  const empty = () => {
    putDown()
    finish()
    setWarn(needsWasteJar(contents.current) ? 'Poured into the chemical waste jar. Lab chemicals never go down the sink.' : null)
    contents.current = []
    setItems([])
    setAction(undefined)
    setExp(undefined)
    setKept(undefined)
    setFresh(false)
    setStrip(false)
    setPour(null)
  }

  const ph = phOf(items)
  const boils = !exp && action === 'heat' && items.some((i) => !SUB[i].solid || i === 'ice')
  const fx: Fx[] = exp ? (exp.fx ?? []) : [...lasting(kept), ...(boils ? (['steam', 'bubbles'] as const) : [])]
  const look = exp ?? kept
  // an indicator in the water tells of the base a metal leaves there
  const indicator = items.some((i) => [...REACTIVE, 'calcium'].includes(i)) ? items.find((i) => i in ALKALI) : undefined
  const tint = (look && indicator ? ALKALI[indicator] : look?.color) ?? colorOf(items)
  const nothing = !exp && !!action && items.length > 0
  const nothingSays =
    action === 'magnet'
      ? fx.includes('char')
        ? 'The magnet cannot pull the iron out: it is part of a new substance now.'
        : items.includes('filings')
          ? 'The magnet lifts the iron filings out.'
          : items.includes('nail')
            ? 'The iron nail jumps to the magnet.'
            : 'Nothing here is pulled by the magnet.'
      : boils
        ? 'It boils, but nothing new is made.'
        : 'Nothing new happens. Try another mix, or another action.'
  const temp = exp?.temp ?? (action === 'heat' && items.length ? (boils ? 100 : 150) : items.includes('ice') ? 0 : 25)

  return (
    <div className="flex h-full min-h-0 flex-col overflow-y-auto lg:flex-row lg:overflow-hidden">
      {/* the shelf */}
      <aside className="order-2 flex shrink-0 flex-col bg-slate-800/70 p-3 lg:order-1 lg:w-72 lg:min-h-0">
        <input value={find} onChange={(e) => setFind(e.target.value)} onKeyDown={(e) => e.stopPropagation()} placeholder={`Search ${SUBSTANCES.length} chemicals…`} className="w-full rounded-xl bg-slate-900 px-3 py-2 text-sm text-white outline-none placeholder:text-slate-500 focus:ring-2 focus:ring-cyan-400" />
        <div className="my-2 flex gap-1 overflow-x-auto lg:flex-wrap">
          {GROUPS.map((g) => (
            <button key={g} data-shelf={g} onClick={() => (setShelf(g), setFind(''))} className={`shrink-0 rounded-lg px-2.5 py-1.5 text-[11px] font-extrabold whitespace-nowrap ${shelf === g && !q ? 'bg-cyan-400 text-slate-900' : 'bg-slate-900 text-slate-300 hover:bg-slate-700'}`}>
              {g}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-4 content-start gap-1.5 sm:grid-cols-6 lg:min-h-0 lg:flex-1 lg:grid-cols-3 lg:overflow-y-auto">
          {jars.map((s) => (
            <button key={s.id} data-sub={s.id} onPointerEnter={() => setAbout(s)} onFocus={() => setAbout(s)} onPointerDown={(ev) => lift(s, ev)} onClick={() => !carried.current && add(s)} className={`${wantSub === s.id ? 'animate-pulse ring-4 ring-amber-300' : ''} relative touch-pan-y select-none rounded-xl p-1.5 text-center transition hover:bg-slate-700 active:scale-95 ${items.includes(s.id) ? 'bg-cyan-500/25 ring-2 ring-cyan-400' : 'bg-slate-800'}`}>
              <span className="block touch-none">
                <Jar sub={s} className="mx-auto h-11 w-11" />
              </span>
              <div className="mt-0.5 text-[10px] leading-tight font-semibold text-slate-200">{s.name}</div>
              <span className={`absolute top-1 right-1 h-2 w-2 rounded-full ${HAZARD_TONE[hazardOf(s.id)]}`} aria-label={HAZARD_LABEL[hazardOf(s.id)]} />
            </button>
          ))}
          {!jars.length && <div className="col-span-full py-4 text-center text-xs text-slate-400">No chemical by that name.</div>}
        </div>
        {/* what the jar under the pointer is */}
        <div data-about className="mt-2 flex gap-2.5 rounded-xl bg-slate-900 p-2.5">
          <Jar sub={about} className="h-14 w-14 shrink-0" />
          <div className="min-w-0">
            <div className="text-xs font-extrabold text-white">{about.name}</div>
            <div className="font-mono text-[11px] text-cyan-300">{formulaOf(about.id)}</div>
            <p className="mt-0.5 text-[11px] leading-snug text-slate-300">{about.note}</p>
            <div className="mt-1 flex flex-wrap gap-1 text-[10px] font-bold">
              <span className="flex items-center gap-1 rounded-full bg-slate-800 px-1.5 py-0.5 text-slate-200">
                <span className={`h-1.5 w-1.5 rounded-full ${HAZARD_TONE[hazardOf(about.id)]}`} />
                {HAZARD_LABEL[hazardOf(about.id)]}
              </span>
              <span className="rounded-full bg-slate-800 px-1.5 py-0.5 text-slate-200">{about.solid ? 'Solid' : 'Liquid'}</span>
              {about.pH !== undefined && <span className="rounded-full bg-slate-800 px-1.5 py-0.5 text-slate-200">pH {about.pH}</span>}
            </div>
          </div>
        </div>
      </aside>

      {/* the bench, in 3D */}
      <div className="order-1 flex min-w-0 shrink-0 flex-col lg:order-2 lg:min-h-0 lg:flex-1 lg:shrink">
        <Studio
          lab
          className="h-[46vh] shrink-0 lg:h-auto lg:min-h-0 lg:flex-1"
          views={['front', 'shoulder', 'first', 'close']}
          view={view}
          setView={setView}
          focus={[BEAKER[0], BEAKER[1] + 0.22, BEAKER[2]]}
          stand={STAND}
          action={move}
          anchors={anchors}
          overlay={
            <>
              {/* where a carried jar is held to pour */}
              <div ref={(el) => {
                mouth.current = el
                if (el) anchors.current.els.set('mouth', el)
                else anchors.current.els.delete('mouth')
              }} data-mouth className="pointer-events-none absolute top-0 left-0 h-28 w-28">
                {carry && (
                  <div className="flex h-full w-full animate-pulse items-center justify-center rounded-full border-4 border-dashed border-amber-300 bg-amber-200/15">
                    <span className="rounded-full bg-slate-900/85 px-2 py-0.5 text-[11px] font-extrabold whitespace-nowrap text-white">Hold here to pour</span>
                  </div>
                )}
              </div>
              {(Object.keys(TOOL_SPOTS) as Action[]).map((id) => (
                <div
                  key={id}
                  ref={(el) => {
                    if (el) anchors.current.els.set(id, el)
                    else anchors.current.els.delete(id)
                  }}
                  className={`pointer-events-none absolute top-0 left-0 hidden rounded px-1 text-[9px] font-bold whitespace-nowrap sm:block ${wantAction === id ? 'bg-amber-300 text-slate-900' : 'bg-slate-900/70 text-slate-200'} ${action === id ? '!hidden' : ''}`}
                >
                  {ACTIONS.find((a) => a.id === id)!.name}
                </div>
              ))}
              {/* the guided set-up */}
              {!mission && !exp && (
                <button data-guide onClick={() => (empty(), setMission(nextMission()))} className="absolute top-11 left-2 rounded-xl bg-cyan-400 px-3 py-2 text-xs font-extrabold text-slate-900 shadow-lg hover:bg-cyan-300">
                  Guide me through an experiment
                </button>
              )}
              {mission && !complete && (
                <div data-mission={mission.id} className="absolute top-11 left-2 w-60 max-w-[55%] rounded-2xl bg-white/95 p-3 shadow-xl">
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-[10px] font-extrabold tracking-wide text-cyan-700 uppercase">Set it up</div>
                    <button onClick={() => setMission(null)} aria-label="Stop the guide" className="text-slate-400 hover:text-slate-700">
                      <Icon name="x" size={12} />
                    </button>
                  </div>
                  <div className="text-xs leading-snug font-extrabold text-slate-900">{mission.ask}</div>
                  <ol className="mt-1.5 space-y-1 text-[11px] font-bold">
                    {mission.needs.map((n) => {
                      const got = n.split('|').some((i) => items.includes(i))
                      return (
                        <li key={n} className={got ? 'text-emerald-600' : missing === n ? 'text-slate-900' : 'text-slate-400'}>
                          {got ? '✓' : missing === n ? '▶' : '○'} Add {SUB[n.split('|')[0]].name.toLowerCase()}
                        </li>
                      )
                    })}
                    {mission.action && <li className={wantAction ? 'text-slate-900' : 'text-slate-400'}>{wantAction ? '▶' : '○'} {ACTIONS.find((a) => a.id === mission.action)!.name}</li>}
                  </ol>
                  <button onClick={() => (empty(), setMission(nextMission()))} className="mt-2 text-[11px] font-bold text-cyan-700 underline">
                    Try a different one
                  </button>
                </div>
              )}
              {complete && (
                <button data-next onClick={() => (empty(), setMission(nextMission()))} className="absolute bottom-12 left-1/2 -translate-x-1/2 rounded-2xl bg-cyan-400 px-5 py-2.5 text-sm font-extrabold whitespace-nowrap text-slate-900 shadow-2xl hover:bg-cyan-300">
                  Next experiment →
                </button>
              )}
              <div className="pointer-events-none absolute top-11 right-2 left-2 flex flex-wrap justify-end gap-1">
                {items.map((i) => (
                  <span key={i} className="rounded-full bg-slate-900/80 px-2.5 py-1 text-[11px] font-bold text-white">
                    {SUB[i].name} <span className="font-mono font-normal text-cyan-300">{formulaOf(i)}</span>
                  </span>
                ))}
              </div>
              <div className="pointer-events-none absolute bottom-2 left-2 rounded-xl bg-slate-900/80 px-3 py-1.5 text-xs font-bold text-white">
                Temperature <span className={temp > 40 ? 'text-rose-300' : temp < 10 ? 'text-cyan-300' : 'text-amber-200'}>{temp} °C</span>
              </div>
              <button onClick={() => setNotes(!notes)} className="absolute right-2 bottom-2 rounded-xl bg-amber-300 px-3 py-1.5 text-xs font-extrabold text-amber-950 shadow hover:bg-amber-200">
                Notebook {done.length}/{EXPERIMENTS.length}
              </button>
              {!items.length && !pour && <div className="pointer-events-none absolute inset-x-0 bottom-12 text-center text-xs font-semibold text-white/80">Tap a jar, or hold it over the beaker to pour</div>}
              <div className="pointer-events-none absolute inset-x-2 bottom-12 flex flex-col items-center gap-2">
                {warn && <div className="max-w-md rounded-2xl border border-amber-400 bg-slate-900/90 p-3 text-center text-sm font-semibold text-amber-200">{warn}</div>}
                {nothing && !warn && !pending.current && <div className="max-w-md rounded-2xl bg-slate-900/85 p-3 text-center text-sm text-slate-200">{nothingSays}</div>}
                {strip && ph !== null && (
                  <div className="w-full max-w-md rounded-2xl bg-slate-900/90 p-3">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-200">
                      <span>pH {Math.round(ph)}</span>
                      <span>{ph < 6 ? 'Acid' : ph > 7.5 ? 'Base' : 'Neutral'}</span>
                    </div>
                    <div className="mt-2 flex gap-0.5">
                      {PH_COLORS.map((c, i) => (
                        <div key={c} className="flex-1 text-center">
                          <div className={`h-5 rounded ${i === Math.round(ph) ? 'scale-y-150 ring-2 ring-white' : 'opacity-50'}`} style={{ background: c }} />
                          <div className="mt-1 text-[9px] text-slate-400">{i}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              {hand && (
                <div className="pointer-events-none absolute right-2 bottom-12 z-10">
                  {hand === 'heat' ? (
                    <Knob onLevel={setTurned} onDone={() => act('heat', true)} onCancel={putDown} />
                  ) : (
                    <StirPad
                      onStir={(angle, n) => {
                        setSpoon(angle)
                        if (n !== halves.current) setMove(gesture('stir'))
                        halves.current = n
                      }}
                      onDone={() => act('stir', true)}
                      onCancel={putDown}
                    />
                  )}
                </div>
              )}
              {exp && !(mission && !complete) && <Observe key={shows} exp={exp} />}
              {exp && folded && (
                <button onClick={() => setFolded(false)} className="absolute top-20 right-2 rounded-full bg-white px-3 py-1.5 text-xs font-extrabold text-slate-900 shadow-lg">
                  Why it happens
                </button>
              )}
              {exp && !folded && (
                <div data-result={exp.id} className="absolute top-20 right-2 max-h-[calc(100%-8.5rem)] w-72 max-w-[calc(100%-1rem)] overflow-y-auto rounded-2xl bg-white p-3.5 text-left shadow-2xl">
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-sm font-extrabold text-slate-900">{exp.name}</div>
                    <button onClick={() => setFolded(true)} aria-label="Hide result" className="text-slate-400 hover:text-slate-700">
                      <Icon name="x" size={14} />
                    </button>
                  </div>
                  {exp.demo && <span className="mt-1 mr-1 inline-block rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-extrabold text-rose-700">Teacher demonstration only</span>}
                  {fresh && <span className="mt-1 inline-block rounded-full bg-amber-300 px-2 py-0.5 text-[11px] font-extrabold text-amber-950">New! +{EXPERIMENT_COINS[exp.level]} coins</span>}
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-700">{exp.why}</p>
                  <div className="mt-2.5 border-t border-slate-100 pt-2">
                    <div className="text-xs font-extrabold text-slate-900">{exp.quiz[0]}</div>
                    <div className="mt-1.5 space-y-1">
                      {shuffled(exp).map(([text, n]) => (
                        <button
                          key={text}
                          data-answer={n === 1 ? 'right' : 'wrong'}
                          disabled={picked === 1}
                          onClick={() => {
                            setPicked(n)
                            if (n === 1) answer(exp.id)
                            else sfx('wrong')
                          }}
                          className={`w-full rounded-lg border px-2.5 py-1.5 text-left text-xs font-semibold ${picked === n ? (n === 1 ? 'border-emerald-400 bg-emerald-100 text-emerald-800' : 'border-rose-300 bg-rose-50 text-rose-600') : 'border-slate-200 text-slate-700 hover:bg-slate-50'}`}
                        >
                          {text}
                        </button>
                      ))}
                    </div>
                    {picked === 1 && <div className="mt-1.5 text-xs font-bold text-emerald-600">Correct!</div>}
                    {picked !== null && picked !== 1 && <div className="mt-1.5 text-xs font-bold text-rose-500">Not quite. Look again and try once more.</div>}
                  </div>
                </div>
              )}
            </>
          }
        >
          <LabTools used={action} wanted={wantAction} onUse={(a) => act(a)} />
          <Lab3D items={items} color={tint} fx={fx} action={action} temp={temp} pour={pour} flame={exp?.flame} deposit={look?.deposit} preheat={hand === 'heat' ? turned : undefined} stirAt={hand === 'stir' ? spoon : undefined} />
        </Studio>
        <div className="flex shrink-0 flex-wrap justify-center gap-1.5 bg-slate-900 p-2">
          {ACTIONS.map((a) => (
            <button key={a.id} data-action={a.id} title={a.hint} onClick={() => act(a.id)} className={`rounded-xl px-3 py-2 text-xs font-bold transition active:scale-95 ${action === a.id ? 'bg-amber-300 text-slate-900' : 'bg-slate-700 text-white hover:bg-slate-600'}`}>
              {a.name}
            </button>
          ))}
          <button onClick={() => (ph === null ? setWarn('pH paper needs a watery liquid to test.') : (setWarn(null), setStrip(!strip)))} className="rounded-xl border border-cyan-500 px-3 py-2 text-xs font-bold text-cyan-200 hover:bg-cyan-500/20">
            Test with pH paper
          </button>
          <button onClick={empty} disabled={!items.length && !pour} className="rounded-xl border border-slate-600 px-3 py-2 text-xs font-bold text-slate-300 hover:bg-slate-700 disabled:opacity-40">
            {needsWasteJar(items) ? 'Pour into waste jar' : 'Empty beaker'}
          </button>
        </div>
      </div>

      {notes && <LabBook done={done} onClose={() => setNotes(false)} onSetUp={(e) => (empty(), setMission(e), setNotes(false))} />}
      {carry && (
        <div data-carry className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-1/2" style={{ left: carry.x, top: carry.y }}>
          {/* the ring fills and the jar tips as it pours */}
          <div className="rounded-full p-1.5" style={{ background: carry.pour ? `conic-gradient(#fbbf24 ${carry.pour * 360}deg, rgba(15,23,42,0.6) 0deg)` : 'transparent' }}>
            <div style={{ transform: `rotate(${carry.pour * -75}deg)` }}>
              <Jar sub={carry.sub} className="h-16 w-16 drop-shadow-2xl" />
            </div>
          </div>
          {carry.pour > 0 && <span className="absolute top-full left-0 h-8 w-1.5 animate-pulse rounded-full" style={{ background: carry.sub.color }} />}
        </div>
      )}
    </div>
  )
}

export function LabModal() {
  const open = useGame((s) => s.labOpen)
  const close = useGame((s) => s.setLab)
  const coins = useGame((s) => s.wallet.coins)
  const table = useGame((s) => s.table)
  const [ready, setReady] = useState(dressed)
  const arrive = useSeated()
  if (!open) return null
  return (
    <motion.div {...arrive} className={`pointer-events-auto absolute inset-0 z-40 flex flex-col ${ready ? 'bg-slate-900' : 'bg-slate-900/55 backdrop-blur-[2px]'}`} role="dialog" aria-label="Chemistry Research Centre">
      <header className="flex items-center justify-between gap-2 border-b border-slate-700 px-4 py-2.5">
        <div className="min-w-0">
          <div className="truncate text-base font-extrabold text-white">Chemistry Research Centre · Table {table}</div>
          <div className="truncate text-xs text-slate-400">Mix, test and discover. Real chemicals need a grown-up: only try kitchen ones at home, with permission.</div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <div className="flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-sm font-bold text-amber-800">
            <Icon name="coin" size={14} />
            {coins}
          </div>
          <button onClick={() => close(false)} className="flex h-8 w-8 items-center justify-center rounded-full text-slate-300 hover:bg-slate-700" aria-label="Close">
            <Icon name="x" size={16} />
          </button>
        </div>
      </header>
      <div className="min-h-0 flex-1">{ready ? <Lab /> : <Gear onReady={() => ((dressed = true), setReady(true))} />}</div>
    </motion.div>
  )
}
