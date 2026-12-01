/** The Archaeology Centre by the plaza: where Mr. Kabir and Dr. Vance work, and where the relics are displayed */
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { ARCHAEOLOGY, GUIDES, type GuideId } from '../../state/world'
import { CHAPTERS, guideAtCentre, pendingMeet, useStory } from '../../state/story'
import { conversation, player } from '../../state/sceneRegistry'
import { Minifig, type MinifigAnim } from './NPCs'
import { Sign3D } from './primitives'
import { Pillar, RuinWall } from './ruinKit'
import { Tag } from './rigs/kit'

const { x0, x1, z0, z1 } = ARCHAEOLOGY
const CX = (x0 + x1) / 2
const CZ = (z0 + z1) / 2
const FLOOR = 0.14

const LOOK: Record<GuideId, { shirt: string; pants: string; hair: string; longHair?: boolean; hat?: string; glasses?: string }> = {
  kabir: { shirt: '#92400e', pants: '#44403c', hair: '#e7e5e4', hat: 'hat-straw', glasses: 'glasses-round' },
  vance: { shirt: '#0369a1', pants: '#78716c', hair: '#3f2314', longHair: true },
  nila: { shirt: '#65a30d', pants: '#57534e', hair: '#1c1917', longHair: true, hat: 'hat-straw' },
}
const FACE: Record<GuideId, string> = { kabir: '👴🏽', vance: '🔍', nila: '🧤' }

export function Guide({ id, floor = FLOOR }: { id: GuideId; floor?: number }) {
  const g = GUIDES.find((x) => x.id === id)!
  const here = useStory((s) => guideAtCentre(id, s))
  const waiting = useStory((s) => !!pendingMeet(s)?.includes(id) && !s.dialog)
  const turn = useRef<THREE.Group>(null)
  const mark = useRef<THREE.Group>(null)
  const anim = useRef<MinifigAnim>({ speed: 0 })
  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime
    const near = Math.hypot(player.x - g.x, player.z - g.z) < 6
    const speaking = conversation.story && conversation.speaker === id
    // watch the visitor; while somebody else is speaking, glance at them
    const other = conversation.story && !speaking ? GUIDES.find((x) => x.id === conversation.speaker) : null
    const face = other ? Math.atan2(other.x - g.x, other.z - g.z) : near ? Math.atan2(player.x - g.x, player.z - g.z) : g.rot
    if (turn.current) {
      const d = Math.atan2(Math.sin(face - turn.current.rotation.y), Math.cos(face - turn.current.rotation.y))
      turn.current.rotation.y += d * Math.min(1, dt * 5)
    }
    anim.current.talk = speaking
    anim.current.wave = waiting && near && !conversation.story && Math.sin(t * 1.4 + g.x) > 0.55
    anim.current.look = near ? undefined : Math.sin(t * 0.6 + g.x) * 0.35
    if (mark.current) mark.current.position.y = 2.75 + Math.sin(t * 3.2) * 0.12
  })
  if (!here) return null
  return (
    <group position={[g.x, floor, g.z]}>
      <group ref={turn} rotation={[0, g.rot, 0]}>
        <Minifig {...LOOK[id]} anim={anim} />
      </group>
      <Tag text={FACE[id]} size={0.46} position={[0, 2.2, 0]} />
      {waiting && (
        <group ref={mark} position={[0, 2.75, 0]}>
          <Tag text="❗" size={0.75} position={[0, 0, 0]} bg="#fde047" fg="#7c2d12" />
        </group>
      )}
    </group>
  )
}

/** one glass case for each relic; it fills when that level is finished */
function Case({ index, position }: { index: number; position: [number, number, number] }) {
  const chapter = CHAPTERS[index]
  const found = useStory((s) => s.completed.includes(chapter.id))
  const relic = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    if (relic.current) relic.current.position.y = 1.2 + Math.sin(clock.elapsedTime * 1.8 + index) * 0.05
  })
  return (
    <group position={position}>
      <mesh position={[0, 0.45, 0]} castShadow>
        <boxGeometry args={[0.62, 0.9, 0.5]} />
        <meshStandardMaterial color="#78350f" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.93, 0]}>
        <boxGeometry args={[0.68, 0.07, 0.56]} />
        <meshStandardMaterial color="#d97706" metalness={0.8} roughness={0.3} />
      </mesh>
      <mesh position={[0, 1.24, 0]}>
        <boxGeometry args={[0.56, 0.56, 0.44]} />
        <meshStandardMaterial color="#bae6fd" transparent opacity={0.17} roughness={0.05} metalness={0.4} depthWrite={false} />
      </mesh>
      <group ref={relic} position={[0, 1.2, 0]}>
        {found ? <Tag text={chapter.relic.emoji} size={0.42} position={[0, 0, 0]} bg={chapter.relic.color} /> : <Tag text="?" size={0.3} position={[0, 0, 0]} bg="#57534e" fg="#a8a29e" />}
      </group>
    </group>
  )
}

/** the big map on the table, with a red thread tracing Thorne's route */
function MapTable() {
  const map = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = 256
    c.height = 192
    const g = c.getContext('2d')!
    g.fillStyle = '#f2e3bd'
    g.fillRect(0, 0, 256, 192)
    g.strokeStyle = '#38bdf8'
    g.lineWidth = 7
    g.beginPath()
    g.moveTo(0, 92)
    g.bezierCurveTo(70, 70, 150, 118, 256, 88)
    g.stroke()
    g.strokeStyle = '#78350f'
    g.lineWidth = 2
    for (let i = 0; i < 26; i++) {
      const x = 14 + ((i * 53) % 230)
      const y = 14 + ((i * 37) % 60) + (i % 2 ? 100 : 0)
      g.beginPath()
      g.moveTo(x - 7, y + 6)
      g.lineTo(x, y - 6)
      g.lineTo(x + 7, y + 6)
      g.stroke()
    }
    g.strokeStyle = '#b91c1c'
    g.lineWidth = 3
    g.setLineDash([8, 5])
    g.beginPath()
    g.moveTo(40, 30)
    g.lineTo(96, 52)
    g.lineTo(190, 36)
    g.lineTo(214, 100)
    g.lineTo(130, 132)
    g.lineTo(128, 170)
    g.stroke()
    g.fillStyle = '#b91c1c'
    g.font = 'bold 28px Georgia'
    g.fillText('✕', 118, 180)
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    return t
  }, [])
  return (
    <group position={[7.4, FLOOR, 16.8]}>
      {[-0.6, 0.6].flatMap((x) =>
        [-0.35, 0.35].map((z) => (
          <mesh key={`${x}${z}`} position={[x, 0.38, z]} castShadow>
            <boxGeometry args={[0.09, 0.76, 0.09]} />
            <meshStandardMaterial color="#451a03" />
          </mesh>
        )),
      )}
      <mesh position={[0, 0.8, 0]} castShadow>
        <boxGeometry args={[1.45, 0.09, 0.95]} />
        <meshStandardMaterial color="#78350f" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.852, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.25, 0.82]} />
        <meshStandardMaterial map={map} roughness={0.9} />
      </mesh>
      <mesh position={[0.42, 0.9, 0.18]} rotation={[-Math.PI / 2, 0, 0.7]}>
        <torusGeometry args={[0.13, 0.022, 8, 24]} />
        <meshStandardMaterial color="#d97706" metalness={0.9} roughness={0.2} />
      </mesh>
      {/* a desk lamp */}
      <mesh position={[-0.55, 1.05, -0.3]}>
        <cylinderGeometry args={[0.025, 0.025, 0.42, 6]} />
        <meshStandardMaterial color="#d97706" metalness={0.8} />
      </mesh>
      <mesh position={[-0.55, 1.3, -0.3]}>
        <coneGeometry args={[0.17, 0.2, 14, 1, true]} />
        <meshStandardMaterial color="#166534" emissive="#fde68a" emissiveIntensity={0.35} side={THREE.DoubleSide} />
      </mesh>
    </group>
  )
}

export function ArchaeologyCentre() {
  const north = Array.from({ length: 9 }, (_, i) => [x0 + 1.75 + i * 0.94, FLOOR, z0 + 0.62] as [number, number, number])
  const west = Array.from({ length: 7 }, (_, i) => [x0 + 0.62, FLOOR, z0 + 1.75 + i * 0.76] as [number, number, number])
  return (
    <group>
      {/* tiled floor with a border and steps */}
      <mesh position={[CX, FLOOR / 2, CZ]} receiveShadow>
        <boxGeometry args={[x1 - x0, FLOOR, z1 - z0]} />
        <meshStandardMaterial color="#e7ded0" roughness={0.75} />
      </mesh>
      {Array.from({ length: 10 }, (_, i) =>
        Array.from({ length: 7 }, (_, j) =>
          (i + j) % 2 ? null : (
            <mesh key={`${i}-${j}`} position={[x0 + 0.5 + i, FLOOR + 0.002, z0 + 0.5 + j]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
              <planeGeometry args={[0.96, 0.96]} />
              <meshStandardMaterial color="#d6c7ad" roughness={0.75} />
            </mesh>
          ),
        ),
      )}
      {/* back walls: sandstone with a bronze trim. The front is open so the camera can see inside */}
      <mesh position={[CX, 1.45, z0 + 0.13]} castShadow receiveShadow>
        <boxGeometry args={[x1 - x0, 2.9, 0.3]} />
        <meshStandardMaterial color="#d9b88a" roughness={0.9} />
      </mesh>
      <mesh position={[x0 + 0.13, 1.45, CZ]} castShadow receiveShadow>
        <boxGeometry args={[0.3, 2.9, z1 - z0]} />
        <meshStandardMaterial color="#cfae80" roughness={0.9} />
      </mesh>
      {[[CX, z0 + 0.13, x1 - x0 + 0.3, 0.5], [x0 + 0.13, CZ, 0.5, z1 - z0 + 0.3]].map(([x, z, w, d], i) => (
        <mesh key={i} position={[x, 3, z]} castShadow>
          <boxGeometry args={[w, 0.22, d]} />
          <meshStandardMaterial color="#92400e" roughness={0.6} />
        </mesh>
      ))}
      {/* pediment and name board */}
      <mesh position={[CX, 3.62, z0 + 0.1]} rotation={[0, 0, 0]} scale={[1, 1, 0.3]} castShadow>
        <cylinderGeometry args={[0, 2.9, 1.05, 4]} />
        <meshStandardMaterial color="#e7cfa4" flatShading />
      </mesh>
      <Sign3D text="🏛️ CYBERSQUARE Archaeology Centre" position={[CX + 0.4, 2.5, z0 + 0.32]} width={6.4} height={0.62} bg="#451a03" border="#fbbf24" />
      <Pillar position={[x1 - 0.25, FLOOR, z0 + 0.35]} height={2.4} radius={0.24} moss={false} />
      <Pillar position={[x0 + 0.35, FLOOR, z1 - 0.25]} height={2.4} radius={0.24} moss={false} />
      {north.map((p, i) => (
        <Case key={i} index={i} position={p} />
      ))}
      {west.map((p, i) => (
        <group key={i} position={p} rotation={[0, Math.PI / 2, 0]}>
          <Case index={9 + i} position={[0, 0, 0]} />
        </group>
      ))}
      <MapTable />
      {/* crates, urns and a specimen from the field */}
      {[[11.8, 17.9, 0.6], [11.2, 18.3, 0.42]].map(([x, z, s], i) => (
        <mesh key={i} position={[x, FLOOR + s / 2, z]} rotation={[0, i * 0.7, 0]} castShadow>
          <boxGeometry args={[s, s, s]} />
          <meshStandardMaterial color="#a16207" roughness={0.9} />
        </mesh>
      ))}
      {[[12, 13.6], [12.1, 14.6]].map(([x, z], i) => (
        <group key={i} position={[x, FLOOR, z]}>
          <mesh position={[0, 0.36, 0]} scale={[1, 1.25, 1]} castShadow>
            <sphereGeometry args={[0.28, 14, 12]} />
            <meshStandardMaterial color={i ? '#c2703d' : '#9a4f24'} roughness={0.7} />
          </mesh>
          <mesh position={[0, 0.78, 0]}>
            <cylinderGeometry args={[0.13, 0.1, 0.2, 12]} />
            <meshStandardMaterial color="#7c3f1d" />
          </mesh>
        </group>
      ))}
      <RuinWall position={[x1 + 0.35, 0, z0 + 1]} width={1.6} height={0.9} seed={5} turn={Math.PI / 2} />
      <Guide id="kabir" />
      <Guide id="vance" />
      {/* Nila waits out at the Old School Library, beside what she found */}
      <Guide id="nila" floor={0.04} />
    </group>
  )
}
