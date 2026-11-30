/** Puts each of the sixteen machines at its place in the world and feeds it the story's state */
import { useMemo, useRef, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useStory } from '../../../state/story'
import { PUZZLES, solvedState, startState } from '../../../state/puzzles'
import { PUZZLE_KEYS, SITES, type PuzzleKey } from '../../../state/storySites'
import { player } from '../../../state/sceneRegistry'
import { HEART_POS } from '../../../state/world'
import { DrumRig, GuardianRig, SolariumRig, StarRig, Sundial, type RigProps } from './TurningRigs'
import { LightsRig, MirrorRig, MuralRig, PipeRig } from './GridRigs'
import { BeamRig, JarRig, MemoryRig, SequenceRig, TowerRig } from './ObjectRigs'

/** only draw a machine when the player is close enough to see it */
const SIGHT = 48

function Nearby({ x, z, always, children }: { x: number; z: number; always: boolean; children: ReactNode }) {
  const ref = useRef<THREE.Group>(null)
  useFrame(() => {
    if (ref.current) ref.current.visible = always || Math.hypot(player.x - x, player.z - z) < SIGHT
  })
  return <group ref={ref}>{children}</group>
}

/** machines that stand on a raised floor */
const FLOOR: Partial<Record<PuzzleKey, number>> = { gears: 0.3, sluice: 0.05, aqueduct: 0.05 }

function Rig({ puzzle }: { puzzle: PuzzleKey }) {
  const def = PUZZLES[puzzle]
  const live = useStory((s) => s.openPuzzle === puzzle)
  const played = useStory((s) => (s.openPuzzle === puzzle ? s.play?.state : undefined))
  const solved = useStory((s) => s.puzzles[puzzle])
  const tap = useStory((s) => s.tap)
  const check = useStory((s) => s.check)
  const idle = useMemo(() => (solved ? solvedState(def) : startState(def)), [def, solved])
  const state = played ?? idle
  const common = { state, live, solved, onTap: tap, onCheck: check }
  const site = SITES[puzzle]
  const body = () => {
    switch (def.type) {
      case 'wheels':
        return <DrumRig {...(common as RigProps<typeof def>)} def={def} />
      case 'rotors':
        return puzzle === 'meridian' ? <GuardianRig {...common} def={def} /> : puzzle === 'stars' ? <StarRig {...common} def={def} /> : <SolariumRig {...common} def={def} />
      case 'sequence':
        return <SequenceRig {...common} def={def} bells={puzzle === 'echo'} />
      case 'pipes':
        return <PipeRig {...common} def={def} />
      case 'mirrors':
        return <MirrorRig {...common} def={def} />
      case 'memory':
        return <MemoryRig {...common} def={def} />
      case 'lights':
        return <LightsRig {...common} def={def} />
      case 'hanoi':
        return <TowerRig {...common} def={def} />
      case 'jars':
        return <JarRig {...common} def={def} />
      case 'slide':
        return <MuralRig {...common} def={def} />
      case 'levers':
        return <BeamRig {...common} def={def} />
    }
  }
  const [x, z] = puzzle === 'meridian' ? HEART_POS : [site.x, site.z]
  return (
    <Nearby x={x} z={z} always={live}>
      <group position={[x, FLOOR[puzzle] ?? 0, z]}>
        {puzzle === 'meridian' && <Sundial solved={solved} />}
        {body()}
      </group>
    </Nearby>
  )
}

export function PuzzleRigs() {
  return (
    <group>
      {PUZZLE_KEYS.map((k) => (
        <Rig key={k} puzzle={k} />
      ))}
    </group>
  )
}
