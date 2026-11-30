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
    | { type: 'plates'; weights: number[] }
    | { type: 'questions'; questions: { q: string; options: string[]; answer: number }[] }
  )

export const PUZZLES: Record<PuzzleKey, PuzzleDef> = {
  deskInspected: {
    type: 'wheels',
    title: "The Astronomical Lock",
    clue: "\"My diagram shows the sky. At night you can see thousands of my kind. By day you see only one, and your whole world runs on its light. Name what it is.\"",
    hint: "The Sun is one. So are the tiny lights in the night sky.",
    wheels: [
      ['M', 'P', 'S', 'B', 'L'],
      ['O', 'E', 'A', 'T', 'U'],
      ['O', 'R', 'I', 'A', 'N'],
      ['N', 'F', 'D', 'R', 'K'],
    ],
    answer: 'STAR',
    solvedTitle: "Thorne's Field Journal",
    solvedText: "Beneath the floorboards, the secret desk clicks open.",
  },
  meridianSolved: {
    type: 'dials',
    title: "The Sun-Dagger Meridian",
    clue: "\"The Eagle greets the sunrise. The Owl watches the sun go to bed. At noon here the sun stands in the south, and the Turtle looks the way your shadow points. The Fox will not look where the Turtle looks. It faces the opposite way.\"",
    hint: 'The sun rises in the east and sets in the west. A shadow points away from the sun.',
    dials: [
      { id: 'eagle', icon: '🦅', label: 'Eagle' },
      { id: 'turtle', icon: '🐢', label: 'Turtle' },
      { id: 'fox', icon: '🦊', label: 'Fox' },
      { id: 'owl', icon: '🦉', label: 'Owl' },
    ],
    choices: ['North', 'East', 'South', 'West'],
    answer: WATCHERS_SOLVED,
    solvedTitle: "The Meridian Sun-Disc",
    solvedText: "The guardians lock into place, and a blade of sunlight crosses the pedestal.",
  },
  sentinelOpened: {
    type: 'sequence',
    title: "The Sentinel's Roots",
    clue: "\"Touch my carvings in the order a tree lives its life. Remember that even my ending feeds a beginning.\"",
    hint: 'Start with the thing you could hold in your hand and plant. A fallen log comes last.',
    tiles: [
      { id: 'tree', icon: '🌳', label: 'Great tree' },
      { id: 'seed', icon: '🌰', label: 'Seed' },
      { id: 'log', icon: '🪵', label: 'Fallen log' },
      { id: 'sapling', icon: '🌿', label: 'Young tree' },
      { id: 'sprout', icon: '🌱', label: 'Sprout' },
    ],
    answer: ['seed', 'sprout', 'sapling', 'tree', 'log'],
    solvedTitle: "The Jade Astrolabe",
    solvedText: "The ancient roots ease back and the hollow stone chest opens.",
  },
  sluiceOpened: {
    type: 'sequence',
    title: "The Bronze Sluice Lever",
    clue: "\"The lever is locked by five stones. Water never ends, it only travels. Press the stones along its journey, beginning with the one that starts it all.\"",
    hint: 'The sun warms the water first. What happens to warm water?',
    tiles: [
      { id: 'rain', icon: '🌧️', label: 'Rain falls' },
      { id: 'rise', icon: '♨️', label: 'Vapour rises' },
      { id: 'river', icon: '🏞️', label: 'Rivers carry it back' },
      { id: 'sun', icon: '☀️', label: 'Sun warms the water' },
      { id: 'cloud', icon: '☁️', label: 'Clouds form' },
    ],
    answer: ['sun', 'rise', 'cloud', 'rain', 'river'],
    solvedTitle: "The Sunken Aqueduct Key",
    solvedText: "The bronze lever swings, and fresh water floods the old aqueduct.",
  },
  beachMirrorAligned: {
    type: 'mirrors',
    title: "The Sea-Cave Reflector",
    clue: "\"Turn my bronze mirrors until sunlight reaches the glyph stone deep in the cave, and mind the rocks.\"",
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
    solvedTitle: "The Canyon Glyph Tablet",
    solvedText: "A beam of natural sunlight floods the sea cave, and the glyphs blaze.",
  },
  canyonGateUnlocked: {
    type: 'pick',
    title: "The Canyon Gate Monolith",
    clue: "\"The Tablet is in place. Now wake the four glyphs of the powers that will never run out. Leave dark every glyph of things that burn up.\"",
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
    solvedTitle: "The Great Arch Bridge",
    solvedText: "Stone chains groan, and the ancient bridge lowers across the gorge.",
  },
  gearsSolved: {
    type: 'plates',
    title: 'The Twin Pressure Plates',
    clue: '"Two plates, six stones. Use every stone, and let neither side be heavier than the other. Only balance turns the gears."',
    hint: 'Add up all six stones first. Each plate must carry exactly half.',
    weights: [2, 3, 4, 5, 6, 8],
    solvedTitle: 'The Hall of Gears Turns',
    solvedText: 'Both plates settle level, the stone gears roll, and the Core Keystone rises.',
  },
  solariumCoreActivated: {
    type: 'questions',
    title: "The Solarium Core",
    clue: "\"Heat from below, light from above, water between. Show that you understand all three, and the Keystone will lock.\"",
    hint: "Think about what each power does on a cloudy night.",
    questions: [
      { q: "Heat from below: which of these can keep working all night, in any weather?", options: ['A solar panel with no battery', 'Geothermal heat from inside the Earth', 'A sundial'], answer: 1 },
      { q: 'Light from above: how did the Sea Cave light up?', options: ['Mirrors guided sunlight inside', 'A fire burned in the cave', 'A battery lamp was switched on'], answer: 0 },
      { q: 'Water between: what moved water through the old aqueduct?', options: ['A petrol pump', 'An electric motor', 'Gravity, flowing down a gentle slope'], answer: 2 },
    ],
    solvedTitle: "The Sunken Sanctuary Awakens",
    solvedText: "Geysers leap, the brass and jade rings spin, and clean light floods the valley.",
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
