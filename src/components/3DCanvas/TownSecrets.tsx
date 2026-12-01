/** The forgotten places in the corners of the town, and the fountain that stands in the plaza */
import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Group } from 'three'
import { FOUNTAIN, SUNWATCH_STONES, WATERWORKS } from '../../state/world'
import { SITES } from '../../state/storySites'
import { Block, Sign3D } from './primitives'
import { Arch, Pillar, RuinWall } from './ruinKit'

function Fountain() {
  const drops = useRef<Group>(null)
  useFrame(({ clock }) => {
    drops.current?.children.forEach((d, i) => {
      const life = (clock.elapsedTime * 0.9 + i / 16) % 1
      const a = i * 2.39996
      d.position.set(Math.cos(a) * life * 0.85, 1.75 + life * 1.1 - life * life * 2.1, Math.sin(a) * life * 0.85)
    })
  })
  return (
    <group position={[FOUNTAIN[0], 0, FOUNTAIN[1]]}>
      <mesh position={[0, 0.28, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.45, 1.55, 0.56, 24]} />
        <meshStandardMaterial color="#d6cec2" roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.58, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1.25, 24]} />
        <meshStandardMaterial color="#38bdf8" roughness={0.15} metalness={0.2} />
      </mesh>
      <mesh position={[0, 1.05, 0]} castShadow>
        <cylinderGeometry args={[0.18, 0.28, 1, 12]} />
        <meshStandardMaterial color="#c3bbb0" roughness={0.85} />
      </mesh>
      <mesh position={[0, 1.62, 0]} castShadow>
        <cylinderGeometry args={[0.62, 0.3, 0.2, 18]} />
        <meshStandardMaterial color="#d6cec2" roughness={0.85} />
      </mesh>
      <group ref={drops}>
        {Array.from({ length: 16 }, (_, i) => (
          <mesh key={i}>
            <sphereGeometry args={[0.055, 6, 5]} />
            <meshBasicMaterial color="#e0f2fe" />
          </mesh>
        ))}
      </group>
    </group>
  )
}

/** a ring of weathered standing stones round the great sundial */
function SunwatchHill() {
  const { x, z } = SITES.meridian
  return (
    <group>
      {/* the old paved court */}
      <mesh position={[x, 0.05, z]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <ringGeometry args={[2.3, 9.4, 40]} />
        <meshStandardMaterial color="#a8a29e" roughness={1} />
      </mesh>
      {SUNWATCH_STONES.map(([sx, sz], i) => {
        const tall = 1.6 + ((i * 7) % 4) * 0.3
        const facing = Math.atan2(x - sx, z - sz)
        return (
          <group key={i} position={[sx, 0, sz]} rotation={[0, facing, (((i * 5) % 3) - 1) * 0.05]}>
            <Block position={[0, tall / 2, 0]} size={[0.85, tall, 0.5]} color={i % 2 ? '#8f877f' : '#a8a29e'} tex="paving" texScale={1} />
            <Block position={[0, tall + 0.07, 0]} size={[0.9, 0.14, 0.56]} color="#65a30d" />
            <mesh position={[0, tall * 0.62, 0.27]}>
              <torusGeometry args={[0.18, 0.04, 6, 16]} />
              <meshStandardMaterial color="#d97706" metalness={0.7} roughness={0.4} />
            </mesh>
          </group>
        )
      })}
      <Sign3D text="☀️ Sunwatch Hill" position={[x, 3.4, z - 9.4]} width={3} height={0.5} bg="#451a03" border="#fbbf24" />
    </group>
  )
}

/** the broken arches of the first waterworks, out beyond Butterfly Meadow */
function Waterworks() {
  const [x, z] = WATERWORKS
  return (
    <group position={[x, 0, z]}>
      {[-4, 0, 4].map((dx) => (
        <Arch key={dx} position={[dx, 0, 0]} span={3.6} height={2.6} />
      ))}
      <Block position={[-1.4, 4.35, 0]} size={[9, 0.3, 0.9]} color="#a8a29e" tex="paving" texScale={1.5} />
      <RuinWall position={[8.6, 0, 3]} width={5} height={1.3} seed={83} turn={Math.PI / 2} />
      <Pillar position={[-8.4, 0, 2.4]} height={2.6} radius={0.32} broken />
      <Sign3D text="🚰 The Old Waterworks" position={[0, 5.2, 0]} width={3.4} height={0.5} bg="#083344" border="#67e8f9" />
    </group>
  )
}

export function TownSecrets() {
  return (
    <group>
      <Fountain />
      <SunwatchHill />
      <Waterworks />
    </group>
  )
}
