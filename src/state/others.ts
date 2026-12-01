/**
 * How you see other players. Each player's mission is their own, so:
 *  - someone who has gone into the valley before you have opened it is out of sight (their bridge is down, yours is not);
 *  - while you are on a mission the others are faded, so they never block your view, and they step out of the
 *    picture altogether while you work a puzzle or watch a close-up.
 */
import type { Material, Mesh, Object3D } from 'three'
import { GATE_BARRIER_Z } from './world'
import { cinematic, player } from './sceneRegistry'
import { onMission, useStory, valleyOpen } from './story'

/** is this player somewhere you have not been able to get to yet? */
export const isAhead = (r: { z: number }) => r.z > GATE_BARRIER_Z + 0.6 && player.z <= GATE_BARRIER_Z + 0.6 && !valleyOpen(useStory.getState())

export const outOfSight = (r: { z: number }) => cinematic.active || !!useStory.getState().openPuzzle || isAhead(r)

const FADE = 0.38

/** fade (or restore) everything drawn for another player. Each mesh gets its own faded copy of its material */
export function ghost(root: Object3D) {
  const on = onMission(useStory.getState())
  root.traverse((o) => {
    const mesh = o as Mesh
    if (!mesh.isMesh) return
    const solid = (mesh.userData.solid as Material | Material[] | undefined) ?? mesh.material
    if (!on) {
      if (mesh.userData.solid) mesh.material = solid
      return
    }
    if (mesh.userData.solid && mesh.material === mesh.userData.faded) return
    // clothes and colours may have changed since the last copy, so copy what the mesh is wearing now
    const now = mesh.material === mesh.userData.faded ? solid : mesh.material
    const faded = (m: Material) => {
      const c = m.clone()
      c.transparent = true
      c.opacity = m.opacity * FADE
      c.depthWrite = false
      return c
    }
    mesh.userData.solid = now
    mesh.userData.faded = Array.isArray(now) ? now.map(faded) : faded(now)
    mesh.material = mesh.userData.faded
  })
}
