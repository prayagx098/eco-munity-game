/**
 * The two walk-in halls north of the road: the Chemistry Research Centre and the Physics Lab. Each is a closed
 * building with twelve numbered trial tables; a teacher sits at the far wall of one, and a professor keeps the
 * parts counter at the far wall of the other. Pure layout, shared by the world, the game and the pictures.
 */
export type HallId = 'chem' | 'physics'
export interface Hall {
  id: HallId
  name: string
  x0: number
  x1: number
  z0: number
  z1: number
}
interface Box {
  x0: number
  x1: number
  z0: number
  z1: number
}

export const CHEM_HALL: Hall = { id: 'chem', name: 'Chemistry Research Centre', x0: 11, x1: 37, z0: -88, z1: -58 }
export const PHYSICS_HALL: Hall = { id: 'physics', name: 'Physics Lab', x0: 41, x1: 67, z0: -88, z1: -58 }
export const HALLS = [CHEM_HALL, PHYSICS_HALL]
export const DOOR_HALF = 2.5
export const WALL_T = 0.5

export const middle = (h: Hall) => (h.x0 + h.x1) / 2
export const hallAt = (x: number, z: number): Hall | undefined => HALLS.find((h) => x > h.x0 && x < h.x1 && z > h.z0 && z < h.z1 - 0.1)

export const TABLE = { w: 3.2, d: 1.2 }
export interface Table {
  n: number
  x: number
  z: number
  /** where you stand to work at it */
  stand: [number, number]
}
/** four across with a wide aisle down the middle, three rows deep; table 1 is by the door */
export const tables = (h: Hall): Table[] =>
  [-65.5, -72, -78.5].flatMap((z, row) => [-9.2, -3.9, 3.9, 9.2].map((dx, col) => ({ n: row * 4 + col + 1, x: middle(h) + dx, z, stand: [middle(h) + dx, z + 1.35] as [number, number] })))

export const TEACHER = { id: 'teacher', name: 'Dr. Iyer', x: middle(CHEM_HALL), z: -86, deskZ: -84.8, talk: [middle(CHEM_HALL), -83.2] as [number, number] }
export const PROFESSOR = { id: 'professor', name: 'Professor Volt', x: middle(PHYSICS_HALL), z: -86.1 }
/** counter 2: where it stands, and where you stand to use it */
export const PARTS_COUNTER = { id: 2 as const, x: middle(PHYSICS_HALL), z: -84.6, standZ: -82.8, name: 'Electronics & Parts', emoji: '🔌', color: '#2563eb' }
export const PARTS_STAND: Box = { x0: PARTS_COUNTER.x - 1.3, x1: PARTS_COUNTER.x + 1.3, z0: PARTS_COUNTER.standZ - 0.9, z1: PARTS_COUNTER.standZ + 0.9 }

const box = (cx: number, cz: number, w: number, d: number): Box => ({ x0: cx - w / 2, x1: cx + w / 2, z0: cz - d / 2, z1: cz + d / 2 })

/** what you cannot walk through: the outside walls (with a doorway in the front one) and the furniture */
export const HALL_SOLIDS: Box[] = [
  ...HALLS.flatMap((h) => [
    { x0: h.x0, x1: h.x1, z0: h.z0, z1: h.z0 + WALL_T },
    { x0: h.x0, x1: h.x0 + WALL_T, z0: h.z0, z1: h.z1 },
    { x0: h.x1 - WALL_T, x1: h.x1, z0: h.z0, z1: h.z1 },
    { x0: h.x0, x1: middle(h) - DOOR_HALF, z0: h.z1 - WALL_T, z1: h.z1 },
    { x0: middle(h) + DOOR_HALF, x1: h.x1, z0: h.z1 - WALL_T, z1: h.z1 },
    ...tables(h).map((t) => box(t.x, t.z, TABLE.w, TABLE.d)),
  ]),
  box(TEACHER.x, TEACHER.deskZ, 3.6, 1.1),
  box(PARTS_COUNTER.x, PARTS_COUNTER.z, 3, 1.4),
]

/** hall metres → bench metres: a hall table top (1.02) sits at the height of the close-up bench (0.78) */
export const BENCH_SCALE = 0.78 / 1.02
/** where the close-up camera sits and looks when you take your seat, in bench metres */
export const SEAT = { eye: [0, 1.95, 2.55], look: [0, 0.95, 0], fov: 42 } as const

/** the same point out in the hall, so the town camera can fly to exactly where the close-up begins */
export const benchToHall = (table: { x: number; z: number }, [x, y, z]: readonly [number, number, number]): [number, number, number] => [table.x - x / BENCH_SCALE, y / BENCH_SCALE, table.z - (z - 0.34) / BENCH_SCALE]
