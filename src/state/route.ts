/** The route line to the mission marker: the shortest walkable way, found on a coarse grid over the world */
import { WORLD_MAX_X, WORLD_MAX_Z, WORLD_MIN_X, WORLD_MIN_Z, collides, type XZ } from './world'

const CELL = 2
const COLS = Math.floor((WORLD_MAX_X - WORLD_MIN_X) / CELL) + 1
const ROWS = Math.floor((WORLD_MAX_Z - WORLD_MIN_Z) / CELL) + 1
const xOf = (i: number) => WORLD_MIN_X + (i % COLS) * CELL
const zOf = (i: number) => WORLD_MIN_Z + Math.floor(i / COLS) * CELL
const cellAt = (x: number, z: number) =>
  Math.max(0, Math.min(ROWS - 1, Math.round((z - WORLD_MIN_Z) / CELL))) * COLS + Math.max(0, Math.min(COLS - 1, Math.round((x - WORLD_MIN_X) / CELL)))

/** which cells are solid, worked out as they are first needed (cleared when the bridge changes) */
let solid = new Int8Array(COLS * ROWS)
let version = ''
const blocked = (i: number) => {
  if (!solid[i]) solid[i] = collides(xOf(i), zOf(i), 0.35) ? 1 : -1
  return solid[i] === 1
}

const STEPS: [number, number, number][] = [
  [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414],
]

/**
 * A* from one place to another. If the goal cannot be reached (it is inside something, or behind the raised bridge)
 * the route leads to the reachable spot nearest to it. `world` changes whenever what is walkable changes.
 */
export function findRoute(from: { x: number; z: number }, to: { x: number; z: number }, world = ''): XZ[] {
  if (world !== version) {
    version = world
    solid = new Int8Array(COLS * ROWS)
  }
  const start = cellAt(from.x, from.z)
  const goal = cellAt(to.x, to.z)
  const guess = (i: number) => Math.hypot(xOf(i) - to.x, zOf(i) - to.z) / CELL
  const cost = new Float32Array(COLS * ROWS).fill(Infinity)
  const prev = new Int32Array(COLS * ROWS).fill(-1)
  const closed = new Uint8Array(COLS * ROWS)
  // a small binary heap of [priority, cell]
  const heap: [number, number][] = []
  const push = (p: number, i: number) => {
    heap.push([p, i])
    for (let c = heap.length - 1; c > 0; ) {
      const up = (c - 1) >> 1
      if (heap[up][0] <= heap[c][0]) break
      ;[heap[up], heap[c]] = [heap[c], heap[up]]
      c = up
    }
  }
  const pop = () => {
    const top = heap[0]
    const last = heap.pop()!
    if (heap.length) {
      heap[0] = last
      for (let c = 0; ; ) {
        let small = c
        for (const k of [c * 2 + 1, c * 2 + 2]) if (k < heap.length && heap[k][0] < heap[small][0]) small = k
        if (small === c) break
        ;[heap[small], heap[c]] = [heap[c], heap[small]]
        c = small
      }
    }
    return top[1]
  }

  cost[start] = 0
  push(guess(start), start)
  let best = start
  while (heap.length) {
    const at = pop()
    if (closed[at]) continue
    closed[at] = 1
    if (guess(at) < guess(best)) best = at
    if (at === goal || guess(at) < 1.6) {
      best = at
      break
    }
    const col = at % COLS
    const row = Math.floor(at / COLS)
    for (const [dc, dr, len] of STEPS) {
      const c = col + dc
      const r = row + dr
      if (c < 0 || r < 0 || c >= COLS || r >= ROWS) continue
      const next = r * COLS + c
      // no cutting across the corner of a wall
      if (closed[next] || blocked(next) || (dc && dr && (blocked(row * COLS + c) || blocked(r * COLS + col)))) continue
      const total = cost[at] + len
      if (total >= cost[next]) continue
      cost[next] = total
      prev[next] = at
      push(total + guess(next), next)
    }
  }

  const path: XZ[] = []
  for (let i = best; i >= 0 && i !== start; i = prev[i]) path.unshift([xOf(i), zOf(i)])
  path.unshift([from.x, from.z])
  if (Math.hypot(xOf(best) - to.x, zOf(best) - to.z) < 4) path.push([to.x, to.z])
  return path
}
