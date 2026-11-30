import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Block, Sign3D } from './primitives'
import { distToPlayer } from '../../state/sceneRegistry'
import {
  useStory,
  triggerInspectDesk,
  triggerSentinelChest,
  triggerSluiceLever,
  triggerBeachMirror,
  triggerCanyonGate,
  triggerGearPuzzle,
  triggerSolariumCore,
} from '../../state/story'

/**
 * THE ANCIENT RUINS & SUNKEN SANCTUARY (GTA-Style Seamless World Expansion)
 *
 * Expands south from Whispering Woods into the rugged Canyon Pass (z: 75..90)
 * and across the Great Arch Bridge into The Ancient Valley (z: 92..140).
 * Features environmental puzzle props in both the modern town and the ruins.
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

  return (
    <group>
      {/* ---------------------------------------------------------------- */}
      {/* TOWN MAP PUZZLE PROPS (Existing Area)                           */}
      {/* ---------------------------------------------------------------- */}

      {/* 1. CYBERSQUARE Library: Thorne's Study Desk (x: -3, z: -21) */}
      <group
        position={[-3, 0, -21]}
        onClick={() => {
          if (distToPlayer(-3, -21) < 3.2) triggerInspectDesk()
        }}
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
        <Sign3D text="📜 Thorne's Study Desk" position={[0, 1.3, 0]} width={1.8} height={0.35} bg="#292524" border="#f59e0b" />
      </group>

      {/* 2. Pine Forest: The Sentinel Stone Chest (x: 42, z: -44) */}
      <group
        position={[42, 0, -44]}
        onClick={() => {
          if (distToPlayer(42, -44) < 3.2) triggerSentinelChest()
        }}
      >
        {/* Ancient mossy rock */}
        <Block position={[0, 0.6, 0]} size={[1.8, 1.2, 1.8]} color="#57534e" tex="paving" texScale={1.2} />
        {/* Carved stone chest */}
        <mesh position={[0, 1.3, 0]}>
          <boxGeometry args={[0.7, 0.45, 0.5]} />
          <meshStandardMaterial color={puzzles.sentinelOpened ? '#10b981' : '#78716c'} emissive={puzzles.sentinelOpened ? '#059669' : '#000000'} emissiveIntensity={0.5} />
        </mesh>
        <Sign3D text="🌲 Sentinel Stone Chest" position={[0, 1.8, 0]} width={1.8} height={0.35} bg="#14532d" border="#86efac" />
      </group>

      {/* 3. Duck Pond: Aqueduct Sluice Weir (x: 24.5, z: -26) */}
      <group
        position={[24.5, 0, -26]}
        onClick={() => {
          if (distToPlayer(24.5, -26) < 3.2) triggerSluiceLever()
        }}
      >
        <Block position={[0, 0.5, 0]} size={[1.6, 1.0, 0.6]} color="#64748b" tex="paving" texScale={1.5} />
        <Block position={[0, 1.1, 0]} size={[1.8, 0.2, 0.7]} color="#475569" />
        {/* Bronze lever */}
        <mesh position={[0, 1.3, 0]} rotation={[puzzles.sluiceOpened ? 0.6 : -0.6, 0, 0]}>
          <cylinderGeometry args={[0.04, 0.04, 0.45, 8]} />
          <meshStandardMaterial color="#06b6d4" metalness={0.8} />
        </mesh>
        <Sign3D text="🗝️ Aqueduct Sluice Lever" position={[0, 1.6, 0]} width={1.9} height={0.35} bg="#164e63" border="#67e8f9" />
      </group>

      {/* 4. Sunset Beach: Sea Cave Sun Reflector (x: 54, z: 20) */}
      <group
        position={[54, 0, 20]}
        onClick={() => {
          if (distToPlayer(54, 20) < 3.2) triggerBeachMirror()
        }}
      >
        {/* Tripod & bronze polished mirror */}
        <Block position={[0, 0.5, 0]} size={[0.5, 1.0, 0.5]} color="#78716c" />
        <mesh position={[0, 1.25, 0]} rotation={[0.4, 0.8, 0]}>
          <cylinderGeometry args={[0.45, 0.45, 0.08, 16]} />
          <meshStandardMaterial color={puzzles.beachMirrorAligned ? '#fbbf24' : '#b45309'} metalness={0.9} roughness={0.1} emissive={puzzles.beachMirrorAligned ? '#d97706' : '#000000'} emissiveIntensity={0.6} />
        </mesh>
        <Sign3D text="🪨 Sea Cave Sun Reflector" position={[0, 1.8, 0]} width={1.9} height={0.35} bg="#7c2d12" border="#fdba74" />
      </group>

      {/* ---------------------------------------------------------------- */}
      {/* THE CANYON GORGE & ANCIENT ARCH BRIDGE (z: 75..96)               */}
      {/* ---------------------------------------------------------------- */}

      {/* Deep rocky gorge on both sides of the bridge */}
      <group position={[0, 0, 87]}>
        {/* West Canyon Cliff Wall */}
        <Block position={[-38, -1.5, 0]} size={[68, 4.0, 10]} color="#44403c" tex="brick" texScale={2} />
        <Block position={[-38, 0.8, 0]} size={[68, 1.6, 12]} color="#57534e" tex="paving" texScale={1.5} />
        {/* East Canyon Cliff Wall */}
        <Block position={[38, -1.5, 0]} size={[68, 4.0, 10]} color="#44403c" tex="brick" texScale={2} />
        <Block position={[38, 0.8, 0]} size={[68, 1.6, 12]} color="#57534e" tex="paving" texScale={1.5} />

        {/* Gorge chasm mist / river far below */}
        <mesh position={[0, -2.8, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[140, 12]} />
          <meshStandardMaterial color="#0284c7" transparent opacity={0.65} roughness={0.1} />
        </mesh>
      </group>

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

      {/* Canyon Gate Monolith (at z = 81.5) */}
      <group
        position={[0, 0, 81.5]}
        onClick={() => {
          if (distToPlayer(0, 81.5) < 3.5) triggerCanyonGate()
        }}
      >
        <Block position={[0, 2.0, 0]} size={[1.2, 4.0, 1.2]} color="#57534e" tex="paving" texScale={1.5} />
        <mesh position={[0, 2.2, 0.61]}>
          <boxGeometry args={[0.5, 0.7, 0.08]} />
          <meshStandardMaterial color={puzzles.canyonGateUnlocked ? '#8b5cf6' : '#292524'} emissive={puzzles.canyonGateUnlocked ? '#7c3aed' : '#000000'} emissiveIntensity={0.6} />
        </mesh>
        <Sign3D text="⛰️ Canyon Gate Monolith" position={[0, 3.8, 0]} width={2.2} height={0.4} bg="#3b0764" border="#c084fc" />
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
      {/* THE HALL OF GEARS (x: -24, z: 108)                               */}
      {/* ---------------------------------------------------------------- */}
      <group
        position={[-24, 0, 108]}
        onClick={() => {
          if (distToPlayer(-24, 108) < 4.0) triggerGearPuzzle()
        }}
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
        <Sign3D text="⚙️ The Hall of Gears" position={[0, 3.6, -5.2]} width={2.0} height={0.4} bg="#3b0764" border="#c084fc" />
      </group>

      {/* ---------------------------------------------------------------- */}
      {/* THE SUNKEN SANCTUARY SOLARIUM (x: 0, z: 126)                     */}
      {/* ---------------------------------------------------------------- */}
      <group
        position={[0, 0, 126]}
        onClick={() => {
          if (distToPlayer(0, 126) < 4.5) triggerSolariumCore()
        }}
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

        <Sign3D text="✨ The Sunken Sanctuary Solarium" position={[0, 3.4, 0]} width={2.6} height={0.45} bg="#831843" border="#f472b6" />
      </group>
    </group>
  )
}
