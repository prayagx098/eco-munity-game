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
  /** where the close-up camera looks when this is solved (default: the puzzle itself) */
  shot?: [number, number, number]
  /** how long that close-up lasts */
  seconds?: number
}

export const SITES: Record<PuzzleKey, Site> = {
  deskInspected: { x: 4.6, z: -15.4, range: 2.6, label: 'Open the secret study desk', emoji: '📓' },
  meridianSolved: { x: -2.6, z: -3.4, range: 4.4, label: 'Rotate the guardian dials', emoji: '☀️' },
  sentinelOpened: { x: 42, z: -39, range: 2.8, label: 'Open the Sentinel Stone Chest', emoji: '🌲' },
  sluiceOpened: { x: 24.5, z: -26, range: 2.8, label: 'Work the bronze sluice lever', emoji: '🗝️', shot: [26.5, 0.8, -26] },
  beachMirrorAligned: { x: 52, z: 23.5, range: 2.8, label: 'Align the bronze reflector', emoji: '🪞', shot: [50, 1.2, 23.5] },
  canyonGateUnlocked: { x: 0, z: 81.5, range: 3.2, label: 'Insert the Glyph Tablet into the Monolith', emoji: '⛰️', shot: [0, 1.5, 87], seconds: 5.5 },
  gearsSolved: { x: -22, z: 109, range: 3.6, label: 'Balance the twin pressure plates', emoji: '⚙️', shot: [-22, 1.8, 107.5] },
  solariumCoreActivated: { x: 0, z: 126, range: 4.2, label: 'Place the Keystone on the Solarium Core', emoji: '✨', shot: [0, 2.2, 126], seconds: 7 },
}

/** Which way each of the Four Watchers faces (0 north, 1 east, 2 south, 3 west); the plaza statues follow it */
export const watcherDials: number[] = [2, 1, 0, 0]
/** the correct way, shown by the statues once the puzzle is solved */
export const WATCHERS_SOLVED = [1, 0, 2, 3]

/** The puzzle the current chapter is waiting for. Written by the story, read by the game. */
export const storySite: { key: PuzzleKey | null; locked: string | null } = { key: null, locked: null }
