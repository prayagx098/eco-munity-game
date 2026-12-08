/** Touches that bring the world to life: land that heals as missions are finished, and sparkles on things to pick up */
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useGame } from '../../state/gameStore'
import { CHAPTERS, useStory } from '../../state/story'
import { player } from '../../state/sceneRegistry'
import { usePreset } from '../../state/settings'
import { NO_GRASS, PATHS, POND, RIVER, ROAD_W, ROAD_X, ROADS_EW, WALK_W, collides, surfaceY } from '../../state/world'
import { seeded } from './Weather'

/** 0 at the start of the story, 1 when every mission is done */
export const healed = () => useStory.getState().completed.length / CHAPTERS.length

const openGround = (x: number, z: number) =>
  Math.abs(x - ROAD_X) > ROAD_W / 2 + WALK_W + 1.5 &&
  ROADS_EW.every((r) => Math.abs(z - r.z) > ROAD_W / 2 + WALK_W + 1.5) &&
  (z < RIVER.z0 - 3 || z > RIVER.z1 + 3) &&
  Math.hypot(x - POND.x, z - POND.z) > POND.r + 2.5 &&
  ![...NO_GRASS, ...PATHS].some((r) => x > r.x0 - 1.5 && x < r.x1 + 1.5 && z > r.z0 - 1.5 && z < r.z1 + 1.5) &&
  !collides(x, z, 1.5) &&
  surfaceY(x, z) < 0.03

const PATCHES = 150
const PER_PATCH = 7
const PETALS = ['#f472b6', '#fde047', '#ffffff', '#a78bfa', '#fb7185']

function dryTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')!
  const fade = g.createRadialGradient(32, 32, 4, 32, 32, 32)
  fade.addColorStop(0, 'rgba(255,255,255,1)')
  fade.addColorStop(0.6, 'rgba(255,255,255,0.75)')
  fade.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = fade
  g.fillRect(0, 0, 64, 64)
  return new THREE.CanvasTexture(c)
}

/** Tired brown patches shrink away and flowers come up in their place, one patch at a time */
export function HealingLand() {
  const dry = useRef<THREE.InstancedMesh>(null)
  const stems = useRef<THREE.InstancedMesh>(null)
  const blooms = useRef<THREE.InstancedMesh>(null)
  const shown = useRef(-1)
  const target = useRef(-1)
  const map = useMemo(dryTexture, [])
  const patches = useMemo(() => {
    const r = seeded(4242)
    const out: { x: number; z: number; s: number; turn: number; at: number; flowers: [number, number, number][] }[] = []
    for (let tries = 0; out.length < PATCHES && tries < PATCHES * 30; tries++) {
      const x = (r() - 0.5) * 200
      const z = -100 + r() * 300
      if (!openGround(x, z)) continue
      const s = 1.4 + r() * 2
      const flowers = Array.from({ length: PER_PATCH }, () => [x + (r() - 0.5) * s * 1.4, z + (r() - 0.5) * s * 1.4, 0.7 + r() * 0.7] as [number, number, number])
      out.push({ x, z, s, turn: r() * Math.PI, at: r() * 0.95, flowers })
    }
    return out
  }, [])
  const o = useMemo(() => new THREE.Object3D(), [])
  const col = useMemo(() => new THREE.Color(), [])

  useFrame((_, dt) => {
    const d = dry.current
    const st = stems.current
    const bl = blooms.current
    if (!d || !st || !bl) return
    const k = healed()
    // a saved game arrives already healed; only progress made while playing grows in slowly
    if (shown.current < 0 || Math.abs(k - target.current) > 0.1) shown.current = k
    target.current = k
    const next = shown.current + THREE.MathUtils.clamp(k - shown.current, -dt * 0.03, dt * 0.03)
    if (next === shown.current && d.userData.drawn === next) return
    shown.current = next
    d.userData.drawn = next
    patches.forEach((p, i) => {
      const grown = THREE.MathUtils.clamp((next - p.at) / 0.05, 0, 1)
      o.position.set(p.x, 0.025 + (i % 5) * 0.001, p.z)
      o.rotation.set(-Math.PI / 2, 0, p.turn)
      o.scale.set(p.s * (1 - grown), p.s * 0.75 * (1 - grown), 1)
      o.updateMatrix()
      d.setMatrixAt(i, o.matrix)
      p.flowers.forEach(([x, z, s], j) => {
        const n = i * PER_PATCH + j
        const h = s * grown
        o.rotation.set(0, 0, 0)
        o.scale.setScalar(h)
        o.position.set(x, 0.14 * h, z)
        o.updateMatrix()
        st.setMatrixAt(n, o.matrix)
        o.position.y = 0.3 * h
        o.updateMatrix()
        bl.setMatrixAt(n, o.matrix)
        bl.setColorAt(n, col.set(PETALS[(i + j) % PETALS.length]))
      })
    })
    d.instanceMatrix.needsUpdate = st.instanceMatrix.needsUpdate = bl.instanceMatrix.needsUpdate = true
    if (bl.instanceColor) bl.instanceColor.needsUpdate = true
  })

  return (
    <group>
      <instancedMesh ref={dry} args={[undefined, undefined, PATCHES]} frustumCulled={false}>
        <circleGeometry args={[1, 20]} />
        <meshLambertMaterial map={map} color="#a9884f" transparent opacity={0.85} depthWrite={false} />
      </instancedMesh>
      <instancedMesh ref={stems} args={[undefined, undefined, PATCHES * PER_PATCH]} frustumCulled={false}>
        <cylinderGeometry args={[0.015, 0.02, 0.28, 4]} />
        <meshLambertMaterial color="#4d7c0f" />
      </instancedMesh>
      <instancedMesh ref={blooms} args={[undefined, undefined, PATCHES * PER_PATCH]} frustumCulled={false}>
        <icosahedronGeometry args={[0.085, 0]} />
        <meshLambertMaterial />
      </instancedMesh>
    </group>
  )
}

const MAX_GLINTS = 40

/** A little twinkle over nearby litter and coins, so they are easy to spot */
export function PickupSparkles() {
  const mesh = useRef<THREE.InstancedMesh>(null)
  const o = useMemo(() => new THREE.Object3D(), [])
  const { sway } = usePreset()
  useFrame(({ clock }) => {
    const im = mesh.current
    if (!im) return
    const s = useGame.getState()
    let n = 0
    for (const list of [s.trash, s.coins]) {
      for (const it of list) {
        if (n >= MAX_GLINTS || Math.hypot(it.x - player.x, it.z - player.z) > 24) continue
        const t = clock.elapsedTime * 2.4 + n * 1.7
        const pulse = sway ? 0.45 + 0.55 * Math.max(0, Math.sin(t)) : 0.8
        o.position.set(it.x + 0.22, surfaceY(it.x, it.z) + 0.75 + pulse * 0.12, it.z)
        o.rotation.set(0, t, 0)
        o.scale.set(pulse * 0.55, pulse * 1.3, pulse * 0.55)
        o.updateMatrix()
        im.setMatrixAt(n++, o.matrix)
      }
    }
    im.count = n
    im.instanceMatrix.needsUpdate = true
  })
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, MAX_GLINTS]} frustumCulled={false}>
      <octahedronGeometry args={[0.22, 0]} />
      <meshBasicMaterial color="#facc15" toneMapped={false} />
    </instancedMesh>
  )
}
