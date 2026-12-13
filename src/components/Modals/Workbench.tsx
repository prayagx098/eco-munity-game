import { useState } from 'react'
import { useGame } from '../../state/gameStore'
import { pickMaterials } from '../../state/goods'
import { PROJECTS, PROJECT_BY_ID, type ProjectDef } from '../../state/projects'
import { PartArt } from '../art/PartArt'
import { ProjectArt } from '../art/ProjectArt'
import { Book } from './Book'
import { Desk } from './bench/Desk'
import { FixStation } from './bench/FixStation'
import { InventStation, ProjectStation } from './bench/Station'

const LEVELS = [
  { level: 1, name: 'Beginner', blurb: 'Loops, switches, first rules', dot: 'bg-emerald-400', mark: '#86efac' },
  { level: 2, name: 'Intermediate', blurb: 'Sensors and a controller', dot: 'bg-sky-400', mark: '#7dd3fc' },
  { level: 3, name: 'Pro', blurb: 'Smart multi-sensor machines', dot: 'bg-violet-400', mark: '#c4b5fd' },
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
    <button data-project={p.id} onClick={onOpen} className="group flex min-w-0 -rotate-1 flex-col rounded-md bg-white p-1.5 pb-2 text-left shadow-md transition even:rotate-1 hover:z-10 hover:scale-105 hover:rotate-0 hover:shadow-xl">
      <div className="relative overflow-hidden rounded">
        <ProjectArt project={p} className="aspect-[16/9] w-full" />
        {done && <span className="absolute top-1 right-1 rotate-6 rounded border-2 border-emerald-600 bg-white/90 px-1.5 text-[10px] font-extrabold text-emerald-700">BUILT</span>}
        {!done && have && <span className="absolute top-1 right-1 rounded-full bg-amber-300 px-2 text-[10px] font-extrabold text-amber-950 shadow">Parts ready</span>}
      </div>
      <div className="mt-1 truncate text-xs font-extrabold text-slate-900">{p.name}</div>
      <div className="line-clamp-2 text-[11px] leading-snug text-slate-500">{p.goal}</div>
      <div className="mt-auto flex items-center justify-between pt-1 text-[10px] font-bold text-slate-400">
        <span className="flex items-center gap-1">
          <span className={`h-2 w-2 rounded-full ${level.dot}`} />
          {p.tests ? 'Wire + code' : 'Wiring'}
        </span>
        <span className="flex">
          {p.needs.slice(0, 4).map((n) => (
            <PartArt key={n.label} good={n.ids[0]} size={16} />
          ))}
        </span>
      </div>
    </button>
  )
}

/** projects on one side of the open book */
const PER_PAGE = 4

export function Workbench({ goShelf }: { goShelf: () => void }) {
  const [id, setId] = useState<string | null>(null)
  const [book, setBook] = useState(false)
  const [level, setLevel] = useState<1 | 2 | 3>(1)
  const [kind, setKind] = useState<Kind>('all')
  const [find, setFind] = useState('')
  const [page, setPage] = useState(0)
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
  const pages = Math.max(1, Math.ceil(list.length / (PER_PAGE * 2)))
  const at = Math.min(page, pages - 1)
  const inLevel = PROJECTS.filter((p) => p.level === level)
  const leaf = (half: number) => {
    const from = at * PER_PAGE * 2 + half * PER_PAGE
    return (
      <div className="flex h-full flex-col">
        {half === 0 && (
          <div className="mb-2">
            <div className="flex items-baseline justify-between gap-2">
              <div className="font-serif text-lg font-bold text-amber-950">{q ? 'Search results' : `${LEVELS[level - 1].name} projects`}</div>
              <div className="shrink-0 text-[11px] font-bold text-slate-500">{q ? `${list.length} found` : `${inLevel.filter((p) => built.includes(p.id)).length} of ${inLevel.length} built`}</div>
            </div>
            <div className="text-[11px] text-slate-500">{q ? 'From every chapter' : LEVELS[level - 1].blurb}</div>
          </div>
        )}
        {half === 0 && !list.length && <div className="py-10 text-center text-sm text-slate-400">No projects match.</div>}
        <div className={`grid min-h-0 flex-1 grid-cols-2 content-start gap-3 ${half ? 'md:pt-10' : ''}`}>
          {list.slice(from, from + PER_PAGE).map((p) => (
            <Card key={p.id} p={p} have={!!pickMaterials(p.needs, inv)} done={built.includes(p.id)} onOpen={() => (setBook(false), setId(p.id))} />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="h-full min-h-0">
      <Desk onPick={(p) => (p === 'projects' ? setBook(true) : setId(p))} />
      {book && (
        <Book
          cover="#065f46"
          title="Project book"
          marks={LEVELS.map((l) => ({ id: String(l.level), label: l.name, color: l.mark }))}
          mark={String(level)}
          onMark={(m) => (setLevel(Number(m) as 1 | 2 | 3), setFind(''), setPage(0))}
          page={at}
          pages={pages}
          onPage={setPage}
          onClose={() => setBook(false)}
          tools={
            <>
              <input value={find} onChange={(e) => (setFind(e.target.value), setPage(0))} onKeyDown={(e) => e.stopPropagation()} placeholder="Search projects…" className="w-44 rounded-lg bg-white/95 px-3 py-1.5 text-xs font-semibold text-slate-900 outline-none focus:ring-2 focus:ring-amber-300" />
              {KINDS.map(([k, label]) => (
                <button key={k} onClick={() => (setKind(k), setPage(0))} className={`rounded-full px-3 py-1 text-[11px] font-bold ${kind === k ? 'bg-amber-300 text-slate-900' : 'bg-white/15 text-white hover:bg-white/25'}`}>
                  {label}
                </button>
              ))}
            </>
          }
          left={leaf(0)}
          right={leaf(1)}
        />
      )}
    </div>
  )
}
