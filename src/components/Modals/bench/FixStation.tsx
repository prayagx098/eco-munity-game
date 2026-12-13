/** "Fix it": somebody brings in a circuit that does not work. Find the fault and re-lay the wires. */
import { useEffect, useRef, useState } from 'react'
import { useGame } from '../../../state/gameStore'
import { sfx } from '../../../audio/audio'
import { FAULTS, FIX_COINS, fixed, type Fault } from '../../../state/fixit'
import { analyse, partName, terminalsOf, SWITCHES } from '../../../state/freeBuild'
import { solve } from '../../../state/circuit'
import { Bench3D, type Spot } from '../../studio/Bench3D'
import { gesture, type Gesture } from '../../studio/Studio'

const tool = 'rounded-lg bg-slate-700 px-2.5 py-1.5 text-[11px] font-extrabold text-white hover:bg-slate-600 disabled:opacity-35'

function Repair({ fault, onBack, onNext }: { fault: Fault; onBack: () => void; onNext?: () => void }) {
  const done = useGame((s) => s.wallet.built.includes(`fix:${fault.id}`))
  const reward = useGame((s) => s.fixCircuit)
  const home = () => Object.fromEntries(fault.parts.map((p) => [p.id, { x: p.x, z: p.z }]))
  const [spots, setSpots] = useState<Record<string, Spot>>(home)
  const [links, setLinks] = useState(fault.wires)
  const [closed, setClosed] = useState<Record<string, boolean>>({})
  const [hint, setHint] = useState(false)
  const [move, setMove] = useState<Gesture | null>(null)

  const solved = fixed(fault, links)
  const short = analyse(fault.parts, links, closed).short
  const sim = solve(fault.parts, links, closed)
  const live = new Set(fault.parts.filter((p) => !short && sim.readings[p.id]?.level > 0.02).map((p) => p.id))
  const switches = fault.parts.filter((p) => p.good in SWITCHES)

  const was = useRef(solved)
  useEffect(() => {
    if (solved && !was.current) {
      sfx('fanfare')
      setMove(gesture('cheer'))
      reward(fault.id)
    }
    was.current = solved
  }, [solved, fault.id, reward])

  return (
    <div className="flex h-full min-h-0 flex-col overflow-y-auto lg:flex-row lg:overflow-hidden">
      <aside className="shrink-0 space-y-2.5 border-slate-200 bg-white p-3 lg:w-64 lg:overflow-y-auto lg:border-r">
        <button onClick={onBack} className="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-bold text-slate-700">
          ← All faults
        </button>
        <div className="text-base font-extrabold text-slate-900">{fault.title}</div>
        <p className="rounded-xl bg-slate-100 p-2.5 text-xs leading-snug text-slate-700 italic">“{fault.story}”</p>
        <p className="text-xs leading-snug text-slate-600">
          <b className="text-slate-900">Make it work: </b>
          {fault.goal}
        </p>
        {solved ? (
          <div data-solved className="space-y-2 rounded-xl border-2 border-emerald-300 bg-emerald-50 p-2.5">
            <div className="text-sm font-extrabold text-emerald-800">Fixed!</div>
            <p className="text-xs leading-snug text-emerald-900">{fault.why}</p>
            {onNext && (
              <button data-next-fault onClick={onNext} className="w-full rounded-lg bg-emerald-500 py-2 text-xs font-extrabold text-white">
                Next fault →
              </button>
            )}
          </div>
        ) : (
          <>
            <button onClick={() => setHint(true)} disabled={hint} className="w-full rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800 disabled:opacity-50">
              Give me a hint
            </button>
            {hint && <p className="rounded-lg bg-amber-50 p-2 text-xs leading-snug text-amber-900">{fault.hint}</p>}
          </>
        )}
        <p className="hidden text-[11px] leading-snug text-slate-500 lg:block">Tap a wire to remove it. Drag from one dot to another to lay a new one. {done ? 'You have already fixed this one.' : `First repair earns ${FIX_COINS} coins.`}</p>
      </aside>

      <div className="relative flex min-h-[28rem] min-w-0 flex-1 flex-col lg:min-h-0">
        <Bench3D
          className="flex-1"
          parts={fault.parts.map((p) => ({ ...p, name: partName(fault.parts, p), ...terminalsOf(p.good) }))}
          spots={spots}
          setSpot={(id, at) => setSpots((s) => ({ ...s, [id]: at }))}
          links={links}
          setLinks={setLinks}
          wireColor={(k) => {
            const ends = k.split('~').map((t) => t.slice(t.indexOf('.') + 1))
            return ends.includes('+') ? '#f87171' : ends.includes('−') ? '#60a5fa' : '#4ade80'
          }}
          live={live}
          closed={closed}
          onTap={(id) => {
            if (switches.some((p) => p.id === id)) (sfx('switch'), setClosed({ ...closed, [id]: !closed[id] }))
          }}
          tray={[]}
          onPlace={() => {}}
          action={move}
          sim={sim}
          bar={
            <>
              <button className={tool} disabled={links === fault.wires} onClick={() => (setLinks(fault.wires), setSpots(home()), setClosed({}))}>
                Start again
              </button>
            </>
          }
          overlay={
            <div className="pointer-events-none absolute inset-x-2 top-11 flex justify-center">
              <div data-status className={`max-w-lg rounded-full px-4 py-1.5 text-center text-xs font-bold shadow-lg ${short ? 'bg-rose-500 text-white' : solved ? 'bg-emerald-500 text-white' : 'bg-slate-900/85 text-slate-100'}`}>
                {short ? 'Short circuit! The battery is getting hot.' : solved ? 'Working exactly as it should.' : switches.length ? 'Tap the switch to test it, then find the fault.' : 'Something is wrong. Find the fault.'}
              </div>
            </div>
          }
        />
      </div>
    </div>
  )
}

export function FixStation({ onBack }: { onBack: () => void }) {
  const [id, setId] = useState<string | null>(null)
  const built = useGame((s) => s.wallet.built)
  const at = FAULTS.findIndex((f) => f.id === id)
  if (at >= 0) return <Repair key={id} fault={FAULTS[at]} onBack={() => setId(null)} onNext={FAULTS[at + 1] ? () => setId(FAULTS[at + 1].id) : undefined} />
  return (
    <div className="h-full overflow-y-auto p-3 sm:p-5">
      <button onClick={onBack} className="rounded-full bg-slate-200 px-3 py-1 text-[11px] font-bold text-slate-700">
        ← Workbench
      </button>
      <h2 className="mt-2 text-lg font-extrabold text-slate-900">Fix it</h2>
      <p className="mb-3 text-sm text-slate-600">
        People have brought in circuits that do not work. Test each one, find the fault and put it right. {FAULTS.filter((f) => built.includes(`fix:${f.id}`)).length} of {FAULTS.length} repaired.
      </p>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] gap-3">
        {FAULTS.map((f, i) => (
          <button key={f.id} data-fault={f.id} onClick={() => setId(f.id)} className="rounded-2xl bg-white p-4 text-left shadow-sm transition hover:-translate-y-1 hover:shadow-xl">
            <div className="flex items-center justify-between text-[11px] font-extrabold">
              <span className="text-slate-400">Job {i + 1}</span>
              {built.includes(`fix:${f.id}`) ? <span className="rounded-full bg-emerald-500 px-2 py-0.5 text-white">✓ Fixed</span> : <span className="rounded-full bg-amber-100 px-2 py-0.5 text-amber-800">+{FIX_COINS} coins</span>}
            </div>
            <div className="mt-1 text-sm font-extrabold text-slate-900">{f.title}</div>
            <p className="mt-1 text-xs leading-snug text-slate-500">“{f.story}”</p>
          </button>
        ))}
      </div>
    </div>
  )
}
