import { useState } from 'react'
import { ACTS, CONDS, evalRules, firingRule, runTests, type Act, type Cond, type Program, type ProjectDef, type Rule, type Scenario, type Sense } from '../../../state/projects'
import { PartArt } from '../../art/PartArt'
import { sfx } from '../../../audio/audio'

type SlotName = 'when' | 'and' | 'then' | 'also'
const isCondSlot = (s: SlotName) => s === 'when' || s === 'and'
const condOf = (c: Cond | 'none' | '') => (c && c !== 'none' && c !== 'any' ? CONDS[c] : null)
const actOf = (a: Act | 'none' | '' | undefined) => (a && a !== 'none' ? ACTS[a] : null)
const blank = (): Rule => ({ when: '', and: 'none', then: '', also: 'none' })
const empty = (r: Rule, s: SlotName) => !r[s] || r[s] === 'none'

/** the gadget itself, doing whatever the program says right now */
function Device({ def, acts }: { def: ProjectDef; acts: Act[] }) {
  const outputs = def.parts.filter((p) => !['power', 'mcu', 'res'].includes(p.id) && !p.r?.includes('OUT'))
  const does = (good: string): Act | null => {
    const mine: Record<string, Act[]> = { led: ['on', 'blink'], strip: ['on', 'blink'], rgb: ['red', 'green'], buzzer: ['beep'], speaker: ['play'], display: ['show'], motor: ['spin', 'turn'], servo: ['open', 'turn'], pump: ['pump'], vibrator: ['shake'] }
    return acts.find((a) => mine[good]?.includes(a)) ?? null
  }
  const look: Partial<Record<Act, string>> = {
    on: 'bg-amber-300 shadow-[0_0_28px_8px_rgba(252,211,77,0.75)]',
    blink: 'bg-amber-300 shadow-[0_0_28px_8px_rgba(252,211,77,0.75)] animate-[pulse_0.5s_steps(2)_infinite]',
    red: 'bg-rose-500 shadow-[0_0_28px_8px_rgba(244,63,94,0.7)]',
    green: 'bg-emerald-400 shadow-[0_0_28px_8px_rgba(52,211,153,0.7)]',
    beep: 'bg-sky-200 animate-[ping_0.8s_ease-out_infinite]',
    play: 'bg-violet-300 animate-bounce',
    show: 'bg-lime-200',
    spin: 'bg-sky-100',
    turn: 'bg-amber-100',
    open: 'bg-emerald-100',
    pump: 'bg-sky-300',
    shake: 'bg-fuchsia-200',
  }
  const move: Partial<Record<Act, string>> = { spin: 'animate-spin', turn: 'rotate-45', open: '-rotate-45 -translate-y-1', shake: 'animate-[pulse_0.12s_linear_infinite] translate-x-0.5', pump: 'animate-bounce' }
  return (
    <div className="flex min-h-[7rem] items-center justify-center gap-6 rounded-xl bg-slate-800 p-4">
      {outputs.map((p) => {
        const a = does(p.good)
        return (
          <div key={p.id} className="flex flex-col items-center gap-1.5">
            <div className="relative flex h-16 w-16 items-center justify-center">
              <div className={`absolute inset-1 rounded-full transition-all ${a ? look[a] : 'bg-slate-700'}`} />
              <span className={`relative inline-block transition-transform duration-300 ${a ? (move[a] ?? '') : 'opacity-60 grayscale'}`}>
                <PartArt good={p.good} size={46} />
              </span>
            </div>
            <span className="text-[10px] font-semibold text-slate-300">{p.name}</span>
            <span className={`text-[10px] font-bold ${a ? 'text-emerald-300' : 'text-slate-500'}`}>{a ? ACTS[a].label : 'off'}</span>
          </div>
        )
      })}
    </div>
  )
}

/**
 * The Code Studio: build rules by snapping blocks into place, flip the sensors in the simulator to watch the gadget react,
 * and see the tests turn green as the program gets it right.
 */
export function CodeStudio({ def, prog, setProg }: { def: ProjectDef; prog: Program; setProg: (p: Program) => void }) {
  const rules = prog.rules.length ? prog.rules : [blank()]
  const [slot, setSlot] = useState<{ rule: number; name: SlotName } | null>({ rule: 0, name: 'when' })
  const [world, setWorld] = useState<Scenario>({})
  const [asText, setAsText] = useState(false)
  const conds = def.conds ?? []
  const acts = def.acts ?? []
  const senses = [...new Set(conds.map((c) => condOf(c)!.sense))] as Sense[]
  const results = runTests(def, prog)
  const passed = results.filter((r) => r.ok).length
  const live = evalRules({ ...prog, rules }, world)
  const firing = firingRule({ ...prog, rules }, world)
  const save = (next: Rule[]) => setProg({ ...prog, rules: next })

  /** put a block into a slot, then move on to the next gap */
  const place = (kind: 'cond' | 'act', value: string, target = slot) => {
    let t = target
    const fits = t && (kind === 'cond') === isCondSlot(t.name) && rules[t.rule]
    if (!fits) {
      const name: SlotName = kind === 'cond' ? 'when' : 'then'
      const i = rules.findIndex((r) => empty(r, name))
      if (i < 0 && rules.length >= 5) return
      t = { rule: i < 0 ? rules.length : i, name }
    }
    const next = [...rules]
    next[t!.rule] = { ...(next[t!.rule] ?? blank()), [t!.name]: value }
    save(next)
    sfx('drop')
    const r = next[t!.rule]
    setSlot(empty(r, 'when') ? { rule: t!.rule, name: 'when' } : empty(r, 'then') ? { rule: t!.rule, name: 'then' } : null)
  }
  const clear = (i: number, name: SlotName) => {
    const next = [...rules]
    next[i] = { ...next[i], [name]: name === 'and' || name === 'also' ? 'none' : '' }
    save(next)
    setSlot({ rule: i, name })
  }
  const swap = (i: number, j: number) => {
    const next = [...rules]
    ;[next[i], next[j]] = [next[j], next[i]]
    save(next)
  }

  const slotEl = (i: number, name: SlotName, hint: string) => {
    const r = rules[i]
    const block = isCondSlot(name) ? condOf(r[name] as Cond) : actOf(r[name] as Act)
    const active = slot?.rule === i && slot.name === name
    const tone = isCondSlot(name) ? 'bg-violet-500 border-violet-300' : 'bg-sky-500 border-sky-300'
    return (
      <button
        data-slot={`${i}-${name}`}
        onClick={() => (block ? clear(i, name) : setSlot({ rule: i, name }))}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault()
          const [kind, value] = e.dataTransfer.getData('text/plain').split(':')
          if ((kind === 'cond') === isCondSlot(name)) place(kind as 'cond' | 'act', value, { rule: i, name })
        }}
        title={block ? 'Tap to remove this block' : 'Tap, then pick a block'}
        className={`flex min-h-[2.1rem] items-center gap-1.5 rounded-lg border-2 px-2.5 text-xs font-bold transition ${block ? `${tone} text-white shadow` : `border-dashed ${active ? 'animate-pulse border-amber-300 bg-amber-300/20 text-amber-200' : 'border-slate-600 text-slate-500 hover:border-slate-400'}`}`}
      >
        {block ? block.label : hint}
      </button>
    )
  }

  const chip = (kind: 'cond' | 'act', value: string, label: string) => (
    <button
      key={value}
      data-block={`${kind}:${value}`}
      draggable
      onDragStart={(e) => e.dataTransfer.setData('text/plain', `${kind}:${value}`)}
      onClick={() => place(kind, value)}
      className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold text-white shadow-sm transition active:scale-95 ${kind === 'cond' ? 'bg-violet-500 hover:bg-violet-400' : 'bg-sky-500 hover:bg-sky-400'}`}
    >
      {label}
    </button>
  )

  return (
    <div className="grid gap-3 lg:grid-cols-[1.35fr_1fr]">
      <div className="space-y-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-3">
          <div className="mb-1.5 text-[11px] font-bold tracking-wide text-violet-600 uppercase">If blocks · what the sensors notice</div>
          <div className="flex flex-wrap gap-1.5">{conds.map((c) => chip('cond', c, condOf(c)!.label))}</div>
          <div className="mt-2.5 mb-1.5 text-[11px] font-bold tracking-wide text-sky-600 uppercase">Do blocks · what the gadget does</div>
          <div className="flex flex-wrap gap-1.5">{acts.map((a) => chip('act', a, ACTS[a].label))}</div>
        </div>

        <div className="space-y-2 rounded-2xl bg-slate-900 p-3">
          <div className="flex items-center justify-between text-[11px] font-bold tracking-wide text-slate-400 uppercase">
            <span>Your program · read from the top</span>
            <button onClick={() => setAsText(!asText)} className="rounded-md bg-slate-800 px-2 py-1 text-slate-300 normal-case hover:bg-slate-700">
              {asText ? 'Show blocks' : 'Show as code'}
            </button>
          </div>
          {asText ? (
            <pre className="overflow-x-auto rounded-lg bg-black/40 p-3 font-mono text-[12px] leading-relaxed text-emerald-300">
              {`forever:\n${rules
                .filter((r) => r.when && r.then)
                .map((r, i) => `  ${i ? 'elif' : 'if'} ${r.when}${r.and !== 'none' ? ` and ${r.and}` : ''}:\n      ${r.then}()${r.also && r.also !== 'none' ? `\n      ${r.also}()` : ''}\n`)
                .join('')}${rules.some((r) => r.when && r.then) ? '  else:\n      off()' : '  off()'}`}
            </pre>
          ) : (
            rules.map((_, i) => (
              <div key={i} className={`rounded-xl border-2 p-2.5 transition ${firing === i ? 'border-emerald-400 bg-emerald-400/10' : 'border-slate-700 bg-slate-800/70'}`}>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="w-14 text-xs font-extrabold text-violet-300">{i === 0 ? 'IF' : 'ELSE IF'}</span>
                  {slotEl(i, 'when', 'drop an If block')}
                  <span className="text-[11px] font-bold text-amber-300">AND</span>
                  {slotEl(i, 'and', '(optional)')}
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <span className="w-14 text-xs font-extrabold text-sky-300">DO</span>
                  {slotEl(i, 'then', 'drop a Do block')}
                  {def.twin && (
                    <>
                      <span className="text-[11px] font-bold text-amber-300">ALSO</span>
                      {slotEl(i, 'also', '(optional)')}
                    </>
                  )}
                  <span className="ml-auto flex gap-1 text-slate-400">
                    {firing === i && <span className="self-center pr-1 text-[10px] font-bold text-emerald-300">running</span>}
                    <button aria-label="Move rule up" disabled={i === 0} onClick={() => swap(i, i - 1)} className="rounded px-1.5 hover:bg-slate-700 disabled:opacity-25">
                      ▲
                    </button>
                    <button aria-label="Move rule down" disabled={i === rules.length - 1} onClick={() => swap(i, i + 1)} className="rounded px-1.5 hover:bg-slate-700 disabled:opacity-25">
                      ▼
                    </button>
                    <button aria-label="Delete rule" onClick={() => (save(rules.filter((_, k) => k !== i)), setSlot(null))} className="rounded px-1.5 hover:bg-rose-500/30 hover:text-rose-300">
                      ✕
                    </button>
                  </span>
                </div>
              </div>
            ))
          )}
          <div className="flex items-center gap-3 text-[11px]">
            {rules.length < 5 && !asText && (
              <button
                onClick={() => {
                  save([...rules, blank()])
                  setSlot({ rule: rules.length, name: 'when' })
                }}
                className="rounded-lg bg-slate-700 px-2.5 py-1.5 font-bold text-slate-100 hover:bg-slate-600"
              >
                + Add a rule
              </button>
            )}
            <span className="text-slate-400">OTHERWISE everything is off</span>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <div className="space-y-2 rounded-2xl bg-slate-900 p-3">
          <div className="text-[11px] font-bold tracking-wide text-slate-400 uppercase">Simulator · change the world</div>
          <div className="flex flex-wrap gap-1.5">
            {senses.map((s) => {
              const c = conds.map((x) => [x, condOf(x)!] as const).filter(([, d]) => d.sense === s)
              const state = c.find(([, d]) => d.is === !!world[s])?.[1] ?? c[0][1]
              return (
                <button
                  key={s}
                  data-sense={s}
                  aria-pressed={!!world[s]}
                  onClick={() => setWorld({ ...world, [s]: !world[s] })}
                  className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition ${world[s] ? 'bg-amber-300 text-slate-900' : 'bg-slate-700 text-slate-200 hover:bg-slate-600'}`}
                >
                  <span className={`h-2 w-2 rounded-full ${world[s] ? 'bg-slate-900' : 'bg-slate-500'}`} />
                  {state.label}
                </button>
              )
            })}
          </div>
          <Device def={def} acts={live} />
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-3">
          <div className="mb-1 flex justify-between text-[11px] font-bold tracking-wide text-slate-500 uppercase">
            <span>Tests</span>
            <span className={passed === results.length ? 'text-emerald-600' : ''}>
              {passed} / {results.length} passing
            </span>
          </div>
          <div className="mb-2 h-2 overflow-hidden rounded-full bg-slate-200">
            <div className={`h-full rounded-full transition-all ${passed === results.length ? 'bg-emerald-500' : 'bg-amber-400'}`} style={{ width: `${(passed / results.length) * 100}%` }} />
          </div>
          <div className="space-y-1.5">
            {results.map((r) => (
              <button key={r.test.say} onClick={() => setWorld(r.test.s)} className={`block w-full rounded-lg border px-2.5 py-1.5 text-left text-xs ${r.ok ? 'border-emerald-200 bg-emerald-50' : 'border-rose-200 bg-rose-50'}`}>
                <span className="font-bold text-slate-800">
                  {r.ok ? '✅' : '❌'} {r.test.say}
                </span>
                <span className="block text-[11px] text-slate-500">
                  should {r.test.expect.length ? r.test.expect.map((a) => ACTS[a].label).join(' and ') : 'stay off'}
                  {!r.ok && <span className="text-rose-500"> · yours: {r.got.length ? r.got.map((a) => ACTS[a].label).join(' and ') : 'off'}</span>}
                </span>
              </button>
            ))}
          </div>
          <div className="mt-1.5 text-[10px] text-slate-400">Tap a test to try it in the simulator.</div>
        </div>
      </div>
    </div>
  )
}
