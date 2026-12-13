import { useState } from 'react'
import { useGame } from '../../state/gameStore'
import { pickMaterials } from '../../state/goods'
import { PROJECTS, PROJECT_BY_ID, type ProjectDef } from '../../state/projects'
import { PartArt } from '../art/PartArt'
import { ProjectArt } from '../art/ProjectArt'
import { Icon } from '../UI/Icons'
import { FixStation } from './bench/FixStation'
import { InventStation, ProjectStation } from './bench/Station'

const LEVELS = [
  { level: 1, name: 'Beginner', blurb: 'Loops, switches, first rules', dot: 'bg-emerald-400', text: 'text-emerald-600', bar: 'bg-emerald-400' },
  { level: 2, name: 'Intermediate', blurb: 'Sensors and a controller', dot: 'bg-sky-400', text: 'text-sky-600', bar: 'bg-sky-400' },
  { level: 3, name: 'Pro', blurb: 'Smart multi-sensor machines', dot: 'bg-violet-400', text: 'text-violet-600', bar: 'bg-violet-400' },
] as const

const KINDS = [
  ['all', 'Everything'],
  ['wire', 'Wiring only'],
  ['code', 'Wiring + code'],
  ['ready', 'I have the parts'],
] as const
type Kind = (typeof KINDS)[number][0]



function Card({ p, have, done, onOpen }: { p: ProjectDef; have: boolean; done: boolean; onOpen: () => void }) {
  const level = LEVELS[p.level - 1]
  return (
    <button data-project={p.id} onClick={onOpen} className="group flex flex-col overflow-hidden rounded-2xl bg-white text-left shadow-sm transition hover:-translate-y-1 hover:shadow-xl">
      <div className="relative overflow-hidden">
        <ProjectArt project={p} className="aspect-[16/10] w-full transition duration-300 group-hover:scale-105" />
        {done && <span className="absolute top-2 right-2 rounded-full bg-emerald-500 px-2.5 py-1 text-[10px] font-extrabold text-white shadow">✓ Built</span>}
        {!done && have && <span className="absolute top-2 right-2 rounded-full bg-amber-300 px-2.5 py-1 text-[10px] font-extrabold text-amber-950 shadow">Parts ready</span>}
      </div>
      <div className="flex flex-1 flex-col p-3">
        <div className="text-sm font-extrabold text-slate-900">{p.name}</div>
        <div className="mt-0.5 line-clamp-2 flex-1 text-xs leading-snug text-slate-500">{p.goal}</div>
        <div className="mt-2 flex items-center justify-between text-[11px] font-bold text-slate-400">
          <span className="flex items-center gap-1.5">
            <span className={`h-2 w-2 rounded-full ${level.dot}`} />
            {p.tests ? 'Wire + code' : 'Wiring'}
          </span>
          <span className="flex">
            {p.needs.slice(0, 4).map((n) => (
              <PartArt key={n.label} good={n.ids[0]} size={20} />
            ))}
          </span>
        </div>
      </div>
    </button>
  )
}

export function Workbench({ goShelf }: { goShelf: () => void }) {
  const [id, setId] = useState<string | null>(null)
  const [level, setLevel] = useState<1 | 2 | 3>(1)
  const [kind, setKind] = useState<Kind>('all')
  const [find, setFind] = useState('')
  const inv = useGame((s) => s.wallet.inv)
  const built = useGame((s) => s.wallet.built)
  if (id === 'fix') return <FixStation onBack={() => setId(null)} />
  if (id === 'invent') return <InventStation onBack={() => setId(null)} goShelf={goShelf} />
  if (id) {
    const at = PROJECTS.findIndex((p) => p.id === id)
    const after = PROJECTS[at + 1]
    return <ProjectStation key={id} def={PROJECT_BY_ID[id]} onBack={() => setId(null)} goShelf={goShelf} onNext={after ? () => (setLevel(after.level), setId(after.id)) : undefined} />
  }
  const q = find.trim().toLowerCase()
  const list = PROJECTS.filter((p) => {
    if (q ? !`${p.name} ${p.goal}`.toLowerCase().includes(q) : p.level !== level) return false
    if (kind === 'wire') return !p.tests
    if (kind === 'code') return !!p.tests
    return kind !== 'ready' || !!pickMaterials(p.needs, inv)
  })
  const current = LEVELS[level - 1]
  return (
    <div className="flex h-full min-h-0 flex-col md:flex-row">
      <aside className="shrink-0 space-y-3 bg-slate-900 p-3 md:w-60 md:overflow-y-auto">
        <input value={find} onChange={(e) => setFind(e.target.value)} onKeyDown={(e) => e.stopPropagation()} placeholder="Search projects…" className="w-full rounded-xl bg-slate-800 px-3 py-2 text-sm text-white outline-none placeholder:text-slate-500 focus:ring-2 focus:ring-emerald-400" />
        <div className="flex gap-2 md:block md:space-y-2">
          {LEVELS.map((l) => {
            const all = PROJECTS.filter((p) => p.level === l.level)
            const n = all.filter((p) => built.includes(p.id)).length
            const on = level === l.level && !q
            return (
              <button key={l.level} onClick={() => (setLevel(l.level), setFind(''))} className={`min-w-0 flex-1 rounded-xl p-3 text-left transition md:w-full ${on ? 'bg-white' : 'bg-slate-800 hover:bg-slate-700'}`}>
                <div className="flex items-center gap-2">
                  <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${l.dot}`} />
                  <span className={`truncate text-sm font-extrabold ${on ? 'text-slate-900' : 'text-white'}`}>{l.name}</span>
                </div>
                <div className={`mt-0.5 hidden text-[11px] md:block ${on ? 'text-slate-500' : 'text-slate-400'}`}>{l.blurb}</div>
                <div className="mt-2 flex items-center gap-2">
                  <div className={`h-1.5 flex-1 overflow-hidden rounded-full ${on ? 'bg-slate-200' : 'bg-slate-700'}`}>
                    <div className={`h-full ${l.bar}`} style={{ width: `${(n / all.length) * 100}%` }} />
                  </div>
                  <span className={`text-[10px] font-bold ${on ? 'text-slate-500' : 'text-slate-400'}`}>
                    {n}/{all.length}
                  </span>
                </div>
              </button>
            )
          })}
        </div>
        <button data-invent onClick={() => setId('invent')} className="w-full rounded-xl bg-gradient-to-r from-amber-300 to-orange-400 p-3 text-left text-slate-900 shadow hover:brightness-110">
          <span className="block text-sm font-extrabold">Invent your own</span>
          <span className="block text-[11px] font-semibold opacity-80">Build anything with your parts</span>
        </button>
        <button data-fix onClick={() => setId('fix')} className="w-full rounded-xl bg-gradient-to-r from-rose-400 to-fuchsia-500 p-3 text-left text-white shadow hover:brightness-110">
          <span className="block text-sm font-extrabold">Fix it</span>
          <span className="block text-[11px] font-semibold opacity-90">Find the fault in a broken circuit</span>
        </button>
        <div className="flex gap-1 overflow-x-auto md:block md:space-y-1">
          {KINDS.map(([k, label]) => (
            <button key={k} onClick={() => setKind(k)} className={`shrink-0 rounded-lg px-3 py-1.5 text-left text-xs font-bold whitespace-nowrap md:block md:w-full ${kind === k ? 'bg-emerald-500 text-white' : 'text-slate-300 hover:bg-slate-800'}`}>
              {label}
            </button>
          ))}
        </div>
      </aside>
      <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-5">
        <div className="mb-3 flex items-baseline justify-between gap-2">
          <h2 className="text-lg font-extrabold text-slate-900">{q ? 'Search results' : `${current.name} projects`}</h2>
          <span className="text-xs font-semibold text-slate-500">{list.length} shown</span>
        </div>
        {!list.length && (
          <div className="rounded-2xl bg-white p-10 text-center text-sm text-slate-400">
            <Icon name="help" size={28} className="mx-auto mb-2" />
            No projects match.
          </div>
        )}
        <div className="grid grid-cols-[repeat(auto-fill,minmax(11rem,1fr))] gap-3">
          {list.map((p) => (
            <Card key={p.id} p={p} have={!!pickMaterials(p.needs, inv)} done={built.includes(p.id)} onOpen={() => setId(p.id)} />
          ))}
        </div>
      </div>
    </div>
  )
}
