/** When a puzzle is solved its relic rises out of it in a burst of light */
import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { chapterOfPuzzle, useStory } from '../../state/story'
import { PUZZLE_KEYS, SITES, type PuzzleKey } from '../../state/storySites'
import { textTexture } from './rigs/kit'

const LIFE = 7
const SPARKS = 110

function Burst({ puzzle, done }: { puzzle: PuzzleKey; done: () => void }) {
  const relic = chapterOfPuzzle(puzzle)!.relic
  const site = SITES[puzzle]
  const age = useRef(0)
  const gem = useRef<THREE.Group>(null)
  const halos = useRef<(THREE.Mesh | null)[]>([])
  const beam = useRef<THREE.Mesh>(null)
  const sparks = useRef<THREE.InstancedMesh>(null)
  const m = useMemo(() => new THREE.Matrix4(), [])
  useFrame((_, dt) => {
    age.current += Math.min(dt, 0.05)
    const t = age.current
    if (t > LIFE) return done()
    const fade = Math.min(1, (LIFE - t) / 1.2)
    // the relic rises, spinning fast at first, and grows with a little bounce
    const rise = 1 - Math.pow(1 - Math.min(1, Math.max(0, t - 0.5) / 2.4), 3)
    const pop = Math.max(0, Math.min(1, (t - 0.5) / 0.8))
    if (gem.current) {
      gem.current.position.y = site.height + 0.4 + rise * 2.6 + Math.sin(t * 2.4) * 0.08
      gem.current.scale.setScalar(Math.max(0.001, pop * (1 + Math.sin(pop * Math.PI) * 0.35) * fade))
      gem.current.children[1].rotation.set(t * 1.1, t * 2.2, 0)
    }
    halos.current.forEach((h, i) => {
      if (!h) return
      const wave = ((t * 0.65 + i / 3) % 1)
      h.scale.setScalar(0.4 + wave * 6)
      ;(h.material as THREE.MeshBasicMaterial).opacity = (1 - wave) * 0.55 * fade
    })
    if (beam.current) (beam.current.material as THREE.MeshBasicMaterial).opacity = 0.35 * fade * Math.min(1, t)
    const im = sparks.current
    if (!im) return
    for (let i = 0; i < SPARKS; i++) {
      const a = i * 2.39996
      const life = (t * 0.55 + ((i * 0.618) % 1)) % 1
      const r = 0.25 + life * (1.2 + (i % 7) * 0.32)
      const s = Math.max(0.001, (1 - life) * fade)
      m.makeScale(s, s, s)
      m.setPosition(Math.cos(a + t * 0.7) * r, site.height + life * (2.2 + (i % 5) * 0.6) - life * life * 1.1, Math.sin(a + t * 0.7) * r)
      im.setMatrixAt(i, m)
    }
    im.instanceMatrix.needsUpdate = true
  })
  return (
    <group position={[site.x, 0, site.z]}>
      <group ref={gem} scale={0.001}>
        <sprite scale={[1.15, 1.15, 1]} renderOrder={10}>
          <spriteMaterial map={textTexture(relic.emoji, { size: 256 })} depthTest={false} toneMapped={false} />
        </sprite>
        <mesh>
          <torusGeometry args={[0.85, 0.045, 8, 40]} />
          <meshBasicMaterial color={relic.color} toneMapped={false} />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.72, 18, 14]} />
          <meshBasicMaterial color={relic.color} transparent opacity={0.28} depthWrite={false} blending={THREE.AdditiveBlending} />
        </mesh>
      </group>
      {[0, 1, 2].map((i) => (
        <mesh key={i} ref={(h) => void (halos.current[i] = h)} position={[0, 0.25, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.9, 1, 48]} />
          <meshBasicMaterial color={relic.color} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
        </mesh>
      ))}
      <mesh ref={beam} position={[0, 8, 0]}>
        <cylinderGeometry args={[0.5, 1.1, 16, 20, 1, true]} />
        <meshBasicMaterial color={relic.color} transparent opacity={0} side={THREE.DoubleSide} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
      <instancedMesh ref={sparks} args={[undefined, undefined, SPARKS]} frustumCulled={false}>
        <octahedronGeometry args={[0.09, 0]} />
        <meshBasicMaterial color="#fef9c3" toneMapped={false} />
      </instancedMesh>
    </group>
  )
}

export function RelicBurst() {
  const [bursting, setBursting] = useState<PuzzleKey | null>(null)
  useEffect(
    () =>
      useStory.subscribe((s, p) => {
        // only a puzzle solved right now, not progress arriving from a save
        if (!p.openPuzzle || s.puzzles === p.puzzles) return
        const fresh = PUZZLE_KEYS.find((k) => s.puzzles[k] && !p.puzzles[k])
        if (fresh) setBursting(fresh)
      }),
    [],
  )
  return bursting ? <Burst key={bursting} puzzle={bursting} done={() => setBursting(null)} /> : null
}
