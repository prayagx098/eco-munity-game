import { useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { HEART_POS } from '../../state/world'
import { CHAPTERS, useStory, triggerMeridianPillars } from '../../state/story'
import { Block, Sign3D } from './primitives'
import { distToPlayer } from '../../state/sceneRegistry'
import { sfx } from '../../audio/audio'

const R = 0.95

const GUARDIANS = [
  { id: 'eagle', name: 'Eagle Pillar', emoji: '🦅', x: 0, z: -4.5, targetRot: 0 },
  { id: 'turtle', name: 'Turtle Pillar', emoji: '🐢', x: 0, z: 4.5, targetRot: Math.PI },
  { id: 'fox', name: 'Fox Pillar', emoji: '🦊', x: -4.5, z: 0, targetRot: Math.PI / 2 },
  { id: 'owl', name: 'Owl Pillar', emoji: '🦉', x: 4.5, z: 0, targetRot: -Math.PI / 2 },
]

/**
 * The Solar Meridian & Animal Guardian Pillars (Town Plaza)
 * Part of Thorne's archeological mystery. The 4 animal stone pillars can be rotated
 * to align with the meridian, unlocking the Meridian Sun-Disc.
 */
export function GreenHeart() {
  const crystal = useRef<THREE.Mesh>(null)
  const mat = useRef<THREE.MeshStandardMaterial>(null)
  const halo = useRef<THREE.Mesh>(null)
  const orbs = useRef<THREE.Mesh[]>([])
  const cur = useRef(0)
  const gold = useRef(new THREE.Color('#f59e0b'))
  const grey = useRef(new THREE.Color('#64748b'))
  const [rots, setRots] = useState([0.4, 1.2, 2.5, 0.8])

  const solved = useStory((s) => s.puzzles.meridianSolved)

  const rotatePillar = (index: number) => {
    sfx('switch')
    setRots((prev) => {
      const next = [...prev]
      next[index] = (next[index] + Math.PI / 2) % (Math.PI * 2)
      return next
    })
    // If player interacts with meridian or pillars, activate discovery
    setTimeout(() => {
      triggerMeridianPillars()
    }, 400)
  }

  useFrame(({ clock }, dt) => {
    const relics = useStory.getState().completed.length
    cur.current += (relics / 7 - cur.current) * Math.min(1, dt * 1.5)
    const k = cur.current
    const t = clock.elapsedTime
    if (crystal.current) {
      crystal.current.position.y = 1.9 + Math.sin(t * 1.4) * 0.12
      crystal.current.rotation.y = t * (0.4 + k * 0.6)
      const s = 0.85 + k * 0.35
      crystal.current.scale.set(s, s * 1.25, s)
    }
    if (mat.current) {
      mat.current.color.copy(grey.current).lerp(gold.current, k)
      mat.current.emissive.copy(grey.current).lerp(gold.current, k)
      mat.current.emissiveIntensity = 0.2 + k * 1.5 + Math.sin(t * 2.4) * 0.12 * (0.3 + k)
    }
    if (halo.current) {
      halo.current.position.y = 1.9 + Math.sin(t * 1.4) * 0.12
      const hs = 0.9 + k * 1.5 + Math.sin(t * 2) * 0.05
      halo.current.scale.setScalar(hs)
      ;(halo.current.material as THREE.MeshBasicMaterial).opacity = 0.06 + k * 0.2
    }
    const done = useStory.getState().completed
    orbs.current.forEach((o, i) => {
      if (!o) return
      const got = done.includes(CHAPTERS[i].id)
      o.visible = got
      if (!got) return
      const a = t * 0.9 + (i / 7) * Math.PI * 2
      o.position.set(Math.cos(a) * 1.25, 1.9 + Math.sin(t * 1.6 + i) * 0.3, Math.sin(a) * 1.25)
    })
  })

  return (
    <group position={[HEART_POS[0], 0, HEART_POS[1]]}>
      {/* Ancient carved meridian pedestal */}
      <Block position={[0, 0.2, 0]} size={[R * 2, 0.4, R * 2]} color="#64748b" tex="paving" texScale={1.5} />
      <Block position={[0, 0.75, 0]} size={[R * 1.2, 0.7, R * 1.2]} color="#94a3b8" tex="paving" texScale={1.5} />
      <Block position={[0, 1.15, 0]} size={[R * 1.5, 0.1, R * 1.5]} color="#475569" />

      {/* Floating Meridian Sun-Disc */}
      <mesh
        ref={crystal}
        position={[0, 1.9, 0]}
        castShadow
        onClick={() => {
          if (distToPlayer(HEART_POS[0], HEART_POS[1]) < 3.5) triggerMeridianPillars()
        }}
      >
        <cylinderGeometry args={[0.55, 0.55, 0.12, 16]} />
        <meshStandardMaterial ref={mat} color="#64748b" emissive="#64748b" emissiveIntensity={0.2} roughness={0.2} metalness={0.7} />
      </mesh>
      <mesh ref={halo} position={[0, 1.9, 0]}>
        <sphereGeometry args={[0.9, 20, 14]} />
        <meshBasicMaterial color="#fde047" transparent opacity={0.1} depthWrite={false} />
      </mesh>
      {CHAPTERS.map((c, i) => (
        <mesh key={c.id} ref={(m) => void (m && (orbs.current[i] = m))} visible={false}>
          <sphereGeometry args={[0.1, 12, 10]} />
          <meshBasicMaterial color={c.relic.color} />
        </mesh>
      ))}
      <Sign3D text="☀️ The Solar Meridian" position={[0, 0.2, R + 0.02]} width={1.8} height={0.4} bg="#78350f" border="#fde047" />

      {/* 4 Animal Guardian Pillars */}
      {GUARDIANS.map((g, idx) => (
        <group
          key={g.id}
          position={[g.x, 0, g.z]}
          rotation={[0, rots[idx], 0]}
          onClick={() => {
            if (distToPlayer(HEART_POS[0] + g.x, HEART_POS[1] + g.z) < 3.0) rotatePillar(idx)
          }}
        >
          <Block position={[0, 0.5, 0]} size={[0.7, 1.0, 0.7]} color="#78716c" tex="paving" texScale={1.2} />
          <Block position={[0, 1.1, 0]} size={[0.85, 0.2, 0.85]} color="#57534e" />
          {/* Guardian icon glyph */}
          <mesh position={[0, 1.35, 0]}>
            <boxGeometry args={[0.4, 0.4, 0.4]} />
            <meshStandardMaterial color={solved ? '#f59e0b' : '#a8a29e'} emissive={solved ? '#b45309' : '#000000'} emissiveIntensity={0.4} />
          </mesh>
          <Sign3D text={`${g.emoji} ${g.name}`} position={[0, 0.35, 0.36]} width={1.1} height={0.3} bg="#292524" border="#d6d3d1" />
        </group>
      ))}
    </group>
  )
}
