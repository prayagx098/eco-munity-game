/**
 * "Invent your own": students wire up any parts they like and the bench works out what would really happen.
 * Pure rules, so `npm run check:freebuild` can test them.
 */
import { PROJECT_BY_ID, evalRules, type Act, type CircuitPart, type Cond, type Program, type ProjectDef, type Rule, type Scenario, type Sense } from './projects'
import type { Look } from './looks'

export const POWER = ['battery', 'coincell', 'usb', 'solar', 'windgen', 'crank']
/** parts that are on/off and have no right way round */
export const SWITCHES: Record<string, { sense: Sense; yes: Cond; no: Cond }> = {
  button: { sense: 'pressed', yes: 'pressed', no: 'released' },
  switch: { sense: 'on', yes: 'on', no: 'offSwitch' },
  magnet: { sense: 'open', yes: 'open', no: 'closed' },
  level: { sense: 'full', yes: 'full', no: 'notFull' },
}
export const SENSORS: Record<string, { sense: Sense; yes: Cond; no: Cond }> = {
  ldr: { sense: 'dark', yes: 'dark', no: 'bright' },
  pir: { sense: 'near', yes: 'near', no: 'still' },
  temp: { sense: 'hot', yes: 'hot', no: 'cool' },
  mic: { sense: 'loud', yes: 'loud', no: 'quiet' },
  smoke: { sense: 'smoke', yes: 'smoke', no: 'clearAir' },
  touch: { sense: 'touched', yes: 'touched', no: 'untouched' },
  rainsensor: { sense: 'rain', yes: 'rain', no: 'noRain' },
  soil: { sense: 'drySoil', yes: 'drySoil', no: 'wetSoil' },
  windsensor: { sense: 'windy', yes: 'windy', no: 'calm' },
}
/** what each thing that uses power can be told to do */
export const LOADS: Record<string, Act[]> = {
  led: ['on', 'blink'], bulb: ['on', 'blink'], strip: ['on', 'blink'], rgb: ['red', 'green'], buzzer: ['beep'], speaker: ['play'], display: ['show'], motor: ['spin'], servo: ['open'], pump: ['pump'], vibrator: ['shake'],
}
/** every part that can be put on the free bench */
export const BENCH_GOODS = [...POWER, ...Object.keys(SWITCHES), 'resistor', ...Object.keys(LOADS), ...Object.keys(SENSORS), 'micro']

const NAME: Record<string, string> = {
  battery: 'Battery', coincell: 'Coin cell', usb: 'USB supply', solar: 'Solar panel', windgen: 'Wind turbine', crank: 'Hand crank', button: 'Button', switch: 'Switch', magnet: 'Door magnet', level: 'Float switch', resistor: 'Resistor',
  led: 'LED', bulb: 'Bulb', strip: 'LED strip', rgb: 'Colour LED', buzzer: 'Buzzer', speaker: 'Speaker', display: 'Screen', motor: 'Motor', servo: 'Servo arm', pump: 'Pump', vibrator: 'Vibrator',
  ldr: 'Light sensor', pir: 'Motion sensor', temp: 'Heat sensor', mic: 'Sound sensor', smoke: 'Smoke sensor', touch: 'Touch pad', rainsensor: 'Rain sensor', soil: 'Soil sensor', windsensor: 'Wind sensor', micro: 'Controller',
}

export interface FreePart {
  id: string
  good: string
}

export function terminalsOf(good: string): { l: string[]; r: string[] } {
  if (POWER.includes(good)) return { l: [], r: ['+', '−'] }
  if (good in SWITCHES || good === 'resistor') return { l: ['a'], r: ['b'] }
  if (good in SENSORS) return { l: ['VCC', 'GND'], r: ['OUT'] }
  if (good === 'micro') return { l: ['V+', 'GND', 'IN1', 'IN2', 'IN3'], r: ['OUT1', 'OUT2', 'OUT3'] }
  return { l: ['+'], r: ['−'] }
}

export function partName(parts: FreePart[], p: FreePart) {
  const same = parts.filter((x) => x.good === p.good)
  return same.length > 1 ? `${NAME[p.good]} ${same.indexOf(p) + 1}` : (NAME[p.good] ?? p.good)
}

/** what the wires join, and which of the parts can actually work */
export function analyse(parts: FreePart[], links: string[], closed: Record<string, boolean>) {
  const up = new Map<string, string>()
  const net = (t: string): string => {
    const p = up.get(t) ?? t
    if (p === t) return t
    const root = net(p)
    up.set(t, root)
    return root
  }
  const join = (a: string, b: string) => up.set(net(a), net(b))
  for (const k of links) {
    const [a, b] = k.split('~')
    join(a, b)
  }
  // wires and closed switches make one point of everything they touch
  for (const p of parts) if (p.good in SWITCHES && closed[p.id]) join(`${p.id}.a`, `${p.id}.b`)

  /** one-way or two-way paths through parts that let some current pass */
  const paths: { from: string; to: string; id: string }[] = []
  for (const p of parts) {
    const two = (a: string, b: string, both: boolean) => {
      paths.push({ from: net(`${p.id}.${a}`), to: net(`${p.id}.${b}`), id: p.id })
      if (both) paths.push({ from: net(`${p.id}.${b}`), to: net(`${p.id}.${a}`), id: p.id })
    }
    if (p.good === 'resistor') two('a', 'b', true)
    else if (p.good in LOADS) two('+', '−', p.good === 'bulb')
  }
  const reach = (start: string[], back: boolean, not: string) => {
    const seen = new Set(start)
    const todo = [...start]
    while (todo.length) {
      const at = todo.pop()!
      for (const e of paths) {
        const [a, b] = back ? [e.to, e.from] : [e.from, e.to]
        if (e.id === not || a !== at || seen.has(b)) continue
        seen.add(b)
        todo.push(b)
      }
    }
    return seen
  }

  const supplies = parts.filter((p) => POWER.includes(p.good))
  const plus = supplies.map((p) => net(`${p.id}.+`))
  const minus = supplies.map((p) => net(`${p.id}.−`))
  const short = supplies.some((p) => net(`${p.id}.+`) === net(`${p.id}.−`))
  /** true when this part has a way from + into one terminal and from the other back to − */
  const between = (p: FreePart, a: string, b: string, sources: string[]) => reach(sources, false, p.id).has(net(`${p.id}.${a}`)) && reach(minus, true, p.id).has(net(`${p.id}.${b}`))

  const mcu = parts.find((p) => p.good === 'micro')
  const brain = !!mcu && !short && reach(plus, false, '').has(net(`${mcu.id}.V+`)) && reach(minus, true, '').has(net(`${mcu.id}.GND`))
  const outs = brain ? [1, 2, 3].map((i) => net(`${mcu!.id}.OUT${i}`)) : []
  const ins = brain ? [1, 2, 3].map((i) => net(`${mcu!.id}.IN${i}`)) : []

  const direct: string[] = []
  const driven: string[] = []
  for (const p of parts.filter((x) => x.good in LOADS)) {
    if (short) continue
    const ways: [string, string][] = p.good === 'bulb' ? [['+', '−'], ['−', '+']] : [['+', '−']]
    if (ways.some(([a, b]) => between(p, a, b, plus))) direct.push(p.id)
    else if (outs.length && ways.some(([a, b]) => between(p, a, b, outs))) driven.push(p.id)
  }

  // what the controller can notice: powered sensors, and switches that feed an input
  const inputs: { id: string; good: string }[] = []
  if (brain)
    for (const p of parts) {
      if (p.good in SENSORS && between(p, 'VCC', 'GND', plus) && ins.includes(net(`${p.id}.OUT`))) inputs.push(p)
      if (p.good in SWITCHES) {
        const sides = ['a', 'b'].map((s) => net(`${p.id}.${s}`))
        const fed = (x: string) => plus.includes(x) || ins.includes(x)
        // open, so judge it as if it were wired: one leg to power, the other to an input
        if (links.some((k) => k.split('~').includes(`${p.id}.a`)) && links.some((k) => k.split('~').includes(`${p.id}.b`)) && sides.every(fed) && sides.some((x) => ins.includes(x))) inputs.push(p)
      }
    }

  return { short, brain, direct, driven, inputs }
}

/** switches as they are on the bench when nobody touches them: all open */
const combos = (ids: string[]) => ids.slice(0, 3).reduce<Record<string, boolean>[]>((acc, id) => acc.flatMap((c) => [{ ...c, [id]: true }, { ...c, [id]: false }]), [{}])

/** a circuit without a controller has its "program" in the wiring: work it out by trying every switch position */
export function wiringProgram(parts: FreePart[], links: string[]): Program {
  const switches = parts.filter((p) => p.good in SWITCHES).map((p) => p.id)
  const rules: Rule[] = []
  for (const c of combos(switches)) {
    const { direct } = analyse(parts, links, c)
    const acts = [...new Set(parts.filter((p) => direct.includes(p.id)).map((p) => LOADS[p.good][0]))]
    if (!acts.length) continue
    const when = switches.slice(0, 2).map((id) => {
      const s = SWITCHES[parts.find((p) => p.id === id)!.good]
      return c[id] ? s.yes : s.no
    })
    rules.push({ when: when[0] ?? 'any', and: when[1] ?? 'none', then: acts[0], also: acts[1] ?? 'none' })
  }
  return { rules: rules.slice(0, 5), every: 2 }
}

/** what is working right now, with these switches and this pretend world */
export function running(parts: FreePart[], links: string[], closed: Record<string, boolean>, prog: Program, world: Scenario) {
  const a = analyse(parts, links, closed)
  // a switch that feeds the controller is read by it
  const seen: Scenario = { ...world }
  for (const p of a.inputs) if (p.good in SWITCHES) seen[SWITCHES[p.good].sense] = !!closed[p.id]
  const acts = a.brain ? evalRules(prog, seen) : []
  const live = new Set<string>(a.direct)
  for (const p of parts) if (a.driven.includes(p.id) && acts.some((x) => LOADS[p.good].includes(x))) live.add(p.id)
  if (a.brain) live.add(parts.find((p) => p.good === 'micro')!.id)
  for (const p of a.inputs) if (p.good in SENSORS) live.add(p.id)
  const running: Act[] = []
  for (const p of parts) if (live.has(p.id) && p.good in LOADS) running.push(a.driven.includes(p.id) ? acts.find((x) => LOADS[p.good].includes(x))! : LOADS[p.good][0])
  return { ...a, live, acts: [...new Set(running)], blinking: new Set(parts.filter((p) => a.driven.includes(p.id) && acts.includes('blink')).map((p) => p.id)) }
}

/** friendly advice about the circuit as it stands */
export function advice(parts: FreePart[], links: string[]): { tone: 'bad' | 'good' | 'info'; text: string } {
  if (!parts.length) return { tone: 'info', text: 'Drag any parts from the tray on to the bench. There is no wrong invention.' }
  if (!parts.some((p) => POWER.includes(p.good))) return { tone: 'info', text: 'Everything needs power. Add a battery or another supply.' }
  const switches = parts.filter((p) => p.good in SWITCHES)
  const all = Object.fromEntries(switches.map((p) => [p.id, true]))
  const a = analyse(parts, links, all)
  if (analyse(parts, links, {}).short || a.short) return { tone: 'bad', text: 'Short circuit! The + and − of the supply are joined with nothing in between. Remove that wire.' }
  if (parts.some((p) => p.good === 'micro') && !a.brain) return { tone: 'info', text: 'Power the controller: supply + to V+, and supply − to GND.' }
  if (!a.direct.length && !a.driven.length) return { tone: 'info', text: 'Add an output (light, buzzer, motor…) and make a loop: supply +, into the part, out of it, back to supply −.' }
  const led = parts.some((p) => p.good === 'led' && (a.direct.includes(p.id) || a.driven.includes(p.id)))
  if (led && !parts.some((p) => p.good === 'resistor')) return { tone: 'good', text: 'It works! Real LEDs need a resistor in their path or they burn out. Can you add one?' }
  return { tone: 'good', text: switches.length ? 'It works! Tap your switches to try it.' : 'It works! Current is flowing round your loop.' }
}

/* ---------------------------------------------------------------- saving */

const clean = (name: string) => name.replace(/[|~]/g, '').trim().slice(0, 24) || 'My invention'
export const encodeCustom = (look: Look, name: string, goods: string[]) => `custom|${look}|${clean(name)}|${goods.join(',')}`

/** shapes a student can give their invention */
export const SHAPES: [Look, string][] = [
  ['eco', 'House'], ['desk', 'Lamp'], ['fan', 'Fan'], ['rover', 'Rover'], ['speaker', 'Speaker'], ['screen', 'Sign'], ['welcome', 'Gate'], ['greenhouse', 'Greenhouse'], ['lighthouse', 'Tower'], ['alarm', 'Alarm box'], ['sprinkler', 'Garden'], ['scarecrow', 'Robot friend'],
]

/** the project behind a saved build: one of the 75, or a student's own invention */
export function projectDef(def: string): ProjectDef | undefined {
  if (!def.startsWith('custom|')) return PROJECT_BY_ID[def]
  const [, look, name, list = ''] = def.split('|')
  if (!SHAPES.some(([l]) => l === look)) return undefined
  const goods = list.split(',').filter((g) => BENCH_GOODS.includes(g))
  const parts: CircuitPart[] = goods.map((good, i) => ({ id: `${good}${i}`, good, name: NAME[good], icon: '🔧', x: 0, y: 0, ...terminalsOf(good) }))
  return {
    id: def,
    name: clean(name),
    icon: '💡',
    level: 2,
    body: 'sign',
    look: look as Look,
    goal: 'Your own invention.',
    concept: '',
    fact: 'You designed this one yourself: nobody has built it quite this way before.',
    hints: [],
    needs: [],
    parts,
    links: [],
    variants: [],
    sources: [],
    solution: { rules: [], every: 2 },
  }
}
