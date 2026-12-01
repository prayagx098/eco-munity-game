import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { HEART_POS } from '../../state/world'
import { CHAPTERS, useStory } from '../../state/story'

/** where the disc floats, above the sundial's dagger */
const Y = 3.1

/**
 * The Sun-Disc floating over the great sundial on Sunwatch Hill. It glows brighter with every level finished, and
 * each relic sends a coloured light circling round it. (The sundial and its guardians are drawn by PuzzleRigs.)
 */
export function GreenHeart() {
  const disc = useRef<THREE.Mesh>(null)
  const mat = useRef<THREE.MeshStandardMaterial>(null)
  const halo = useRef<THREE.Mesh>(null)
  const orbs = useRef<(THREE.Mesh | null)[]>([])
  const shine = useRef(0)
  const gold = useRef(new THREE.Color('#f59e0b'))
  const grey = useRef(new THREE.Color('#64748b'))
  const hidden = useStory((s) => s.openPuzzle === 'meridian')

  useFrame(({ clock }, dt) => {
    const done = useStory.getState().completed
    shine.current += (done.length / CHAPTERS.length - shine.current) * Math.min(1, dt * 1.5)
    const k = shine.current
    const t = clock.elapsedTime
    if (disc.current) {
      disc.current.position.y = Y + Math.sin(t * 1.4) * 0.12
      disc.current.rotation.set(Math.PI / 2 - 0.5, 0, t * 0.5)
      disc.current.scale.setScalar(0.7 + k * 0.5)
    }
    if (mat.current) {
      mat.current.color.copy(grey.current).lerp(gold.current, k)
      mat.current.emissive.copy(mat.current.color)
      mat.current.emissiveIntensity = 0.2 + k * 1.5 + Math.sin(t * 2.4) * 0.12 * (0.3 + k)
    }
    if (halo.current) {
      halo.current.position.y = Y + Math.sin(t * 1.4) * 0.12
      halo.current.scale.setScalar(0.6 + k * 1.1)
      ;(halo.current.material as THREE.MeshBasicMaterial).opacity = 0.05 + k * 0.18
    }
    orbs.current.forEach((o, i) => {
      if (!o) return
      o.visible = done.includes(CHAPTERS[i].id)
      if (!o.visible) return
      const a = t * 0.7 + (i / CHAPTERS.length) * Math.PI * 2
      o.position.set(Math.cos(a) * 1.35, Y + Math.sin(t * 1.6 + i) * 0.35, Math.sin(a) * 1.35)
    })
  })

  // lifted out of the way while the guardians are being turned
  return (
    <group position={[HEART_POS[0], 0, HEART_POS[1]]} visible={!hidden}>
      <mesh ref={disc} position={[0, Y, 0]} castShadow>
        <cylinderGeometry args={[0.55, 0.55, 0.12, 24]} />
        <meshStandardMaterial ref={mat} color="#64748b" emissive="#64748b" emissiveIntensity={0.2} roughness={0.2} metalness={0.7} />
      </mesh>
      <mesh ref={halo} position={[0, Y, 0]}>
        <sphereGeometry args={[0.9, 20, 14]} />
        <meshBasicMaterial color="#fde047" transparent opacity={0.08} depthWrite={false} />
      </mesh>
      {CHAPTERS.map((c, i) => (
        <mesh key={c.id} ref={(m) => void (orbs.current[i] = m)} visible={false}>
          <sphereGeometry args={[0.09, 10, 8]} />
          <meshBasicMaterial color={c.relic.color} />
        </mesh>
      ))}
    </group>
  )
}
