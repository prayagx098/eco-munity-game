import { useState } from 'react'
import { useGame } from '../../state/gameStore'
import { sfx } from '../../audio/audio'
import { ACTIONS, EXPERIMENTS, EXPERIMENT_COINS, SUB, SUBSTANCES, colorOf, findExperiment, needsWasteJar, phOf, unsafe, type Action, type Experiment, type Fx, type Substance } from '../../state/lab'
import { Icon } from '../UI/Icons'
import { Beaker, Jar, SafetyArt } from '../art/LabArt'

const GEAR = [
  { id: 'goggles', name: 'Safety goggles', why: 'Protect your eyes from splashes.' },
  { id: 'gloves', name: 'Gloves', why: 'Keep chemicals off your skin.' },
  { id: 'coat', name: 'Lab coat', why: 'Protects your clothes and arms.' },
] as const
const GROUPS = ['Kitchen liquids', 'Powders & solids', 'Lab bottles'] as const
const PH_COLORS = ['#dc2626', '#ef4444', '#f97316', '#fb923c', '#facc15', '#d9f99d', '#86efac', '#22c55e', '#14b8a6', '#06b6d4', '#3b82f6', '#6366f1', '#7c3aed', '#6d28d9', '#4c1d95']
/** most things the beaker holds */
const FULL = 5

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
  const done = useGame((s) => s.wallet.lab)
  const discover = useGame((s) => s.labDiscover)
  const [items, setItems] = useState<string[]>([])
  const [action, setAction] = useState<Action | undefined>()
  const [exp, setExp] = useState<Experiment | undefined>()
  const [fresh, setFresh] = useState(false)
  const [warn, setWarn] = useState<string | null>(null)
  const [strip, setStrip] = useState(false)
  const [open, setOpen] = useState<string | null>(null)
  const [help, setHelp] = useState<string | null>(null)
  const [run, setRun] = useState(0)

  /** see what the beaker does now */
  const react = (next: string[], act?: Action) => {
    const e = findExperiment(next, act)
    setItems(next)
    setAction(act)
    setExp(e)
    setFresh(!!e && discover(e.id))
    setRun((r) => r + 1)
    if (e) sfx('splash')
  }
  const add = (s: Substance) => {
    setStrip(false)
    if (items.includes(s.id)) return setWarn(`${s.name} is already in the beaker.`)
    if (items.length >= FULL) return setWarn('The beaker is full. Empty it to start a new experiment.')
    setWarn(null)
    sfx('plant')
    react([...items, s.id])
  }
  const act = (a: Action) => {
    if (!items.length) return setWarn('Put something in the beaker first.')
    const stop = unsafe(items, a)
    if (stop) return (sfx('wrong'), setWarn(stop))
    setWarn(null)
    react(items, a)
  }
  const empty = () => {
    setWarn(needsWasteJar(items) ? 'Poured into the chemical waste jar. Lab chemicals never go down the sink.' : null)
    setItems([])
    setAction(undefined)
    setExp(undefined)
    setFresh(false)
    setStrip(false)
  }

  const ph = phOf(items)
  const fx: Fx[] = exp?.fx ?? (action === 'heat' && items.includes('water') ? ['steam', 'bubbles'] : [])
  const nothing = !exp && !!action && items.length > 0

  return (
    <div className="flex h-full min-h-0 flex-col overflow-y-auto lg:flex-row lg:overflow-hidden">
      {/* the shelf */}
      <aside className="order-2 shrink-0 bg-slate-800/70 p-3 lg:order-1 lg:w-72 lg:overflow-y-auto">
        {GROUPS.map((g) => (
          <div key={g} className="mb-3">
            <div className="mb-1.5 text-[11px] font-extrabold tracking-wide text-cyan-300 uppercase">{g}</div>
            <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-6 lg:grid-cols-3">
              {SUBSTANCES.filter((s) => s.group === g).map((s) => (
                <button key={s.id} data-sub={s.id} title={s.note} onClick={() => add(s)} className={`rounded-xl p-1.5 text-center transition hover:bg-slate-700 active:scale-95 ${items.includes(s.id) ? 'bg-cyan-500/25 ring-2 ring-cyan-400' : 'bg-slate-800'}`}>
                  <Jar sub={s} className="mx-auto h-11 w-11" />
                  <div className="mt-0.5 text-[10px] leading-tight font-semibold text-slate-200">{s.name}</div>
                </button>
              ))}
            </div>
          </div>
        ))}
      </aside>

      {/* the bench */}
      <div className="order-1 flex min-w-0 shrink-0 flex-col items-center gap-3 p-3 lg:order-2 lg:min-h-0 lg:flex-1 lg:shrink lg:overflow-y-auto">
        <div className="flex min-h-[1.75rem] flex-wrap justify-center gap-1.5">
          {items.map((i) => (
            <span key={i} className="rounded-full bg-slate-700 px-3 py-1 text-xs font-bold text-white">
              {SUB[i].name}
            </span>
          ))}
          {!items.length && <span className="text-sm text-slate-400">Tap a jar on the shelf to pour it into the beaker</span>}
        </div>
        <Beaker key={run} items={items} color={exp?.color ?? colorOf(items)} fx={fx} action={action} className="h-48 w-full max-w-sm shrink-0 lg:h-[min(38vh,20rem)] lg:min-h-[13rem]" />
        <div className="flex flex-wrap justify-center gap-2">
          {ACTIONS.map((a) => (
            <button key={a.id} data-action={a.id} title={a.hint} onClick={() => act(a.id)} className={`rounded-xl px-3.5 py-2 text-sm font-bold transition active:scale-95 ${action === a.id ? 'bg-amber-300 text-slate-900' : 'bg-slate-700 text-white hover:bg-slate-600'}`}>
              {a.name}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <button onClick={() => (ph === null ? setWarn('pH paper needs a watery liquid to test.') : (setWarn(null), setStrip(true)))} className="rounded-xl border border-cyan-500 px-3.5 py-2 text-sm font-bold text-cyan-200 hover:bg-cyan-500/20">
            Test with pH paper
          </button>
          <button onClick={empty} disabled={!items.length} className="rounded-xl border border-slate-600 px-3.5 py-2 text-sm font-bold text-slate-300 hover:bg-slate-700 disabled:opacity-40">
            {needsWasteJar(items) ? 'Pour into waste jar' : 'Empty beaker'}
          </button>
        </div>

        {strip && ph !== null && (
          <div className="w-full max-w-md rounded-2xl bg-slate-800 p-3">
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
        {warn && <div className="w-full max-w-md rounded-2xl border border-amber-400 bg-amber-400/15 p-3 text-center text-sm font-semibold text-amber-200">{warn}</div>}
        {nothing && !warn && <div className="w-full max-w-md rounded-2xl bg-slate-800 p-3 text-center text-sm text-slate-300">Nothing new happens. Try another mix, or another action.</div>}
        {exp && (
          <div data-result={exp.id} className="w-full max-w-md rounded-2xl bg-white p-4 text-left shadow-xl">
            <div className="flex items-center justify-between gap-2">
              <div className="text-base font-extrabold text-slate-900">{exp.name}</div>
              {fresh && <span className="shrink-0 rounded-full bg-amber-300 px-2.5 py-1 text-[11px] font-extrabold text-amber-950">New! +{EXPERIMENT_COINS[exp.level]} coins</span>}
            </div>
            <p className="mt-1 text-sm leading-relaxed text-slate-700">{exp.why}</p>
          </div>
        )}
      </div>

      {/* the research notebook */}
      <aside className="order-3 shrink-0 bg-amber-50 p-3 lg:w-80 lg:overflow-y-auto">
        <div className="flex items-baseline justify-between">
          <div className="text-base font-extrabold text-amber-950">Research notebook</div>
          <div className="text-xs font-bold text-amber-700">
            {done.length}/{EXPERIMENTS.length}
          </div>
        </div>
        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-amber-200">
          <div className="h-full bg-emerald-500" style={{ width: `${(done.length / EXPERIMENTS.length) * 100}%` }} />
        </div>
        <ul className="mt-3 space-y-1.5">
          {[...EXPERIMENTS]
            .sort((a, b) => a.level - b.level)
            .map((e) => {
              const found = done.includes(e.id)
              return (
                <li key={e.id}>
                  <button onClick={() => setOpen(open === e.id ? null : e.id)} className={`w-full rounded-xl px-3 py-2 text-left ${found ? 'bg-emerald-100' : 'bg-white shadow-sm'}`}>
                    <div className="flex items-center justify-between gap-2 text-[10px] font-extrabold tracking-wide uppercase">
                      <span className={found ? 'text-emerald-700' : 'text-slate-400'}>{found ? `✓ ${e.name}` : ['', 'Starter', 'Explorer', 'Expert'][e.level]}</span>
                      {!found && <span className="text-amber-700">{EXPERIMENT_COINS[e.level]} coins</span>}
                    </div>
                    <div className="text-xs font-semibold text-slate-800">{e.ask}</div>
                    {open === e.id && (
                      <div className="mt-1.5 text-xs leading-relaxed text-slate-600">
                        {found || help === e.id ? (
                          <div className="font-bold text-slate-800">
                            {e.needs.map((n) => n.split('|').map((i) => SUB[i].name).join(' or ')).join(' + ')}
                            {e.action ? `, then ${ACTIONS.find((a) => a.id === e.action)!.name.toLowerCase()}` : ''}
                          </div>
                        ) : (
                          <span
                            role="button"
                            tabIndex={0}
                            onClick={(ev) => (ev.stopPropagation(), setHelp(e.id))}
                            onKeyDown={(ev) => ev.key === 'Enter' && setHelp(e.id)}
                            className="font-bold text-cyan-700 underline"
                          >
                            Show me what to use
                          </span>
                        )}
                        {found && <div className="mt-1">{e.why}</div>}
                      </div>
                    )}
                  </button>
                </li>
              )
            })}
        </ul>
      </aside>
    </div>
  )
}

export function LabModal() {
  const open = useGame((s) => s.labOpen)
  const close = useGame((s) => s.setLab)
  const coins = useGame((s) => s.wallet.coins)
  const [ready, setReady] = useState(dressed)
  if (!open) return null
  return (
    <div className="pointer-events-auto absolute inset-0 z-40 flex flex-col bg-slate-900" role="dialog" aria-label="Chemistry Research Centre">
      <header className="flex items-center justify-between gap-2 border-b border-slate-700 px-4 py-2.5">
        <div className="min-w-0">
          <div className="truncate text-base font-extrabold text-white">Chemistry Research Centre</div>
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
    </div>
  )
}
