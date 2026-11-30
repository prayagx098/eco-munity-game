/** Proves every story puzzle can be solved by playing real moves, and that none starts already solved. */
import { isSolved, move, needsCheck, solvedState, startState, type PuzzleDef } from '../src/state/puzzles'
import { PUZZLES } from '../src/state/puzzleData'

/** fewest moves to solve, searching every reachable state (null if impossible or too big) */
function search(def: PuzzleDef, limit = 600000): number | null {
  const start = startState(def)
  const seen = new Set([start.join()])
  let frontier = [start]
  const pieces = def.type === 'rotors' ? def.pieces.length : def.type === 'lights' ? 9 : def.type === 'hanoi' || def.type === 'jars' ? 3 : def.type === 'slide' ? 9 : def.type === 'levers' ? def.weights.length : 0
  for (let depth = 1; frontier.length && seen.size < limit; depth++) {
    const next: number[][] = []
    for (const s of frontier)
      for (let i = 0; i < pieces; i++) {
        const m = move(def, s, i)
        if (m.blocked || seen.has(m.state.join())) continue
        if (isSolved(def, m.state)) return depth
        seen.add(m.state.join())
        next.push(m.state)
      }
    frontier = next
  }
  return null
}

/** play a known list of moves */
const play = (def: PuzzleDef, taps: number[]) => taps.reduce((s, i) => move(def, s, i).state, startState(def))

let failed = 0
for (const [key, def] of Object.entries(PUZZLES)) {
  let ok = false
  let note = ''
  const start = startState(def)
  if (def.type === 'wheels') {
    const taps = def.wheels.flatMap((w, i) => Array(w.indexOf(def.answer[i])).fill(i))
    ok = def.answer.split('').every((c, i) => def.wheels[i].includes(c)) && isSolved(def, play(def, taps))
  } else if (def.type === 'sequence') {
    ok = isSolved(def, play(def, def.answer)) && new Set(def.answer).size === def.pieces.length
  } else if (def.type === 'memory') {
    const taps = def.rounds.flatMap((r) => (r.backwards ? [...r.song].reverse() : r.song))
    ok = isSolved(def, play(def, taps))
  } else if (def.type === 'pipes') {
    const taps = def.solution.flatMap((want, i) => Array((want - def.scramble[i] + 4) % 4).fill(i))
    ok = isSolved(def, play(def, taps)) && isSolved(def, solvedState(def))
    note = `${taps.length} turns`
  } else if (def.type === 'mirrors') {
    ok = isSolved(def, def.solution)
    let n = 0
    for (let bits = 0; bits < 1 << def.mirrors.length; bits++) if (isSolved(def, def.mirrors.map((_, i) => (bits >> i) & 1))) n++
    note = `${n} of ${1 << def.mirrors.length} settings win`
  } else {
    const d = search(def)
    ok = d !== null
    note = `best ${d} moves`
  }
  if (isSolved(def, start)) ((ok = false), (note = 'starts solved'))
  if (!isSolved(def, solvedState(def))) ((ok = false), (note += ' solved pose wrong'))
  if (!ok) failed++
  console.log(ok ? 'ok  ' : 'FAIL', key.padEnd(10), def.type.padEnd(9), needsCheck(def) ? 'check' : '     ', note)
}
console.log(failed ? `${failed} puzzle(s) broken` : `all ${Object.keys(PUZZLES).length} puzzles solvable`)
if (failed) throw new Error('puzzle check failed')
