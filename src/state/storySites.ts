/**
 * Where each story puzzle stands in the world. This file has no imports, so the game store, the 3D scene,
 * the map and the story can all read it without depending on each other.
 */
export type PuzzleKey =
  | 'deskInspected'
  | 'meridianSolved'
  | 'sentinelOpened'
  | 'sluiceOpened'
  | 'beachMirrorAligned'
  | 'canyonGateUnlocked'
  | 'gearsSolved'
  | 'solariumCoreActivated'

export interface Site {
  x: number
  z: number
  /** how close you must stand to use it */
  range: number
  label: string
  emoji: string
}

export const SITES: Record<PuzzleKey, Site> = {
  deskInspected: { x: 4.6, z: -15.4, range: 2.6, label: "Open Thorne's old desk", emoji: '🗄️' },
  meridianSolved: { x: -2.6, z: -3.4, range: 4.4, label: 'Turn the Four Watchers', emoji: '🧭' },
  sentinelOpened: { x: 42, z: -39, range: 2.8, label: "Study the Old Tree's chest", emoji: '🌳' },
  sluiceOpened: { x: 24.5, z: -26, range: 2.8, label: 'Work the old water gate', emoji: '💧' },
  beachMirrorAligned: { x: 52, z: 22.5, range: 2.8, label: 'Aim the bronze mirrors', emoji: '🪞' },
  canyonGateUnlocked: { x: 0, z: 81.5, range: 3.2, label: 'Read the Valley Gate', emoji: '⛰️' },
  gearsSolved: { x: -22, z: 109, range: 3.6, label: 'Set the water wheels', emoji: '⚙️' },
  solariumCoreActivated: { x: 0, z: 126, range: 4.2, label: 'Wake the Quiet Spring', emoji: '⛲' },
}

/** Which way each of the Four Watchers faces (0 north, 1 east, 2 south, 3 west); the plaza statues follow it */
export const watcherDials: number[] = [2, 1, 0, 0]
/** the correct way, shown by the statues once the puzzle is solved */
export const WATCHERS_SOLVED = [1, 0, 2, 3]

/** The puzzle the current chapter is waiting for. Written by the story, read by the game. */
export const storySite: { key: PuzzleKey | null; locked: string | null } = { key: null, locked: null }
