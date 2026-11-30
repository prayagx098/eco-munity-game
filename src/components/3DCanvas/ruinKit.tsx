/** Carved stonework shared by the ruins: fluted pillars, arches and crumbling brick walls */
import { useMemo, type ReactNode } from 'react'
import * as THREE from 'three'

export type V3 = [number, number, number]

/** a number generator that gives the same ruins every time */
export function seededRandom(seed: number) {
  let s = seed % 2147483647 || 1
  return () => (s = (s * 16807) % 2147483647) / 2147483647
}

export interface Instance {
  p: V3
  s?: V3
  r?: V3
  c: string
}

/** draws many copies of one shape in a single go */
export function Many({ items, children, cast = false }: { items: Instance[]; children: ReactNode; cast?: boolean }) {
  const place = (im: THREE.InstancedMesh | null) => {
    if (!im) return
    const o = new THREE.Object3D()
    const color = new THREE.Color()
    items.forEach((it, i) => {
      o.position.set(...it.p)
      o.rotation.set(...(it.r ?? [0, 0, 0]))
      o.scale.set(...(it.s ?? [1, 1, 1]))
      o.updateMatrix()
      im.setMatrixAt(i, o.matrix)
      im.setColorAt(i, color.set(it.c))
    })
    im.instanceMatrix.needsUpdate = true
    if (im.instanceColor) im.instanceColor.needsUpdate = true
    im.computeBoundingSphere()
  }
  if (!items.length) return null
  return (
    <instancedMesh key={items.length} ref={place} args={[undefined, undefined, items.length]} castShadow={cast} receiveShadow>
      {children}
    </instancedMesh>
  )
}

const STONES = ['#a8a29e', '#9c948c', '#b5ada3', '#8f877f', '#aaa092']
const MOSS = ['#4d7c0f', '#65a30d', '#3f6212']

/** a fluted pillar on a stepped base with a carved capital */
export function Pillar({ position, height = 4, radius = 0.42, broken = false, moss = true }: { position: V3; height?: number; radius?: number; broken?: boolean; moss?: boolean }) {
  const h = broken ? height * 0.55 : height
  return (
    <group position={position}>
      {[0, 1].map((i) => (
        <mesh key={i} position={[0, 0.1 + i * 0.18, 0]} castShadow receiveShadow>
          <boxGeometry args={[radius * (3.1 - i * 0.55), 0.2, radius * (3.1 - i * 0.55)]} />
          <meshStandardMaterial color={i ? '#a8a29e' : '#8f877f'} roughness={0.95} />
        </mesh>
      ))}
      <mesh position={[0, 0.4 + h / 2, 0]} castShadow>
        <cylinderGeometry args={[radius * 0.84, radius, h, 14]} />
        <meshStandardMaterial color="#c3bbb0" roughness={0.9} flatShading />
      </mesh>
      {[0.55, h * 0.5, h + 0.28].map((y, i) => (
        <mesh key={i} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[radius * (i === 0 ? 1.03 : 0.93), 0.055, 6, 18]} />
          <meshStandardMaterial color="#8f877f" roughness={1} />
        </mesh>
      ))}
      {broken ? (
        <mesh position={[0, h + 0.5, 0]} rotation={[0.3, 0.7, 0.25]} castShadow>
          <dodecahedronGeometry args={[radius * 0.92, 0]} />
          <meshStandardMaterial color="#b5ada3" roughness={1} flatShading />
        </mesh>
      ) : (
        <group position={[0, h + 0.4, 0]}>
          <mesh position={[0, 0.12, 0]} castShadow>
            <cylinderGeometry args={[radius * 1.35, radius * 0.88, 0.26, 14]} />
            <meshStandardMaterial color="#d6cec2" roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.36, 0]} castShadow>
            <boxGeometry args={[radius * 2.9, 0.22, radius * 2.9]} />
            <meshStandardMaterial color="#a8a29e" roughness={0.9} />
          </mesh>
        </group>
      )}
      {moss && (
        <mesh position={[radius * 0.3, 0.5, radius * 0.2]} scale={[1, 0.75, 1]}>
          <dodecahedronGeometry args={[radius * 1.02, 0]} />
          <meshStandardMaterial color="#4d7c0f" roughness={1} flatShading />
        </mesh>
      )}
    </group>
  )
}

/** a wall of staggered stone blocks with a broken top and patches of moss, centred on its base */
export function RuinWall({ position, width, height, seed, turn = 0 }: { position: V3; width: number; height: number; seed: number; turn?: number }) {
  const { blocks, tufts } = useMemo(() => {
    const rnd = seededRandom(seed)
    const blocks: Instance[] = []
    const tufts: Instance[] = []
    const bh = 0.42
    const rows = Math.round(height / bh)
    const wave = rnd() * 6
    for (let row = 0; row < rows; row++) {
      let x = -width / 2 + (row % 2 ? 0.3 : 0)
      while (x < width / 2 - 0.15) {
        const w = Math.min(0.55 + rnd() * 0.45, width / 2 - x)
        // the higher the row, the more of it has fallen away
        const top = height * (0.72 + 0.28 * Math.sin(x * 1.3 + wave))
        if (row * bh < top) {
          blocks.push({ p: [x + w / 2, row * bh + bh / 2, (rnd() - 0.5) * 0.1], s: [w - 0.05, bh - 0.04, 0.55 + rnd() * 0.08], c: STONES[Math.floor(rnd() * STONES.length)] })
          if ((row + 1) * bh >= top && rnd() < 0.55) tufts.push({ p: [x + w / 2, (row + 1) * bh + 0.02, 0], s: [w * 0.5, 0.14, 0.34], c: MOSS[Math.floor(rnd() * 3)] })
        }
        x += w
      }
    }
    // hanging ivy and fallen blocks
    for (let i = 0; i < width * 2; i++) {
      const x = (rnd() - 0.5) * (width - 0.4)
      const len = 0.3 + rnd() * height * 0.5
      tufts.push({ p: [x, height * 0.7 - len / 2, 0.32], s: [0.08 + rnd() * 0.08, len / 2, 0.05], c: MOSS[Math.floor(rnd() * 3)] })
    }
    return { blocks, tufts }
  }, [width, height, seed])
  return (
    <group position={position} rotation={[0, turn, 0]}>
      <Many items={blocks} cast>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial roughness={0.95} />
      </Many>
      <Many items={tufts}>
        <dodecahedronGeometry args={[1, 0]} />
        <meshStandardMaterial roughness={1} flatShading />
      </Many>
    </group>
  )
}

/** a rounded stone arch built from wedge blocks on two pillars */
export function Arch({ position, span = 3.2, height = 2.6, turn = 0 }: { position: V3; span?: number; height?: number; turn?: number }) {
  const wedges = 11
  const r = span / 2
  return (
    <group position={position} rotation={[0, turn, 0]}>
      {[-r, r].map((x) => (
        <Pillar key={x} position={[x, 0, 0]} height={height - 0.55} radius={0.3} moss={x < 0} />
      ))}
      {Array.from({ length: wedges }, (_, i) => {
        const a = (i / (wedges - 1)) * Math.PI
        return (
          <mesh key={i} position={[Math.cos(a) * r, height + 0.25 + Math.sin(a) * r * 0.75, 0]} rotation={[0, 0, a - Math.PI / 2]} castShadow>
            <boxGeometry args={[(Math.PI * r) / (wedges - 1) * 0.98, 0.42, 0.6]} />
            <meshStandardMaterial color={i === (wedges - 1) / 2 ? '#d97706' : STONES[i % STONES.length]} roughness={0.95} />
          </mesh>
        )
      })}
    </group>
  )
}
