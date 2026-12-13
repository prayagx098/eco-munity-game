/**
 * The 75 maker projects. Each is written as a short description; the builders below turn it into the circuit board,
 * the shopping list, every wiring that works and the tests, so they can never disagree with each other.
 */
import { CONDS, evalRules, type Act, type CircuitPart, type Cond, type Need, type Program, type ProjectDef, type Rule, type Scenario, type Sense, type Test } from './projects'

export type Spec = () => ProjectDef
type Level = 1 | 2 | 3
type Body = ProjectDef['body']
type Link = [string, string]

/* ------------------------------------------------------------------ */
/* Parts                                                               */
/* ------------------------------------------------------------------ */

interface Part {
  good: string[]
  name: string
  icon: string
  /** non-polar parts (a/b) work either way round */
  flat?: boolean
}
const PARTS = {
  // power supplies
  bat: { good: ['battery'], name: 'Battery', icon: '🔋' },
  power: { good: ['battery', 'solar', 'usb'], name: 'Power', icon: '🔋' },
  sol: { good: ['solar'], name: 'Solar panel', icon: '☀️' },
  cell: { good: ['coincell'], name: 'Coin cell', icon: '🪫' },
  usb: { good: ['usb'], name: 'USB supply', icon: '🔌' },
  wind: { good: ['windgen'], name: 'Wind turbine', icon: '🌬' },
  crank: { good: ['crank'], name: 'Hand crank', icon: '🔁' },
  // two-leg parts
  led: { good: ['led'], name: 'LED', icon: '💡' },
  bulb: { good: ['bulb'], name: 'Lamp bulb', icon: '🔦', flat: true },
  strip: { good: ['strip'], name: 'LED strip', icon: '✨' },
  buz: { good: ['buzzer'], name: 'Buzzer', icon: '🔔' },
  spk: { good: ['speaker'], name: 'Speaker', icon: '🔊' },
  mot: { good: ['motor'], name: 'Motor', icon: '⚙️' },
  pump: { good: ['pump'], name: 'Water pump', icon: '🚰' },
  vib: { good: ['vibrator'], name: 'Vibrator', icon: '📳' },
  res: { good: ['resistor'], name: 'Resistor', icon: '🟫', flat: true },
  btn: { good: ['button'], name: 'Button', icon: '🔘', flat: true },
  swi: { good: ['switch'], name: 'Switch', icon: '🎚', flat: true },
  mag: { good: ['magnet'], name: 'Door magnet', icon: '🧲', flat: true },
  float: { good: ['level'], name: 'Float switch', icon: '🌊', flat: true },
} satisfies Record<string, Part>
type Kind = keyof typeof PARTS

interface Sensor {
  good: string
  name: string
  icon: string
  sense: Sense
  yes: Cond
  no: Cond
  /** how a test describes each state */
  say: [string, string]
  about: string
}
const SENSORS = {
  ldr: { good: 'ldr', name: 'Light sensor', icon: '🌗', sense: 'dark', yes: 'dark', no: 'bright', say: ['night', 'day'], about: 'A light sensor tells the controller whether it is dark.' },
  pir: { good: 'pir', name: 'Motion sensor', icon: '📡', sense: 'near', yes: 'near', no: 'still', say: ['someone close', 'nobody near'], about: 'A motion sensor notices the warmth of someone moving nearby.' },
  button: { good: 'button', name: 'Button', icon: '🔘', sense: 'pressed', yes: 'pressed', no: 'released', say: ['button pressed', 'button free'], about: 'A button tells the controller when it is pressed.' },
  switch: { good: 'switch', name: 'Switch', icon: '🎚', sense: 'on', yes: 'on', no: 'offSwitch', say: ['switch on', 'switch off'], about: 'A switch stays where you leave it: on or off.' },
  touch: { good: 'touch', name: 'Touch pad', icon: '👆', sense: 'touched', yes: 'touched', no: 'untouched', say: ['pad touched', 'pad free'], about: 'A touch pad senses a fingertip with no moving parts.' },
  door: { good: 'magnet', name: 'Door sensor', icon: '🚪', sense: 'open', yes: 'open', no: 'closed', say: ['door open', 'door shut'], about: 'A magnet sensor knows when a door moves apart from its frame.' },
  temp: { good: 'temp', name: 'Temperature sensor', icon: '🌡', sense: 'hot', yes: 'hot', no: 'cool', say: ['hot', 'cool'], about: 'A temperature sensor measures how warm it is.' },
  rain: { good: 'rainsensor', name: 'Rain sensor', icon: '☔', sense: 'rain', yes: 'rain', no: 'noRain', say: ['raining', 'no rain'], about: 'Water drops on a rain sensor let a tiny current through.' },
  soil: { good: 'soil', name: 'Soil sensor', icon: '🪴', sense: 'drySoil', yes: 'drySoil', no: 'wetSoil', say: ['soil dry', 'soil damp'], about: 'A soil sensor checks whether plants have enough water.' },
  sound: { good: 'mic', name: 'Sound sensor', icon: '🎤', sense: 'loud', yes: 'loud', no: 'quiet', say: ['noisy', 'quiet'], about: 'A sound sensor is a small microphone that measures loudness.' },
  level: { good: 'level', name: 'Water level', icon: '🌊', sense: 'full', yes: 'full', no: 'notFull', say: ['tank full', 'tank not full'], about: 'A level sensor tells when water reaches the top.' },
  gas: { good: 'smoke', name: 'Smoke sensor', icon: '💨', sense: 'smoke', yes: 'smoke', no: 'clearAir', say: ['smoke', 'clear air'], about: 'A smoke sensor sniffs the air for tiny particles.' },
  wind: { good: 'windsensor', name: 'Wind sensor', icon: '🍃', sense: 'windy', yes: 'windy', no: 'calm', say: ['windy', 'calm'], about: 'A wind sensor spins faster as the wind grows.' },
} satisfies Record<string, Sensor>
type SensorKind = keyof typeof SENSORS

interface Output {
  good: string[]
  name: string
  icon: string
  acts: Act[]
}
const OUTPUTS = {
  led: { good: ['led'], name: 'LED', icon: '💡', acts: ['on', 'blink'] },
  rgb: { good: ['rgb'], name: 'Colour LED', icon: '🌈', acts: ['red', 'green'] },
  strip: { good: ['strip'], name: 'LED strip', icon: '✨', acts: ['on', 'blink'] },
  buz: { good: ['buzzer'], name: 'Buzzer', icon: '🔔', acts: ['beep'] },
  spk: { good: ['speaker'], name: 'Speaker', icon: '🔊', acts: ['play'] },
  screen: { good: ['display'], name: 'Screen', icon: '📟', acts: ['show'] },
  mot: { good: ['motor'], name: 'Motor', icon: '⚙️', acts: ['spin'] },
  tracker: { good: ['motor', 'servo'], name: 'Motor', icon: '⚙️', acts: ['turn'] },
  servo: { good: ['servo'], name: 'Servo arm', icon: '🦾', acts: ['open'] },
  pump: { good: ['pump'], name: 'Water pump', icon: '🚰', acts: ['pump'] },
  vib: { good: ['vibrator'], name: 'Vibrator', icon: '📳', acts: ['shake'] },
} satisfies Record<string, Output>
type OutKind = keyof typeof OUTPUTS

/** building materials that go into a project but need no wires */
const STUFF: Record<string, string> = {
  cardboard: 'Cardboard', sticks: 'Wood sticks', screws: 'Screws', wheels: 'Wheels', tube: 'Water tube', bucket: 'Bucket', glue: 'Glue', bottle: 'Plastic bottle', case: 'Project box', tape: 'Tape', clips: 'Clips', fanblade: 'Fan blades', mirror: 'Mirror', breadboard: 'Breadboard',
}

const stuffNeeds = (extra: string[]): Need[] => extra.map((id) => ({ ids: [id], label: STUFF[id] }))

/** the same good twice becomes one line with a quantity */
function merge(needs: Need[]): Need[] {
  const out: Need[] = []
  for (const n of needs) {
    const had = out.find((o) => o.ids.join() === n.ids.join())
    if (had) had.qty = (had.qty ?? 1) + (n.qty ?? 1)
    else out.push({ ...n })
  }
  return out
}

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const perms = <T,>(a: T[]): T[][] => (a.length < 2 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map((p) => [x, ...p])))
const product = <T,>(lists: T[][]): T[][] => lists.reduce<T[][]>((acc, l) => acc.flatMap((a) => l.map((b) => [...a, b])), [[]])
const unique = (all: Link[][]) => [...new Map(all.map((v) => [v.map(([a, b]) => [a, b].sort().join()).sort().join('|'), v])).values()]

/** names and ids for a list of parts, numbering repeats (LED 1, LED 2) */
function numbered<T extends string>(kinds: T[], name: (k: T) => string) {
  const seen: Record<string, number> = {}
  return kinds.map((k) => {
    const many = kinds.filter((x) => x === k).length > 1
    const n = (seen[k] = (seen[k] ?? 0) + 1)
    return { kind: k, id: many ? `${k}${n}` : k, name: many ? `${name(k)} ${n}` : name(k) }
  })
}

const rowsHeight = (n: number) => 44 + n * 28

/** spread a column of parts evenly down the board */
function column(parts: Omit<CircuitPart, 'x' | 'y'>[], x: number, height: number): CircuitPart[] {
  const total = parts.reduce((a, p) => a + rowsHeight(Math.max(p.l?.length ?? 0, p.r?.length ?? 0)), 0)
  const gap = Math.max(14, (height - total) / (parts.length + 1))
  let y = gap
  return parts.map((p) => {
    const at = { ...p, x, y }
    y += rowsHeight(Math.max(p.l?.length ?? 0, p.r?.length ?? 0)) + gap
    return at
  })
}

/* ------------------------------------------------------------------ */
/* Wiring-only circuits: a loop from the supply, with parts in series   */
/* or side by side in parallel                                          */
/* ------------------------------------------------------------------ */

/** a chain element: one part, or several branches side by side */
type Step = Kind | Kind[][]

interface Loop {
  source: Kind
  chain: Step[]
  /** when it works in the Maker Yard */
  yard: Cond
  extra?: string[]
}

function loop(id: string, name: string, icon: string, level: Level, body: Body, goal: string, concept: string, fact: string, o: Loop): Spec {
  return () => {
    const flatKinds = o.chain.flatMap((s) => (Array.isArray(s) ? s.flat() : [s]))
    const list = numbered(flatKinds, (k) => PARTS[k].name)
    let at = 0
    // the chain again, with each part replaced by its own id
    const chain = o.chain.map((s) => (Array.isArray(s) ? s.map((branch) => branch.map(() => list[at++])) : list[at++]))
    type Inst = (typeof list)[number]
    const flat = (p: Inst) => !!(PARTS[p.kind] as Part).flat
    const ends = (p: Inst, flip: boolean): [string, string] => (flat(p) ? (flip ? [`${p.id}.b`, `${p.id}.a`] : [`${p.id}.a`, `${p.id}.b`]) : [`${p.id}.+`, `${p.id}.−`])

    const wire = (order: (Inst | Inst[][])[], flips: Set<string>): Link[] => {
      const links: Link[] = []
      let from: string[] = ['source.+']
      const series = (from: string[], p: Inst) => {
        const [a, b] = ends(p, flips.has(p.id))
        for (const f of from) links.push([f, a])
        return [b]
      }
      for (const s of order) from = Array.isArray(s) ? s.flatMap((branch) => branch.reduce(series, from)) : series(from, s)
      for (const f of from) links.push([f, 'source.−'])
      return links
    }

    // every order of the chain (and of each branch), with each non-polar part either way round
    const orders = perms(chain).flatMap((order) => product<Inst | Inst[][]>(order.map((s) => (Array.isArray(s) ? product(s.map((b) => perms(b))).map((branches) => branches) : [s]))))
    const flippable = list.filter(flat).map((p) => p.id)
    const flips = product(flippable.map((f) => [['', f], [f, '']].map((x) => x[0]))).map((f) => new Set(f.filter(Boolean)))
    const variants = unique(orders.flatMap((order) => flips.map((f) => wire(order, f))))

    const src = PARTS[o.source]
    const half = Math.ceil(list.length / 2)
    const card = (p: Inst) => ({ id: p.id, name: p.name, good: PARTS[p.kind].good[0], icon: PARTS[p.kind].icon, l: [flat(p) ? 'a' : '+'], r: [flat(p) ? 'b' : '−'] })
    const height = Math.max(250, Math.max(half, list.length - half) * 96 + 20)
    const parts: CircuitPart[] = [
      ...column([{ id: 'source', name: src.name, good: src.good[0], icon: src.icon, r: ['+', '−'] }], 16, height),
      ...column(list.slice(0, half).map(card), list.length > half ? 250 : 420, height),
      ...column(list.slice(half).map(card), 500, height),
    ]
    const parallel = o.chain.some(Array.isArray)
    const prog: Program = { rules: [{ when: o.yard, and: 'none', then: body === 'fan' || flatKinds.includes('mot') ? 'spin' : flatKinds.includes('pump') ? 'pump' : flatKinds.includes('buz') && !flatKinds.includes('led') ? 'beep' : flatKinds.includes('spk') ? 'play' : flatKinds.includes('vib') ? 'shake' : 'on' }], every: 2 }
    return {
      id, name, icon, level, body, goal, concept, fact,
      hints: [
        parallel ? 'Parts side by side each need their own path from the supply’s side to the return side.' : 'Make one single loop: supply +, through every part in turn, then back to supply −.',
        flatKinds.includes('led') ? 'An LED only works one way round: its + leg must face the supply’s +.' : 'Check the + and − marks on every part that has them.',
        'Stuck? Press “Show me one wire” to see where one of the missing wires goes.',
      ],
      needs: merge([{ ids: src.good, label: src.name }, ...flatKinds.map((k) => ({ ids: PARTS[k].good, label: PARTS[k].name })), { ids: ['wire'], label: 'Copper wire' }, ...stuffNeeds(o.extra ?? [])]),
      parts,
      links: variants[0],
      variants,
      sources: ['source'],
      solution: prog,
      fixed: prog,
    }
  }
}

/* ------------------------------------------------------------------ */
/* Controller projects: sensors in, a program, outputs out              */
/* ------------------------------------------------------------------ */

interface Brain {
  in: SensorKind[]
  out: OutKind[]
  /** [when (with an optional &and), do (with an optional +also)] — the first that matches wins */
  rules: [string, string][]
  extra?: string[]
}

const cap = (s: string) => s[0].toUpperCase() + s.slice(1)

function code(id: string, name: string, icon: string, level: Level, body: Body, goal: string, fact: string, o: Brain): Spec {
  return () => {
    const rules: Rule[] = o.rules.map(([when, then]) => {
      const [w, and] = when.split('&') as Cond[]
      const [t, also] = then.split('+') as Act[]
      return { when: w, and: and ?? 'none', then: t, also: also ?? 'none' }
    })
    const solution: Program = { rules, every: 2 }

    // one test for every combination of the things the answer depends on
    const used = [...new Set(rules.flatMap((r) => [r.when, r.and]).filter((c) => c !== 'none' && c !== 'any' && c !== '').map((c) => CONDS[c as keyof typeof CONDS].sense))]
    const sayOf = (sense: Sense, v: boolean) => {
      if (sense === 'timer') return v ? 'timer ticks' : 'timer resting'
      const s = Object.values(SENSORS).find((x) => x.sense === sense)!
      return s.say[v ? 0 : 1]
    }
    const tests: Test[] = product(used.map(() => [true, false])).map((vals) => {
      const s: Scenario = Object.fromEntries(used.map((k, i) => [k, vals[i]]))
      return { say: cap(used.map((k, i) => sayOf(k, vals[i])).join(', ')), s, expect: evalRules(solution, s) }
    })

    const hasTimer = used.includes('timer')
    const conds: Cond[] = [...o.in.flatMap((k) => [SENSORS[k].yes, SENSORS[k].no] as Cond[]), ...(hasTimer ? (['timer', 'quietTimer'] as Cond[]) : [])]
    const acts: Act[] = [...new Set(o.out.flatMap((k) => OUTPUTS[k].acts as Act[]))]

    // --- the board ---
    const pro = level === 3
    const sensors = numbered(o.in, (k) => SENSORS[k].name)
    const outs = numbered(o.out, (k) => OUTPUTS[k].name)
    const inPins = sensors.map((_, i) => (sensors.length > 1 ? `IN${i + 1}` : 'IN'))
    const outPins = outs.map((_, i) => (outs.length > 1 ? `OUT${i + 1}` : 'OUT'))
    const withRes = pro && outs.some((p) => p.kind === 'led')

    const wire = (ins: string[], pins: string[], resLow: boolean, flip: boolean): Link[] => {
      const links: Link[] = [['power.+', 'mcu.V+'], ['power.−', 'mcu.GND']]
      sensors.forEach((p, i) => {
        if (pro) links.push(['power.+', `${p.id}.VCC`], [`${p.id}.GND`, 'power.−'])
        links.push([`${p.id}.OUT`, `mcu.${ins[i]}`])
      })
      let resUsed = false
      outs.forEach((p, i) => {
        let plus = `mcu.${pins[i]}`
        let minus = 'power.−'
        if (withRes && p.kind === 'led' && !resUsed) {
          resUsed = true
          const [a, b] = flip ? ['res.b', 'res.a'] : ['res.a', 'res.b']
          if (resLow) (links.push([b, 'power.−']), (minus = a))
          else (links.push([plus, a]), (plus = b))
        }
        links.push([plus, `${p.id}.+`], [`${p.id}.−`, minus])
      })
      return links
    }
    const variants = unique(
      perms(inPins).flatMap((ins) => perms(outPins).flatMap((pins) => (withRes ? [false, true].flatMap((low) => [false, true].map((f) => wire(ins, pins, low, f))) : [wire(ins, pins, false, false)]))),
    )

    const sensorCards = sensors.map((p) => ({ id: p.id, name: p.name, good: SENSORS[p.kind].good, icon: SENSORS[p.kind].icon, ...(pro ? { l: ['VCC', 'GND'], r: ['OUT'] } : { r: ['OUT'] }) }))
    const mcu = { id: 'mcu', name: 'Controller', good: 'micro', icon: '🧠', l: ['V+', 'GND', ...inPins], r: outPins }
    const outCards = outs.map((p) => ({ id: p.id, name: p.name, good: OUTPUTS[p.kind].good[0], icon: OUTPUTS[p.kind].icon, l: ['+', '−'] }))
    const resCard = withRes ? [{ id: 'res', name: 'Resistor', good: 'resistor', icon: '🟫', l: ['a'], r: ['b'] }] : []
    const tall = (cards: { l?: string[]; r?: string[] }[]) => cards.reduce((a, p) => a + rowsHeight(Math.max(p.l?.length ?? 0, p.r?.length ?? 0)) + 16, 16)
    const left = [{ id: 'power', name: 'Power', good: 'battery', icon: '🔋', r: ['+', '−'] }, ...sensorCards]
    const height = Math.max(280, tall(left), tall([...outCards, ...resCard]), tall([mcu]))
    const parts = [...column(left, 16, height), ...column([mcu], 270, height), ...column([...resCard, ...outCards], 524, height)]

    const twin = rules.some((r) => r.also !== 'none')
    return {
      id, name, icon, level, body, goal, fact,
      concept: `${o.in.map((k) => SENSORS[k].about).join(' ')} ${rules.length > 1 ? 'The controller reads your rules from the top and runs the first one that matches, so order matters.' : 'The controller runs your rule whenever it matches.'}${twin ? ' One rule can do two things at once.' : ''}`,
      hints: [
        `Power the controller first: + to V+, − to GND.${pro ? ' Every sensor needs power too: VCC to +, GND to −.' : ''}`,
        `Each sensor’s OUT goes to a controller IN pin. Each output goes from an OUT pin to its +, and its − back to the supply.${withRes ? ' Put the resistor in the LED’s path.' : ''}`,
        `In the program, think about each test in turn: what must happen when it is “${tests[0].say.toLowerCase()}”? Put the fussiest rule at the top.`,
      ],
      needs: merge([
        { ids: PARTS.power.good, label: 'Power (battery, solar or USB)' },
        { ids: ['micro', 'pcb'], label: 'Micro-controller or PCB' },
        ...o.in.map((k) => ({ ids: [SENSORS[k].good], label: SENSORS[k].name })),
        ...o.out.map((k) => ({ ids: OUTPUTS[k].good, label: OUTPUTS[k].name })),
        ...(withRes ? [{ ids: ['resistor'], label: 'Resistor' }] : []),
        { ids: ['wire'], label: 'Copper wire' },
        ...stuffNeeds(o.extra ?? []),
      ]),
      parts,
      links: variants[0],
      variants,
      sources: ['power'],
      acts: [...acts, 'off'],
      conds,
      tests,
      twin,
      solution,
    }
  }
}

/* ------------------------------------------------------------------ */
/* The projects                                                        */
/* ------------------------------------------------------------------ */

const LOOP = 'Electricity needs a complete loop: it leaves the supply’s + side, goes through every part, and returns to the − side.'
const SERIES = 'Parts in series share one path, so the current goes through each of them in turn. Break the path anywhere and they all stop.'
const PARALLEL = 'Parts in parallel each have their own path. Each one gets the full push from the supply and works on its own.'
const SWITCH = 'A switch or button is a gap you can close. In series it decides whether any current flows at all.'

const BEGINNER: Spec[] = [
  loop('first-circuit', 'First Circuit', '🔦', 1, 'lamp', 'Make an LED glow with a battery.', `${LOOP} A resistor keeps the LED from getting too much current.`, 'A modern LED can shine for over 20 years and uses far less energy than old bulbs.', { source: 'bat', chain: ['res', 'led'], yard: 'any' }),
  loop('torch', 'Pocket Torch', '🔦', 1, 'lamp', 'Build a torch that lights a bulb from a battery.', LOOP, 'The first torches could only flash for a moment, which is why they are also called flashlights.', { source: 'bat', chain: ['bulb'], yard: 'any', extra: ['case'] }),
  loop('switch-lamp', 'Switch Lamp', '🔘', 1, 'lamp', 'Add a push-button so the lamp only shines while the loop is closed.', SWITCH, 'Every light switch at home works the same way: it opens or closes a gap in a wire.', { source: 'bat', chain: ['btn', 'res', 'led'], yard: 'pressed' }),
  loop('desk-lamp', 'Desk Lamp', '💡', 1, 'lamp', 'A bulb you can leave on or off with a switch.', SWITCH, 'Turning off a lamp you are not using is the easiest way to save energy.', { source: 'usb', chain: ['swi', 'bulb'], yard: 'near' }),
  loop('eco-fan', 'Solar Eco Fan', '🌀', 1, 'fan', 'Power a motor straight from a solar panel, with no battery at all.', 'A solar panel makes electricity from light, so the fan runs whenever the sun shines.', 'In about an hour, sunlight reaching Earth carries as much energy as people use in a year.', { source: 'sol', chain: ['mot'], yard: 'bright', extra: ['fanblade'] }),
  loop('doorbell', 'Doorbell', '🔔', 1, 'alarm', 'Press the button and the buzzer rings.', SWITCH, 'Early electric doorbells used a tiny hammer that struck a metal bell again and again.', { source: 'bat', chain: ['btn', 'buz'], yard: 'pressed' }),
  loop('coin-badge', 'Glowing Badge', '🏅', 1, 'lamp', 'Make a badge that glows from a coin cell.', LOOP, 'Coin cells are tiny but must never go in the normal bin: take them to e-waste.', { source: 'cell', chain: ['res', 'led'], yard: 'any', extra: ['cardboard'] }),
  loop('wind-light', 'Wind Lamp', '🌬', 1, 'lamp', 'Use a little wind turbine to light an LED.', 'A turbine is a motor run backwards: turning it makes electricity.', 'One large wind turbine can power well over a thousand homes.', { source: 'wind', chain: ['res', 'led'], yard: 'windy' }),
  loop('crank-torch', 'Wind-up Torch', '🔁', 1, 'lamp', 'Turn a handle to make your own electricity and light a bulb.', 'Your arm’s movement energy becomes electrical energy, then light.', 'Wind-up torches need no batteries, so they are handy in emergencies.', { source: 'crank', chain: ['bulb'], yard: 'near' }),
  loop('door-buzzer', 'Door Open Buzzer', '🚪', 1, 'alarm', 'Buzz when a door magnet closes the loop.', 'A magnet switch has no button: a magnet coming close moves a tiny metal strip.', 'Shops use magnet switches to chime when a customer walks in.', { source: 'bat', chain: ['mag', 'buz'], yard: 'near', extra: ['tape'] }),
  loop('tank-alarm', 'Tank Full Buzzer', '🌊', 1, 'alarm', 'Warn when water lifts the float and closes the loop.', 'A float rises with the water and closes a switch at the top.', 'A buzzer like this stops water tanks overflowing and wasting clean water.', { source: 'bat', chain: ['float', 'buz'], yard: 'timer', extra: ['bucket'] }),
  loop('two-lamps', 'Twin Lamps', '✨', 1, 'lamp', 'Light two LEDs side by side, each through its own resistor.', PARALLEL, 'House sockets are wired in parallel, so switching one thing off leaves the others on.', { source: 'bat', chain: [[['res', 'led'], ['res', 'led']]], yard: 'any' }),
  loop('series-lights', 'Lights in a Row', '🎉', 1, 'lamp', 'Put two bulbs in one line and see them share the power.', SERIES, 'In old fairy lights one broken bulb could switch off the whole string.', { source: 'bat', chain: ['bulb', 'bulb'], yard: 'any' }),
  loop('safety-press', 'Two-Button Safety', '🔒', 1, 'fan', 'The motor runs only when both buttons are pressed together.', 'Two switches in series make an AND: the first AND the second must be closed.', 'Big cutting machines make workers press two buttons so both hands stay safe.', { source: 'bat', chain: ['btn', 'btn', 'mot'], yard: 'pressed', extra: ['cardboard'] }),
  loop('two-doorbell', 'Two-Door Bell', '🏘', 1, 'alarm', 'One buzzer that rings from the front button or the back button.', 'Two switches in parallel make an OR: either one closes a path.', 'Buses let many buttons ring the same bell in exactly this way.', { source: 'bat', chain: [[['btn'], ['btn']], 'buz'], yard: 'pressed' }),
  loop('flash-buzz', 'Flash and Buzz', '🚨', 1, 'alarm', 'One button lights an LED and sounds a buzzer together.', PARALLEL, 'Alarms that both flash and sound help people who cannot hear or cannot see well.', { source: 'bat', chain: ['btn', [['res', 'led'], ['buz']]], yard: 'pressed' }),
  loop('fan-light', 'Fan with Pilot Light', '💨', 1, 'fan', 'A switch starts the fan and a small light shows it is on.', PARALLEL, 'The little light on many machines is there to remind you to switch them off.', { source: 'bat', chain: ['swi', [['mot'], ['res', 'led']]], yard: 'near' }),
  code('smart-lamp', 'Smart Street Lamp', '💡', 1, 'lamp', 'Switch the lamp on when it is dark, and keep it off in daylight.', 'Smart street lights can greatly cut a city’s lighting bill.', { in: ['ldr'], out: ['led'], rules: [['dark', 'on']] }),
  code('porch-hello', 'Porch Welcome', '🏘', 1, 'lamp', 'Light up when someone comes close.', 'Lights that only come on when needed can save a lot of electricity.', { in: ['pir'], out: ['led'], rules: [['near', 'on']] }),
  code('heat-fan', 'Cooling Fan', '🌡', 1, 'fan', 'Spin the fan when it gets hot.', 'A fan does not cool the air, it helps sweat evaporate so you feel cooler.', { in: ['temp'], out: ['mot'], rules: [['hot', 'spin']], extra: ['fanblade'] }),
  code('rain-warn', 'Rain Warning', '☔', 1, 'alarm', 'Beep when it starts to rain so the washing can be taken in.', 'Cars use rain sensors to start their wipers by themselves.', { in: ['rain'], out: ['buz'], rules: [['rain', 'beep']] }),
  code('smoke-alarm', 'Smoke Alarm', '💨', 1, 'alarm', 'Sound the buzzer whenever there is smoke.', 'A working smoke alarm gives a family precious extra time to get out.', { in: ['gas'], out: ['buz'], rules: [['smoke', 'beep']] }),
  code('touch-light', 'Touch Lamp', '👆', 1, 'lamp', 'The lamp glows while you touch the pad.', 'Phone screens sense touch using tiny changes in electric charge.', { in: ['touch'], out: ['led'], rules: [['touched', 'on']] }),
  code('noise-light', 'Quiet Please Light', '🔈', 1, 'sign', 'Glow red when the classroom gets noisy, green when it is quiet.', 'Very loud noise can damage hearing, even if it lasts only a short time.', { in: ['sound'], out: ['rgb'], rules: [['loud', 'red'], ['quiet', 'green']] }),
  code('blink-beacon', 'Blinking Beacon', '🗼', 1, 'lamp', 'Blink each time the timer ticks, and stay dark while it rests.', 'Every lighthouse blinks its own pattern so sailors know which one they see.', { in: ['switch'], out: ['led'], rules: [['on&timer', 'on']] }),
]

const INTERMEDIATE: Spec[] = [
  code('motion-light', 'Motion Night Light', '🕵️', 2, 'lamp', 'Light up only when it is dark AND someone is close.', 'Motion sensors detect the heat of moving bodies, not light.', { in: ['ldr', 'pir'], out: ['led'], rules: [['dark&near', 'on']] }),
  code('solar-tracker', 'Solar Tracker', '🔆', 2, 'tracker', 'Turn the panel towards the sun in the day, and rest at night.', 'A panel that follows the sun can collect much more energy than a fixed one.', { in: ['ldr'], out: ['tracker'], rules: [['bright', 'turn']], extra: ['sticks', 'screws'] }),
  code('party-lights', 'Party Lights', '🎉', 2, 'lamp', 'Blink on the timer, but only after dark.', 'Stage lights are run by controllers following timed programs.', { in: ['ldr'], out: ['strip'], rules: [['dark&timer', 'blink']], extra: ['tape'] }),
  code('plant-waterer', 'Plant Waterer', '🪴', 2, 'sprinkler', 'Pump water when the soil is dry, but never while it rains.', 'Watering only when plants need it can save a great deal of water.', { in: ['soil', 'rain'], out: ['pump'], rules: [['drySoil&noRain', 'pump']], extra: ['tube', 'bucket'] }),
  code('cool-room', 'Smart Room Fan', '🌀', 2, 'fan', 'Spin only when it is hot AND someone is in the room.', 'Cooling an empty room wastes energy.', { in: ['temp', 'pir'], out: ['mot'], rules: [['hot&near', 'spin']], extra: ['fanblade'] }),
  code('shop-gate', 'Welcome Gate', '🚧', 2, 'gate', 'Open the gate arm when someone comes close.', 'Automatic doors help people using wheelchairs or carrying heavy things.', { in: ['pir'], out: ['servo'], rules: [['near', 'open']], extra: ['cardboard', 'sticks'] }),
  code('rain-shelter', 'Rain Shelter', '🌂', 2, 'gate', 'Move the arm to cover the washing when it rains.', 'Many simple machines are just a sensor, a decision and a moving part.', { in: ['rain'], out: ['servo'], rules: [['rain', 'open']], extra: ['cardboard', 'sticks'] }),
  code('quiz-buzzer', 'Quiz Buzzer', '🔘', 2, 'speaker', 'Play a tune when the button is pressed while the game switch is on.', 'Quiz show buzzers lock out other players the instant one is pressed.', { in: ['button', 'switch'], out: ['spk'], rules: [['pressed&on', 'play']], extra: ['case'] }),
  code('fridge-guard', 'Fridge Guard', '🧊', 2, 'alarm', 'Beep if the door is open when the timer ticks.', 'A fridge door left open makes the fridge work much harder.', { in: ['door'], out: ['buz'], rules: [['open&timer', 'beep']] }),
  code('bin-full', 'Full Bin Flag', '🗑', 2, 'sign', 'Show green while there is room, and red when the bin is full.', 'Some cities put sensors in bins so trucks only visit full ones.', { in: ['level'], out: ['rgb'], rules: [['full', 'red'], ['notFull', 'green']], extra: ['bucket'] }),
  code('tank-saver', 'Tank Filler', '🚰', 2, 'sprinkler', 'Pump water until the tank is full, only while the switch is on.', 'Stopping a pump on time saves both water and electricity.', { in: ['level', 'switch'], out: ['pump'], rules: [['notFull&on', 'pump']], extra: ['tube', 'bucket'] }),
  code('night-guard', 'Night Guard', '🌙', 2, 'alarm', 'Beep if someone comes close after dark.', 'Lights and alarms make people think twice about sneaking around.', { in: ['ldr', 'pir'], out: ['buz'], rules: [['dark&near', 'beep']] }),
  code('garage-light', 'Garage Door Light', '🚪', 2, 'lamp', 'Light up when the door opens in the dark.', 'A light by the door helps you see steps and avoid trips.', { in: ['door', 'ldr'], out: ['led'], rules: [['open&dark', 'on']] }),
  code('wind-guard', 'Wind Guard', '🌬', 2, 'gate', 'Fold the sunshade away with the arm when it is windy.', 'Strong wind can tear awnings, so smart ones fold themselves away.', { in: ['wind'], out: ['servo'], rules: [['windy', 'open']], extra: ['sticks', 'screws'] }),
  code('library-hush', 'Library Hush Sign', '🤫', 2, 'sign', 'Show a message when it is noisy and someone is there.', 'Signs that react to noise help people notice how loud they are.', { in: ['sound', 'pir'], out: ['screen'], rules: [['loud&near', 'show']], extra: ['cardboard'] }),
  code('morning-bird', 'Morning Bird', '🐦', 2, 'speaker', 'Play a bird song when it gets light and the switch is on.', 'Many birds sing loudest just after sunrise: the dawn chorus.', { in: ['ldr', 'switch'], out: ['spk'], rules: [['bright&on', 'play']] }),
  code('pocket-shaker', 'Silent Timer', '📳', 2, 'speaker', 'Vibrate when the timer ticks and the pad is not being touched.', 'Vibration alerts help people who cannot hear a beep.', { in: ['touch'], out: ['vib'], rules: [['untouched&timer', 'shake']], extra: ['case'] }),
  code('greenhouse', 'Greenhouse Vent', '🌿', 2, 'gate', 'Open the vent when it is hot, but keep it shut in the rain.', 'Greenhouses trap warmth, so they need vents to stop plants cooking.', { in: ['temp', 'rain'], out: ['servo'], rules: [['hot&noRain', 'open']], extra: ['sticks', 'bottle'] }),
  code('compost-turner', 'Compost Stirrer', '🪱', 2, 'fan', 'Stir the compost when the timer ticks and it is not raining.', 'Turning compost lets in air so tiny helpers can work faster.', { in: ['rain'], out: ['mot'], rules: [['noRain&timer', 'spin']], extra: ['bucket', 'sticks'] }),
  code('crossing', 'Crossing Signal', '🚸', 2, 'sign', 'Show green when the button is pressed, otherwise red.', 'Pedestrian buttons tell the traffic light someone is waiting.', { in: ['button'], out: ['rgb'], rules: [['pressed', 'green'], ['released', 'red']], extra: ['sticks', 'case'] }),
  code('bike-light', 'Bike Safety Light', '🚲', 2, 'lamp', 'In the dark, blink while the switch is on.', 'A blinking light is easier for drivers to notice than a steady one.', { in: ['ldr', 'switch'], out: ['led'], rules: [['dark&on', 'blink']], extra: ['clips', 'case'] }),
  code('pet-feeder', 'Bird Feeder Flap', '🐾', 2, 'gate', 'Open the flap when something comes close in daylight.', 'Feeding birds in cold months helps them survive the night.', { in: ['pir', 'ldr'], out: ['servo'], rules: [['near&bright', 'open']], extra: ['bottle', 'cardboard'] }),
  code('leak-spotter', 'Leak Spotter', '💧', 2, 'alarm', 'Glow red if water reaches the sensor, green if all is dry.', 'A single dripping tap can waste thousands of litres in a year.', { in: ['level'], out: ['rgb'], rules: [['full', 'red'], ['notFull', 'green']], extra: ['tape'] }),
  code('cool-alert', 'Heat Alert', '🔥', 2, 'alarm', 'Beep when it is hot and the switch is on.', 'On very hot days, drinking water often keeps you safe.', { in: ['temp', 'switch'], out: ['buz'], rules: [['hot&on', 'beep']] }),
  code('desk-reminder', 'Stretch Reminder', '⏰', 2, 'sign', 'Show a message when the timer ticks and someone is sitting close.', 'Short breaks help your eyes and back stay healthy.', { in: ['pir'], out: ['screen'], rules: [['near&timer', 'show']], extra: ['cardboard'] }),
]

const PRO: Spec[] = [
  code('door-alarm', 'Door Alarm', '🚨', 3, 'alarm', 'Beep if someone comes close by day, but only flash at night so neighbours can sleep.', 'Burglar alarms use sensors, a controller and rules for different situations.', { in: ['ldr', 'pir'], out: ['buz', 'led'], rules: [['near&bright', 'beep'], ['near&dark', 'blink']] }),
  code('street-pro', 'Dimming Street Lamp', '🏙', 3, 'lamp', 'In the dark: full light when someone is near, a gentle blink when the road is empty. Off by day.', 'Lighting only where people are also helps night animals.', { in: ['ldr', 'pir'], out: ['led'], rules: [['dark&near', 'on'], ['dark', 'blink']], extra: ['sticks', 'screws'] }),
  code('auto-garden', 'Auto Garden', '🌻', 3, 'sprinkler', 'Water dry soil when there is no rain, and show green when the soil is damp.', 'Drip watering delivers water right to the roots.', { in: ['soil', 'rain'], out: ['pump', 'rgb'], rules: [['drySoil&noRain', 'pump+red'], ['wetSoil', 'green']], extra: ['tube', 'bucket', 'breadboard'] }),
  code('climate-room', 'Climate Room', '🌡', 3, 'fan', 'Hot and occupied: fan on and red. Hot but empty: red only. Cool: green.', 'Using fans before air conditioning saves a lot of electricity.', { in: ['temp', 'pir'], out: ['mot', 'rgb'], rules: [['hot&near', 'spin+red'], ['hot', 'red'], ['cool', 'green']], extra: ['fanblade', 'case'] }),
  code('parking-gate', 'Parking Barrier', '🅿️', 3, 'gate', 'Open for a car that is close while the barrier switch is on, and show a message. Glow red if it is off.', 'Parking sensors help drivers find spaces without circling and wasting fuel.', { in: ['pir', 'switch'], out: ['servo', 'screen'], rules: [['near&on', 'open+show'], ['offSwitch', 'show']], extra: ['sticks', 'cardboard'] }),
  code('fire-station', 'Fire Alarm Station', '🚒', 3, 'alarm', 'Smoke: beep and flash. Hot without smoke: just flash as a warning.', 'Fire alarms are tested often so they can be trusted when it matters.', { in: ['gas', 'temp'], out: ['buz', 'led'], rules: [['smoke', 'beep+blink'], ['hot', 'blink']], extra: ['case'] }),
  code('flood-watch', 'Flood Watch', '🌊', 3, 'alarm', 'High water in rain: siren and red. High water alone: red. Otherwise green.', 'Early flood warnings give people time to move to safety.', { in: ['level', 'rain'], out: ['buz', 'rgb'], rules: [['full&rain', 'beep+red'], ['full', 'red'], ['notFull', 'green']], extra: ['bucket', 'breadboard'] }),
  code('smart-blind', 'Smart Window Blind', '🪟', 3, 'gate', 'Close the sunshade (move the arm) when it is bright and hot. Show a message if it is windy.', 'Shading a window keeps a room cooler than a fan can.', { in: ['ldr', 'temp', 'wind'], out: ['servo', 'screen'], rules: [['windy', 'show'], ['bright&hot', 'open']], extra: ['sticks', 'cardboard'] }),
  code('weather-station', 'Weather Station', '🌤', 3, 'sign', 'Rain: show a message and glow red. Windy but dry: show a message. Otherwise glow green.', 'Weather stations all over the world share readings to make forecasts.', { in: ['rain', 'wind'], out: ['screen', 'rgb'], rules: [['rain', 'show+red'], ['windy', 'show'], ['calm', 'green']], extra: ['case', 'screws'] }),
  code('recycle-helper', 'Recycling Helper', '♻️', 3, 'gate', 'Open the lid when someone is near and there is room. If full, glow red.', 'Recycling one can saves enough energy to run a television for hours.', { in: ['pir', 'level'], out: ['servo', 'rgb'], rules: [['full', 'red'], ['near', 'open+green']], extra: ['bucket', 'cardboard'] }),
  code('noise-monitor', 'Noise Monitor', '🔊', 3, 'sign', 'Noisy at night: red and beep. Noisy by day: red only. Quiet: green.', 'Noise at night can disturb sleep and make people unwell.', { in: ['sound', 'ldr'], out: ['rgb', 'buz'], rules: [['loud&dark', 'red+beep'], ['loud', 'red'], ['quiet', 'green']] }),
  code('lighthouse', 'Lighthouse', '🗼', 3, 'lamp', 'At night flash on the timer, and sound a horn as well if it is windy.', 'Before electricity, lighthouse keepers trimmed oil lamps all night.', { in: ['ldr', 'wind'], out: ['led', 'spk'], rules: [['dark&windy', 'blink+play'], ['dark&timer', 'blink']], extra: ['bottle', 'mirror'] }),
  code('smart-bin', 'Talking Bin', '🗣', 3, 'speaker', 'Someone near: play a thank-you tune. Bin full: show a message instead.', 'Fun bins have been shown to encourage people to use them.', { in: ['pir', 'level'], out: ['spk', 'screen'], rules: [['full', 'show'], ['near', 'play']], extra: ['bucket'] }),
  code('safety-oven', 'Kitchen Safety', '🍳', 3, 'alarm', 'Smoke and nobody there: beep and show a message. Smoke with someone there: just beep.', 'Never leave cooking unattended: it is a common cause of home fires.', { in: ['gas', 'pir'], out: ['buz', 'screen'], rules: [['smoke&still', 'beep+show'], ['smoke', 'beep']], extra: ['case'] }),
  code('cold-chain', 'Medicine Keeper', '💊', 3, 'alarm', 'Door open and hot: beep and red. Door open: red. Shut: green.', 'Many vaccines must be kept cold all the way to the clinic.', { in: ['door', 'temp'], out: ['buz', 'rgb'], rules: [['open&hot', 'beep+red'], ['open', 'red'], ['closed', 'green']], extra: ['case'] }),
  code('dry-line', 'Washing Line Robot', '👕', 3, 'gate', 'Rain: pull the cover over and beep. Dry but windy: show a message.', 'Sun and wind dry clothes for free.', { in: ['rain', 'wind'], out: ['servo', 'buz'], rules: [['rain', 'open+beep'], ['windy', 'beep']], extra: ['sticks', 'wheels'] }),
  code('rover-guard', 'Guard Rover', '🤖', 3, 'fan', 'In the dark, roll when someone is near and light up. By day, rest.', 'Robots patrol some warehouses at night.', { in: ['ldr', 'pir'], out: ['mot', 'led'], rules: [['dark&near', 'spin+on'], ['dark', 'on']], extra: ['wheels', 'cardboard'] }),
  code('game-show', 'Game Show Stand', '🏆', 3, 'speaker', 'With the game on: a press plays a tune and lights green. Game off: red.', 'Lock-out systems decide who pressed first in thousandths of a second.', { in: ['switch', 'button'], out: ['spk', 'rgb'], rules: [['offSwitch', 'red'], ['pressed', 'play+green']], extra: ['case', 'sticks'] }),
  code('fish-tank', 'Fish Tank Keeper', '🎣', 3, 'sprinkler', 'Pump when the water is low. When full, light the tank only after dark.', 'Fish need clean water with plenty of oxygen.', { in: ['level', 'ldr'], out: ['pump', 'led'], rules: [['notFull', 'pump'], ['dark', 'on']], extra: ['tube', 'bucket'] }),
  code('eco-classroom', 'Eco Classroom', '🏫', 3, 'sign', 'Empty room with the door shut: stay off. Someone inside in the dark: light. Door open and hot: show a message.', 'Schools save money and energy by switching off empty rooms.', { in: ['pir', 'ldr', 'door'], out: ['led', 'screen'], rules: [['near&dark', 'on'], ['open', 'show']], extra: ['breadboard', 'cardboard'] }),
  code('farm-guard', 'Farm Protector', '🐔', 3, 'speaker', 'At night, something near: play a noise and flash. Otherwise stay quiet.', 'Gentle deterrents protect animals without harming wildlife.', { in: ['pir', 'ldr'], out: ['spk', 'strip'], rules: [['near&dark', 'play+blink']], extra: ['sticks', 'tape'] }),
  code('smart-shower', 'Water Saver Shower', '🚿', 3, 'sprinkler', 'Pump only while the button is pressed and water is warm. Cold: show a message.', 'A shorter shower saves both water and the energy used to heat it.', { in: ['button', 'temp'], out: ['pump', 'screen'], rules: [['pressed&hot', 'pump'], ['pressed', 'show']], extra: ['tube', 'bucket'] }),
  code('wake-up', 'Sunrise Alarm Clock', '⏰', 3, 'speaker', 'When it is bright and the alarm is on: play on the timer. Touch the pad to stop it.', 'Waking with daylight helps your body clock.', { in: ['ldr', 'switch', 'touch'], out: ['spk', 'led'], rules: [['touched', 'off'], ['bright&on', 'play+on']], extra: ['case', 'breadboard'] }),
  code('storm-shelter', 'Storm Protector', '⛈', 3, 'gate', 'Windy and raining: shut the shutter and sound a siren. Only windy: shut it quietly.', 'Shutters protect windows from flying branches in storms.', { in: ['wind', 'rain'], out: ['servo', 'buz'], rules: [['windy&rain', 'open+beep'], ['windy', 'open']], extra: ['sticks', 'screws', 'cardboard'] }),
  code('green-home', 'Green Home Hub', '🌍', 3, 'sign', 'Hot and someone home: fan and green screen. Dark and someone home: light. Nobody: everything off.', 'Small habits in many homes add up to a big difference for the planet.', { in: ['pir', 'temp', 'ldr'], out: ['mot', 'led'], rules: [['still', 'off'], ['hot&dark', 'spin+on'], ['hot', 'spin'], ['dark', 'on']], extra: ['case', 'breadboard', 'fanblade'] }),
]

export const PROJECT_SPECS: Spec[] = [...BEGINNER, ...INTERMEDIATE, ...PRO]
