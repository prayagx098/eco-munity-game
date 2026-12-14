/**
 * The workbench station: one live 3D bench for the whole job. Put the parts down, wire them, program them and build,
 * watching the circuit react the whole time. The same bench, with no rules to follow, is where students invent their own.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { useGame } from '../../../state/gameStore'
import { sfx } from '../../../audio/audio'
import { GOOD_BY_ID, pickMaterials, usedSlots } from '../../../state/goods'
import { capacityOf } from '../../../state/shop'
import { PROJECTS, judgeWiring, linkKey, evalRules, runTests, type Act, type Cond, type Program, type ProjectDef, type Scenario } from '../../../state/projects'
import { solve } from '../../../state/circuit'
import { BENCH_GOODS, LOADS, POWER, SENSORS, SHAPES, SWITCHES, advice, encodeCustom, partName, projectDef, running, terminalsOf, wiringProgram, type FreePart } from '../../../state/freeBuild'
import { PROJECT_COINS } from '../../../state/earn'
import type { Look } from '../../../state/looks'
import { PartArt } from '../../art/PartArt'
import { ProjectArt } from '../../art/ProjectArt'
import { Bench3D, type BenchPart, type Spot, type TrayItem } from '../../studio/Bench3D'
import { Preview3D } from '../../studio/Preview3D'
import { DOES } from '../../studio/YardModel'
import { gesture, type Gesture } from '../../studio/Studio'
import { burnText, useBurnout } from './burnout'
import { CodeStudio } from './CodeStudio'
import { Stage } from './Stage'
import { WiringBoard } from './WiringBoard'

const WIRE = { '+': '#f87171', '−': '#60a5fa', signal: '#fbbf24', bad: '#f43f5e' }

/** where parts land when you tap them instead of dragging */
const GRID: Spot[] = [-1.2, -0.4, 0.4, 1.2].flatMap((x) => [0.02, 0.38, 0.74].map((z) => ({ x, z })))

/** a tidy layout that follows the circuit diagram: the same columns, spread over the bench */
function tidy(def: ProjectDef): Record<string, Spot> {
  const columns = [...new Set(def.parts.map((p) => p.x))].sort((a, b) => a - b)
  return Object.fromEntries(
    def.parts.map((p) => {
      const mine = def.parts.filter((q) => q.x === p.x)
      const c = columns.indexOf(p.x)
      const x = columns.length > 1 ? -1.15 + (c * 2.3) / (columns.length - 1) : 0
      const z = mine.length > 1 ? -0.02 + (mine.indexOf(p) * 0.8) / (mine.length - 1) : 0.36
      return [p.id, { x, z }]
    }),
  )
}

/** gestures for the character: reach on every new wire, cheer when it starts working */
function useGestures(wires: number, working: boolean) {
  const [move, setMove] = useState<Gesture | null>(null)
  const last = useRef({ wires, working })
  useEffect(() => {
    if (working && !last.current.working) {
      setMove(gesture('cheer'))
      sfx('fanfare')
    } else if (wires > last.current.wires) {
      setMove(gesture('reach'))
      sfx('drop')
    }
    last.current = { wires, working }
  }, [wires, working])
  return move
}

function Banner({ tone, text }: { tone: 'bad' | 'good' | 'info'; text: string }) {
  return (
    <div className="pointer-events-none absolute inset-x-2 top-11 flex justify-center">
      <div data-status className={`max-w-lg rounded-full px-4 py-1.5 text-center text-xs font-bold shadow-lg ${tone === 'bad' ? 'bg-rose-500 text-white' : tone === 'good' ? 'bg-emerald-500 text-white' : 'bg-slate-900/85 text-slate-100'}`}>{text}</div>
    </div>
  )
}

/** the pretend world: tap to make it dark, rainy, to walk past… */
function Senses({ conds, world, setWorld }: { conds: Cond[]; world: Scenario; setWorld: (w: Scenario) => void }) {
  const all = conds.filter((c) => c !== 'any').map((c) => c as Exclude<Cond, 'any'>)
  const list = Object.values({ ...SENSORS, ...SWITCHES }).filter((s) => all.includes(s.yes as never))
  if (all.includes('timer' as never)) list.push({ sense: 'timer', yes: 'timer', no: 'quietTimer' })
  if (!list.length) return null
  return (
    <div className="pointer-events-auto absolute bottom-2 left-2 flex max-w-[60%] flex-wrap gap-1">
      {list.map((s) => (
        <button key={s.sense} data-world={s.sense} aria-pressed={!!world[s.sense]} onClick={() => (sfx('switch'), setWorld({ ...world, [s.sense]: !world[s.sense] }))} className={`rounded-full px-3 py-1.5 text-[11px] font-extrabold shadow ${world[s.sense] ? 'bg-amber-300 text-slate-900' : 'bg-slate-900/85 text-white'}`}>
          {LABEL[world[s.sense] ? s.yes : s.no]}
        </button>
      ))}
    </div>
  )
}
const LABEL: Partial<Record<Cond, string>> = { dark: 'Night', bright: 'Day', near: 'Someone close', still: 'Nobody near', pressed: 'Button down', released: 'Button up', on: 'Switch on', offSwitch: 'Switch off', touched: 'Touching', untouched: 'Not touching', open: 'Door open', closed: 'Door shut', hot: 'Hot', cool: 'Cool', rain: 'Raining', noRain: 'No rain', drySoil: 'Soil dry', wetSoil: 'Soil damp', loud: 'Noisy', quiet: 'Quiet', full: 'Tank full', notFull: 'Tank not full', smoke: 'Smoke', clearAir: 'Clear air', windy: 'Windy', calm: 'Calm', timer: 'Timer tick', quietTimer: 'Timer resting' }

const tool = 'rounded-lg bg-slate-700 px-2.5 py-1.5 text-[11px] font-extrabold text-white hover:bg-slate-600 disabled:opacity-35'

function Done({ def, prog, onShelf, onNext, again }: { def: ProjectDef; prog: Program; onShelf: () => void; onNext?: () => void; again?: string }) {
  return (
    <div className="flex h-full min-h-0 flex-col items-center gap-3 overflow-y-auto p-4" data-done>
      <div className="text-center">
        <div className="text-xl font-extrabold text-slate-900">You built the {def.name}!</div>
        <p className="mx-auto max-w-lg text-sm text-slate-600">{def.fact}</p>
      </div>
      <Preview3D def={def} prog={prog} className="min-h-72 w-full max-w-2xl flex-1 rounded-3xl" />
      <p className="text-center text-xs text-slate-500">Try it above. It is on your shelf: walk to the Maker Yard (south of the store) to put it on a pad.</p>
      <div className="flex flex-wrap justify-center gap-2">
        <button onClick={onShelf} className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white">
          Go to My projects
        </button>
        {onNext && (
          <button onClick={onNext} className="rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-bold text-white">
            {again ?? 'Next project →'}
          </button>
        )}
      </div>
    </div>
  )
}

/* ------------------------------------------------------- a set project */

export function ProjectStation({ def, onBack, goShelf, onNext }: { def: ProjectDef; onBack: () => void; goShelf: () => void; onNext?: () => void }) {
  const inv = useGame((s) => s.wallet.inv)
  const owned = useGame((s) => s.wallet.owned)
  const build = useGame((s) => s.buildProject)
  const hasCode = !!def.tests
  const [spots, setSpots] = useState<Record<string, Spot>>({})
  const [links, setLinks] = useState<string[]>([])
  const [prog, setProg] = useState<Program>(def.fixed ?? { rules: [], every: 2 })
  const [world, setWorld] = useState<Scenario>({})
  const [panel, setPanel] = useState<'none' | 'code' | 'diagram' | 'parts'>('none')
  const [hints, setHints] = useState(0)
  const [ghost, setGhost] = useState<[string, string] | null>(null)
  const [done, setDone] = useState(false)
  /** the switches and buttons the student has put on */
  const [flipped, setFlipped] = useState<Record<string, boolean>>({})
  const { dead, replace, useWatch } = useBurnout()
  const home = useMemo(() => tidy(def), [def])

  const judged = judgeWiring(def, links)
  const mats = pickMaterials(def.needs, inv)
  const codeOk = !hasCode || runTests(def, prog).every((r) => r.ok)
  const ready = !!mats && judged.ok && codeOk && !dead.size
  const placed = def.parts.filter((p) => spots[p.id]).length
  const made = judged.total - judged.missing.length

  // once the circuit is complete, open the program next to it
  const opened = useRef(false)
  useEffect(() => {
    if (!judged.ok || !hasCode || opened.current) return
    opened.current = true
    const t = window.setTimeout(() => setPanel('code'), 1200)
    return () => window.clearTimeout(t)
  }, [judged.ok, hasCode])

  // what is working on the bench right now
  const acts: Act[] = !judged.ok ? [] : hasCode ? evalRules(prog, world) : def.solution.rules[0].then ? [def.solution.rules[0].then as Act] : []
  const senseOf = (good: string) => ({ ...SWITCHES, ...SENSORS })[good]?.sense
  const closed = Object.fromEntries(def.parts.filter((p) => p.good in SWITCHES).map((p) => [p.id, hasCode ? !!world[senseOf(p.good)!] : !!flipped[p.id]]))

  // the parts that are on the bench and not burnt out. Under a working program, the ones it is resting take nothing
  const running = hasCode && judged.ok
  const resting = (p: (typeof def.parts)[number]) => running && p.good in LOADS && p.id !== 'mcu' && !p.r?.includes('OUT') && !DOES[p.good]?.some((a) => acts.includes(a))
  // current goes wherever the wires really take it, whether or not the circuit is finished
  const sim = solve(def.parts.filter((p) => spots[p.id] && !dead.has(p.id) && !resting(p)), links, closed, running)
  const live = new Set(def.parts.filter((p) => !def.sources.includes(p.id) && (sim.readings[p.id]?.level ?? 0) > 0.02).map((p) => p.id))
  if (running) for (const p of def.parts) if (p.id === 'mcu' || p.r?.includes('OUT')) live.add(p.id)
  useWatch(def.parts, sim)
  const move = useGestures(links.length, judged.ok && (hasCode || live.size > 0))
  const parts: BenchPart[] = def.parts.map((p) => ({ id: p.id, good: p.good, name: p.name, l: p.l ?? [], r: p.r ?? [] }))
  const tray: TrayItem[] = def.parts.filter((p) => !spots[p.id]).map((p) => ({ key: p.id, good: p.good, name: p.name }))
  const place = (id: string, at: Spot | null) => (sfx('plant'), setSpots((s) => ({ ...s, [id]: at ?? home[id] })))
  const showWire = () => {
    const next = judged.missing[0]
    if (!next) return
    setSpots((s) => ({ ...s, ...Object.fromEntries(next.map((t) => t.split('.')[0]).map((id) => [id, s[id] ?? home[id]])) }))
    setGhost(next)
  }

  if (done) return <Done def={def} prog={hasCode ? prog : def.solution} onShelf={goShelf} onNext={onNext} />

  const burnt = burnText(def.parts, dead)
  const smoking = def.parts.some((p) => sim.readings[p.id]?.over && !def.sources.includes(p.id))
  const status: { tone: 'bad' | 'good' | 'info'; text: string } = burnt
    ? { tone: 'bad', text: burnt }
    : judged.short
    ? { tone: 'bad', text: 'Short circuit! The + and − of the supply are joined and it is heating up. Remove that wire.' }
    : smoking
    ? { tone: 'bad', text: 'Careful! The LED is getting far too much current. Take that wire off before it burns out.' }
    : judged.bad.size
      ? { tone: 'bad', text: `${judged.bad.size} wire${judged.bad.size > 1 ? 's join' : ' joins'} the wrong things (red). Tap a wire to remove it.` }
      : judged.ok && !hasCode && !live.size
        ? { tone: 'info', text: 'All wired up. Now press the switch or button on the bench.' }
        : judged.ok
        ? { tone: 'good', text: hasCode ? (codeOk ? 'Wired and programmed. Try the world buttons, then build it!' : 'Current is flowing! Now tell the controller what to do.') : 'Current is flowing! Ready to build.' }
        : !placed
          ? { tone: 'info', text: 'Drag the parts from the tray on to the bench (or tap them).' }
          : { tone: 'info', text: `Drag from one dot to another to lay a wire. ${made} of ${judged.total} done.` }

  const steps = [
    { id: 'Parts', title: 'Parts on the bench', note: `${placed} / ${def.parts.length}`, ok: placed === def.parts.length, go: () => (setPanel('parts'), setSpots({ ...home, ...spots })) },
    { id: 'Wire', title: 'Wire the circuit', note: `${made} / ${judged.total}`, ok: judged.ok, go: () => setPanel('none') },
    ...(hasCode ? [{ id: 'Code', title: 'Program it', note: `${runTests(def, prog).filter((r) => r.ok).length} / ${def.tests!.length} tests`, ok: codeOk, go: () => setPanel(panel === 'code' ? 'none' : 'code') }] : []),
    { id: 'Build', title: 'Build it', note: mats ? `${PROJECT_COINS[def.level]} coins` : 'buy parts first', ok: false, go: () => (ready ? build(def.id, { ...prog, rules: prog.rules.filter((r) => r.when && r.then) }) && setDone(true) : setPanel('parts')) },
  ]
  const short = def.needs.filter((n) => n.ids.reduce((a, i) => a + (inv[i] ?? 0), 0) < (n.qty ?? 1))

  return (
    <Stage
      cardName="Your job"
      card={
        <>
        <div className="flex gap-2 lg:block">
          <div className="relative w-28 shrink-0 lg:w-full">
            <ProjectArt project={def} className="h-20 w-full rounded-xl lg:h-32" />
            <button onClick={onBack} className="absolute top-1 left-1 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-slate-700 shadow">
              ← Projects
            </button>
          </div>
          <div className="min-w-0">
            <div className="text-base leading-tight font-extrabold text-slate-900 lg:mt-2">{def.name}</div>
            <p className="mt-0.5 text-xs leading-snug text-slate-600">{def.goal}</p>
          </div>
        </div>
        <ol className="flex gap-1 overflow-x-auto lg:block lg:space-y-1">
          {steps.map((s, i) => (
            <li key={s.id} className="shrink-0">
              <button data-step={s.id} onClick={s.go} className={`flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left ${s.id === 'Build' && ready ? 'animate-pulse bg-emerald-500 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>
                <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-extrabold ${s.ok ? 'bg-emerald-500 text-white' : 'bg-white text-slate-600'}`}>{s.ok ? '✓' : i + 1}</span>
                <span className="leading-tight">
                  <span className="block text-xs font-extrabold whitespace-nowrap">{s.title}</span>
                  <span className="block text-[10px] opacity-70">{s.note}</span>
                </span>
              </button>
            </li>
          ))}
        </ol>
        <button onClick={() => setHints(Math.min(def.hints.length, hints + 1))} disabled={hints >= def.hints.length} className="w-full rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800 disabled:opacity-50">
          Give me a hint ({hints}/{def.hints.length})
        </button>
        {def.hints.slice(0, hints).map((h) => (
          <p key={h} className="rounded-lg bg-amber-50 p-2 text-xs leading-snug text-amber-900">
            {h}
          </p>
        ))}
        <p className="hidden rounded-lg bg-slate-50 p-2 text-[11px] leading-snug text-slate-500 lg:block">
          <b className="text-slate-700">How it works: </b>
          {def.concept}
        </p>
        </>
      }
      drawer={
        panel === 'code' || panel === 'parts' ? (
          <>
          <div className="mb-2 flex items-center justify-between">
            <div className="text-sm font-extrabold text-slate-900">{panel === 'code' ? 'Program the controller' : 'Your parts'}</div>
            <button onClick={() => setPanel('none')} className="rounded-full bg-slate-200 px-3 py-1 text-xs font-bold text-slate-600">
              Close
            </button>
          </div>
          {panel === 'code' ? (
            <CodeStudio def={def} prog={prog} setProg={setProg} world={world} setWorld={setWorld} />
          ) : (
            <>
              <ul className="grid grid-cols-3 gap-2">
                {def.needs.map((n) => {
                  const want = n.qty ?? 1
                  const have = n.ids.reduce((a, i) => a + (inv[i] ?? 0), 0)
                  const id = n.ids.find((i) => inv[i]) ?? n.ids[0]
                  return (
                    <li key={n.label} className={`flex flex-col items-center rounded-xl border-2 bg-white p-2 text-center ${have >= want ? 'border-emerald-300' : 'border-transparent'}`}>
                      <PartArt good={id} size={48} />
                      <span className="text-[11px] leading-tight font-bold text-slate-800">
                        {n.label}
                        {want > 1 ? ` × ${want}` : ''}
                      </span>
                      <span className={`text-[10px] font-semibold ${have >= want ? 'text-emerald-600' : 'text-slate-400'}`}>{have >= want ? 'In your bag' : `${GOOD_BY_ID[id]?.price} coins · have ${have}`}</span>
                    </li>
                  )
                })}
              </ul>
              {short.length > 0 && (
                <p className="mt-2 rounded-xl bg-slate-900 p-3 text-xs text-slate-200">
                  Buy the missing parts at <b className="text-white">counter 2</b>, at the far wall of the Physics Lab. You can practise the wiring{hasCode ? ' and code' : ''} now and buy later.
                  {usedSlots(inv) >= capacityOf(owned) - 2 && <span className="mt-1 block font-semibold text-rose-300">Your bag is nearly full. Counter 1 sells bigger backpacks.</span>}
                </p>
              )}
            </>
          )}
          </>
        ) : undefined
      }
    >
      {(inset) =>
        panel === 'diagram' ? (
          <div className="flex-1 overflow-y-auto bg-slate-100 p-3" style={{ paddingLeft: inset.left + 12 }}>
            <button onClick={() => setPanel('none')} className={`${tool} mb-2`}>
              ← Back to the 3D bench
            </button>
            <WiringBoard def={def} links={links} setLinks={setLinks} />
          </div>
        ) : (
          <Bench3D
            className="flex-1"
            inset={inset}
            parts={parts}
            spots={spots}
            setSpot={(id, at) => setSpots((s) => ({ ...s, [id]: at }))}
            links={links}
            setLinks={(l) => (setGhost(null), setLinks(l))}
            wireColor={(k) => (judged.bad.has(k) || judged.short ? WIRE.bad : WIRE[judged.role(k)])}
            live={live}
            blinking={new Set(acts.includes('blink') ? live : [])}
            colors={Object.fromEntries(def.parts.filter((p) => p.good === 'rgb').map((p) => [p.id, acts.includes('red') ? '#ef4444' : '#22c55e']))}
            closed={closed}
            onTap={(id) => {
              const good = def.parts.find((p) => p.id === id)!.good
              const s = senseOf(good)
              if (!hasCode && good in SWITCHES) (sfx('switch'), setFlipped({ ...flipped, [id]: !flipped[id] }))
              else if (s) (sfx('switch'), setWorld({ ...world, [s]: !world[s] }))
            }}
            tray={tray}
            onPlace={place}
            onRemovePart={(id) => (replace(id), setSpots(({ [id]: _, ...rest }) => rest))}
            dead={dead}
            onReplace={replace}
            hint={ghost && !links.includes(linkKey(...ghost)) ? ghost : null}
            action={move}
            sim={sim}
            outlines={def.parts.filter((p) => !spots[p.id]).map((p) => ({ key: p.id, name: p.name, at: home[p.id] }))}
            bar={
              <>
                <button className={tool} disabled={!links.length} onClick={() => setLinks(links.slice(0, -1))}>
                  ↶ Undo
                </button>
                <button className={tool} disabled={!links.length} onClick={() => (setLinks([]), setGhost(null))}>
                  Clear
                </button>
                <button className={tool} disabled={judged.ok || !judged.missing.length} onClick={showWire}>
                  Show me one wire
                </button>
                <button className={tool} onClick={() => setPanel('diagram')}>
                  2D diagram
                </button>
              </>
            }
            trayNote={tray.length ? <button onClick={() => setSpots({ ...home, ...spots })} className="rounded-lg bg-slate-700 px-3 py-1.5 font-bold text-white">Lay them all out</button> : null}
            overlay={
              <>
                <Banner {...status} />
                {judged.ok && hasCode && <Senses conds={def.conds ?? []} world={world} setWorld={setWorld} />}
                {ready && (
                  <div className="pointer-events-none absolute inset-x-0 bottom-14 flex justify-center">
                    <button data-build onClick={() => build(def.id, { ...prog, rules: prog.rules.filter((r) => r.when && r.then) }) && setDone(true)} className="pointer-events-auto rounded-2xl bg-emerald-500 px-8 py-3 text-base font-extrabold text-white shadow-2xl ring-4 ring-emerald-300/50 hover:bg-emerald-400">
                      Build it!
                    </button>
                  </div>
                )}
              </>
            }
          />
        )
      }
    </Stage>
  )
}

/* ------------------------------------------------------- invent your own */

let serial = 0

export function InventStation({ onBack, goShelf }: { onBack: () => void; goShelf: () => void }) {
  const inv = useGame((s) => s.wallet.inv)
  const build = useGame((s) => s.buildCustom)
  const [parts, setParts] = useState<FreePart[]>([])
  const [spots, setSpots] = useState<Record<string, Spot>>({})
  const [links, setLinks] = useState<string[]>([])
  const [closed, setClosed] = useState<Record<string, boolean>>({})
  const [world, setWorld] = useState<Scenario>({})
  const [coded, setCoded] = useState<Program>({ rules: [], every: 2 })
  const [practice, setPractice] = useState(false)
  const [panel, setPanel] = useState<'none' | 'code' | 'finish'>('none')
  const [name, setName] = useState('')
  const [shape, setShape] = useState<Look>('eco')
  const [made, setMade] = useState<{ def: string; prog: Program } | null>(null)

  const { dead, replace, useWatch } = useBurnout()
  const alive = parts.filter((p) => !dead.has(p.id))
  const probe = running(alive, links, closed, coded, world)
  // the circuit's own behaviour, unless a controller is in charge
  const prog = probe.brain ? coded : wiringProgram(alive, links)
  const brainConds = [...new Set(probe.inputs.map((p) => ({ ...SENSORS, ...SWITCHES })[p.good]))].flatMap((s) => [s.yes, s.no])
  const brainActs = [...new Set(parts.filter((p) => probe.driven.includes(p.id)).flatMap((p) => LOADS[p.good]))]
  const working = probe.live.size > 0 && probe.acts.length > 0
  // a plain circuit counts if some switch position makes it do something; a controller counts what is wired to it
  const outputs = probe.brain ? probe.direct.length + probe.driven.length : prog.rules.length
  const move = useGestures(links.length, working)
  const sim = solve(alive.filter((p) => !probe.driven.includes(p.id) || probe.live.has(p.id)), links, closed, probe.brain)
  useWatch(parts, sim)
  const basic = advice(alive, links)
  const burning = alive.some((p) => !POWER.includes(p.good) && sim.readings[p.id]?.over)
  const burnt = burnText(parts, dead)
  const dim = probe.direct.some((id) => sim.readings[id]?.level > 0 && sim.readings[id].level < 0.4)
  const tip = burnt
    ? { tone: 'bad' as const, text: burnt }
    : probe.brain && probe.driven.length && !coded.rules.some((r) => r.when && r.then)
      ? { tone: 'info' as const, text: 'The controller is ready. Now program it: tell it when to act.' }
      : burning && !probe.short
        ? { tone: 'bad' as const, text: 'An LED is taking far too much current and is smoking. Put a resistor in its loop before it burns out!' }
          : dim
          ? { tone: 'good' as const, text: 'It works, but dimly: parts in series share the voltage. Try giving each its own path.' }
          : basic

  const used: Record<string, number> = {}
  for (const p of parts) used[p.good] = (used[p.good] ?? 0) + 1
  const tray: TrayItem[] = BENCH_GOODS.filter((g) => (practice ? true : (inv[g] ?? 0) - (used[g] ?? 0) > 0)).map((g) => ({ key: g, good: g, name: GOOD_BY_ID[g]?.name ?? g, count: practice ? undefined : (inv[g] ?? 0) - (used[g] ?? 0) }))
  const ownsAll = !!pickMaterials([...parts.map((p) => p.good), 'wire'].map((id) => ({ ids: [id] })), inv)
  const rules = prog.rules.filter((r) => r.when && r.then)
  const canBuild = outputs > 0 && rules.length > 0 && ownsAll && !dead.size && !probe.short

  const place = (good: string, at: Spot | null) => {
    if (parts.length >= 12) return
    const id = `${good}${++serial}`
    const free = GRID.find((g) => !Object.values(spots).some((s) => Math.hypot(s.x - g.x, s.z - g.z) < 0.3)) ?? GRID[parts.length % GRID.length]
    sfx('plant')
    setParts((p) => [...p, { id, good }])
    setSpots((s) => ({ ...s, [id]: at ?? free }))
  }
  const remove = (id: string) => {
    replace(id)
    setParts(parts.filter((p) => p.id !== id))
    setSpots(({ [id]: _, ...rest }) => rest)
    setLinks(links.filter((k) => !k.split('~').some((t) => t.split('.')[0] === id)))
  }

  if (made) return <Done def={projectDef(made.def)!} prog={made.prog} onShelf={goShelf} again="Invent another" onNext={() => (replace(), setMade(null), setParts([]), setSpots({}), setLinks([]), setPanel('none'), setName(''))} />

  const codeDef: ProjectDef = { ...PROJECTS[0], id: 'invention', name: 'My invention', tests: [], conds: brainConds, acts: [...brainActs, 'off'], twin: true }
  const bench: BenchPart[] = parts.map((p) => ({ ...p, name: partName(parts, p), ...terminalsOf(p.good) }))

  return (
    <Stage
      cardName="Invention bench"
      card={
        <>
        <button onClick={onBack} className="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-bold text-slate-700">
          ← Projects
        </button>
        <div>
          <div className="text-base font-extrabold text-slate-900">Invent your own</div>
          <p className="text-xs leading-snug text-slate-600">No instructions. Wire any parts you own and see what happens. Add a controller and sensors to make it think.</p>
        </div>
        <label className="flex cursor-pointer items-center gap-2 rounded-xl bg-slate-100 p-2 text-xs font-bold text-slate-700">
          <input type="checkbox" checked={practice} onChange={(e) => (setPractice(e.target.checked), setParts([]), setSpots({}), setLinks([]))} />
          Practice with every part
        </label>
        <div className="rounded-xl bg-amber-50 p-2.5 text-[11px] leading-snug text-amber-900">
          <b>Ideas to try</b>
          <ul className="mt-1 list-disc space-y-0.5 pl-4">
            <li>Two lights, one switch</li>
            <li>A doorbell that also flashes</li>
            <li>A fan that starts when it is hot</li>
            <li>A night light for your pet</li>
          </ul>
        </div>
        {probe.brain && (
          <button data-code onClick={() => setPanel(panel === 'code' ? 'none' : 'code')} className="w-full rounded-xl bg-sky-500 px-3 py-2 text-xs font-extrabold text-white">
            Program the controller
          </button>
        )}
        <button data-finish disabled={!canBuild} onClick={() => setPanel('finish')} className={`w-full rounded-xl px-3 py-2.5 text-sm font-extrabold ${canBuild ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-400'}`}>
          Finish my invention
        </button>
        {!canBuild && <p className="text-[11px] leading-snug text-slate-500">{!outputs ? 'Make something light up, sound or move first.' : !rules.length ? 'Now give the controller at least one rule.' : 'You need to own these parts and a copper wire coil (counter 2, in the Physics Lab).'}</p>}
        </>
      }
      drawer={
        panel === 'code' && probe.brain ? (
          <>
          <div className="mb-2 flex items-center justify-between">
            <div className="text-sm font-extrabold text-slate-900">Program the controller</div>
            <button onClick={() => setPanel('none')} className="rounded-full bg-slate-200 px-3 py-1 text-xs font-bold text-slate-600">
              Close
            </button>
          </div>
          {!brainActs.length && <p className="mb-2 rounded-xl bg-amber-50 p-2 text-xs font-semibold text-amber-800">Wire an output to an OUT pin so the program has something to control.</p>}
          <CodeStudio def={codeDef} prog={coded} setProg={setCoded} world={world} setWorld={setWorld} />
          </>
        ) : panel === 'finish' ? (
          <div className="space-y-3">
          <div className="text-sm font-extrabold text-slate-900">Name it and give it a shape</div>
          <input data-name value={name} maxLength={24} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.stopPropagation()} placeholder="My invention" className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-bold text-slate-900 outline-none focus:ring-2 focus:ring-emerald-400" />
          <div className="grid grid-cols-3 gap-1.5">
            {SHAPES.map(([look, label]) => (
              <button key={look} data-shape={look} onClick={() => setShape(look)} className={`overflow-hidden rounded-xl border-2 bg-white text-[11px] font-bold text-slate-700 ${shape === look ? 'border-emerald-500' : 'border-transparent'}`}>
                <ProjectArt project={{ ...PROJECTS[0], id: `shape-${look}`, look, needs: [] }} className="aspect-[16/10] w-full" />
                {label}
              </button>
            ))}
          </div>
          <button
            data-build
            disabled={!canBuild}
            onClick={() => {
              const def = encodeCustom(shape, name, parts.map((p) => p.good))
              const saved = { ...prog, rules }
              if (build(def, parts.map((p) => p.good), saved)) setMade({ def, prog: saved })
            }}
            className="w-full rounded-2xl bg-emerald-500 py-3 text-base font-extrabold text-white disabled:bg-slate-300"
          >
            Build it!
          </button>
          <p className="text-[11px] text-slate-500">Building uses up the parts and one wire coil.</p>
          </div>
        ) : undefined
      }
    >
      {(inset) => (
        <Bench3D
          className="flex-1"
          inset={inset}
          parts={bench}
          spots={spots}
          setSpot={(id, at) => setSpots((s) => ({ ...s, [id]: at }))}
          links={links}
          setLinks={setLinks}
          wireColor={(k) => {
            const ends = k.split('~').map((t) => t.slice(t.indexOf('.') + 1))
            return probe.short ? WIRE.bad : ends.includes('+') ? WIRE['+'] : ends.includes('−') ? WIRE['−'] : WIRE.signal
          }}
          live={probe.live}
          blinking={probe.blinking}
          colors={Object.fromEntries(parts.filter((p) => p.good === 'rgb').map((p) => [p.id, probe.acts.includes('red') ? '#ef4444' : '#22c55e']))}
          closed={closed}
          onTap={(id) => {
            const p = parts.find((x) => x.id === id)!
            if (p.good in SWITCHES) (sfx('switch'), setClosed({ ...closed, [id]: !closed[id] }))
          }}
          tray={tray}
          onPlace={place}
          onRemovePart={remove}
          dead={dead}
          onReplace={replace}
          action={move}
          sim={sim}
          bar={
            <>
              <button className={tool} disabled={!links.length} onClick={() => setLinks(links.slice(0, -1))}>
                ↶ Undo
              </button>
              <button className={tool} disabled={!parts.length} onClick={() => (replace(), setParts([]), setSpots({}), setLinks([]))}>
                Clear bench
              </button>
            </>
          }
          trayNote={tray.length ? '' : parts.length ? 'That is every part you own.' : 'Your bag has no electronic parts yet. Buy some at counter 2 in the Physics Lab, or tick “Practice with every part”.'}
          overlay={
            <>
              <Banner {...tip} />
              {probe.brain && <Senses conds={brainConds} world={world} setWorld={setWorld} />}
            </>
          }
        />
      )}
    </Stage>
  )
}
