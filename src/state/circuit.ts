/**
 * How much current really flows: a small nodal-analysis solver, so two bulbs in series glow dimly, two side by side
 * glow brightly, and a bare LED is shown to be taking too much. Pure maths, tested by `npm run check:freebuild`.
 */
import { LOADS, POWER, SENSORS, SWITCHES, type FreePart } from './freeBuild'

export const VOLTS: Record<string, number> = { battery: 9, usb: 5, solar: 6, windgen: 6, crank: 6, coincell: 3 }
export const OHMS: Record<string, number> = { bulb: 30, led: 60, rgb: 60, strip: 30, buzzer: 60, speaker: 40, display: 60, motor: 30, servo: 40, pump: 30, vibrator: 50, resistor: 100 }
/** what an LED is happy with; more than this and a real one burns out */
const LED_VOLTS = 3.4
const LEDS = ['led', 'rgb']

export interface Reading {
  volts: number
  /** milliamps */
  amps: number
  /** how hard it is working, 0…1 of what it would do on this supply alone */
  level: number
  /** an LED taking more than it can stand */
  over: boolean
}

/** Gaussian elimination: the voltage at each junction */
function solveLinear(a: number[][], b: number[]) {
  const n = b.length
  for (let c = 0; c < n; c++) {
    let p = c
    for (let r = c + 1; r < n; r++) if (Math.abs(a[r][c]) > Math.abs(a[p][c])) p = r
    ;[a[c], a[p]] = [a[p], a[c]]
    ;[b[c], b[p]] = [b[p], b[c]]
    for (let r = c + 1; r < n; r++) {
      const f = a[r][c] / a[c][c]
      for (let k = c; k < n; k++) a[r][k] -= f * a[c][k]
      b[r] -= f * b[c]
    }
  }
  const x = new Array<number>(n).fill(0)
  for (let r = n - 1; r >= 0; r--) {
    let sum = b[r]
    for (let k = r + 1; k < n; k++) sum -= a[r][k] * x[k]
    x[r] = sum / a[r][r]
  }
  return x
}

export interface Sim {
  /** what a voltmeter and ammeter would read on every supply and every part that takes current */
  readings: Record<string, Reading>
  /** milliamps along each wire, positive from its first end to its second */
  flows: Record<string, number>
}

/** parts that only sip a little, between their power pins */
const SIPS: Record<string, [string, string, number]> = { micro: ['V+', 'GND', 300], ...Object.fromEntries(Object.keys(SENSORS).map((g) => [g, ['VCC', 'GND', 1000]])) }

/**
 * Work the whole circuit out. With `chip`, a controller has all its outputs switched on (leave out the parts it is
 * resting, and they take nothing).
 */
export function solve(parts: FreePart[], links: string[], closed: Record<string, boolean>, chip = false): Sim {
  const at = new Map<string, number>()
  const node = (t: string) => at.get(t) ?? (at.set(t, at.size), at.size - 1)
  const ties: [number, number, number][] = []
  const tie = (a: string, b: string, conductance: number) => ties.push([node(a), node(b), conductance])
  const wires = links.map((k) => [k, ...k.split('~')])
  // a wire or a shut switch is a path with next to no resistance
  for (const [, a, b] of wires) tie(a, b, 500)
  for (const p of parts) {
    if (p.good in SWITCHES && closed[p.id]) tie(`${p.id}.a`, `${p.id}.b`, 500)
    if (p.good in SIPS) tie(`${p.id}.${SIPS[p.good][0]}`, `${p.id}.${SIPS[p.good][1]}`, 1 / SIPS[p.good][2])
    if (p.good === 'micro' && chip) for (const i of [1, 2, 3]) tie(`${p.id}.V+`, `${p.id}.OUT${i}`, 500)
  }

  const ends = (p: FreePart): [string, string] => (p.good === 'resistor' ? [`${p.id}.a`, `${p.id}.b`] : [`${p.id}.+`, `${p.id}.−`])
  const supplies = parts.filter((p) => POWER.includes(p.good))
  const passive = parts.filter((p) => p.good in LOADS || p.good === 'resistor')
  const pins = new Map([...supplies, ...passive].map((p) => [p.id, ends(p).map(node) as [number, number]]))

  // one-way parts start by letting current through, and are shut off if it would flow backwards
  const shut = new Set<string>()
  let volts: number[] = []
  for (let round = 0; round < 8; round++) {
    const g = [...at].map((_, i) => [...at].map((__, j) => (i === j ? 1e-9 : 0)))
    const i = [...at].map(() => 0)
    const add = (a: number, b: number, c: number) => {
      g[a][a] += c
      g[b][b] += c
      g[a][b] -= c
      g[b][a] -= c
    }
    for (const [a, b, c] of ties) add(a, b, c)
    for (const s of supplies) {
      const [plus, minus] = pins.get(s.id)!
      // a supply with a little resistance of its own, so even a short circuit has an answer
      add(plus, minus, 1)
      i[plus] += VOLTS[s.good]
      i[minus] -= VOLTS[s.good]
    }
    for (const p of passive) if (!shut.has(p.id)) add(...pins.get(p.id)!, 1 / OHMS[p.good])
    volts = solveLinear(g, i)
    const backwards = passive.filter((p) => !shut.has(p.id) && p.good !== 'resistor' && p.good !== 'bulb' && volts[pins.get(p.id)![0]] - volts[pins.get(p.id)![1]] < -1e-3)
    if (!backwards.length) break
    for (const p of backwards) shut.add(p.id)
  }

  const supply = Math.max(0, ...supplies.map((s) => VOLTS[s.good]))
  const readings: Record<string, Reading> = {}
  for (const s of supplies) {
    const [plus, minus] = pins.get(s.id)!
    const v = volts[plus] - volts[minus]
    readings[s.id] = { volts: Math.abs(v), amps: Math.abs(VOLTS[s.good] - v) * 1000, level: 0, over: false }
  }
  for (const p of passive) {
    const [a, b] = pins.get(p.id)!
    const v = shut.has(p.id) ? 0 : Math.abs(volts[a] - volts[b])
    const milliamps = (v / OHMS[p.good]) * 1000
    const full = LEDS.includes(p.good) ? Math.min(LED_VOLTS, supply) : supply
    const level = milliamps < 1 || !full ? 0 : Math.min(1, (v / full) ** 2)
    readings[p.id] = { volts: v, amps: milliamps, level, over: LEDS.includes(p.good) && v > LED_VOLTS + 0.6 }
  }
  const flows = Object.fromEntries(wires.map(([k, a, b]) => [k, (volts[at.get(a)!] - volts[at.get(b)!]) * 500 * 1000]))
  return { readings, flows }
}

export const measure = (parts: FreePart[], links: string[], closed: Record<string, boolean>) => solve(parts, links, closed).readings
