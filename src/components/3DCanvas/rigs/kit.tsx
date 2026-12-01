/** Small building blocks shared by the 3D puzzle machines */
import { useMemo, useRef, useState, type ReactNode } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { drawRich } from '../../../icons'

export type V3 = [number, number, number]

const textures = new Map<string, THREE.CanvasTexture>()

/** text or an emoji painted onto a canvas, cached */
export function textTexture(text: string, { fg = '#1c1917', bg = '', size = 128 }: { fg?: string; bg?: string; size?: number } = {}) {
  const key = `${text}|${fg}|${bg}|${size}`
  let t = textures.get(key)
  if (t) return t
  const c = document.createElement('canvas')
  c.width = c.height = size
  const g = c.getContext('2d')!
  if (bg) {
    g.fillStyle = bg
    g.beginPath()
    g.roundRect(0, 0, size, size, size * 0.28)
    g.fill()
  }
  const long = [...text.replace(/\uFE0F/g, '')].length
  const px = Math.floor(size * (long > 2 ? 1.25 / long : 0.7))
  // the plate behind the words is kept, so they can be painted again once an icon has loaded
  const plate = g.getImageData(0, 0, size, size)
  const paint = () => {
    g.putImageData(plate, 0, 0)
    g.fillStyle = fg
    g.font = `800 ${px}px Georgia, serif`
    drawRich(g, text, size / 2, size / 2 + size * 0.04, px, () => {
      paint()
      if (t) t.needsUpdate = true
    })
  }
  paint()
  t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  textures.set(key, t)
  return t
}

/** a flat label lying face-up (turn it with `rotation` to stand it up) */
export function Decal({ text, size = 0.5, position, rotation = [-Math.PI / 2, 0, 0], fg, bg }: { text: string; size?: number; position: V3; rotation?: V3; fg?: string; bg?: string }) {
  const map = textTexture(text, { fg, bg })
  return (
    <mesh position={position} rotation={rotation}>
      <planeGeometry args={[size, size]} />
      <meshBasicMaterial map={map} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  )
}

/** a label that always faces the camera */
export function Tag({ text, size = 0.6, position, fg = '#fef3c7', bg = '#1c1917' }: { text: string; size?: number; position: V3; fg?: string; bg?: string }) {
  const map = textTexture(text, { fg, bg })
  return (
    <sprite position={position} scale={[size, size, 1]}>
      <spriteMaterial map={map} depthWrite={false} toneMapped={false} />
    </sprite>
  )
}

/** Something the player can tap while the puzzle is open: it lifts a little under the pointer */
export function Tap({ on, onTap, lift = 0.08, position, rotation, children }: { on: boolean; onTap: () => void; lift?: number; position?: V3; rotation?: V3; children: ReactNode }) {
  const inner = useRef<THREE.Group>(null)
  const [over, setOver] = useState(false)
  useFrame((_, dt) => {
    if (inner.current) inner.current.position.y += ((on && over ? lift : 0) - inner.current.position.y) * Math.min(1, dt * 14)
  })
  const hover = (v: boolean) => (e: ThreeEvent<PointerEvent>) => {
    if (!on) return
    e.stopPropagation()
    setOver(v)
    document.body.style.cursor = v ? 'pointer' : ''
  }
  return (
    <group
      position={position}
      rotation={rotation}
      onClick={(e) => {
        if (!on) return
        e.stopPropagation()
        onTap()
      }}
      onPointerOver={hover(true)}
      onPointerOut={hover(false)}
    >
      <group ref={inner}>{children}</group>
    </group>
  )
}

/** glides a group towards a pose a little every frame; the first frame jumps straight there */
export function useGlideTo(to: () => { x?: number; y?: number; z?: number; rx?: number; ry?: number; rz?: number }, speed = 8) {
  const ref = useRef<THREE.Group>(null)
  const first = useRef(true)
  useFrame(({ clock }, dt) => {
    const g = ref.current
    if (!g) return
    void clock
    const t = to()
    const k = first.current ? 1 : Math.min(1, dt * speed)
    first.current = false
    if (t.x !== undefined) g.position.x += (t.x - g.position.x) * k
    if (t.y !== undefined) g.position.y += (t.y - g.position.y) * k
    if (t.z !== undefined) g.position.z += (t.z - g.position.z) * k
    if (t.rx !== undefined) g.rotation.x += (t.rx - g.rotation.x) * k
    if (t.ry !== undefined) g.rotation.y += (t.ry - g.rotation.y) * k
    if (t.rz !== undefined) g.rotation.z += (t.rz - g.rotation.z) * k
  })
  return ref
}

/**
 * Turns a position on a wheel (0 … n-1) into an angle that always keeps going the same way,
 * so going from the last notch to the first does not spin backwards.
 */
export function useWheelAngle(index: number, notches: number, step: number) {
  const memo = useRef({ index, turns: index })
  const m = memo.current
  if (m.index !== index) {
    let d = (index - m.index) % notches
    if (d > notches / 2) d -= notches
    if (d <= -notches / 2) d += notches
    m.turns += d
    m.index = index
  }
  return m.turns * step
}

/** a stepped stone plinth that table puzzles stand on */
export function Plinth({ w, d, h = 0.8, color = '#78716c' }: { w: number; d: number; h?: number; color?: string }) {
  return (
    <group>
      {[
        [w + 0.7, 0.18, d + 0.7, 0.09, '#57534e'],
        [w + 0.35, 0.18, d + 0.35, 0.27, color],
        [w - 0.25, h - 0.5, d - 0.25, 0.36 + (h - 0.5) / 2, '#6b625a'],
        [w, 0.16, d, h - 0.06, color],
      ].map(([a, b, c, y, col], i) => (
        <mesh key={i} position={[0, y as number, 0]} castShadow receiveShadow>
          <boxGeometry args={[a as number, b as number, c as number]} />
          <meshStandardMaterial color={col as string} roughness={0.92} />
        </mesh>
      ))}
      {/* carved corner studs */}
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => (
          <mesh key={`${sx}${sz}`} position={[(sx * w) / 2, h + 0.1, (sz * d) / 2]} castShadow>
            <octahedronGeometry args={[0.13, 0]} />
            <meshStandardMaterial color="#d97706" metalness={0.7} roughness={0.35} />
          </mesh>
        )),
      )}
    </group>
  )
}

/** a flickering fire */
export function Flame({ on, position, size = 1 }: { on: boolean; position: V3; size?: number }) {
  const ref = useRef<THREE.Group>(null)
  const k = useRef(on ? 1 : 0)
  const phase = useMemo(() => position[0] * 7 + position[2] * 3, [position])
  useFrame(({ clock }, dt) => {
    const g = ref.current
    if (!g) return
    k.current += ((on ? 1 : 0) - k.current) * Math.min(1, dt * 7)
    g.visible = k.current > 0.02
    const t = clock.elapsedTime * 9 + phase
    g.scale.set(k.current * size * (1 + Math.sin(t) * 0.08), k.current * size * (1 + Math.sin(t * 1.7) * 0.18), k.current * size * (1 + Math.cos(t) * 0.08))
  })
  return (
    <group ref={ref} position={position}>
      <mesh position={[0, 0.26, 0]}>
        <coneGeometry args={[0.24, 0.62, 8]} />
        <meshBasicMaterial color="#f97316" toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.2, 0]}>
        <coneGeometry args={[0.14, 0.42, 8]} />
        <meshBasicMaterial color="#fde047" toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.3, 0]}>
        <sphereGeometry args={[0.45, 12, 10]} />
        <meshBasicMaterial color="#fb923c" transparent opacity={0.18} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
    </group>
  )
}
