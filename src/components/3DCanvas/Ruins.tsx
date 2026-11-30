import { useMemo, useRef, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Block, Sign3D } from './primitives'
import { useStory } from '../../state/story'
import { SITES, storySite, type PuzzleKey } from '../../state/storySites'
import { groundY } from '../../state/world'

/**
 * The story's places: the puzzle props around town, and south of Whispering Woods the Canyon Pass, the arch
 * bridge, the Ancient Valley, the Hall of Gears and the Sunken Sanctuary. Puzzles are used with E (or the
 * on-screen button), see storySites.ts. Everything here only shows the story's state; it never changes it.
 */

type V3 = [number, number, number]

/** has this puzzle been solved? (true for good once its chapter is finished) */
const useSolved = (key: PuzzleKey) => useStory((s) => s.puzzles[key])

/** glides a number from 0 to 1 while `on`, and calls `apply` with it every frame */
function useGlide(on: boolean, speed: number, apply: (k: number, time: number, dt: number) => void) {
  const k = useRef<number | null>(null)
  useFrame(({ clock }, dt) => {
    if (k.current === null) k.current = on ? 1 : 0 // a loaded game starts in its finished pose
    k.current = THREE.MathUtils.clamp(k.current + (on ? dt : -dt) * speed, 0, 1)
    const x = k.current
    apply(x * x * (3 - 2 * x), clock.elapsedTime, dt)
  })
}

const at = (key: PuzzleKey): V3 => [SITES[key].x, 0, SITES[key].z]

function Glow({ color, on, strength = 0.8 }: { color: string; on: boolean; strength?: number }) {
  return <meshStandardMaterial color={on ? color : '#57534e'} emissive={on ? color : '#000000'} emissiveIntensity={on ? strength : 0} roughness={0.35} metalness={0.3} />
}

/** A soft pillar of light over the puzzle the story is waiting for, so players can find it from far away */
function Beacon() {
  const ref = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    const g = ref.current
    if (!g) return
    const site = storySite.key ? SITES[storySite.key] : null
    g.visible = !!site
    if (!site) return
    g.position.set(site.x, groundY(site.x, site.z), site.z)
    g.children[1].position.y = 4.2 + Math.sin(clock.elapsedTime * 2.5) * 0.25
    g.children[1].rotation.y = clock.elapsedTime * 1.6
  })
  return (
    <group ref={ref} visible={false}>
      <mesh position={[0, 7, 0]}>
        <cylinderGeometry args={[0.18, 0.45, 14, 12, 1, true]} />
        <meshBasicMaterial color="#fde047" transparent opacity={0.22} depthWrite={false} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} />
      </mesh>
      <mesh position={[0, 4.2, 0]}>
        <octahedronGeometry args={[0.28, 0]} />
        <meshBasicMaterial color="#facc15" />
      </mesh>
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* Chapter 1: the desk under the old library floorboards               */
/* ------------------------------------------------------------------ */

function SecretDesk() {
  const solved = useSolved('deskInspected')
  const hatch = useRef<THREE.Group>(null)
  const desk = useRef<THREE.Group>(null)
  useGlide(solved, 0.55, (k) => {
    if (hatch.current) hatch.current.rotation.x = -k * 1.9
    if (desk.current) desk.current.position.y = -0.5 + k * 0.62
  })
  return (
    <group position={at('deskInspected')}>
      {/* the old floorboards */}
      {[-1.05, -0.63, -0.21, 0.21, 0.63, 1.05].map((x, i) => (
        <Block key={x} position={[x, 0.03, 0]} size={[0.39, 0.06, 2]} color={i % 2 ? '#7c4a21' : '#8b5a2b'} cast={false} />
      ))}
      <mesh position={[0, 0.065, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.5, 1]} />
        <meshBasicMaterial color="#0c0a09" />
      </mesh>
      {/* the desk rises out of the hole */}
      <group ref={desk} position={[0, -0.5, 0]}>
        <Block position={[0, 0.3, 0]} size={[1.2, 0.5, 0.7]} color="#451a03" />
        <mesh position={[-0.15, 0.6, 0]} rotation={[0, 0.25, 0]}>
          <boxGeometry args={[0.45, 0.1, 0.34]} />
          <Glow color="#d97706" on={solved} />
        </mesh>
        <mesh position={[0.4, 0.68, 0.1]}>
          <cylinderGeometry args={[0.08, 0.08, 0.22, 8]} />
          <meshStandardMaterial color="#f59e0b" emissive="#d97706" emissiveIntensity={0.8} />
        </mesh>
      </group>
      {/* hinged hatch */}
      <group ref={hatch} position={[0, 0.1, -0.52]}>
        <Block position={[0, 0.03, 0.52]} size={[1.55, 0.06, 1.04]} color="#92602f" />
        <Block position={[0, 0.07, 0.9]} size={[0.3, 0.05, 0.08]} color="#b45309" />
      </group>
      <Sign3D text="📓 Old Library Floorboards" position={[0, 1.5, -0.9]} width={2} height={0.35} bg="#292524" border="#f59e0b" />
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* Chapter 3: the hollow Sentinel Stone and its roots                  */
/* ------------------------------------------------------------------ */

const ROOT_ANGLES = [0.3, 1.5, 2.6, 3.7, 4.9, 5.8]

function Sentinel() {
  const solved = useSolved('sentinelOpened')
  const roots = useRef<(THREE.Group | null)[]>([])
  const lid = useRef<THREE.Group>(null)
  const prize = useRef<THREE.Mesh>(null)
  useGlide(solved, 0.5, (k, t) => {
    roots.current.forEach((r) => r && ((r.position.x = 0.85 + k * 0.75), (r.rotation.z = 0.7 - k * 1.5)))
    if (lid.current) lid.current.rotation.x = -k * 1.5
    if (prize.current) {
      prize.current.visible = k > 0.5
      prize.current.position.y = 1.55 + k * 0.7 + Math.sin(t * 2) * 0.08
      prize.current.rotation.y = t
    }
  })
  return (
    <group position={at('sentinelOpened')}>
      {/* the hollow stone: three walls, open towards the camera */}
      <Block position={[-0.85, 0.8, 0]} size={[0.35, 1.6, 1.7]} color="#57534e" tex="paving" texScale={1.2} />
      <Block position={[0, 0.8, -0.85]} size={[1.9, 1.6, 0.35]} color="#57534e" tex="paving" texScale={1.2} />
      <Block position={[0, 0.18, 0]} size={[1.9, 0.36, 1.7]} color="#44403c" />
      <Block position={[-0.85, 1.68, 0]} size={[0.5, 0.16, 1.9]} color="#4d7c0f" />
      {/* carved chest */}
      <Block position={[0, 0.62, 0]} size={[0.8, 0.5, 0.55]} color="#78716c" />
      <group ref={lid} position={[0, 0.9, -0.28]}>
        <Block position={[0, 0.07, 0.28]} size={[0.86, 0.14, 0.6]} color="#a8a29e" />
      </group>
      <mesh ref={prize} position={[0, 1.55, 0]} visible={false}>
        <torusGeometry args={[0.28, 0.07, 10, 24]} />
        <meshStandardMaterial color="#10b981" emissive="#059669" emissiveIntensity={1} metalness={0.6} roughness={0.25} />
      </mesh>
      {/* roots that grip the chest until the forest is replanted */}
      {ROOT_ANGLES.map((a, i) => (
        <group key={a} rotation={[0, a, 0]}>
          <group ref={(g) => void (roots.current[i] = g)} position={[0.85, 0.45, 0]} rotation={[0, 0, 0.7]}>
            <mesh castShadow>
              <cylinderGeometry args={[0.07, 0.16, 1.4, 6]} />
              <meshStandardMaterial color="#6b4423" roughness={1} />
            </mesh>
          </group>
          <mesh position={[1.9, 0.05, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.05, 0.1, 1.5, 6]} />
            <meshStandardMaterial color="#6b4423" roughness={1} />
          </mesh>
        </group>
      ))}
      <Sign3D text="🌲 The Sentinel Stone" position={[0, 2.5, -0.8]} width={1.8} height={0.35} bg="#14532d" border="#86efac" />
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* Chapter 4: the bronze sluice lever and the aqueduct                 */
/* ------------------------------------------------------------------ */

function Sluice() {
  const solved = useSolved('sluiceOpened')
  const lever = useRef<THREE.Group>(null)
  const gate = useRef<THREE.Group>(null)
  const water = useRef<THREE.Mesh>(null)
  const drops = useRef<(THREE.Mesh | null)[]>([])
  useGlide(solved, 0.45, (k, t) => {
    if (lever.current) lever.current.rotation.z = 0.7 - k * 1.4
    if (gate.current) gate.current.position.y = 0.35 + k * 0.55
    if (water.current) {
      water.current.visible = k > 0.02
      water.current.scale.x = Math.max(0.001, k)
      water.current.position.x = 0.9 + (k * 5.2) / 2
    }
    drops.current.forEach((d, i) => {
      if (!d) return
      d.visible = k > 0.95
      d.position.x = 1 + ((t * 1.8 + i * 0.85) % 5)
    })
  })
  return (
    <group position={at('sluiceOpened')}>
      {/* weir wall and the sliding gate */}
      <Block position={[0, 0.5, -0.75]} size={[1.1, 1, 0.35]} color="#64748b" tex="paving" texScale={1.5} />
      <Block position={[0, 0.5, 0.75]} size={[1.1, 1, 0.35]} color="#64748b" tex="paving" texScale={1.5} />
      <Block position={[0, 1.12, 0]} size={[1.2, 0.22, 1.9]} color="#475569" />
      <group ref={gate} position={[0.55, 0.35, 0]}>
        <Block position={[0, 0, 0]} size={[0.12, 0.65, 1.15]} color="#92400e" />
      </group>
      <group ref={lever} position={[-0.2, 1.22, 0]}>
        <mesh position={[0, 0.35, 0]}>
          <cylinderGeometry args={[0.05, 0.05, 0.75, 8]} />
          <meshStandardMaterial color="#b45309" metalness={0.85} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.76, 0]}>
          <sphereGeometry args={[0.12, 12, 10]} />
          <meshStandardMaterial color="#d97706" metalness={0.85} roughness={0.25} />
        </mesh>
      </group>
      {/* stone aqueduct channel running east */}
      <Block position={[3.5, 0.03, 0]} size={[5.4, 0.06, 0.75]} color="#78716c" cast={false} />
      {[-0.46, 0.46].map((z) => (
        <Block key={z} position={[3.5, 0.14, z]} size={[5.4, 0.2, 0.18]} color="#a8a29e" tex="paving" texScale={1.5} />
      ))}
      <mesh ref={water} position={[0.9, 0.1, 0]} visible={false}>
        <boxGeometry args={[5.2, 0.08, 0.72]} />
        <meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={0.45} transparent opacity={0.85} />
      </mesh>
      {Array.from({ length: 6 }, (_, i) => (
        <mesh key={i} ref={(m) => void (drops.current[i] = m)} position={[1, 0.17, (i % 3) * 0.2 - 0.2]} visible={false}>
          <sphereGeometry args={[0.05, 8, 6]} />
          <meshBasicMaterial color="#e0f2fe" />
        </mesh>
      ))}
      <Sign3D text="🗝️ The Ancient Sluice" position={[0, 2.35, -0.7]} width={1.9} height={0.35} bg="#164e63" border="#67e8f9" />
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* Chapter 5: the sea cave and the bronze reflector                    */
/* ------------------------------------------------------------------ */

const CAVE_ROCKS: [V3, number][] = [
  [[47.2, 0.7, 20.9], 1.15], [[47, 1.9, 21.2], 0.9], [[47.2, 0.7, 26.2], 1.15], [[47, 1.9, 25.9], 0.9],
  [[46.9, 2.9, 22.4], 0.95], [[46.9, 3.1, 23.7], 1], [[46.9, 2.8, 25], 0.95],
  [[46.6, 0.9, 22.5], 1], [[46.6, 0.9, 24.5], 1], [[46.5, 2, 23.5], 1.1],
]

/** carved shapes on the back wall of the cave: [offset along the wall, height, turn] */
const GLYPHS: V3[] = [[-1.1, 1.7, 0], [-0.4, 2.15, 0.8], [0.35, 1.75, 0.4], [1.05, 2.1, 1.2], [-0.75, 1.1, 1.6], [0.75, 1.05, 2.1]]

function SeaCave() {
  const solved = useSolved('beachMirrorAligned')
  const beam = useRef<THREE.Mesh>(null)
  const glyphs = useRef<THREE.Group>(null)
  const dish = useRef<THREE.Group>(null)
  useGlide(solved, 0.5, (k, t) => {
    if (dish.current) dish.current.rotation.y = 0.9 * (1 - k)
    if (beam.current) {
      beam.current.visible = k > 0.6
      ;(beam.current.material as THREE.MeshBasicMaterial).opacity = 0.4 + Math.sin(t * 3) * 0.08
    }
    glyphs.current?.children.forEach((c, i) => {
      const m = (c as THREE.Mesh).material as THREE.MeshStandardMaterial
      m.emissiveIntensity = k * (1.1 + Math.sin(t * 2.5 + i) * 0.35)
    })
  })
  const mirrorX = SITES.beachMirrorAligned.x
  const z = SITES.beachMirrorAligned.z
  return (
    <group>
      {CAVE_ROCKS.map(([p, r], i) => (
        <mesh key={i} position={p} rotation={[i * 0.7, i * 1.3, i * 0.4]} scale={r} castShadow receiveShadow>
          <dodecahedronGeometry args={[1, 0]} />
          <meshStandardMaterial color={i % 2 ? '#78716c' : '#8a8178'} roughness={1} flatShading />
        </mesh>
      ))}
      {/* dark cave mouth with glyphs on its back wall */}
      <mesh position={[47.95, 1.3, z]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[3.4, 2.5]} />
        <meshStandardMaterial color="#1c1917" roughness={1} />
      </mesh>
      <group ref={glyphs} position={[48.02, 0, z]}>
        {GLYPHS.map(([dz, y, turn], i) => (
          <mesh key={i} position={[0, y, dz]} rotation={[turn, Math.PI / 2, 0]}>
            <torusGeometry args={[0.2, 0.045, 8, i % 3 === 0 ? 3 : i % 3 === 1 ? 4 : 16]} />
            <meshStandardMaterial color="#a8a29e" emissive="#f97316" emissiveIntensity={0} />
          </mesh>
        ))}
      </group>
      {/* the bronze reflector */}
      <group position={[mirrorX, 0, z]}>
        <Block position={[0, 0.5, 0]} size={[0.4, 1, 0.4]} color="#78716c" />
        <group ref={dish} position={[0, 1.3, 0]}>
          <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.55, 0.55, 0.1, 20]} />
            <meshStandardMaterial color="#b45309" metalness={0.9} roughness={0.15} emissive="#d97706" emissiveIntensity={solved ? 0.7 : 0.05} />
          </mesh>
        </group>
      </group>
      {/* sunlight from the reflector into the cave */}
      <mesh ref={beam} position={[(mirrorX + 48.1) / 2, 1.4, z]} rotation={[0, 0, Math.PI / 2]} visible={false}>
        <cylinderGeometry args={[0.75, 0.16, mirrorX - 48.1, 12, 1, true]} />
        <meshBasicMaterial color="#fde68a" transparent opacity={0.4} depthWrite={false} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} />
      </mesh>
      <Sign3D text="🪨 The Sea Cave" position={[48.15, 3.45, z]} rotation={[0, Math.PI / 2, 0]} width={1.9} height={0.4} bg="#7c2d12" border="#fdba74" />
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* Chapter 6: the Canyon Pass, the Monolith and the arch bridge        */
/* ------------------------------------------------------------------ */

/** rugged cliffs along both banks of the gorge (all inside areas nobody can walk) */
function Cliffs() {
  const rocks = useMemo(() => {
    let seed = 91
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
    const out: { p: V3; s: V3; r: number; c: string }[] = []
    for (const side of [-1, 1]) {
      for (let x = 9; x < 80; x += 2.4) {
        for (const [z, tall] of [[84.1, 1.4], [90.4, 3.4]] as [number, number][]) {
          const h = tall * (0.6 + rnd() * 0.9) * Math.min(1, (x - 6) / 14)
          out.push({ p: [side * (x + rnd()), h * 0.45, z + rnd() * 0.5], s: [1.3 + rnd() * 0.6, h, 0.9 + rnd() * 0.4], r: rnd() * 3, c: ['#57534e', '#6b625a', '#4b4540'][Math.floor(rnd() * 3)] })
        }
      }
    }
    return out
  }, [])
  // one instanced draw for every rock
  const place = (im: THREE.InstancedMesh | null) => {
    if (!im) return
    const o = new THREE.Object3D()
    const c = new THREE.Color()
    rocks.forEach((k, i) => {
      o.position.set(...k.p)
      o.rotation.set(0, k.r, 0)
      o.scale.set(...k.s)
      o.updateMatrix()
      im.setMatrixAt(i, o.matrix)
      im.setColorAt(i, c.set(k.c))
    })
    im.instanceMatrix.needsUpdate = true
    if (im.instanceColor) im.instanceColor.needsUpdate = true
    im.computeBoundingSphere()
  }
  return (
    <instancedMesh ref={place} args={[undefined, undefined, rocks.length]} receiveShadow>
      <dodecahedronGeometry args={[1, 0]} />
      <meshStandardMaterial roughness={1} flatShading />
    </instancedMesh>
  )
}

function Mist() {
  const ref = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    ref.current?.children.forEach((m, i) => {
      const side = i % 2 ? 1 : -1
      m.position.x = side * (6 + ((clock.elapsedTime * 0.6 + i * 7.3) % 66))
      m.position.y = 0.55 + Math.sin(clock.elapsedTime * 0.7 + i) * 0.2
    })
  })
  return (
    <group ref={ref}>
      {Array.from({ length: 22 }, (_, i) => (
        <mesh key={i} position={[0, 0.5, 85.4 + ((i * 1.7) % 3.8)]} scale={[2.4, 0.45, 1.1]}>
          <sphereGeometry args={[1, 10, 8]} />
          <meshBasicMaterial color="#e2e8f0" transparent opacity={0.17} depthWrite={false} />
        </mesh>
      ))}
    </group>
  )
}

/** The arch bridge waits raised on its far hinge, and lowers once the Monolith is solved */
function ArchBridge() {
  const down = useStory((s) => s.puzzles.canyonGateUnlocked || s.completed.includes('ch6_canyon'))
  const deck = useRef<THREE.Group>(null)
  const flames = useRef<(THREE.Mesh | null)[]>([])
  useGlide(down, 0.24, (k, t) => {
    if (deck.current) deck.current.rotation.x = 0.82 * (1 - k)
    flames.current.forEach((f, i) => f && f.scale.setScalar((down ? 1 : 0.55) + Math.sin(t * 9 + i * 2) * 0.12))
  })
  return (
    <group>
      <group ref={deck} position={[0, 0, 96]}>
        <group position={[0, 0, -7]}>
          <Block position={[0, 0.22, 0]} size={[7, 0.44, 14]} color="#a8a29e" tex="paving" texScale={2} />
          {[-3.6, 3.6].map((x) => (
            <group key={x}>
              <Block position={[x, 0.7, 0]} size={[0.4, 0.6, 14]} color="#78716c" tex="paving" texScale={1.2} />
              {[-5, -2.5, 0, 2.5, 5].map((z) => (
                <mesh key={z} position={[x, 1.16, z]}>
                  <octahedronGeometry args={[0.16, 0]} />
                  <Glow color="#38bdf8" on={down} />
                </mesh>
              ))}
              {/* the stone arch under the span */}
              <mesh position={[x * 0.9, -2.55, -1.75]} rotation={[0, Math.PI / 2, 0]}>
                <torusGeometry args={[2.6, 0.28, 8, 24, Math.PI]} />
                <meshStandardMaterial color="#78716c" roughness={1} />
              </mesh>
            </group>
          ))}
        </group>
      </group>
      {/* braziers at the four corners */}
      {[-4.3, 4.3].map((x, a) =>
        [82.2, 96].map((z, b) => (
          <group key={`${x}-${z}`} position={[x, 0, z]}>
            <Block position={[0, 0.7, 0]} size={[0.5, 1.4, 0.5]} color="#57534e" tex="paving" texScale={1.2} />
            <Block position={[0, 1.48, 0]} size={[0.75, 0.18, 0.75]} color="#44403c" />
            <mesh ref={(m) => void (flames.current[a * 2 + b] = m)} position={[0, 1.82, 0]}>
              <coneGeometry args={[0.24, 0.55, 7]} />
              <meshBasicMaterial color="#fb923c" />
            </mesh>
          </group>
        )),
      )}
    </group>
  )
}

function Monolith() {
  const solved = useSolved('canyonGateUnlocked')
  const tablet = useRef<THREE.Group>(null)
  const waiting = useStory((s) => s.completed.includes('ch5_mirror'))
  useGlide(solved, 0.8, (k, t) => {
    // the tablet floats in front of the stone, then slides into its slot
    if (!tablet.current) return
    tablet.current.visible = waiting || solved
    tablet.current.position.z = -0.65 - (1 - k) * 0.45
    tablet.current.position.y = 2.1 + (1 - k) * Math.sin(t * 2) * 0.1
  })
  return (
    <group position={at('canyonGateUnlocked')}>
      <Block position={[0, 2, 0]} size={[1.2, 4, 1.2]} color="#57534e" tex="paving" texScale={1.5} />
      <Block position={[0, 4.15, 0]} size={[1.5, 0.35, 1.5]} color="#44403c" />
      {/* the slot faces the town, and the glyphs on the other faces light when solved */}
      <mesh position={[0, 2.1, -0.61]}>
        <boxGeometry args={[0.62, 0.86, 0.04]} />
        <meshStandardMaterial color="#1c1917" />
      </mesh>
      <group ref={tablet} position={[0, 2.1, -1.1]}>
        <mesh>
          <boxGeometry args={[0.5, 0.72, 0.1]} />
          <meshStandardMaterial color="#c2410c" emissive="#f97316" emissiveIntensity={solved ? 0.9 : 0.25} />
        </mesh>
      </group>
      {[1.2, 2.1, 3].map((y) => (
        <group key={y}>
          <mesh position={[0, y, 0.62]}>
            <torusGeometry args={[0.2, 0.05, 8, y === 2.1 ? 4 : 18]} />
            <Glow color="#a78bfa" on={solved} strength={1.2} />
          </mesh>
          <mesh position={[0.62, y, 0]} rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[0.2, 0.05, 8, y === 2.1 ? 3 : 4]} />
            <Glow color="#a78bfa" on={solved} strength={1.2} />
          </mesh>
        </group>
      ))}
      <Sign3D text="⛰️ Canyon Gate Monolith" position={[0, 4.75, 0.4]} width={2.2} height={0.4} bg="#3b0764" border="#c084fc" />
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* The Ancient Valley                                                  */
/* ------------------------------------------------------------------ */

function Column({ p, height, radius, color, moss, children }: { p: V3; height: number; radius: number; color: string; moss?: boolean; children?: ReactNode }) {
  return (
    <group position={p}>
      <mesh position={[0, height / 2, 0]} castShadow>
        <cylinderGeometry args={[radius * 0.85, radius, height, 10]} />
        <meshStandardMaterial color={color} roughness={0.9} flatShading />
      </mesh>
      <Block position={[0, height + 0.15, 0]} size={[radius * 2.6, 0.3, radius * 2.6]} color="#78716c" />
      {moss && (
        <>
          <mesh position={[0, 0.3, 0]}>
            <cylinderGeometry args={[radius * 1.08, radius * 1.15, 0.55, 10]} />
            <meshStandardMaterial color="#4d7c0f" roughness={1} flatShading />
          </mesh>
          <Block position={[radius * 0.5, height + 0.34, 0]} size={[radius * 1.4, 0.1, radius * 1.8]} color="#65a30d" />
        </>
      )}
      {children}
    </group>
  )
}

function Colonnade() {
  return (
    <group>
      {[-8, -5, 5, 8].map((x, i) =>
        [100, 108, 116].map((z, j) => (
          // a few columns have crumbled over the centuries
          <Column key={`${x}-${z}`} p={[x, 0, z]} height={(i + j) % 4 === 1 ? 2.3 : 4.4} radius={0.45} color="#a8a29e" moss={(i + j) % 2 === 0} />
        )),
      )}
    </group>
  )
}

/** a toothed stone gear lying in the x–y plane */
function Gear({ radius, teeth, color }: { radius: number; teeth: number; color: string }) {
  return (
    <group>
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[radius, radius, 0.34, 24]} />
        <meshStandardMaterial color={color} roughness={0.8} metalness={0.2} />
      </mesh>
      {Array.from({ length: teeth }, (_, i) => {
        const a = (i / teeth) * Math.PI * 2
        return (
          <mesh key={i} position={[Math.cos(a) * (radius + 0.14), Math.sin(a) * (radius + 0.14), 0]} rotation={[0, 0, a]}>
            <boxGeometry args={[0.32, (Math.PI * radius) / teeth, 0.32]} />
            <meshStandardMaterial color={color} roughness={0.8} metalness={0.2} />
          </mesh>
        )
      })}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[radius * 0.28, radius * 0.28, 0.42, 12]} />
        <meshStandardMaterial color="#44403c" />
      </mesh>
    </group>
  )
}

/** [x, y, radius, teeth]: neighbours touch, so their teeth mesh */
const GEARS: [number, number, number, number][] = [
  [-2.7, 2.2, 1.5, 18],
  [0.12, 2.2, 1.08, 13],
  [2.27, 2.2, 0.83, 10],
]

function HallOfGears() {
  const solved = useSolved('gearsSolved')
  const gears = useRef<(THREE.Group | null)[]>([])
  const plates = useRef<(THREE.Group | null)[]>([])
  const keystone = useRef<THREE.Mesh>(null)
  const turn = useRef(0)
  useGlide(solved, 0.4, (k, t, dt) => {
    turn.current += dt * (0.04 + k * 0.9)
    gears.current.forEach((g, i) => {
      // meshing gears turn opposite ways, smaller ones faster
      if (g) g.rotation.z = (i % 2 ? -1 : 1) * turn.current * (GEARS[0][3] / GEARS[i][3]) + (i === 1 ? 0.22 : 0)
    })
    // unsolved: one plate sits low, one high; solved: both settle level
    plates.current.forEach((p, i) => p && (p.position.y = 0.42 + (i ? 0.12 : -0.07) * (1 - k)))
    if (keystone.current) {
      keystone.current.position.y = 0.85 + k * 1.15 + Math.sin(t * 2) * 0.06 * k
      keystone.current.rotation.y = t * 0.7 * k
    }
  })
  return (
    <group position={[-22, 0, 109]}>
      <Block position={[0, 0.15, 0]} size={[14, 0.3, 12]} color="#78716c" tex="paving" texScale={2} />
      {[-5.5, 5.5].map((x) =>
        [-4.5, 4.5].map((z) => <Column key={`${x}-${z}`} p={[x, 0.3, z]} height={z < 0 ? 4.5 : 1.8} radius={0.45} color="#94a3b8" moss={x < 0} />),
      )}
      {/* open to the sky so the overhead camera can see in: one beam across the far columns */}
      <Block position={[0, 5.25, -4.5]} size={[12.4, 0.35, 0.9]} color="#57534e" />
      {GEARS.map(([x, y, r, teeth], i) => (
        <group key={i} position={[x, y, -4.4]}>
          <group ref={(g) => void (gears.current[i] = g)}>
            <Gear radius={r} teeth={teeth} color={solved ? '#a8a29e' : '#6b7280'} />
          </group>
        </group>
      ))}
      {/* the twin pressure plates */}
      {[-2.6, 2.6].map((x, i) => (
        <group key={x}>
          <mesh position={[x, 0.32, 1.2]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[1.15, 1.35, 32]} />
            <meshBasicMaterial color={solved ? '#c4b5fd' : '#44403c'} />
          </mesh>
          <group ref={(g) => void (plates.current[i] = g)} position={[x, 0.42, 1.2]}>
            <mesh castShadow>
              <cylinderGeometry args={[1.1, 1.1, 0.16, 28]} />
              <meshStandardMaterial color={solved ? '#8b5cf6' : '#a16207'} emissive={solved ? '#6d28d9' : '#000000'} emissiveIntensity={0.55} />
            </mesh>
          </group>
        </group>
      ))}
      <Block position={[0, 0.5, -1.2]} size={[1, 0.45, 1]} color="#475569" />
      <mesh ref={keystone} position={[0, 0.85, -1.2]}>
        <octahedronGeometry args={[0.38, 0]} />
        <meshStandardMaterial color="#a855f7" emissive="#7c3aed" emissiveIntensity={solved ? 1.1 : 0.15} metalness={0.4} roughness={0.15} />
      </mesh>
      <Sign3D text="⚙️ The Hall of Gears" position={[0, 5.25, -4]} width={2.4} height={0.4} bg="#3b0764" border="#c084fc" />
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* Chapter 7: the Sunken Sanctuary                                     */
/* ------------------------------------------------------------------ */

const GEYSERS: [number, number][] = [[-4.2, -3.4], [4.2, -3.4], [-4.2, 3.4], [4.2, 3.4]]
const DROPS_PER_GEYSER = 40

/** four geothermal geysers: a column of water with drops that arc up and fall back */
function Geysers({ on }: { on: boolean }) {
  const drops = useRef<THREE.InstancedMesh>(null)
  const jets = useRef<(THREE.Mesh | null)[]>([])
  const m = useMemo(() => new THREE.Matrix4(), [])
  useGlide(on, 0.35, (k, t) => {
    jets.current.forEach((j, i) => {
      if (!j) return
      const h = Math.max(0.001, k * (2.6 + Math.sin(t * 3.2 + i * 1.7) * 0.5))
      j.visible = k > 0.01
      j.scale.y = h
      j.position.y = 0.4 + h / 2
    })
    const im = drops.current
    if (!im) return
    im.visible = k > 0.3
    if (!im.visible) return
    for (let i = 0; i < GEYSERS.length * DROPS_PER_GEYSER; i++) {
      const [gx, gz] = GEYSERS[i % GEYSERS.length]
      const life = (t * 0.75 + (i * 0.6180339) % 1) % 1
      const a = i * 2.39996
      const spread = life * (0.5 + (i % 5) * 0.16)
      m.makeScale(1 - life * 0.5, 1 - life * 0.5, 1 - life * 0.5)
      m.setPosition(gx + Math.cos(a) * spread, 0.4 + k * (3 + 2.6 * life - 5.2 * life * life), gz + Math.sin(a) * spread)
      im.setMatrixAt(i, m)
    }
    im.instanceMatrix.needsUpdate = true
  })
  return (
    <group>
      {GEYSERS.map(([x, z], i) => (
        <group key={i}>
          <mesh position={[x, 0.45, z]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.5, 0.14, 8, 20]} />
            <meshStandardMaterial color="#57534e" roughness={1} />
          </mesh>
          <mesh ref={(j) => void (jets.current[i] = j)} position={[x, 0.4, z]} visible={false}>
            <cylinderGeometry args={[0.12, 0.3, 1, 10, 1, true]} />
            <meshStandardMaterial color="#7dd3fc" emissive="#0284c7" emissiveIntensity={0.7} transparent opacity={0.65} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
        </group>
      ))}
      <instancedMesh ref={drops} args={[undefined, undefined, GEYSERS.length * DROPS_PER_GEYSER]} visible={false} frustumCulled={false}>
        <sphereGeometry args={[0.07, 6, 5]} />
        <meshBasicMaterial color="#e0f2fe" />
      </instancedMesh>
    </group>
  )
}

const BLOOM_COLORS = ['#f472b6', '#fde047', '#ffffff', '#c084fc', '#fb923c']

/** once the Sanctuary wakes, flowers open and lights rise all over the valley */
function ValleyBloom({ on }: { on: boolean }) {
  const flowers = useRef<THREE.InstancedMesh>(null)
  const lights = useRef<THREE.Group>(null)
  const spots = useMemo(() => {
    let seed = 311
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
    const out: { x: number; z: number; s: number; c: string }[] = []
    while (out.length < 320) {
      const x = (rnd() - 0.5) * 150
      const z = 98 + rnd() * 44
      if (Math.abs(x) < 17 && z > 114) continue // the courtyard
      if (Math.abs(x) < 4.5 || (x > -30 && x < -3 && z > 102 && z < 116)) continue // avenue and hall
      out.push({ x, z, s: 0.6 + rnd() * 0.8, c: BLOOM_COLORS[Math.floor(rnd() * BLOOM_COLORS.length)] })
    }
    return out
  }, [])
  const m = useMemo(() => new THREE.Matrix4(), [])
  const painted = useRef(false)
  const last = useRef(-1)
  useGlide(on, 0.22, (k, t) => {
    const im = flowers.current
    if (im && !painted.current) {
      painted.current = true
      const c = new THREE.Color()
      spots.forEach((f, i) => im.setColorAt(i, c.set(f.c)))
      if (im.instanceColor) im.instanceColor.needsUpdate = true
    }
    if (im && k !== last.current) {
      last.current = k
      im.visible = k > 0.01
      spots.forEach((f, i) => {
        // the bloom spreads outwards from the Solarium
        const s = Math.max(0.001, THREE.MathUtils.clamp(k * 2.4 - Math.hypot(f.x, f.z - 126) / 60, 0, 1) * f.s)
        m.makeScale(s, s, s)
        m.setPosition(f.x, 0.22, f.z)
        im.setMatrixAt(i, m)
      })
      im.instanceMatrix.needsUpdate = true
    }
    if (lights.current) {
      lights.current.visible = k > 0.5
      lights.current.children.forEach((l, i) => (l.position.y = 1 + ((t * 0.8 + i * 0.9) % 6)))
    }
  })
  return (
    <group>
      <instancedMesh ref={flowers} args={[undefined, undefined, spots.length]} visible={false} frustumCulled={false}>
        <dodecahedronGeometry args={[0.22, 0]} />
        <meshStandardMaterial roughness={0.7} flatShading />
      </instancedMesh>
      <group ref={lights} visible={false}>
        {spots.slice(0, 26).map((f, i) => (
          <mesh key={i} position={[f.x * 0.45, 1, f.z]}>
            <octahedronGeometry args={[0.12, 0]} />
            <meshBasicMaterial color="#fde68a" />
          </mesh>
        ))}
      </group>
    </group>
  )
}

function Sanctuary() {
  const awake = useSolved('solariumCoreActivated')
  const rings = useRef<(THREE.Mesh | null)[]>([])
  const core = useRef<THREE.Mesh>(null)
  const key = useRef<THREE.Mesh>(null)
  const spin = useRef(0)
  useGlide(awake, 0.4, (k, t, dt) => {
    spin.current += dt * (0.12 + k * 1.5)
    rings.current.forEach((r, i) => r && r.rotation.set(spin.current * (i === 1 ? 1 : 0.35), spin.current * (i === 0 ? 1 : 0.55) + i, i * 0.7))
    if (core.current) {
      core.current.position.y = 2.4 + k * 0.6 + Math.sin(t * 2) * 0.14
      core.current.rotation.y = spin.current
    }
    if (key.current) {
      key.current.visible = k > 0.01
      key.current.position.y = 1.45 + (1 - k) * 1.4
    }
  })
  return (
    <group position={[0, 0, 126]}>
      {/* concentric stone terraces */}
      <Block position={[0, 0.08, 0]} size={[24, 0.16, 20]} color="#78716c" tex="paving" texScale={3} />
      <Block position={[0, 0.22, 0]} size={[18, 0.14, 15]} color="#a8a29e" tex="paving" texScale={2.5} />
      <Block position={[0, 0.36, 0]} size={[12, 0.14, 10]} color="#cbd5e1" tex="paving" texScale={2} />
      {/* six ring columns */}
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const a = (i / 6) * Math.PI * 2
        return (
          <Column key={i} p={[Math.cos(a) * 7.5, 0, Math.sin(a) * 6.5]} height={5} radius={0.55} color="#cbd5e1" moss={i % 3 === 0}>
            <mesh position={[0, 3.2, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.55, 0.07, 8, 20]} />
              <Glow color="#fbbf24" on={awake} strength={1.4} />
            </mesh>
          </Column>
        )
      })}
      {/* the Solarium Core pedestal */}
      <Block position={[0, 0.65, 0]} size={[2.4, 0.6, 2.4]} color="#334155" tex="paving" texScale={1.5} />
      <Block position={[0, 1.1, 0]} size={[1.8, 0.3, 1.8]} color="#1e293b" />
      {/* the Keystone, set into the pedestal */}
      <mesh ref={key} position={[0, 1.45, 0.75]} visible={false}>
        <octahedronGeometry args={[0.28, 0]} />
        <meshStandardMaterial color="#a855f7" emissive="#7c3aed" emissiveIntensity={1.2} />
      </mesh>
      {/* brass and jade armillary rings */}
      {([[1.5, '#b45309'], [1.22, '#10b981'], [0.95, '#d97706']] as [number, string][]).map(([r, c], i) => (
        <mesh key={r} ref={(m) => void (rings.current[i] = m)} position={[0, 2.8, 0]}>
          <torusGeometry args={[r, 0.07, 12, 40]} />
          <meshStandardMaterial color={c} metalness={0.85} roughness={0.22} emissive={c} emissiveIntensity={awake ? 0.45 : 0.08} />
        </mesh>
      ))}
      <mesh ref={core} position={[0, 2.4, 0]}>
        <octahedronGeometry args={[0.55, 0]} />
        <meshStandardMaterial color={awake ? '#fde047' : '#64748b'} emissive={awake ? '#f59e0b' : '#000000'} emissiveIntensity={1.6} roughness={0.1} metalness={0.4} />
      </mesh>
      <Geysers on={awake} />
      <Sign3D text="✨ The Solarium Core" position={[0, 0.65, 1.22]} width={2.2} height={0.4} bg="#831843" border="#f472b6" />
    </group>
  )
}

export function Ruins() {
  const awake = useSolved('solariumCoreActivated')
  return (
    <group>
      <Beacon />

      {/* in town */}
      <SecretDesk />
      <Sentinel />
      <Sluice />
      <SeaCave />

      {/* the gorge: rocky banks around deep water, with cliffs and drifting mist */}
      {[-41.75, 41.75].map((x) => (
        <group key={x} position={[x, 0, 87.25]}>
          <Block position={[0, 0.03, 0]} size={[76.5, 0.06, 5.6]} color="#0c4a6e" cast={false} />
          <Block position={[0, 0.42, -3.35]} size={[76.5, 0.84, 1.1]} color="#57534e" tex="paving" texScale={1.5} />
          <Block position={[0, 0.42, 3.35]} size={[76.5, 0.84, 1.1]} color="#57534e" tex="paving" texScale={1.5} />
        </group>
      ))}
      {/* the chasm continues under the bridge */}
      <Block position={[0, 0.07, 87.25]} size={[7, 0.14, 5.6]} color="#0c4a6e" cast={false} />
      <Cliffs />
      <Mist />
      <ArchBridge />
      <Monolith />

      {/* the Ancient Valley */}
      <Colonnade />
      <HallOfGears />
      <Sanctuary />
      <ValleyBloom on={awake} />
    </group>
  )
}
