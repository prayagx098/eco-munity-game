/** A turntable view of a finished project that you can try out before it goes to the Maker Yard */
import { useEffect, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { ACT_LABEL, evalRules, type Act, type Program, type ProjectDef } from '../../state/projects'
import { sfx } from '../../audio/audio'
import { YardModel, type Live } from './YardModel'

/** a few situations to try it in, taken from its tests */
function situations(def: ProjectDef, prog: Program): { say: string; acts: Act[] }[] {
  if (def.tests) {
    const seen = new Set<string>()
    return def.tests
      .map((t) => ({ say: t.say, acts: evalRules(prog, t.s) }))
      .filter((t) => !seen.has(t.acts.join()) && !!seen.add(t.acts.join()))
      .slice(0, 4)
  }
  const then = prog.rules[0]?.then
  return [
    { say: 'Switch on', acts: then && then !== 'off' ? [then] : [] },
    { say: 'Switch off', acts: [] },
  ]
}

function Sun({ live }: { live: React.RefObject<Live> }) {
  useFrame(({ clock }) => {
    live.current.sun = Math.sin(clock.elapsedTime * 0.5) * 60
  })
  return null
}

export function Preview3D({ def, prog, className = '' }: { def: ProjectDef; prog: Program; className?: string }) {
  const list = situations(def, prog)
  const first = Math.max(0, list.findIndex((s) => s.acts.length))
  const [at, setAt] = useState(first)
  const live = useRef<Live>({ acts: [], sun: 0 })
  const acts = list[at]?.acts ?? []
  useEffect(() => {
    live.current.acts = acts
    if (acts.includes('beep')) sfx('bell')
  })
  return (
    <div className={`relative overflow-hidden bg-gradient-to-b from-slate-800 to-slate-950 ${className}`} data-preview>
      <Canvas camera={{ position: [1.7, 2.1, 3.1], fov: 40 }} dpr={[1, 1.75]}>
        <hemisphereLight args={['#ffffff', '#475569', 1.3]} />
        <directionalLight position={[2, 4, 3]} intensity={1.4} />
        <Sun live={live} />
        <YardModel def={def} live={live} />
        <OrbitControls target={[0, 0.7, 0]} autoRotate autoRotateSpeed={1.4} enablePan={false} minDistance={2} maxDistance={6} maxPolarAngle={1.5} />
      </Canvas>
      <div className="absolute inset-x-0 top-2 px-2 text-center text-[11px] font-bold text-white/80">{acts.length ? acts.map((a) => ACT_LABEL[a]).join(' + ') : 'Waiting…'} · drag to turn</div>
      <div className="absolute inset-x-0 bottom-2 flex flex-wrap justify-center gap-1.5 px-2">
        {list.map((s, i) => (
          <button key={s.say} onClick={() => setAt(i)} className={`rounded-full px-3 py-1 text-[11px] font-extrabold ${i === at ? 'bg-amber-300 text-slate-900' : 'bg-white/15 text-white hover:bg-white/25'}`}>
            {s.say}
          </button>
        ))}
      </div>
    </div>
  )
}
