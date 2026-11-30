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
  desk: { x: 6, z: -15, range: 2.8, label: 'Turn the cipher drums', emoji: '📓', view: 4.2, height: 1.2, solid: 0.7 },
  meridian: { x: -2.6, z: -3.4, range: 4.8, label: 'Turn the sundial guardians', emoji: '☀️', view: 9, height: 1, solid: 0 },
  sentinel: { x: 42, z: -39, range: 4, label: 'Wake the root stones', emoji: '🌲', view: 8, height: 0.8, solid: 0 },
  sluice: { x: 31.5, z: -23, range: 3.6, label: 'Rebuild the water table', emoji: '🗝️', view: 6, height: 1, solid: 1.6 },
  mirror: { x: 51.8, z: 23.2, range: 4.2, label: 'Aim the bronze mirrors', emoji: '🪞', view: 8, height: 0.8, solid: 0 },
  singing: { x: 12, z: 58, range: 4, label: 'Listen to the Singing Stones', emoji: '🎶', view: 8, height: 0.8, solid: 0 },
  gate: { x: 8, z: 72, range: 4, label: 'Light the gate braziers', emoji: '🔥', view: 7.5, height: 0.8, solid: 0, shot: [0, 1.5, 87], seconds: 6 },
  towers: { x: -48, z: 104, range: 4.2, label: 'Move the Sun Tower', emoji: '🗼', view: 8.5, height: 1.4, solid: 2.6 },
  jars: { x: 30, z: 104, range: 4.2, label: 'Pour the garden urns', emoji: '🏺', view: 8, height: 1.4, solid: 2.4 },
  mural: { x: 52, z: 107, range: 4.2, label: 'Restore the broken mural', emoji: '🧩', view: 7, height: 1.2, solid: 2 },
  gears: { x: -22, z: 110, range: 4.6, label: 'Balance the great beam', emoji: '⚙️', view: 10, height: 1.8, solid: 1.2, shot: [-22, 2, 108] },
  echo: { x: -58, z: 130, range: 4.4, label: 'Ring the grove bells', emoji: '🔔', view: 8.5, height: 1.2, solid: 0 },
  stars: { x: -34, z: 133, range: 4.4, label: 'Turn the star rings', emoji: '🔭', view: 8.5, height: 1.2, solid: 2.6 },
  aqueduct: { x: 34, z: 133, range: 4.2, label: 'Repair the great aqueduct', emoji: '💧', view: 7.5, height: 1, solid: 2.2 },
  crystal: { x: 58, z: 130, range: 4.8, label: 'Light the cavern crystals', emoji: '💠', view: 9, height: 0.8, solid: 0 },
  solarium: { x: 0, z: 126, range: 5, label: 'Align the Solarium rings', emoji: '✨', view: 10.2, height: 2.6, solid: 1.5, shot: [0, 2.6, 126], seconds: 9 },
}

export const PUZZLE_KEYS = Object.keys(SITES) as PuzzleKey[]

/** What the story is waiting for right now. Written by the story, read by the game, map and scene. */
export const storySite: {
  key: PuzzleKey | null
  locked: string | null
  /** the people at the Archaeology Centre who are waiting to talk to you */
  meet: string[] | null
  /** where the guiding light stands: the next journal page, place or puzzle */
  beacon: { x: number; z: number } | null
} = { key: null, locked: null, meet: null, beacon: null }
