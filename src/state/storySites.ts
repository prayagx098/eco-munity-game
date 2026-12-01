/**
 * Where each of the sixteen story puzzles stands in the world. This file has no imports, so the game store, the
 * 3D scene, the map and the story can all read it without depending on each other.
 */
export type PuzzleKey =
  | 'desk' | 'meridian' | 'sentinel' | 'sluice' | 'mirror' | 'singing' | 'gate' | 'towers'
  | 'jars' | 'mural' | 'gears' | 'echo' | 'stars' | 'aqueduct' | 'crystal' | 'solarium'

export interface Site {
  x: number
  z: number
  /** how close you must stand to use it */
  range: number
  label: string
  emoji: string
  /** how wide a view the puzzle camera needs, in world units */
  view: number
  /** height of the thing the camera looks at */
  height: number
  /** where the close-up looks when it is solved, if not the puzzle itself */
  shot?: [number, number, number]
  seconds?: number
  /** solid part of the puzzle that you walk around (radius); 0 means you can walk over it */
  solid: number
}

export const SITES: Record<PuzzleKey, Site> = {
  desk: { x: -84, z: -82, range: 2.8, label: 'Turn the cipher drums', emoji: '📓', view: 4.2, height: 1.2, solid: 0.7 },
  meridian: { x: 86, z: -84, range: 4.8, label: 'Turn the sundial guardians', emoji: '☀️', view: 9, height: 1, solid: 0 },
  sentinel: { x: 70, z: -72, range: 4, label: 'Wake the root stones', emoji: '🌲', view: 8, height: 0.8, solid: 0 },
  sluice: { x: 88, z: 68, range: 3.6, label: 'Rebuild the water table', emoji: '🗝️', view: 6, height: 1, solid: 1.6 },
  mirror: { x: 51.8, z: 23.2, range: 4.2, label: 'Aim the bronze mirrors', emoji: '🪞', view: 8, height: 0.8, solid: 0 },
  singing: { x: -70, z: 68, range: 4, label: 'Listen to the Singing Stones', emoji: '🎶', view: 8, height: 0.8, solid: 0 },
  gate: { x: 8, z: 72, range: 4, label: 'Light the gate braziers', emoji: '🔥', view: 7.5, height: 0.8, solid: 0, shot: [0, 1.5, 87], seconds: 6 },
  towers: { x: -62, z: 117, range: 4.2, label: 'Move the Sun Tower', emoji: '🗼', view: 8.5, height: 1.4, solid: 2.6 },
  jars: { x: 39, z: 117, range: 4.2, label: 'Pour the garden urns', emoji: '🏺', view: 8, height: 1.4, solid: 2.4 },
  mural: { x: 68, z: 125, range: 4.2, label: 'Restore the broken mural', emoji: '🧩', view: 7, height: 1.2, solid: 2 },
  gears: { x: -29, z: 132, range: 4.6, label: 'Balance the great beam', emoji: '⚙️', view: 10, height: 1.8, solid: 1.2, shot: [-29, 2, 130] },
  echo: { x: -75, z: 184, range: 4.4, label: 'Ring the grove bells', emoji: '🔔', view: 8.5, height: 1.2, solid: 0 },
  stars: { x: -44, z: 192, range: 4.4, label: 'Turn the star rings', emoji: '🔭', view: 8.5, height: 1.2, solid: 2.6 },
  aqueduct: { x: 44, z: 192, range: 4.2, label: 'Repair the great aqueduct', emoji: '💧', view: 7.5, height: 1, solid: 2.2 },
  crystal: { x: 75, z: 184, range: 4.8, label: 'Light the cavern crystals', emoji: '💠', view: 9, height: 0.8, solid: 0 },
  solarium: { x: 0, z: 174, range: 5, label: 'Align the Solarium rings', emoji: '✨', view: 10.2, height: 2.6, solid: 1.5, shot: [0, 2.6, 174], seconds: 9 },
}

export const PUZZLE_KEYS = Object.keys(SITES) as PuzzleKey[]

export interface Marker {
  x: number
  z: number
  /** the letter or picture shown on the map */
  icon: string
  label: string
}

/** What the story is waiting for right now. Written by the story, read by the game, map and scene. */
export const storySite: {
  key: PuzzleKey | null
  locked: string | null
  /** the people at the Archaeology Centre who are waiting to talk to you */
  meet: string[] | null
  /** the mission marker on the map: the next person, journal page, job, place or puzzle */
  beacon: Marker | null
  /** smaller markers for other things that would also move the mission on */
  others: Marker[]
} = { key: null, locked: null, meet: null, beacon: null, others: [] }
