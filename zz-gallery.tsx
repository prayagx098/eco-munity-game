import { createRoot } from 'react-dom/client'
import { Canvas } from '@react-three/fiber'
import { Text, OrthographicCamera } from '@react-three/drei'
import { PROJECTS } from './src/state/projects'
import { YardModel, type Live } from './src/components/studio/YardModel'

const page = Number(new URLSearchParams(location.search).get('page') ?? 0)
const list = PROJECTS.slice(page * 25, page * 25 + 25)
createRoot(document.getElementById('root')!).render(
  <Canvas>
    <color attach="background" args={['#cbd5e1']} />
    <OrthographicCamera makeDefault position={[0, 20, 30]} zoom={135} onUpdate={(c) => c.lookAt(0, 0, 0)} />
    <hemisphereLight args={['#ffffff', '#475569', 1.3]} />
    <directionalLight position={[2, 4, 3]} intensity={1.3} />
    {list.map((p, i) => {
      const x = ((i % 5) - 2) * 2.3
      const z = (Math.floor(i / 5) - 2) * 2.9
      const acts = p.tests ? (p.tests.find((t) => t.expect.length)?.expect ?? []) : [p.solution.rules[0].then as never]
      const live = { current: { acts, sun: 30 } as Live }
      return (
        <group key={p.id} position={[x, 0, z]}>
          <YardModel def={p} live={live} />
          <Text position={[0, 0.05, 1.05]} rotation={[-0.6, 0, 0]} fontSize={0.19} color="#0f172a">{p.name}</Text>
        </group>
      )
    })}
  </Canvas>,
)
