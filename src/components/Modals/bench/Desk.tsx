/**
 * Sitting down at a physics table: the table in 3D with three things on it to pick up: the project book, the
 * invention box and the repair tray.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Group } from 'three'
import { useGame } from '../../../state/gameStore'
import { sfx } from '../../../audio/audio'
import { PROJECTS } from '../../../state/projects'
import { FAULTS } from '../../../state/fixit'
import { PartModel } from '../../studio/PartModel'
import { BENCH_Y, Studio, gesture, useAnchors, type Gesture, type V3, type ViewId } from '../../studio/Studio'

export type DeskPick = 'projects' | 'invent' | 'fix'

const Box = ({ s, p, c, r }: { s: V3; p: V3; c: string; r?: V3 }) => (
  <mesh position={p} rotation={r} castShadow receiveShadow>
    <boxGeometry args={s} />
    <meshStandardMaterial color={c} />
  </mesh>
)

/** lifts and turns a little under the pointer, and says so when pressed */
function Thing({ x, hot, onHot, onPick, children }: { x: number; hot: boolean; onHot: (h: boolean) => void; onPick: () => void; children: ReactNode }) {
  const g = useRef<Group>(null)
  useFrame(({ clock }, dt) => {
    if (!g.current) return
    const want = BENCH_Y + (hot ? 0.09 + Math.sin(clock.elapsedTime * 4) * 0.015 : 0)
    g.current.position.y += (want - g.current.position.y) * Math.min(1, dt * 10)
    g.current.rotation.y += ((hot ? Math.sin(clock.elapsedTime * 1.6) * 0.14 : 0) - g.current.rotation.y) * Math.min(1, dt * 6)
  })
  return (
    <group
      ref={g}
      position={[x, BENCH_Y, 0.42]}
      onPointerOver={(e) => (e.stopPropagation(), onHot(true))}
      onPointerOut={() => onHot(false)}
      onClick={(e) => (e.stopPropagation(), e.delta < 8 && onPick())}
    >
      {children}
    </group>
  )
}

export function Desk({ onPick }: { onPick: (p: DeskPick) => void }) {
  const built = useGame((s) => s.wallet.built)
  const anchors = useAnchors()
  const [view, setView] = useState<ViewId>('front')
  const [hot, setHot] = useState<DeskPick | null>(null)
  const [move, setMove] = useState<Gesture | null>(null)
  useEffect(() => {
    const t = window.setTimeout(() => setMove(gesture('reach')), 900)
    return () => window.clearTimeout(t)
  }, [])

  const made = PROJECTS.filter((p) => built.includes(p.id)).length
  const mended = FAULTS.filter((f) => built.includes(`fix:${f.id}`)).length
  const things = [
    { id: 'projects' as const, x: -1.15, title: 'Project book', note: `${made} of ${PROJECTS.length} built`, tone: 'from-emerald-400 to-teal-600' },
    { id: 'invent' as const, x: 0, title: 'Invent your own', note: 'Build anything you like', tone: 'from-amber-300 to-orange-500' },
    { id: 'fix' as const, x: 1.15, title: 'Fix it', note: `${mended} of ${FAULTS.length} repaired`, tone: 'from-rose-400 to-fuchsia-600' },
  ]
  useEffect(() => {
    for (const t of things) anchors.current.points.set(t.id, [t.x, BENCH_Y - 0.06, 0.86])
  })
  const pick = (p: DeskPick) => {
    sfx('plant')
    onPick(p)
  }
  const thing = (i: number, children: ReactNode) => (
    <Thing x={things[i].x} hot={hot === things[i].id} onHot={(h) => (setHot(h ? things[i].id : null), (document.body.style.cursor = h ? 'pointer' : ''))} onPick={() => pick(things[i].id)}>
      {children}
    </Thing>
  )
  useEffect(() => () => void (document.body.style.cursor = ''), [])

  return (
    <Studio
      className="h-full"
      views={['front', 'shoulder', 'top']}
      view={view}
      setView={setView}
      action={move}
      anchors={anchors}
      overlay={
        <>
          {things.map((t) => (
            <button
              key={t.id}
              data-open={t.id}
              ref={(el) => {
                if (el) anchors.current.els.set(t.id, el)
                else anchors.current.els.delete(t.id)
              }}
              onClick={() => pick(t.id)}
              onPointerEnter={() => setHot(t.id)}
              onPointerLeave={() => setHot(null)}
              className={`absolute top-0 left-0 rounded-2xl bg-gradient-to-br ${t.tone} px-3 py-1.5 text-center whitespace-nowrap text-white shadow-xl ring-2 ring-white/70`}
            >
              <span className="block text-xs font-extrabold sm:text-sm">{t.title}</span>
              <span className="hidden text-[10px] font-semibold opacity-90 sm:block">{t.note}</span>
            </button>
          ))}
          <div className="pointer-events-none absolute inset-x-0 bottom-3 text-center">
            <span className="rounded-full bg-slate-900/80 px-4 py-1.5 text-xs font-bold text-white">Pick something up from your table</span>
          </div>
        </>
      }
    >
      {thing(
        0,
        <group rotation={[0, 0.12, 0]}>
          <Box s={[0.62, 0.05, 0.46]} p={[0, 0.03, 0]} c="#0f766e" />
          <Box s={[0.56, 0.07, 0.42]} p={[0.01, 0.09, 0]} c="#fffaf0" />
          <Box s={[0.62, 0.035, 0.46]} p={[0, 0.142, 0]} c="#10b981" />
          <Box s={[0.3, 0.008, 0.16]} p={[0, 0.163, -0.04]} c="#fef3c7" />
          <Box s={[0.05, 0.01, 0.2]} p={[0.18, 0.11, 0.3]} c="#ef4444" />
        </group>,
      )}
      {thing(
        1,
        <group>
          <Box s={[0.56, 0.24, 0.4]} p={[0, 0.12, 0]} c="#d97706" />
          <Box s={[0.6, 0.05, 0.44]} p={[0, 0.25, -0.2]} c="#f59e0b" r={[-1.1, 0, 0]} />
          {/* bits and pieces poking out of the box */}
          <group position={[-0.14, 0.2, 0]} scale={0.8}>
            <PartModel good="bulb" on />
          </group>
          <group position={[0.14, 0.17, 0.02]} scale={0.7}>
            <PartModel good="motor" on />
          </group>
        </group>,
      )}
      {thing(
        2,
        <group>
          <Box s={[0.6, 0.04, 0.46]} p={[0, 0.02, 0]} c="#475569" />
          {[-0.3, 0.3].map((x) => (
            <Box key={x} s={[0.03, 0.1, 0.46]} p={[x, 0.07, 0]} c="#64748b" />
          ))}
          <group position={[-0.12, 0.04, -0.02]} rotation={[0, 0, 0.5]} scale={0.8}>
            <PartModel good="bulb" />
          </group>
          <Box s={[0.36, 0.03, 0.05]} p={[0.08, 0.07, 0.1]} c="#94a3b8" r={[0, 0.7, 0]} />
          <Box s={[0.1, 0.05, 0.1]} p={[0.2, 0.07, -0.02]} c="#94a3b8" />
          <Box s={[0.3, 0.02, 0.02]} p={[0.05, 0.06, -0.14]} c="#ef4444" r={[0, -0.4, 0]} />
        </group>,
      )}
    </Studio>
  )
}
