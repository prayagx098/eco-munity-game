/** A little fitting room: the player's real 3D character on a turntable, wearing whatever is being tried on */
import { useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import type { Group } from 'three'
import { useGame } from '../../state/gameStore'
import { ITEM_BY_ID } from '../../state/shop'
import type { VehicleKind } from '../../state/world'
import { Minifig, type MinifigAnim } from '../3DCanvas/NPCs'
import { VehicleMesh } from '../3DCanvas/Vehicles'

function Turntable({ trying, turn }: { trying: string | null; turn: React.RefObject<{ angle: number; held: number | null }> }) {
  const worn = useGame((s) => s.profile)
  const wallet = useGame((s) => s.wallet)
  const spin = useRef<Group>(null)
  const anim = useRef<MinifigAnim>({ speed: 0 })

  const t = trying ? ITEM_BY_ID[trying] : undefined
  const look = { ...worn }
  if (t?.cat === 'shirt') Object.assign(look, { shirt: t.color ?? look.shirt, shirt2: t.color2, shirtId: t.id, pattern: t.style })
  if (t?.cat === 'pants') Object.assign(look, { pants: t.color ?? look.pants, pantsId: t.id })
  if (t?.cat === 'hair') look.hair = t.color ?? look.hair
  if (t?.cat === 'shoes') look.shoes = t.id
  if (t?.cat === 'hat') look.hat = t.id
  if (t?.cat === 'glasses') look.glasses = t.id
  if (t?.cat === 'back') look.back = t.id
  const rideId = t?.cat === 'vehicle' ? t.id : wallet.equipped.vehicle
  // the ride is only shown while rides are being looked at, so it never hides the clothes
  const ride = t?.cat === 'vehicle' && rideId ? (rideId.replace('veh-', '') as VehicleKind) : null
  anim.current.ride = !!ride
  anim.current.rideKind = ride ?? undefined

  useFrame(() => {
    const s = turn.current
    // swing gently from side to side, so the face stays in view, unless the player is turning it
    if (spin.current) spin.current.rotation.y = s.angle + (s.held === null ? Math.sin(performance.now() / 1600) * 0.55 : 0)
  })
  return (
    <group ref={spin}>
      <group position={[0, ride === 'bike' ? 0.34 : ride ? 0.08 : 0, 0]}>
        <Minifig shirt={look.shirt} pants={look.pants} hair={look.hair} shirt2={look.shirt2} shirtId={look.shirtId} pantsId={look.pantsId} pattern={look.pattern} shoes={look.shoes} hat={look.hat} glasses={look.glasses} back={look.back} anim={anim} />
      </group>
      {ride && <VehicleMesh kind={ride} />}
      <mesh position={[0, -0.08, 0]}>
        <cylinderGeometry args={[0.6, 0.66, 0.12, 40]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
    </group>
  )
}

export function HeroPreview({ trying }: { trying: string | null }) {
  const turn = useRef<{ angle: number; held: number | null }>({ angle: 0, held: null })
  return (
    <div
      className="h-44 w-36 shrink-0 cursor-grab touch-none active:cursor-grabbing md:h-auto md:min-h-0 md:w-full md:flex-1"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId)
        turn.current.held = e.clientX
      }}
      onPointerMove={(e) => {
        const s = turn.current
        if (s.held === null) return
        s.angle += (e.clientX - s.held) * 0.015
        s.held = e.clientX
      }}
      onPointerUp={() => (turn.current.held = null)}
      onPointerCancel={() => (turn.current.held = null)}
    >
      <Canvas dpr={[1, 2]} camera={{ position: [0, 1.3, 4.3], fov: 32 }} onCreated={({ camera }) => camera.lookAt(0, 0.82, 0)}>
        <hemisphereLight args={['#ffffff', '#94a3b8', 1.5]} />
        <directionalLight position={[2.5, 4, 3]} intensity={1.6} />
        <Turntable trying={trying} turn={turn} />
      </Canvas>
    </div>
  )
}
