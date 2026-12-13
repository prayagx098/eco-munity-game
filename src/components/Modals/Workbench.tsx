import { useState } from 'react'
import { useGame } from '../../state/gameStore'
import { GOOD_BY_ID, pickMaterials, usedSlots } from '../../state/goods'
import { capacityOf } from '../../state/shop'
import { PROJECTS, PROJECT_BY_ID, judgeWiring, runTests, type Need, type Program, type ProjectDef } from '../../state/projects'
import { PROJECT_COINS } from '../../state/earn'
import { PartArt } from '../art/PartArt'
import { ProjectArt } from '../art/ProjectArt'
import { Icon } from '../UI/Icons'
import { CodeStudio } from './bench/CodeStudio'
import { WiringBoard } from './bench/WiringBoard'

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

/** how much room the parts take in the backpack */
const slotsOf = (needs: Need[]) => needs.reduce((a, n) => a + (GOOD_BY_ID[n.ids[0]]?.size ?? 1) * (n.qty ?? 1), 0)

/** what is still to be bought, and what it would cost */
function shopping(needs: Need[], inv: Record<string, number>) {
  const left = { ...inv }
  const buy: { id: string; n: number }[] = []
  for (const need of needs) {
    let short = need.qty ?? 1
    for (const id of need.ids) {
      const take = Math.min(short, left[id] ?? 0)
      short -= take
      if (take) left[id] -= take
    }
    if (short) buy.push({ id: need.ids[0], n: short })
  }
  return { buy, cost: buy.reduce((a, b) => a + (GOOD_BY_ID[b.id]?.price ?? 0) * b.n, 0) }
}

const STEPS = [
  { id: 'Parts', title: 'Gather parts', sub: 'What you need' },
  { id: 'Wire', title: 'Wire the circuit', sub: 'Join the terminals' },
  { id: 'Code', title: 'Write the program', sub: 'Snap blocks into rules' },
  { id: 'Build', title: 'Build it', sub: 'Final check' },
] as const
type StepId = (typeof STEPS)[number]['id']

function Builder({ def, onBack, goShelf, onNext }: { def: ProjectDef; onBack: () => void; goShelf: () => void; onNext?: () => void }) {
  const inv = useGame((s) => s.wallet.inv)
  const owned = useGame((s) => s.wallet.owned)
  const build = useGame((s) => s.buildProject)
  const hasCode = !!def.tests
  const steps = STEPS.filter((s) => hasCode || s.id !== 'Code')
  const [step, setStep] = useState<StepId>('Parts')
  const [links, setLinks] = useState<string[]>([])
  const [prog, setProg] = useState<Program>(def.fixed ?? { rules: [], every: 2 })
  const [hints, setHints] = useState(0)
  const [done, setDone] = useState(false)
  const mats = pickMaterials(def.needs, inv)
  const shop = shopping(def.needs, inv)
  const wiredOk = judgeWiring(def, links).ok
  const codeOk = !hasCode || runTests(def, prog).every((r) => r.ok)
  const level = LEVELS[def.level - 1]
  const ok = { Parts: !!mats, Wire: wiredOk, Code: codeOk, Build: false }
  const next = steps[steps.findIndex((s) => s.id === step) + 1]

  if (done)
    return (
      <div className="flex h-full items-center justify-center overflow-y-auto p-6">
        <div className="w-full max-w-md overflow-hidden rounded-3xl bg-white text-center shadow-xl">
          <ProjectArt project={def} className="aspect-[16/10] w-full" />
          <div className="space-y-3 p-6">
            <div className="text-xl font-extrabold text-slate-900">You built the {def.name}!</div>
            <p className="text-sm text-slate-600">{def.fact}</p>
            <p className="text-xs text-slate-400">It is on your project shelf. Walk to the Maker Yard (south of the store) and place it on a pad to watch it work.</p>
            <div className="flex flex-wrap justify-center gap-2 pt-1">
              <button onClick={goShelf} className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white">
                Go to My projects
              </button>
              {onNext && (
                <button onClick={onNext} className="rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-bold text-white">
                  Next project →
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    )

  return (
    <div className="flex h-full min-h-0 flex-col overflow-y-auto lg:flex-row lg:overflow-hidden">
      {/* the mission card: picture, goal and the steps */}
      <aside className="shrink-0 border-slate-200 bg-white lg:w-72 lg:overflow-y-auto lg:border-r">
        <div className="relative">
          <ProjectArt project={def} className="h-28 w-full lg:h-44" />
          <button onClick={onBack} className="absolute top-2 left-2 rounded-full bg-white/95 px-3 py-1.5 text-xs font-bold text-slate-700 shadow hover:bg-white">
            ← Projects
          </button>
        </div>
        <div className="space-y-3 p-4">
          <div>
            <div className={`flex items-center gap-1.5 text-[11px] font-extrabold tracking-wide uppercase ${level.text}`}>
              <span className={`h-2 w-2 rounded-full ${level.dot}`} />
              {level.name} · {PROJECT_COINS[def.level]} coins
            </div>
            <div className="text-lg font-extrabold text-slate-900">{def.name}</div>
            <p className="mt-1 text-sm leading-snug text-slate-600">{def.goal}</p>
          </div>
          <ol className="flex gap-1 overflow-x-auto lg:block lg:space-y-1">
            {steps.map((s, i) => {
              const now = s.id === step
              return (
                <li key={s.id} className="shrink-0">
                  <button data-step={s.id} onClick={() => setStep(s.id)} className={`flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition ${now ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-100'}`}>
                    <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${ok[s.id] ? 'bg-emerald-500 text-white' : now ? 'bg-white text-slate-900' : 'bg-slate-200 text-slate-600'}`}>{ok[s.id] ? '✓' : i + 1}</span>
                    <span className="leading-tight">
                      <span className="block text-sm font-bold whitespace-nowrap">{s.title}</span>
                      <span className={`hidden text-[11px] lg:block ${now ? 'text-slate-300' : 'text-slate-400'}`}>{s.sub}</span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ol>
          <div>
            <button onClick={() => setHints(Math.min(def.hints.length, hints + 1))} disabled={hints >= def.hints.length} className="w-full rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800 hover:bg-amber-100 disabled:opacity-50">
              Give me a hint ({hints}/{def.hints.length})
            </button>
            {hints > 0 && (
              <ul className="mt-2 space-y-1.5 text-xs leading-snug text-amber-900">
                {def.hints.slice(0, hints).map((h) => (
                  <li key={h} className="rounded-lg bg-amber-50 p-2.5">
                    {h}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </aside>

      {/* the work area */}
      <div className="flex min-w-0 flex-1 flex-col lg:min-h-0">
        <div className="flex-1 p-3 sm:p-5 lg:min-h-0 lg:overflow-y-auto">
          {step === 'Parts' && (
            <div className="mx-auto max-w-3xl space-y-4">
              <div className="rounded-2xl bg-white p-4 shadow-sm">
                <div className="text-[11px] font-extrabold tracking-wide text-slate-400 uppercase">How it works</div>
                <p className="mt-1 text-sm leading-relaxed text-slate-700">{def.concept}</p>
              </div>
              <div className="flex items-end justify-between">
                <div className="text-base font-extrabold text-slate-900">Your parts</div>
                <div className="text-xs font-semibold text-slate-500">{slotsOf(def.needs)} backpack slots</div>
              </div>
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                {def.needs.map((n) => {
                  const want = n.qty ?? 1
                  const have = n.ids.reduce((a, i) => a + (inv[i] ?? 0), 0)
                  const id = n.ids.find((i) => inv[i]) ?? n.ids[0]
                  const got = have >= want
                  return (
                    <li key={n.label} className={`relative flex flex-col items-center rounded-2xl border-2 bg-white p-3 text-center ${got ? 'border-emerald-300' : 'border-transparent shadow-sm'}`}>
                      <PartArt good={id} size={64} />
                      <span className="mt-1.5 text-xs font-bold text-slate-800">
                        {n.label}
                        {want > 1 ? ` × ${want}` : ''}
                      </span>
                      <span className={`text-[11px] font-semibold ${got ? 'text-emerald-600' : 'text-slate-400'}`}>{got ? 'In your bag' : `${GOOD_BY_ID[id]?.price} coins · have ${have}`}</span>
                      {got && <span className="absolute top-2 right-2 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-[11px] font-bold text-white">✓</span>}
                    </li>
                  )
                })}
              </ul>
              {shop.buy.length > 0 && (
                <div className="rounded-2xl bg-slate-900 p-4 text-sm text-slate-200">
                  Buy the missing parts at <b className="text-white">counter 2</b> in the store for about <b className="text-amber-300">{shop.cost} coins</b>. You can practise the wiring{hasCode ? ' and code' : ''} now and buy later.
                  {slotsOf(def.needs) > capacityOf(owned) && (
                    <div className="mt-1.5 font-semibold text-rose-300">
                      Your bag holds {capacityOf(owned)} slots ({usedSlots(inv)} used). Get a bigger backpack at counter 1.
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
          {step === 'Wire' && <WiringBoard def={def} links={links} setLinks={setLinks} />}
          {step === 'Code' && <CodeStudio def={def} prog={prog} setProg={setProg} />}
          {step === 'Build' && (
            <div className="mx-auto max-w-md space-y-3 pt-2 text-sm">
              <div className="text-base font-extrabold text-slate-900">Ready to build?</div>
              {(
                [
                  ['Parts', !!mats, 'All parts in your backpack'],
                  ['Wire', wiredOk, 'Circuit wired correctly'],
                  ...(hasCode ? [['Code', codeOk, 'Program passes every test'] as const] : []),
                ] as const
              ).map(([s, good, text]) => (
                <button key={s} onClick={() => setStep(s)} className="flex w-full items-center gap-3 rounded-2xl bg-white p-3.5 text-left font-semibold text-slate-800 shadow-sm">
                  <span className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-extrabold text-white ${good ? 'bg-emerald-500' : 'bg-rose-400'}`}>{good ? '✓' : '!'}</span>
                  <span className="flex-1">{text}</span>
                  {!good && <span className="text-xs text-slate-400">Fix →</span>}
                </button>
              ))}
              <p className="text-xs text-slate-500">Building uses up the parts. Your project goes on your shelf, and you decide when to show it in the Maker Yard.</p>
              <button
                disabled={!mats || !wiredOk || !codeOk}
                onClick={() => build(def.id, { ...prog, rules: prog.rules.filter((r) => r.when && r.then) }) && setDone(true)}
                className={`w-full rounded-2xl py-3.5 text-base font-extrabold ${mats && wiredOk && codeOk ? 'bg-emerald-500 text-white shadow-lg hover:bg-emerald-600' : 'cursor-not-allowed bg-slate-200 text-slate-400'}`}
              >
                Build it!
              </button>
            </div>
          )}
        </div>
        {next && (
          <div className="sticky bottom-0 flex shrink-0 justify-end border-t border-slate-200 bg-white/95 px-4 py-2.5">
            <button onClick={() => setStep(next.id)} className={`rounded-xl px-5 py-2.5 text-sm font-bold text-white ${ok[step] ? 'bg-emerald-500 hover:bg-emerald-600' : 'bg-slate-900 hover:bg-slate-700'}`}>
              Next: {next.title} →
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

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
  if (id) {
    const at = PROJECTS.findIndex((p) => p.id === id)
    const after = PROJECTS[at + 1]
    return <Builder key={id} def={PROJECT_BY_ID[id]} onBack={() => setId(null)} goShelf={goShelf} onNext={after ? () => (setLevel(after.level), setId(after.id)) : undefined} />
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
