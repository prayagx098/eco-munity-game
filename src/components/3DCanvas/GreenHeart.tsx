import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { HEART_POS, WATCHER_OFFSETS } from '../../state/world'
import { WATCHERS_SOLVED, watcherDials } from '../../state/storySites'
import { CHAPTERS, useStory } from '../../state/story'
import { Block, Sign3D } from './primitives'

const R = 0.95

/** same order as the dials in the Four Watchers puzzle */
const WATCHERS = [
  { id: 'eagle', name: 'Eagle', emoji: '🦅', at: WATCHER_OFFSETS[0] },
  { id: 'turtle', name: 'Turtle', emoji: '🐢', at: WATCHER_OFFSETS[1] },
  { id: 'fox', name: 'Fox', emoji: '🦊', at: WATCHER_OFFSETS[2] },
  { id: 'owl', name: 'Owl', emoji: '🦉', at: WATCHER_OFFSETS[3] },
]
/** turn (radians) that points a statue's +z face north, east, south, west */
const YAW = [Math.PI, Math.PI / 2, 0, -Math.PI / 2]

/**
 * The Meridian pedestal and the Four Watchers in the plaza. The statues turn as the player turns them in
 * the puzzle window, and the pedestal glows brighter with every chapter finished.
 */
export function GreenHeart() {
  const crystal = useRef<THREE.Mesh>(null)
  const mat = useRef<THREE.MeshStandardMaterial>(null)
  const halo = useRef<THREE.Mesh>(null)
  const orbs = useRef<THREE.Mesh[]>([])
  const cur = useRef(0)
  const gold = useRef(new THREE.Color('#f59e0b'))
  const grey = useRef(new THREE.Color('#64748b'))
  const heads = useRef<(THREE.Group | null)[]>([])
  const solved = useStory((s) => s.puzzles.meridianSolved)

  useFrame(({ clock }, dt) => {
    const relics = useStory.getState().completed.length
    cur.current += (relics / 7 - cur.current) * Math.min(1, dt * 1.5)
    const k = cur.current
    const t = clock.elapsedTime
    const facing = useStory.getState().puzzles.meridianSolved ? WATCHERS_SOLVED : watcherDials
    heads.current.forEach((h, i) => {
      if (!h) return
      const turn = YAW[facing[i]] - h.rotation.y
      h.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 6)
    })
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
      <mesh ref={crystal} position={[0, 1.9, 0]} castShadow>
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
      <Sign3D text="☀️ The Sun-Dagger Meridian" position={[0, 0.2, R + 0.02]} width={1.8} height={0.4} bg="#78350f" border="#fde047" />

      {/* the sun-dagger: a blade of light that falls on the disc once the guardians are aligned */}
      {solved && (
        <mesh position={[0, 4.6, 0]} rotation={[0, Math.PI / 4, 0]}>
          <boxGeometry args={[0.5, 5, 0.04]} />
          <meshBasicMaterial color="#fde68a" transparent opacity={0.45} depthWrite={false} blending={THREE.AdditiveBlending} />
        </mesh>
      )}

      {/* The four stone guardians: the snout shows which way each one is looking */}
      {WATCHERS.map((w, i) => (
        <group key={w.id} position={[w.at[0], 0, w.at[1]]}>
          <Block position={[0, 0.4, 0]} size={[0.6, 0.8, 0.6]} color="#78716c" tex="paving" texScale={1.2} />
          <Block position={[0, 0.86, 0]} size={[0.72, 0.12, 0.72]} color="#57534e" />
          <group ref={(g) => void (heads.current[i] = g)} position={[0, 1.15, 0]}>
            <mesh castShadow>
              <boxGeometry args={[0.38, 0.42, 0.38]} />
              <meshStandardMaterial color={solved ? '#f59e0b' : '#a8a29e'} emissive={solved ? '#b45309' : '#000000'} emissiveIntensity={0.4} />
            </mesh>
            <mesh position={[0, -0.04, 0.3]} rotation={[Math.PI / 2, 0, 0]} castShadow>
              <coneGeometry args={[0.12, 0.24, 8]} />
              <meshStandardMaterial color="#57534e" />
            </mesh>
            {[-0.09, 0.09].map((x) => (
              <mesh key={x} position={[x, 0.09, 0.2]}>
                <boxGeometry args={[0.07, 0.07, 0.03]} />
                <meshBasicMaterial color="#1c1917" />
              </mesh>
            ))}
          </group>
          <Sign3D text={`${w.emoji} ${w.name}`} position={[0, 0.4, 0.34]} width={0.7} height={0.24} bg="#292524" border="#d6d3d1" />
        </group>
      ))}
    </group>
  )
}
