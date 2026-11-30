import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Block, Sign3D } from './primitives'
import { useStory } from '../../state/story'
import { SITES, storySite } from '../../state/storySites'
import { GATE_BARRIER_Z, groundY } from '../../state/world'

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

/**
 * The story's places: the puzzle props around town, and south of Whispering Woods the Canyon Pass, the arch
 * bridge and the old valley. Puzzles are used with E (or the on-screen button), see storySites.ts.
 */
export function Ruins() {
  const puzzles = useStory((s) => s.puzzles)
  const gearsRef = useRef<THREE.Group>(null)
  const solarRingsRef = useRef<THREE.Group>(null)
  const coreCrystalRef = useRef<THREE.Mesh>(null)

  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    // Hall of Gears rotational animation
    if (gearsRef.current) {
      gearsRef.current.rotation.z = t * (puzzles.gearsSolved ? 1.2 : 0.3)
    }
    // Solarium armillary rings animation
    if (solarRingsRef.current) {
      solarRingsRef.current.rotation.y = t * (puzzles.solariumCoreActivated ? 1.4 : 0.4)
      solarRingsRef.current.rotation.x = Math.sin(t * 0.5) * 0.2
    }
    // Solarium central crystal float & pulse
    if (coreCrystalRef.current) {
      coreCrystalRef.current.position.y = 2.2 + Math.sin(t * 2.0) * 0.15
      coreCrystalRef.current.rotation.y = t * 0.8
    }
  })

  const gateOpen = useStory((s) => s.puzzles.canyonGateUnlocked || s.completed.includes('k6_valley'))

  return (
    <group>
      <Beacon />

      {/* ---------------------------------------------------------------- */}
      {/* TOWN MAP PUZZLE PROPS (Existing Area)                           */}
      {/* ---------------------------------------------------------------- */}

      {/* 1. Thorne's old desk, by the school porch */}
      <group
        position={[SITES.deskInspected.x, 0, SITES.deskInspected.z]}
      >
        <Block position={[0, 0.45, 0]} size={[1.4, 0.9, 0.8]} color="#451a03" tex="soil" texScale={1} />
        {/* Open book & brass lantern */}
        <mesh position={[0, 0.92, 0]}>
          <boxGeometry args={[0.4, 0.05, 0.3]} />
          <meshStandardMaterial color={puzzles.deskInspected ? '#f59e0b' : '#fef3c7'} />
        </mesh>
        <mesh position={[0.4, 1.05, 0.1]}>
          <cylinderGeometry args={[0.08, 0.08, 0.2, 8]} />
          <meshStandardMaterial color="#f59e0b" emissive="#d97706" emissiveIntensity={0.6} />
        </mesh>
        <Sign3D text="📜 Thorne's Old Desk" position={[0, 1.3, 0]} width={1.8} height={0.35} bg="#292524" border="#f59e0b" />
      </group>

      {/* 2. Pine Forest: The Sentinel Stone Chest */}
      <group
        position={[SITES.sentinelOpened.x, 0, SITES.sentinelOpened.z]}
      >
        {/* Ancient mossy rock */}
        <Block position={[0, 0.6, 0]} size={[1.8, 1.2, 1.8]} color="#57534e" tex="paving" texScale={1.2} />
        {/* Carved stone chest */}
        <mesh position={[0, 1.3, 0]}>
          <boxGeometry args={[0.7, 0.45, 0.5]} />
          <meshStandardMaterial color={puzzles.sentinelOpened ? '#10b981' : '#78716c'} emissive={puzzles.sentinelOpened ? '#059669' : '#000000'} emissiveIntensity={0.5} />
        </mesh>
        <Sign3D text="🌳 The Old Tree's Chest" position={[0, 1.8, 0]} width={1.8} height={0.35} bg="#14532d" border="#86efac" />
      </group>

      {/* 3. Duck Pond: Aqueduct Sluice Weir */}
      <group
        position={[SITES.sluiceOpened.x, 0, SITES.sluiceOpened.z]}
      >
        <Block position={[0, 0.5, 0]} size={[1.6, 1.0, 0.6]} color="#64748b" tex="paving" texScale={1.5} />
        <Block position={[0, 1.1, 0]} size={[1.8, 0.2, 0.7]} color="#475569" />
        {/* Bronze lever */}
        <mesh position={[0, 1.3, 0]} rotation={[puzzles.sluiceOpened ? 0.6 : -0.6, 0, 0]}>
          <cylinderGeometry args={[0.04, 0.04, 0.45, 8]} />
          <meshStandardMaterial color="#06b6d4" metalness={0.8} />
        </mesh>
        <Sign3D text="💧 The Old Water Gate" position={[0, 1.6, 0]} width={1.9} height={0.35} bg="#164e63" border="#67e8f9" />
      </group>

      {/* 4. Sunset Beach: Sea Cave Sun Reflector */}
      <group
        position={[SITES.beachMirrorAligned.x, 0, SITES.beachMirrorAligned.z]}
      >
        {/* Tripod & bronze polished mirror */}
        <Block position={[0, 0.5, 0]} size={[0.5, 1.0, 0.5]} color="#78716c" />
        <mesh position={[0, 1.25, 0]} rotation={[0.4, 0.8, 0]}>
          <cylinderGeometry args={[0.45, 0.45, 0.08, 16]} />
          <meshStandardMaterial color={puzzles.beachMirrorAligned ? '#fbbf24' : '#b45309'} metalness={0.9} roughness={0.1} emissive={puzzles.beachMirrorAligned ? '#d97706' : '#000000'} emissiveIntensity={0.6} />
        </mesh>
        <Sign3D text="🪞 Bronze Sun Mirrors" position={[0, 1.8, 0]} width={1.9} height={0.35} bg="#7c2d12" border="#fdba74" />
      </group>

      {/* ---------------------------------------------------------------- */}
      {/* THE CANYON GORGE & ANCIENT ARCH BRIDGE (z: 75..96)               */}
      {/* ---------------------------------------------------------------- */}

      {/* The gorge on both sides of the bridge: rocky banks around deep water */}
      {[-41.75, 41.75].map((x) => (
        <group key={x} position={[x, 0, 87.25]}>
          <Block position={[0, 0.03, 0]} size={[76.5, 0.06, 5.6]} color="#0c4a6e" cast={false} />
          <Block position={[0, 0.42, -3.35]} size={[76.5, 0.84, 1.1]} color="#57534e" tex="paving" texScale={1.5} />
          <Block position={[0, 0.42, 3.35]} size={[76.5, 0.84, 1.1]} color="#57534e" tex="paving" texScale={1.5} />
        </group>
      ))}

      {/* the barrier that sinks once the Valley Gate is solved */}
      {!gateOpen && (
        <group position={[0, 0, GATE_BARRIER_Z]}>
          {[-3, -2.25, -1.5, -0.75, 0, 0.75, 1.5, 2.25, 3].map((x) => (
            <Block key={x} position={[x, 1.1, 0]} size={[0.22, 1.9, 0.22]} color="#44403c" />
          ))}
          <Block position={[0, 2.1, 0]} size={[6.6, 0.22, 0.34]} color="#7c3aed" />
        </group>
      )}

      {/* The Ancient Stone Arch Bridge (x: -3.5..3.5, z: 82..96) */}
      <group position={[0, 0, 89]}>
        {/* Main bridge deck */}
        <Block position={[0, 0.22, 0]} size={[7.0, 0.44, 14]} color="#a8a29e" tex="paving" texScale={2} />
        {/* Bridge balustrade parapets */}
        <Block position={[-3.6, 0.7, 0]} size={[0.4, 0.6, 14]} color="#78716c" tex="paving" texScale={1.2} />
        <Block position={[3.6, 0.7, 0]} size={[0.4, 0.6, 14]} color="#78716c" tex="paving" texScale={1.2} />
        {/* Ancient glowing runic lanterns on bridge corners */}
        {[-3.6, 3.6].map((x) =>
          [-6.5, 6.5].map((z) => (
            <mesh key={`${x}-${z}`} position={[x, 1.1, z]}>
              <boxGeometry args={[0.3, 0.4, 0.3]} />
              <meshStandardMaterial color="#f59e0b" emissive="#d97706" emissiveIntensity={0.8} />
            </mesh>
          ))
        )}
      </group>

      {/* The Valley Gate stone */}
      <group
        position={[SITES.canyonGateUnlocked.x, 0, SITES.canyonGateUnlocked.z]}
      >
        <Block position={[0, 2.0, 0]} size={[1.2, 4.0, 1.2]} color="#57534e" tex="paving" texScale={1.5} />
        <mesh position={[0, 2.2, 0.61]}>
          <boxGeometry args={[0.5, 0.7, 0.08]} />
          <meshStandardMaterial color={puzzles.canyonGateUnlocked ? '#8b5cf6' : '#292524'} emissive={puzzles.canyonGateUnlocked ? '#7c3aed' : '#000000'} emissiveIntensity={0.6} />
        </mesh>
        <Sign3D text="⛰️ The Valley Gate" position={[0, 3.8, 0]} width={2.2} height={0.4} bg="#3b0764" border="#c084fc" />
      </group>

      {/* ---------------------------------------------------------------- */}
      {/* THE ANCIENT VALLEY RUINS GROUNDS (z: 96..140)                    */}
      {/* ---------------------------------------------------------------- */}

      {/* Weathered Stone Colonnade along the Central Avenue */}
      {[-8, -5, 5, 8].map((x) =>
        [100, 108, 116].map((z) => (
          <group key={`col-${x}-${z}`} position={[x, 0, z]}>
            <mesh position={[0, 2.2, 0]}>
              <cylinderGeometry args={[0.4, 0.5, 4.4, 12]} />
              <meshStandardMaterial color="#a8a29e" roughness={0.9} />
            </mesh>
            <Block position={[0, 4.5, 0]} size={[1.1, 0.3, 1.1]} color="#78716c" />
          </group>
        ))
      )}

      {/* ---------------------------------------------------------------- */}
      {/* HALL OF WATER WHEELS                                             */}
      {/* ---------------------------------------------------------------- */}
      <group
        position={[-22, 0, 109]}
      >
        {/* Hall portico floor */}
        <Block position={[0, 0.15, 0]} size={[14, 0.3, 12]} color="#78716c" tex="paving" texScale={2} />
        {/* Hall roof pediment */}
        <Block position={[0, 4.8, 0]} size={[14.4, 0.4, 12.4]} color="#57534e" />

        {/* 4 Portico columns */}
        {[-5.5, 5.5].map((x) =>
          [-4.5, 4.5].map((z) => (
            <mesh key={`hcol-${x}-${z}`} position={[x, 2.4, z]}>
              <cylinderGeometry args={[0.45, 0.55, 4.8, 12]} />
              <meshStandardMaterial color="#94a3b8" roughness={0.8} />
            </mesh>
          ))
        )}

        {/* Twin Pressure Plates on the floor */}
        <mesh position={[-2.5, 0.32, 0]}>
          <cylinderGeometry args={[0.9, 0.9, 0.08, 16]} />
          <meshStandardMaterial color={puzzles.gearsSolved ? '#8b5cf6' : '#475569'} emissive={puzzles.gearsSolved ? '#6d28d9' : '#000000'} emissiveIntensity={0.5} />
        </mesh>
        <mesh position={[2.5, 0.32, 0]}>
          <cylinderGeometry args={[0.9, 0.9, 0.08, 16]} />
          <meshStandardMaterial color={puzzles.gearsSolved ? '#8b5cf6' : '#475569'} emissive={puzzles.gearsSolved ? '#6d28d9' : '#000000'} emissiveIntensity={0.5} />
        </mesh>

        {/* Interlocking Stone Gears against the back wall */}
        <group ref={gearsRef} position={[0, 2.6, 5.2]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[1.6, 1.6, 0.3, 12]} />
            <meshStandardMaterial color="#64748b" metalness={0.4} roughness={0.7} />
          </mesh>
        </group>

        {/* Keystone pedestal in center */}
        <Block position={[0, 0.65, 0]} size={[1.0, 0.7, 1.0]} color="#475569" />
        <mesh position={[0, 1.15, 0]}>
          <octahedronGeometry args={[0.3, 0]} />
          <meshStandardMaterial color={puzzles.gearsSolved ? '#a855f7' : '#64748b'} emissive={puzzles.gearsSolved ? '#7c3aed' : '#000000'} emissiveIntensity={0.8} />
        </mesh>
        <Sign3D text="⚙️ Hall of Water Wheels" position={[0, 3.6, -5.2]} width={2.0} height={0.4} bg="#3b0764" border="#c084fc" />
      </group>

      {/* ---------------------------------------------------------------- */}
      {/* THE SUNKEN SANCTUARY SOLARIUM (x: 0, z: 126)                     */}
      {/* ---------------------------------------------------------------- */}
      <group
        position={[0, 0, 126]}
      >
        {/* Sunken Amphitheater Terraces */}
        <Block position={[0, 0.08, 0]} size={[24, 0.16, 20]} color="#78716c" tex="paving" texScale={3} />
        <Block position={[0, 0.22, 0]} size={[18, 0.14, 15]} color="#a8a29e" tex="paving" texScale={2.5} />
        <Block position={[0, 0.36, 0]} size={[12, 0.14, 10]} color="#cbd5e1" tex="paving" texScale={2} />

        {/* 6 Sanctuary Ring Columns */}
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const a = (i / 6) * Math.PI * 2
          const cx = Math.cos(a) * 7.5
          const cz = Math.sin(a) * 6.5
          return (
            <group key={`scol-${i}`} position={[cx, 0, cz]}>
              <mesh position={[0, 2.5, 0]}>
                <cylinderGeometry args={[0.5, 0.6, 5.0, 12]} />
                <meshStandardMaterial color="#cbd5e1" roughness={0.7} />
              </mesh>
              <Block position={[0, 5.1, 0]} size={[1.3, 0.3, 1.3]} color="#94a3b8" />
            </group>
          )
        })}

        {/* Central Solarium Core Pedestal */}
        <Block position={[0, 0.65, 0]} size={[2.4, 0.6, 2.4]} color="#334155" tex="paving" texScale={1.5} />
        <Block position={[0, 1.1, 0]} size={[1.8, 0.3, 1.8]} color="#1e293b" />

        {/* Rotating Solar Armillary Rings */}
        <group ref={solarRingsRef} position={[0, 2.2, 0]}>
          <mesh>
            <torusGeometry args={[1.2, 0.06, 12, 32]} />
            <meshStandardMaterial color="#f59e0b" metalness={0.8} roughness={0.2} />
          </mesh>
          <mesh rotation={[Math.PI / 3, 0, 0]}>
            <torusGeometry args={[1.0, 0.05, 12, 32]} />
            <meshStandardMaterial color="#06b6d4" metalness={0.8} roughness={0.2} />
          </mesh>
          <mesh rotation={[0, Math.PI / 3, Math.PI / 4]}>
            <torusGeometry args={[0.8, 0.05, 12, 32]} />
            <meshStandardMaterial color="#ec4899" metalness={0.8} roughness={0.2} />
          </mesh>
        </group>

        {/* Central Floating Solarium Core Crystal */}
        <mesh ref={coreCrystalRef} position={[0, 2.2, 0]}>
          <octahedronGeometry args={[0.65, 0]} />
          <meshStandardMaterial
            color={puzzles.solariumCoreActivated ? '#f43f5e' : '#64748b'}
            emissive={puzzles.solariumCoreActivated ? '#e11d48' : '#000000'}
            emissiveIntensity={puzzles.solariumCoreActivated ? 1.5 : 0.2}
            roughness={0.1}
            metalness={0.5}
          />
        </mesh>

        {/* Geothermal fountain waters (when activated) */}
        {puzzles.solariumCoreActivated && (
          <group position={[0, 1.4, 0]}>
            {[-3, 3].map((fx) =>
              [-3, 3].map((fz) => (
                <mesh key={`fount-${fx}-${fz}`} position={[fx, 0.5, fz]}>
                  <cylinderGeometry args={[0.15, 0.3, 1.6, 8]} />
                  <meshStandardMaterial color="#38bdf8" transparent opacity={0.7} emissive="#0284c7" emissiveIntensity={0.6} />
                </mesh>
              ))
            )}
          </group>
        )}

        <Sign3D text="⛲ The Quiet Spring" position={[0, 3.4, 0]} width={2.6} height={0.45} bg="#831843" border="#f472b6" />
      </group>
    </group>
  )
}
