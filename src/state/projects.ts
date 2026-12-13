/** Maker projects: students gather parts, wire the circuit themselves, build the program from blocks, pass the tests, then build. */
import { PROJECT_SPECS, type Spec } from './projectData'
import type { Look } from './looks'

/** things a gadget can notice about the world */
export type Sense = 'dark' | 'near' | 'timer' | 'pressed' | 'on' | 'touched' | 'open' | 'hot' | 'rain' | 'drySoil' | 'loud' | 'full' | 'smoke' | 'windy'
export type Scenario = Partial<Record<Sense, boolean>>

/** every "if" block: which sense it reads, whether it wants it true or false, and the words for it */
export const CONDS = {
  dark: { sense: 'dark', is: true, label: 'it is dark', icon: '🌙' },
  bright: { sense: 'dark', is: false, label: 'it is bright', icon: '☀️' },
  near: { sense: 'near', is: true, label: 'someone is close', icon: '🚶' },
  still: { sense: 'near', is: false, label: 'nobody is close', icon: '💤' },
  timer: { sense: 'timer', is: true, label: 'the timer ticks', icon: '⏰' },
  quietTimer: { sense: 'timer', is: false, label: 'the timer is resting', icon: '⏸' },
  pressed: { sense: 'pressed', is: true, label: 'the button is pressed', icon: '🔘' },
  released: { sense: 'pressed', is: false, label: 'the button is not pressed', icon: '✋' },
  on: { sense: 'on', is: true, label: 'the switch is on', icon: '🎚' },
  offSwitch: { sense: 'on', is: false, label: 'the switch is off', icon: '⏸' },
  touched: { sense: 'touched', is: true, label: 'the pad is touched', icon: '👆' },
  untouched: { sense: 'touched', is: false, label: 'nothing touches the pad', icon: '✋' },
  open: { sense: 'open', is: true, label: 'the door is open', icon: '🚪' },
  closed: { sense: 'open', is: false, label: 'the door is shut', icon: '🔒' },
  hot: { sense: 'hot', is: true, label: 'it is hot', icon: '🔥' },
  cool: { sense: 'hot', is: false, label: 'it is cool', icon: '🍃' },
  rain: { sense: 'rain', is: true, label: 'it is raining', icon: '☔' },
  noRain: { sense: 'rain', is: false, label: 'it is not raining', icon: '🌤' },
  drySoil: { sense: 'drySoil', is: true, label: 'the soil is dry', icon: '🍂' },
  wetSoil: { sense: 'drySoil', is: false, label: 'the soil is damp', icon: '💧' },
  loud: { sense: 'loud', is: true, label: 'it is noisy', icon: '🔊' },
  quiet: { sense: 'loud', is: false, label: 'it is quiet', icon: '🔈' },
  full: { sense: 'full', is: true, label: 'the tank is full', icon: '🌊' },
  notFull: { sense: 'full', is: false, label: 'the tank is not full', icon: '🪣' },
  smoke: { sense: 'smoke', is: true, label: 'there is smoke', icon: '💨' },
  clearAir: { sense: 'smoke', is: false, label: 'the air is clear', icon: '✨' },
  windy: { sense: 'windy', is: true, label: 'it is windy', icon: '🌬' },
  calm: { sense: 'windy', is: false, label: 'the wind is calm', icon: '🍂' },
} as const satisfies Record<string, { sense: Sense; is: boolean; label: string; icon: string }>
export type Cond = keyof typeof CONDS | 'any'

/** every "do" block */
export const ACTS = {
  on: { label: 'turn the light on', icon: '💡' },
  blink: { label: 'blink the light', icon: '✨' },
  red: { label: 'glow red', icon: '🔴' },
  green: { label: 'glow green', icon: '🟢' },
  beep: { label: 'sound the buzzer', icon: '🔔' },
  play: { label: 'play a tune', icon: '🎶' },
  show: { label: 'show a message', icon: '📟' },
  spin: { label: 'spin the motor', icon: '🌀' },
  turn: { label: 'turn towards the sun', icon: '🔆' },
  open: { label: 'open the arm', icon: '🦾' },
  pump: { label: 'pump water', icon: '🚰' },
  shake: { label: 'vibrate', icon: '📳' },
  off: { label: 'switch everything off', icon: '⏸' },
} as const
export type Act = keyof typeof ACTS

export interface Rule {
  when: Cond | ''
  and: Cond | 'none'
  then: Act | ''
  /** a second thing to do at the same time */
  also?: Act | 'none'
}
export interface Program {
  rules: Rule[]
  every: number
}

export const COND_LABEL = Object.fromEntries([['any', 'always'], ...Object.entries(CONDS).map(([k, v]) => [k, v.label])]) as Record<Cond, string>
export const ACT_LABEL = Object.fromEntries(Object.entries(ACTS).map(([k, v]) => [k, v.label])) as Record<Act, string>

const holds = (c: Cond | 'none' | '', s: Scenario) => {
  if (c === 'none' || c === 'any') return true
  const d = c ? CONDS[c] : undefined
  return !!d && !!s[d.sense] === d.is
}
/** the number of the first finished rule whose conditions hold, or -1 */
export const firingRule = (p: Program, s: Scenario) => p.rules.findIndex((r) => r.when && r.then && holds(r.when, s) && holds(r.and, s))
/** what the gadget does now; an empty list means everything stays off */
export function evalRules(p: Program, s: Scenario): Act[] {
  const r = p.rules[firingRule(p, s)]
  if (!r) return []
  return [r.then, r.also].filter((a): a is Act => !!a && a !== 'none' && a !== 'off')
}

export interface CircuitPart {
  id: string
  name: string
  /** which shop good it is, for its picture */
  good: string
  icon: string
  x: number
  y: number
  /** terminals on the left and right edge */
  l?: string[]
  r?: string[]
}
export interface Need {
  ids: string[]
  label: string
  qty?: number
}
export interface Test {
  say: string
  s: Scenario
  expect: Act[]
}
export interface ProjectDef {
  id: string
  name: string
  icon: string
  level: 1 | 2 | 3
  /** a shape chosen by the student, for their own inventions */
  look?: Look
  /** what kind of gadget it is */
  body: 'lamp' | 'tracker' | 'alarm' | 'fan' | 'gate' | 'sprinkler' | 'sign' | 'speaker'
  goal: string
  concept: string
  hints: string[]
  needs: Need[]
  parts: CircuitPart[]
  /** pairs of "part.terminal" that must be joined (one right answer) */
  links: [string, string][]
  /** every other wiring that works just as well (parts in another order, other pins…) */
  variants: [string, string][][]
  /** the parts that supply power */
  sources: string[]
  /** what you may use in your program (none = wiring only) */
  acts?: Act[]
  conds?: Cond[]
  tests?: Test[]
  /** allow a second action in one rule */
  twin?: boolean
  solution: Program
  fixed?: Program
  fact: string
}

export const PROJECTS: ProjectDef[] = PROJECT_SPECS.map((s: Spec) => s())
export const PROJECT_BY_ID: Record<string, ProjectDef> = Object.fromEntries(PROJECTS.map((p) => [p.id, p]))

export const linkKey = (a: string, b: string) => [a, b].sort().join('~')

function joiner(pairs: [string, string][]) {
  const up = new Map<string, string>()
  const find = (t: string): string => {
    const p = up.get(t) ?? t
    if (p === t) return t
    const root = find(p)
    up.set(t, root)
    return root
  }
  for (const [a, b] of pairs) up.set(find(a), find(b))
  return find
}

function compare(target: [string, string][], mine: [string, string][], sources: string[]) {
  const want = joiner(target)
  const have = joiner(mine)
  const needed = new Set(target.flat())
  // which required net each of the student's joined groups belongs to
  const owners = new Map<string, Set<string>>()
  for (const [a, b] of mine)
    for (const t of [a, b]) {
      const set = owners.get(have(t)) ?? new Set<string>()
      set.add(needed.has(t) ? want(t) : '?')
      owners.set(have(t), set)
    }
  const wrong = ([a]: [string, string]) => {
    const o = owners.get(have(a))!
    return o.size > 1 || o.has('?')
  }
  const bad = new Set(mine.filter(wrong).map(([a, b]) => linkKey(a, b)))
  const nets = new Map<string, string[]>()
  for (const t of needed) nets.set(want(t), [...(nets.get(want(t)) ?? []), t])
  const missing: [string, string][] = []
  let total = 0
  for (const terms of nets.values()) {
    const first = terms.find((t) => sources.includes(t.split('.')[0])) ?? terms[0]
    total += terms.length - 1
    for (const t of terms) if (t !== first && have(t) !== have(first)) missing.push([first, t])
  }
  /** the supply's + side, its − side, or a signal wire */
  const role = (k: string): '+' | '−' | 'signal' => {
    const net = want(k.split('~')[0])
    for (const sign of ['+', '−'] as const) if (sources.some((s) => needed.has(`${s}.${sign}`) && want(`${s}.${sign}`) === net)) return sign
    return 'signal'
  }
  return { missing, bad, total, role }
}

/**
 * Checks the student's wires the way electricity sees them. Wires that meet at a terminal are one connected point, so a wire
 * may go to any point already joined where it needs to be. Every arrangement that works is accepted (parts in series may be in
 * any order, a resistor has no right way round, sensors may use any input pin); feedback is given against the closest one.
 */
export function judgeWiring(def: ProjectDef, links: string[]) {
  const mine = links.map((k) => k.split('~') as [string, string])
  let best = compare(def.links, mine, def.sources)
  let score = best.bad.size * 3 + best.missing.length
  for (const v of def.variants) {
    if (!score) break
    const c = compare(v, mine, def.sources)
    const n = c.bad.size * 3 + c.missing.length
    if (n < score) (best = c), (score = n)
  }
  // a short circuit: a wire path straight from a supply's + to its −
  const have = joiner(mine)
  const used = new Set(mine.flat())
  const short = def.sources.some((s) => used.has(`${s}.+`) && used.has(`${s}.−`) && have(`${s}.+`) === have(`${s}.−`))
  return { ...best, ok: !short && score === 0, short }
}

/** run every test against a program */
export function runTests(def: ProjectDef, prog: Program) {
  const same = (a: Act[], b: Act[]) => a.length === b.length && a.every((x) => b.includes(x))
  return (def.tests ?? []).map((t) => {
    const got = evalRules(prog, t.s)
    return { test: t, got, ok: same(got, t.expect) }
  })
}

export interface Built {
  id: string
  def: string
  /** the pad number it stands on in the Maker Yard (null = in the projects shelf) */
  pad: number | null
  prog: Program
}
