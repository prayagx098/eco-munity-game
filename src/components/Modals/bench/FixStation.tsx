/** "Fix it": somebody brings in a circuit that does not work. Find the fault and re-lay the wires. */
import { useEffect, useRef, useState } from 'react'
import { useGame } from '../../../state/gameStore'
import { sfx } from '../../../audio/audio'
import { FAULTS, FIX_COINS, fixed, type Fault } from '../../../state/fixit'
import { analyse, partName, terminalsOf, SWITCHES } from '../../../state/freeBuild'
import { solve } from '../../../state/circuit'
import { Bench3D, type Spot } from '../../studio/Bench3D'
import { gesture, type Gesture } from '../../studio/Studio'
import { Stage } from './Stage'
import { burnText, useBurnout } from './burnout'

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

  const { dead, replace, useWatch } = useBurnout()
  // mended means the wires are right and nothing is left burnt out
  const solved = fixed(fault, links) && !dead.size
  const short = analyse(fault.parts, links, closed).short
  const sim = solve(fault.parts.filter((p) => !dead.has(p.id)), links, closed)
  useWatch(fault.parts, sim)
  const burnt = burnText(fault.parts, dead)
  const smoking = !short && fault.parts.some((p) => sim.readings[p.id]?.over)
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
    <Stage
      cardName="Repair ticket"
      card={
        <>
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
        </>
      }
    >
      {(inset) => (
        <Bench3D
          className="flex-1"
          inset={inset}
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
          dead={dead}
          onReplace={replace}
          bar={
            <>
              <button className={tool} disabled={links === fault.wires && !dead.size} onClick={() => (setLinks(fault.wires), setSpots(home()), setClosed({}), replace())}>
                Start again
              </button>
            </>
          }
          overlay={
            <div className="pointer-events-none absolute inset-x-2 top-11 flex justify-center">
              <div data-status className={`max-w-lg rounded-full px-4 py-1.5 text-center text-xs font-bold shadow-lg ${short || smoking || burnt ? 'bg-rose-500 text-white' : solved ? 'bg-emerald-500 text-white' : 'bg-slate-900/85 text-slate-100'}`}>
                {burnt ? burnt : short ? 'Short circuit! The battery is getting hot.' : smoking ? 'The LED is taking far too much current and is smoking!' : solved ? 'Working exactly as it should.' : switches.length ? 'Tap the switch to test it, then find the fault.' : 'Something is wrong. Find the fault.'}
              </div>
            </div>
          }
        />
      )}
    </Stage>
  )
}

export function FixStation({ onBack }: { onBack: () => void }) {
  const [id, setId] = useState<string | null>(null)
  const built = useGame((s) => s.wallet.built)
  const at = FAULTS.findIndex((f) => f.id === id)
  if (at >= 0) return <Repair key={id} fault={FAULTS[at]} onBack={() => setId(null)} onNext={FAULTS[at + 1] ? () => setId(FAULTS[at + 1].id) : undefined} />
  return (
    // the workshop's cork board, with a ticket pinned up for every job
    <div className="h-full overflow-y-auto p-4 sm:p-8" style={{ backgroundColor: '#b98a55', backgroundImage: 'radial-gradient(rgba(90,55,20,0.35) 1px, transparent 1.6px), radial-gradient(rgba(255,235,200,0.25) 1px, transparent 1.6px)', backgroundSize: '13px 13px, 17px 17px' }}>
      <div className="mx-auto max-w-5xl">
        <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-slate-900/90 px-4 py-3 text-white shadow-xl">
          <button onClick={onBack} className="rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold hover:bg-white/25">
            ← Back to my table
          </button>
          <h2 className="text-lg font-extrabold">Repair board</h2>
          <p className="min-w-0 flex-1 text-xs text-slate-300">People have brought in circuits that do not work. Take a ticket, find the fault and put it right.</p>
          <span className="text-xs font-extrabold text-emerald-300">
            {FAULTS.filter((f) => built.includes(`fix:${f.id}`)).length} of {FAULTS.length} repaired
          </span>
        </div>
        <div className="mt-6 grid grid-cols-[repeat(auto-fill,minmax(14rem,1fr))] gap-6">
          {FAULTS.map((f, i) => (
            <button key={f.id} data-fault={f.id} onClick={() => setId(f.id)} className="relative -rotate-2 rounded-sm bg-amber-50 p-4 pt-6 text-left shadow-lg transition even:rotate-2 hover:scale-105 hover:rotate-0 hover:shadow-2xl">
              <span className="absolute top-1.5 left-1/2 h-3.5 w-3.5 -translate-x-1/2 rounded-full bg-rose-500 shadow-md ring-2 ring-rose-700/40" />
              <div className="flex items-center justify-between text-[11px] font-extrabold">
                <span className="text-slate-400">Job {i + 1}</span>
                {built.includes(`fix:${f.id}`) ? <span className="rotate-6 rounded border-2 border-emerald-600 px-1.5 text-emerald-700">FIXED</span> : <span className="rounded-full bg-amber-200 px-2 py-0.5 text-amber-900">+{FIX_COINS} coins</span>}
              </div>
              <div className="mt-1 font-serif text-base font-bold text-slate-900">{f.title}</div>
              <p className="mt-1 text-xs leading-snug text-slate-600 italic">“{f.story}”</p>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
