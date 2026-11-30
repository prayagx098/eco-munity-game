/** The story's puzzles. Each one is plain data so a teacher can change the clues or answers here. */
import { WATCHERS_SOLVED, type PuzzleKey } from './storySites'

export interface Tile {
  id: string
  icon: string
  label: string
}

interface Base {
  title: string
  /** the riddle, in Thorne's words */
  clue: string
  /** shown after two wrong tries */
  hint: string
  /** title and line for the close-up shot when it is solved */
  solvedTitle: string
  solvedText: string
}

export type PuzzleDef = Base &
  (
    | { type: 'wheels'; wheels: string[][]; answer: string }
    | { type: 'dials'; dials: Tile[]; choices: string[]; answer: number[] }
    | { type: 'sequence'; tiles: Tile[]; answer: string[] }
    | { type: 'mirrors'; size: number; entryRow: number; mirrors: { r: number; c: number; start: '/' | '\\' }[]; rocks: [number, number][]; target: { r: number; c: number } }
    | { type: 'pick'; tiles: Tile[]; answer: string[] }
    | { type: 'shares'; total: number; parts: Tile[]; answer: number[] }
    | { type: 'questions'; questions: { q: string; options: string[]; answer: number }[] }
  )

export const PUZZLES: Record<PuzzleKey, PuzzleDef> = {
  deskInspected: {
    type: 'wheels',
    title: 'The Four-Letter Lock',
    clue: '"I fall, but I never break. I have no legs, yet I run to the river. Spell my name."',
    hint: 'It comes from the clouds, and gardens love it.',
    wheels: [
      ['S', 'M', 'R', 'P', 'T'],
      ['O', 'U', 'E', 'A', 'I'],
      ['N', 'L', 'O', 'I', 'E'],
      ['D', 'F', 'W', 'K', 'N'],
    ],
    answer: 'RAIN',
    solvedTitle: "Thorne's Satchel",
    solvedText: 'The lock clicks. Thirty years of dust slides off a leather satchel.',
  },
  meridianSolved: {
    type: 'dials',
    title: 'The Four Watchers',
    clue: '"The Eagle greets the sunrise. The Owl watches the sun go to bed. At noon here the sun stands in the south, and the Turtle looks the way your shadow points. The Fox will not look where the Turtle looks. It faces the opposite way."',
    hint: 'The sun rises in the east and sets in the west. A shadow points away from the sun.',
    dials: [
      { id: 'eagle', icon: '🦅', label: 'Eagle' },
      { id: 'turtle', icon: '🐢', label: 'Turtle' },
      { id: 'fox', icon: '🦊', label: 'Fox' },
      { id: 'owl', icon: '🦉', label: 'Owl' },
    ],
    choices: ['North', 'East', 'South', 'West'],
    answer: WATCHERS_SOLVED,
    solvedTitle: 'The Meridian Sun-Disc',
    solvedText: 'All four Watchers lock into place, and the pedestal gives up its disc.',
  },
  sentinelOpened: {
    type: 'sequence',
    title: "The Old Tree's Memory",
    clue: '"Touch my carvings in the order a tree lives its life. Remember that even my ending feeds a beginning."',
    hint: 'Start with the thing you could hold in your hand and plant. A fallen log comes last.',
    tiles: [
      { id: 'tree', icon: '🌳', label: 'Great tree' },
      { id: 'seed', icon: '🌰', label: 'Seed' },
      { id: 'log', icon: '🪵', label: 'Fallen log' },
      { id: 'sapling', icon: '🌿', label: 'Young tree' },
      { id: 'sprout', icon: '🌱', label: 'Sprout' },
    ],
    answer: ['seed', 'sprout', 'sapling', 'tree', 'log'],
    solvedTitle: 'The Old Tree Remembers',
    solvedText: 'The roots ease apart and the stone chest swings open.',
  },
  sluiceOpened: {
    type: 'sequence',
    title: 'The Water Gate',
    clue: '"Water never ends, it only travels. Send my five stones on their journey, beginning with the one that starts it all."',
    hint: 'The sun warms the water first. What happens to warm water?',
    tiles: [
      { id: 'rain', icon: '🌧️', label: 'Rain falls' },
      { id: 'rise', icon: '♨️', label: 'Vapour rises' },
      { id: 'river', icon: '🏞️', label: 'Rivers carry it back' },
      { id: 'sun', icon: '☀️', label: 'Sun warms the water' },
      { id: 'cloud', icon: '☁️', label: 'Clouds form' },
    ],
    answer: ['sun', 'rise', 'cloud', 'rain', 'river'],
    solvedTitle: 'The Water Gate Opens',
    solvedText: 'Old bronze groans, and clear water rushes through the channel.',
  },
  beachMirrorAligned: {
    type: 'mirrors',
    title: 'The Light Path',
    clue: '"I would not use a lamp to hide a map. Turn my mirrors until sunlight finds the stone, and mind the rocks."',
    hint: 'Follow the beam one mirror at a time, starting where the light comes in. The first mirror should send it downwards.',
    size: 5,
    entryRow: 0,
    mirrors: [
      { r: 0, c: 2, start: '/' },
      { r: 3, c: 2, start: '/' },
      { r: 3, c: 4, start: '\\' },
      { r: 1, c: 4, start: '\\' },
      { r: 1, c: 1, start: '\\' },
    ],
    rocks: [
      [0, 4],
      [4, 2],
      [2, 0],
    ],
    target: { r: 1, c: 3 },
    solvedTitle: 'Light Finds the Stone',
    solvedText: 'A golden beam lands on the stone, and carved lines begin to glow.',
  },
  canyonGateUnlocked: {
    type: 'pick',
    title: 'The Valley Gate',
    clue: '"Only a keeper may pass. Wake the four powers that will never run out. Leave alone everything that can be burned up."',
    hint: 'Anything dug out of the ground as fuel can run out. Four choices come back again and again.',
    tiles: [
      { id: 'sun', icon: '☀️', label: 'Sunlight' },
      { id: 'coal', icon: '🪨', label: 'Coal' },
      { id: 'wind', icon: '🌬️', label: 'Wind' },
      { id: 'oil', icon: '🛢️', label: 'Oil' },
      { id: 'water', icon: '🌊', label: 'Falling water' },
      { id: 'gas', icon: '🔥', label: 'Natural gas' },
      { id: 'earth', icon: '🌋', label: "Earth's heat" },
      { id: 'petrol', icon: '⛽', label: 'Petrol' },
    ],
    answer: ['sun', 'wind', 'water', 'earth'],
    solvedTitle: 'The Valley Gate',
    solvedText: 'The barrier sinks into the stone. The way across the bridge is open.',
  },
  gearsSolved: {
    type: 'shares',
    title: 'The Water Wheels',
    clue: '"Share all 14 buckets and waste none. The Garden drinks twice as much as the Pond. The Farm drinks two buckets more than the Pond."',
    hint: 'Try a number for the Pond, work out the other two, then add all three. Too low or too high? Change the Pond.',
    total: 14,
    parts: [
      { id: 'garden', icon: '🥕', label: 'Garden' },
      { id: 'farm', icon: '🐔', label: 'Farm' },
      { id: 'pond', icon: '🦆', label: 'Pond' },
    ],
    answer: [6, 5, 3],
    solvedTitle: 'The Water Wheels Turn',
    solvedText: 'Three stone wheels turn together for the first time in thirty years.',
  },
  solariumCoreActivated: {
    type: 'questions',
    title: "The Keeper's Promise",
    clue: '"A machine cannot be left alone. It needs a keeper who understands. Answer as a keeper would."',
    hint: 'Think about what you did on the way here.',
    questions: [
      { q: 'A tap in town is dripping. What does a keeper do?', options: ['Leave it, it is only drops', 'Fix it or tell someone who can', 'Put a bucket under it and forget it'], answer: 1 },
      { q: 'How do trees help a spring keep flowing?', options: ['Their roots hold soil, so rain soaks in slowly', 'They stop all the rain reaching the ground', 'They have nothing to do with water'], answer: 0 },
      { q: 'Who should look after the Quiet Spring?', options: ['One hero, alone', 'Nobody, it can look after itself', 'Everyone who drinks from it'], answer: 2 },
    ],
    solvedTitle: 'The Quiet Spring Wakes',
    solvedText: 'Water leaps from the old stones, and the whole valley turns gold.',
  },
}

export type MirrorDef = Extract<PuzzleDef, { type: 'mirrors' }>

/** Follow the sunbeam through the mirror grid. It enters from the left side of `entryRow`. */
export function traceBeam(def: MirrorDef, angles: ('/' | '\\')[]) {
  const path: { r: number; c: number }[] = []
  let r = def.entryRow
  let c = 0
  let dr = 0
  let dc = 1
  const limit = def.size * def.size * 4
  for (let step = 0; step < limit; step++) {
    if (r < 0 || c < 0 || r >= def.size || c >= def.size) break
    if (def.rocks.some(([a, b]) => a === r && b === c)) break
    path.push({ r, c })
    if (def.target.r === r && def.target.c === c) return { path, hit: true }
    const i = def.mirrors.findIndex((m) => m.r === r && m.c === c)
    if (i >= 0) {
      // '/' sends right→up and down→left; '\' sends right→down and up→left
      ;[dr, dc] = angles[i] === '/' ? [-dc, -dr] : [dc, dr]
    }
    r += dr
    c += dc
  }
  return { path, hit: false }
}
