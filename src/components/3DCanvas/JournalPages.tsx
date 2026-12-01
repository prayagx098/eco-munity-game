/** Thorne's pages, each rolled safely in a brass tube, waiting until the player walks over them */
import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { CHAPTERS, pageId, useStory } from '../../state/story'
import { surfaceY } from '../../state/world'
import { Tag } from './rigs/kit'

function TornPage({ x, z, offset }: { x: number; z: number; offset: number }) {
  const sheet = useRef<THREE.Group>(null)
  const ring = useRef<THREE.Mesh>(null)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime + offset
    if (sheet.current) {
      sheet.current.position.y = 0.85 + Math.sin(t * 2.2) * 0.14
      sheet.current.rotation.set(Math.sin(t * 1.3) * 0.18, t * 1.1, Math.cos(t * 1.7) * 0.14)
    }
    if (ring.current) {
      const wave = (t * 0.7) % 1
      ring.current.scale.setScalar(0.5 + wave * 1.4)
      ;(ring.current.material as THREE.MeshBasicMaterial).opacity = (1 - wave) * 0.7
    }
  })
  return (
    <group position={[x, surfaceY(x, z), z]}>
      <group ref={sheet}>
        <mesh castShadow>
          <boxGeometry args={[0.5, 0.64, 0.02]} />
          <meshStandardMaterial color="#f2e3bd" emissive="#f59e0b" emissiveIntensity={0.35} />
        </mesh>
        {[0.17, 0.07, -0.03, -0.13].map((y, i) => (
          <mesh key={y} position={[i % 2 ? -0.03 : 0, y, 0.014]}>
            <planeGeometry args={[0.34 - (i % 3) * 0.06, 0.025]} />
            <meshBasicMaterial color="#451a03" />
          </mesh>
        ))}
      </group>
      <mesh ref={ring} position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.5, 0.62, 32]} />
        <meshBasicMaterial color="#fde047" transparent depthWrite={false} />
      </mesh>
      {/* the weatherproof tube it was sealed in, its cap off */}
      <mesh position={[0.34, 0.12, 0.12]} rotation={[0, 0.7, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.1, 0.1, 0.66, 14]} />
        <meshStandardMaterial color="#b45309" metalness={0.85} roughness={0.3} />
      </mesh>
      <Tag text="📜" size={0.5} position={[0, 1.75, 0]} bg="rgba(28,25,23,0.8)" />
    </group>
  )
}

export function JournalPages() {
  const chapter = useStory((s) => (s.stage === 'active' ? s.chapter : -1))
  const found = useStory((s) => s.found)
  const ch = CHAPTERS[chapter]
  if (!ch) return null
  return (
    <group>
      {ch.objectives.flatMap((o) => (o.kind === 'pages' ? o.pages.map((p, i) => (found.includes(pageId(ch, i)) ? null : <TornPage key={pageId(ch, i)} x={p.x} z={p.z} offset={i * 1.7} />)) : []))}
    </group>
  )
}
