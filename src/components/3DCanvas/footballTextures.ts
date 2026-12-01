/** The pictures for the football and the goal nets, painted in code */
import * as THREE from 'three'

type N = [number, number, number]

/**
 * The 32 panels of a classic football (a truncated icosahedron): 12 pentagons where an icosahedron has corners and
 * 20 hexagons in the middle of its faces. Each panel is [direction, distance of its flat face from the centre].
 */
function panels() {
  const t = (1 + Math.sqrt(5)) / 2
  const corners: N[] = []
  for (const a of [-1, 1]) for (const b of [-t, t]) corners.push([0, a, b], [a, b, 0], [b, 0, a])
  const unit = ([x, y, z]: N): N => {
    const l = Math.hypot(x, y, z)
    return [x / l, y / l, z / l]
  }
  const gap = (p: N, q: N) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])
  const faces: N[] = []
  // every three corners that are all one edge (length 2) apart make a face
  for (let i = 0; i < 12; i++)
    for (let j = i + 1; j < 12; j++)
      for (let k = j + 1; k < 12; k++)
        if ([gap(corners[i], corners[j]), gap(corners[j], corners[k]), gap(corners[i], corners[k])].every((d) => Math.abs(d - 2) < 0.01))
          faces.push([corners[i][0] + corners[j][0] + corners[k][0], corners[i][1] + corners[j][1] + corners[k][1], corners[i][2] + corners[j][2] + corners[k][2]])
  return [...corners.map((c) => ({ n: unit(c), d: 2.3274, dark: true })), ...faces.map((f) => ({ n: unit(f), d: 2.2673, dark: false }))]
}

/**
 * The ball's colour and its stitched grooves. Every pixel is worked out from the point on the sphere it covers, so the
 * panels keep their true shape everywhere, including at the top and bottom.
 */
export function ballTextures() {
  const W = 1024
  const H = 512
  const make = () => {
    const c = document.createElement('canvas')
    c.width = W
    c.height = H
    return c
  }
  const colour = make()
  const relief = make()
  const cg = colour.getContext('2d')!
  const rg = relief.getContext('2d')!
  const ci = cg.createImageData(W, H)
  const ri = rg.createImageData(W, H)
  const list = panels()
  const smooth = (a: number, b: number, x: number) => {
    const k = Math.max(0, Math.min(1, (x - a) / (b - a)))
    return k * k * (3 - 2 * k)
  }
  for (let y = 0; y < H; y++) {
    const phi = ((y + 0.5) / H) * Math.PI
    const sin = Math.sin(phi)
    const uy = Math.cos(phi)
    for (let x = 0; x < W; x++) {
      const theta = ((x + 0.5) / W) * Math.PI * 2
      const ux = -Math.cos(theta) * sin
      const uz = Math.sin(theta) * sin
      let best = -9
      let next = -9
      let panel = list[0]
      for (const p of list) {
        const s = (ux * p.n[0] + uy * p.n[1] + uz * p.n[2]) / p.d
        if (s > best) {
          next = best
          best = s
          panel = p
        } else if (s > next) next = s
      }
      // how far this point is from the edge of its panel
      const edge = best - next
      const seam = 1 - smooth(0.0016, 0.0042, edge)
      const base = panel.dark ? [24, 28, 38] : [250, 250, 247]
      const at = (y * W + x) * 4
      for (let k = 0; k < 3; k++) ci.data[at + k] = base[k] * (1 - seam) + [92, 96, 108][k] * seam
      ci.data[at + 3] = 255
      // each panel puffs out a little between its stitched seams
      const puff = 90 + 165 * Math.sqrt(smooth(0, 0.022, edge))
      ri.data[at] = ri.data[at + 1] = ri.data[at + 2] = puff
      ri.data[at + 3] = 255
    }
  }
  cg.putImageData(ci, 0, 0)
  rg.putImageData(ri, 0, 0)
  const map = new THREE.CanvasTexture(colour)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 8
  const bump = new THREE.CanvasTexture(relief)
  return { map, bump }
}

/** square netting, repeated to cover a panel `w` wide and `h` high with squares of the same size everywhere */
export function netTexture(w: number, h: number, square = 0.17) {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')!
  g.strokeStyle = '#ffffff'
  g.lineWidth = 7
  g.strokeRect(0, 0, 64, 64)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(w / square, h / square)
  t.anisotropy = 8
  return t
}
