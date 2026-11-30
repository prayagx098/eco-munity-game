/**
 * The rules of the story puzzles, with no graphics: each puzzle is a list of numbers (its state), a move changes
 * that state, and `solved` says when it is done. The 3D rigs draw the state; the story panel sends the moves.
 * Because the rules are plain functions, a script can prove every puzzle can be solved.
 */
import type { PuzzleKey } from './storySites'

export interface Piece {
  /** what the button for this piece says */
  label: string
  icon?: string
}

interface Common {
  title: string
  /** Thorne's riddle */
  clue: string
  /** three hints, from a nudge to nearly the answer */
  hints: [string, string, string]
  /** how to use the machine */
  how: string
  solvedTitle: string
  solvedText: string
}

export type PuzzleDef = Common &
  (
    | { type: 'wheels'; wheels: string[][]; answer: string }
    | { type: 'rotors'; pieces: Piece[]; faces: string[]; start: number[]; answer: number[]; links: number[][]; step: number[][] }
    | { type: 'sequence'; pieces: Piece[]; answer: number[] }
    | { type: 'pipes'; size: number; tiles: string[]; solution: number[]; scramble: number[]; source: [number, 'W' | 'N']; outlets: [number, 'E' | 'S'][] }
    | { type: 'mirrors'; size: number; entryRow: number; mirrors: { r: number; c: number; start: number }[]; rocks: [number, number][]; targets: [number, number][]; solution: number[] }
    | { type: 'memory'; pieces: Piece[]; rounds: { song: number[]; backwards?: boolean }[] }
    | { type: 'lights'; size: number; presses: number[] }
    | { type: 'hanoi'; discs: number }
    | { type: 'jars'; sizes: number[]; start: number[]; goal: number[]; pieces: Piece[] }
    | { type: 'slide'; size: number; scramble: number[] }
    | { type: 'levers'; weights: number[]; slots: number[]; fixed: { weight: number; slot: number } }
  )

export type Of<T extends PuzzleDef['type']> = Extract<PuzzleDef, { type: T }>

export interface Move {
  state: number[]
  /** the move was a wrong answer (the puzzle may have reset itself) */
  miss?: boolean
  /** the move did nothing (not allowed) */
  blocked?: boolean
}

/* -------------------------------- pipes -------------------------------- */

/** openings as bits: north 1, east 2, south 4, west 8 */
const SHAPES: Record<string, number> = { I: 1 | 4, L: 1 | 2, T: 1 | 2 | 4, '+': 15 }
const turnBits = (m: number, times: number) => {
  let out = m
  for (let i = 0; i < ((times % 4) + 4) % 4; i++) out = ((out << 1) | (out >> 3)) & 15
  return out
}
export const pipeOpenings = (def: Of<'pipes'>, state: number[], i: number) => turnBits(SHAPES[def.tiles[i]] ?? 0, state[i])
const DIRS = [
  { bit: 1, dr: -1, dc: 0, back: 4 },
  { bit: 2, dr: 0, dc: 1, back: 8 },
  { bit: 4, dr: 1, dc: 0, back: 1 },
  { bit: 8, dr: 0, dc: -1, back: 2 },
]

/** Where the water gets to: wet tiles (in the order it reaches them), spills, and which outlets are fed */
export function pipeFlow(def: Of<'pipes'>, state: number[]) {
  const n = def.size
  const [srcRow, srcSide] = def.source
  const first = srcSide === 'W' ? srcRow * n : srcRow
  const inBit = srcSide === 'W' ? 8 : 1
  const wet: number[] = []
  const fed = def.outlets.map(() => false)
  let leaks = 0
  const queue: number[] = pipeOpenings(def, state, first) & inBit ? [first] : []
  const seen = new Set(queue)
  while (queue.length) {
    const i = queue.shift()!
    wet.push(i)
    const r = Math.floor(i / n)
    const c = i % n
    const open = pipeOpenings(def, state, i)
    for (const d of DIRS) {
      if (!(open & d.bit)) continue
      if (i === first && d.bit === inBit) continue
      const nr = r + d.dr
      const nc = c + d.dc
      const outlet = def.outlets.findIndex(([at, side]) => (side === 'E' ? d.bit === 2 && r === at && c === n - 1 : d.bit === 4 && c === at && r === n - 1))
      if (outlet >= 0) {
        fed[outlet] = true
        continue
      }
      if (nr < 0 || nc < 0 || nr >= n || nc >= n) {
        leaks++
        continue
      }
      const j = nr * n + nc
      if (!(pipeOpenings(def, state, j) & d.back)) {
        leaks++
        continue
      }
      if (!seen.has(j)) {
        seen.add(j)
        queue.push(j)
      }
    }
  }
  return { wet, fed, leaks }
}

/* ------------------------------- mirrors ------------------------------- */

/** Follow the sunbeam through the grid. It enters from the west of `entryRow`. A mirror state of 0 is '/', 1 is '\' */
export function traceBeam(def: Of<'mirrors'>, state: number[]) {
  const path: [number, number][] = []
  const lit = def.targets.map(() => false)
  let r = def.entryRow
  let c = 0
  let dr = 0
  let dc = 1
  for (let step = 0; step < def.size * def.size * 4; step++) {
    if (r < 0 || c < 0 || r >= def.size || c >= def.size) break
    path.push([r, c])
    if (def.rocks.some(([a, b]) => a === r && b === c)) break
    const t = def.targets.findIndex(([a, b]) => a === r && b === c)
    if (t >= 0) lit[t] = true // crystals let the light pass on
    const i = def.mirrors.findIndex((m) => m.r === r && m.c === c)
    if (i >= 0) [dr, dc] = state[i] === 0 ? [-dc, -dr] : [dc, dr]
    r += dr
    c += dc
  }
  return { path, lit, exit: [r, c] as [number, number] }
}

/* ------------------------------- helpers ------------------------------- */

const toggleCross = (state: number[], size: number, i: number) => {
  const r = Math.floor(i / size)
  const c = i % size
  return state.map((v, j) => {
    const a = Math.floor(j / size)
    const b = j % size
    return Math.abs(a - r) + Math.abs(b - c) <= 1 ? 1 - v : v
  })
}

/** the squares next to the empty one can slide into it */
const canSlide = (size: number, state: number[], i: number) => {
  const gap = state.indexOf(size * size - 1)
  return Math.abs(Math.floor(i / size) - Math.floor(gap / size)) + Math.abs((i % size) - (gap % size)) === 1
}
export const slideAt = (size: number, state: number[], i: number) => {
  if (!canSlide(size, state, i)) return null
  const gap = state.indexOf(size * size - 1)
  const next = [...state]
  ;[next[i], next[gap]] = [next[gap], next[i]]
  return next
}

/** total turning force on the great beam: negative leans left, positive leans right */
export const torque = (def: Of<'levers'>, state: number[]) =>
  def.fixed.weight * def.fixed.slot + def.weights.reduce((sum, w, i) => sum + (state[i] ? w * def.slots[state[i] - 1] : 0), 0)

/* -------------------------------- rules -------------------------------- */

export function startState(def: PuzzleDef): number[] {
  switch (def.type) {
    case 'wheels':
      return def.wheels.map(() => 0)
    case 'rotors':
      return [...def.start]
    case 'sequence':
      return []
    case 'pipes':
      return [...def.scramble]
    case 'mirrors':
      return def.mirrors.map((m) => m.start)
    case 'memory':
      return [0, 0] // round, notes played so far
    case 'lights':
      return def.presses.reduce((s, i) => toggleCross(s, def.size, i), Array<number>(def.size * def.size).fill(1))
    case 'hanoi':
      return [...Array<number>(def.discs).fill(0), -1] // peg of each disc (0 = biggest), then the disc in the air
    case 'jars':
      return [...def.start, -1] // water in each urn, then the urn picked up
    case 'slide':
      return [...def.scramble]
    case 'levers':
      return def.weights.map(() => 0) // 0 = on the floor, otherwise 1 + index into slots
  }
}

export function move(def: PuzzleDef, state: number[], i: number): Move {
  switch (def.type) {
    case 'wheels':
      return { state: state.map((v, j) => (j === i ? (v + 1) % def.wheels[j].length : v)) }
    case 'rotors': {
      const next = [...state]
      def.links[i].forEach((j, k) => (next[j] = (next[j] + def.step[i][k] + def.faces.length) % def.faces.length))
      return { state: next }
    }
    case 'sequence': {
      if (state.includes(i)) return { state, blocked: true }
      const next = [...state, i]
      if (next.length < def.answer.length) return { state: next }
      // only judged once every stone is chosen, so guessing one at a time does not work
      return def.answer.every((a, k) => next[k] === a) ? { state: next } : { state: [], miss: true }
    }
    case 'pipes':
      return { state: state.map((v, j) => (j === i ? (v + 1) % 4 : v)) }
    case 'mirrors':
      return { state: state.map((v, j) => (j === i ? 1 - v : v)) }
    case 'memory': {
      const [round, n] = state
      const r = def.rounds[round]
      if (!r) return { state, blocked: true }
      const want = r.backwards ? [...r.song].reverse() : r.song
      if (want[n] !== i) return { state: [round, 0], miss: true }
      return { state: n + 1 === want.length ? [round + 1, 0] : [round, n + 1] }
    }
    case 'lights':
      return { state: toggleCross(state, def.size, i) }
    case 'hanoi': {
      const held = state[def.discs]
      const top = (peg: number) => {
        for (let d = def.discs - 1; d >= 0; d--) if (state[d] === peg && d !== held) return d
        return -1
      }
      const next = [...state]
      if (held < 0) {
        const d = top(i)
        if (d < 0) return { state, blocked: true }
        next[def.discs] = d
      } else {
        if (top(i) > held) return { state, blocked: true } // a bigger disc never rests on a smaller one
        next[held] = i
        next[def.discs] = -1
      }
      return { state: next }
    }
    case 'jars': {
      const k = def.sizes.length
      const picked = state[k]
      const next = [...state]
      if (picked < 0) {
        if (!state[i]) return { state, blocked: true }
        next[k] = i
      } else {
        if (picked !== i) {
          const amount = Math.min(state[picked], def.sizes[i] - state[i])
          next[picked] -= amount
          next[i] += amount
        }
        next[k] = -1
      }
      return { state: next }
    }
    case 'slide': {
      const next = slideAt(def.size, state, i)
      return next ? { state: next } : { state, blocked: true }
    }
    case 'levers': {
      // each tap moves the stone to the next free hook, then back to the floor
      let to = state[i]
      for (;;) {
        to = (to + 1) % (def.slots.length + 1)
        if (to === 0 || (def.slots[to - 1] !== def.fixed.slot && !state.some((v, j) => j !== i && v === to))) break
      }
      return { state: state.map((v, j) => (j === i ? to : v)) }
    }
  }
}

export function isSolved(def: PuzzleDef, state: number[]): boolean {
  switch (def.type) {
    case 'wheels':
      return def.wheels.map((w, i) => w[state[i]]).join('') === def.answer
    case 'rotors':
      return def.answer.every((a, i) => state[i] === a)
    case 'sequence':
      return state.length === def.answer.length && def.answer.every((a, i) => state[i] === a)
    case 'pipes': {
      const f = pipeFlow(def, state)
      return f.leaks === 0 && f.fed.every(Boolean)
    }
    case 'mirrors':
      return traceBeam(def, state).lit.every(Boolean)
    case 'memory':
      return state[0] >= def.rounds.length
    case 'lights':
      return state.every((v) => v === 1)
    case 'hanoi':
      return state.slice(0, def.discs).every((p) => p === 2) && state[def.discs] < 0
    case 'jars':
      return def.goal.every((g, i) => state[i] === g) && state[def.sizes.length] < 0
    case 'slide':
      return state.every((v, i) => v === i)
    case 'levers':
      return state.every((v) => v > 0) && torque(def, state) === 0
  }
}

/** these answers are only judged when the player pulls the lever, so turning pieces cannot give them away */
export const needsCheck = (def: PuzzleDef) => def.type === 'wheels' || def.type === 'rotors'

/** how a finished puzzle looks, for the world after it is solved */
export function solvedState(def: PuzzleDef): number[] {
  switch (def.type) {
    case 'wheels':
      return def.wheels.map((w, i) => w.indexOf(def.answer[i]))
    case 'rotors':
      return [...def.answer]
    case 'sequence':
      return [...def.answer]
    case 'pipes':
      return [...def.solution]
    case 'mirrors':
      return [...def.solution]
    case 'memory':
      return [def.rounds.length, 0]
    case 'lights':
      return Array<number>(def.size * def.size).fill(1)
    case 'hanoi':
      return [...Array<number>(def.discs).fill(2), -1]
    case 'jars':
      return [...def.goal, -1]
    case 'slide':
      return Array.from({ length: def.size * def.size }, (_, i) => i)
    case 'levers':
      return levelAnswer(def)
  }
}

/** the first way of hanging every stone so the beam is level */
export function levelAnswer(def: Of<'levers'>): number[] {
  const state = def.weights.map(() => 0)
  const free = def.slots.map((_, i) => i + 1).filter((s) => def.slots[s - 1] !== def.fixed.slot)
  const place = (i: number): boolean => {
    if (i === def.weights.length) return torque(def, state) === 0
    for (const s of free) {
      if (state.includes(s)) continue
      state[i] = s
      if (place(i + 1)) return true
      state[i] = 0
    }
    return false
  }
  place(0)
  return state
}

export { PUZZLES } from './puzzleData'
export type { PuzzleKey }
