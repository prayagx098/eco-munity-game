import { CHEM_HALL, PHYSICS_HALL } from '../../state/halls'
import { memo, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useGame } from '../../state/gameStore'
import { BIN_DEFS } from '../../state/gameData'
import { storySite, type Marker } from '../../state/storySites'
import { useStory, valleyOpen } from '../../state/story'
import { isAhead } from '../../state/others'
import { findRoute } from '../../state/route'
import { iconKey, iconUrl } from '../../icons'
import { npcPositions, player, remotePlayers, view } from '../../state/sceneRegistry'
import {
  BARN,
  BEACH,
  LEARNING_CORNER,
  SEA,
  BIN_SLOTS,
  SCHOOL_BUILDING,
  GARDEN_PLOTS,
  HOUSES,
  PATHS,
  POND,
  ECO_HUB,
  RIVER,
  ROAD_W,
  ROAD_X,
  ROADS_EW,
  SCHOOL_E,
  SCHOOL_FIELD,
  SCHOOL_S,
  SCHOOL_W,
  SCHOOL_WALLS,
  HEAPS,
  STANDS,
  TAPS,
  WORLD_HALF,
  WORLD_MAX_Z,
  ROAD_SOUTH,
  FOUNTAIN,
  LIBRARY_WALLS,
  SUNWATCH_STONES,
  STONE_HEADS,
  VILLAGE_HOUSES,
  houseWalls,
  OBELISKS,
  TEMPLE,
  TEMPLE_BASE,
  RUIN_BACKDROPS,
  ARCHAEOLOGY,
  VALLEY_TRAILS,
  VALLEY_TREES,
  ZONES,
  type Rect,
} from '../../state/world'

/** half the width and height of the corner map, in map units, and how far in from its edge a far marker waits */
const MINI = { w: 22, h: 15, edge: 2.6 }

/**
 * Turns the corner map under you so that the way you face is always up, like a car's navigator. Your arrow stays
 * still; the town, the route and the markers move round it. Runs every frame, without redrawing the map itself.
 */
function useTurningMap(on: boolean, k: number) {
  const svg = useRef<SVGSVGElement>(null)
  const heading = useRef<number | null>(null)
  const apply = useCallback(
    (dt: number) => {
      const root = svg.current
      if (!root) return
      // glide round the short way, so quick turns of your character do not make the map jerk
      if (heading.current === null) heading.current = player.heading
      const diff = Math.atan2(Math.sin(player.heading - heading.current), Math.cos(player.heading - heading.current))
      heading.current += diff * Math.min(1, dt * 7)
      const h = heading.current
      // which way you face on the flat map before it is turned, and the turn that brings that to the top
      const turn = -Math.PI / 2 - Math.atan2(Math.sin(h) + Math.cos(h), Math.sin(h) - Math.cos(h))
      const sx = k * (player.x - player.z)
      const sy = k * (player.x + player.z)
      root.querySelector('[data-world]')?.setAttribute('transform', `rotate(${(turn * 180) / Math.PI}) translate(${-sx} ${-sy})`)
      const cos = Math.cos(turn)
      const sin = Math.sin(turn)
      for (const pin of root.querySelectorAll<SVGGElement>('[data-pin]')) {
        const x = Number(pin.dataset.x)
        const z = Number(pin.dataset.z)
        const mx = k * (x - z) - sx
        const my = k * (x + z) - sy
        const dx = mx * cos - my * sin
        const dy = mx * sin + my * cos
        // a marker that is off the map waits at its edge, pointing the way
        const fit = Math.min(1, (MINI.w - MINI.edge) / Math.max(Math.abs(dx), 1e-6), (MINI.h - MINI.edge) / Math.max(Math.abs(dy), 1e-6))
        pin.setAttribute('transform', `translate(${dx * fit} ${dy * fit})`)
      }
    },
    [k],
  )
  // straight after each redraw, so nothing is ever shown out of place
  useLayoutEffect(() => {
    if (on) apply(0)
  })
  useEffect(() => {
    if (!on) return
    let last = performance.now()
    let id = requestAnimationFrame(function frame(now) {
      apply(Math.min(0.1, (now - last) / 1000))
      last = now
      id = requestAnimationFrame(frame)
    })
    return () => cancelAnimationFrame(id)
  }, [on, apply])
  return svg
}

const R = (r: Rect, fill: string, key?: string | number, opacity = 1) => (
  <rect key={key} x={r.x0} y={r.z0} width={r.x1 - r.x0} height={r.z1 - r.z0} fill={fill} opacity={opacity} />
)

/** Ticks a few times a second so live positions (player, NPCs) refresh */
function useTicker(ms = 250) {
  const [, force] = useState(0)
  useEffect(() => {
    const id = setInterval(() => force((n) => n + 1), ms)
    return () => clearInterval(id)
  }, [ms])
}

/** the walkable route to the marker, worked out again only when you or the marker have moved */
let routeMemo = { key: '', path: '' }
function routeTo(goal: Marker | null) {
  if (!goal) return ''
  const open = valleyOpen(useStory.getState()) ? 'open' : 'shut'
  const key = `${Math.round(player.x / 3)},${Math.round(player.z / 3)},${Math.round(goal.x / 3)},${Math.round(goal.z / 3)},${open}`
  if (key !== routeMemo.key) routeMemo = { key, path: findRoute(player, goal, open).map((p) => p.join(',')).join(' ') }
  return routeMemo.path
}

/** a map blip, GTA style: a round badge with a letter or picture */
function Blip({ x, y, size, marker, main }: { x: number; y: number; size: number; marker: Marker; main: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`} data-blip={main ? 'main' : 'other'}>
      {main && <circle r={size * 1.45} fill="#facc15" opacity={0.35} className="animate-pulse" />}
      <circle r={size} fill={main ? '#facc15' : '#fef9c3'} stroke="#1c1917" strokeWidth={size * 0.2} />
      {iconKey(marker.icon) ? (
        <image href={iconUrl(iconKey(marker.icon)!)} x={-size * 0.82} y={-size * 0.82} width={size * 1.64} height={size * 1.64} />
      ) : (
        <text textAnchor="middle" dominantBaseline="central" fontSize={size * 1.2} fontWeight={900} fill="#1c1917">
          {marker.icon}
        </text>
      )}
    </g>
  )
}

/** The parts of the map that never change, drawn once */
const MapStatic = memo(function MapStatic({ dot }: { dot: number }) {
  const W = WORLD_HALF
  return (
    <>
        <rect x={-W - 1} y={-W - 1} width={W * 2 + 2} height={W + 92} fill="#86d45a" rx={2} />
        {/* The Ancient Valley southern expansion ground */}
        <rect x={-W - 1} y={91} width={W * 2 + 2} height={WORLD_MAX_Z - 90} fill="#62b33e" rx={2} />
        {/* Canyon gorge chasm */}
        <rect x={-W} y={84} width={W - 3.5} height={7} fill="#1e293b" />
        <rect x={3.5} y={84} width={W - 3.5} height={7} fill="#1e293b" />
        {/* Canyon Arch bridge */}
        <rect x={-3.5} y={82} width={7} height={14} fill="#a8a29e" />
        {/* the valley trails and old forest */}
        {VALLEY_TRAILS.map((line, i) => (
          <polyline key={i} points={line.map((p) => p.join(',')).join(' ')} fill="none" stroke="#e7e5e4" strokeWidth={1.6} strokeLinecap="round" />
        ))}
        {VALLEY_TREES.map((t, i) => (
          <circle key={i} cx={t.x} cy={t.z} r={t.kind === 0 ? 1.6 : 1} fill="#2f6b2a" />
        ))}
        {/* the Archaeology Centre */}
        {R(ARCHAEOLOGY, '#b45309')}
        {/* Hall of Gears */}
        <rect x={-36} y={125} width={14} height={12} fill="#64748b" rx={1} />
        {/* the lost city and the forgotten places in town */}
        <rect x={TEMPLE[0] - TEMPLE_BASE / 2} y={TEMPLE[1] - TEMPLE_BASE * 0.35} width={TEMPLE_BASE} height={TEMPLE_BASE * 0.7} fill="#a8a29e" stroke="#57534e" strokeWidth={1} />
        {STONE_HEADS.map(([x, z, size]) => (
          <circle key={`${x}${z}`} cx={x} cy={z} r={1.6 * size} fill="#8f877f" />
        ))}
        {OBELISKS.map(([x, z]) => (
          <rect key={`${x}${z}`} x={x - 0.7} y={z - 0.7} width={1.4} height={1.4} fill="#d97706" />
        ))}
        {[...VILLAGE_HOUSES.flatMap(houseWalls), ...LIBRARY_WALLS].map((r, i) => R(r, '#78716c', `old${i}`))}
        {RUIN_BACKDROPS.map((b) => (
          <rect key={b.kind} x={b.x - b.w / 2} y={b.z - 0.7} width={b.w} height={1.4} fill="#78716c" />
        ))}
        {SUNWATCH_STONES.map(([x, z]) => (
          <circle key={`${x}${z}`} cx={x} cy={z} r={0.8} fill="#78716c" />
        ))}
        {/* the sea cave */}
        <rect x={46} y={20} width={2.5} height={7} fill="#57534e" />
        {/* Sunken Sanctuary Solarium */}
        <circle cx={0} cy={174} r={10} fill="#475569" stroke="#f59e0b" strokeWidth={0.6} />
        <rect x={-45} y={-W} width={16} height={W + ROAD_SOUTH} fill="#c9e8a8" />
        {/* water */}
        <rect x={-W} y={RIVER.z0} width={W * 2} height={RIVER.z1 - RIVER.z0} fill="#3fa9e0" />
        <circle cx={POND.x} cy={POND.z} r={POND.r} fill="#3fa9e0" />
        <rect x={BEACH.x0} y={BEACH.z0} width={BEACH.x1 - BEACH.x0} height={BEACH.z1 - BEACH.z0} fill="#f2dc9b" />
        <rect x={SEA.x0} y={SEA.z0} width={SEA.x1 - SEA.x0} height={SEA.z1 - SEA.z0} fill="#3fa9e0" />
        {R(LEARNING_CORNER, '#b9773e')}
        {R(CHEM_HALL, '#0891b2')}
        {R(PHYSICS_HALL, '#c2410c')}
        {/* road + paths */}
        <rect x={ROAD_X - ROAD_W / 2} y={-W} width={ROAD_W} height={W + ROAD_SOUTH} fill="#55565e" />
        {ROADS_EW.map((r) => (
          <rect key={r.z} x={-W} y={r.z - ROAD_W / 2} width={W * 2} height={ROAD_W} fill="#55565e" />
        ))}
        {PATHS.map((p, i) => R(p, '#f1eff3', i))}
        <circle cx={FOUNTAIN[0]} cy={FOUNTAIN[1]} r={1.5} fill="#38bdf8" stroke="#fff" strokeWidth={0.4} />
        <rect x={-2.4} y={RIVER.z0} width={4.8} height={RIVER.z1 - RIVER.z0} fill="#b9773e" />
        {/* buildings */}
        {R(SCHOOL_BUILDING, '#2563eb')}
        {R(SCHOOL_FIELD, '#4fb847')}
        {[SCHOOL_S, SCHOOL_W, SCHOOL_E, ...SCHOOL_WALLS].map((r, i) => R(r, '#2563eb', `sc${i}`))}
        {R(ECO_HUB, "#047857")}
        {R(BARN, '#dc2626')}
        {/* bins */}
        {BIN_SLOTS.map((b) => (
          <circle key={b.id} cx={b.x} cy={b.z} r={0.7 * dot} fill={BIN_DEFS[b.kind].color} stroke="#fff" strokeWidth={0.2} />
        ))}
    </>
  )
})

/**
 * Top-down town map. The full map is turned 45° to match what you see on screen; the corner map turns with you.
 * Shared by the corner mini-map and the full-screen map (M).
 */
function MapSvg({ big }: { big?: boolean }) {
  useTicker(big ? 200 : 400)
  const s = useGame()
  const W = WORLD_HALF
  const k = 0.72
  const viewBox = big ? '-254 -157 408 408' : `${-MINI.w} ${-MINI.h} ${MINI.w * 2} ${MINI.h * 2}`
  const svg = useTurningMap(!big, k)
  const goal = storySite.beacon
  const route = routeTo(goal)
  /** a mission marker, drawn upright. On the corner map the turning code puts it in place */
  const pin = (m: Marker, size: number, main: boolean, key: number | string) =>
    big ? (
      <Blip key={key} x={k * (m.x - m.z)} y={k * (m.x + m.z)} size={size} marker={m} main={main} />
    ) : (
      <g key={key} data-pin data-x={m.x} data-z={m.z}>
        <Blip x={0} y={0} size={size} marker={m} main={main} />
      </g>
    )
  const thirsty = GARDEN_PLOTS.filter((p) => s.plots[p.id] >= 60)
  const dot = big ? 1.8 : 1.4
  return (
    <svg ref={svg} viewBox={viewBox} className="block h-full w-full">
      <g data-world>
      <g transform={`matrix(${k},${k},${-k},${k},0,0)`}>
        <MapStatic dot={dot} />
        {HOUSES.map((h) => (
          <rect key={h.id} x={h.x - 1.7} y={h.z - 2.5} width={3.4} height={5} fill={s.lights[h.id] ? '#facc15' : '#e08b6b'} />
        ))}
        {GARDEN_PLOTS.map((p) => R(p, s.plots[p.id] >= 60 ? '#60a5fa' : '#7a4a24', p.id))}
        {/* activity markers */}
        {s.saplings.filter((p) => !p.planted).map((p) => (
          <circle key={p.id} cx={p.x} cy={p.z} r={0.9 * dot} fill="#a3e635" stroke="#14532d" strokeWidth={0.3} />
        ))}
        {thirsty.map((p) => (
          <circle key={p.id} cx={(p.x0 + p.x1) / 2} cy={(p.z0 + p.z1) / 2} r={1 * dot} fill="#38bdf8" stroke="#fff" strokeWidth={0.3} />
        ))}
        {TAPS.filter((t) => s.leaks[t.id]).map((t) => (
          <circle key={t.id} cx={t.x} cy={t.z} r={0.9 * dot} fill="#22d3ee" stroke="#fff" strokeWidth={0.3} />
        ))}
        {HEAPS.filter((h) => s.heaps[h.id]).map((h) => (
          <circle key={h.id} cx={h.x} cy={h.z} r={0.9 * dot} fill="#92400e" stroke="#fff" strokeWidth={0.3} />
        ))}
        {STANDS.map((st) => (
          <rect key={st.id} x={st.x - 0.7 * dot} y={st.z - 0.7 * dot} width={1.4 * dot} height={1.4 * dot} fill="#8b5cf6" stroke="#fff" strokeWidth={0.25} />
        ))}
        {s.coins.map((c) => (
          <circle key={c.id} cx={c.x} cy={c.z} r={0.55 * dot} fill="#fbbf24" />
        ))}
        {s.trash.map((t) => (
          <circle key={t.id} cx={t.x} cy={t.z} r={0.6 * dot} fill="#ef4444" stroke="#fff" strokeWidth={0.2} />
        ))}
        {/* people */}
        {[...npcPositions.entries()].map(([id, n]) =>
          n.kind === 'villager' && !big ? null : (
            <circle key={id} cx={n.x} cy={n.z} r={0.7 * dot} fill={n.color} stroke="#fff" strokeWidth={0.35} />
          ),
        )}
        {/* real players in other tabs */}
        {[...remotePlayers.entries()].map(([id, r]) =>
          s.remotes[id] && !isAhead(r) ? (
            <g key={id} transform={`translate(${r.x} ${r.z}) rotate(${(-r.heading * 180) / Math.PI})`}>
              <path d={`M0 ${2 * dot} L${-1.3 * dot} ${-1.2 * dot} L0 ${-0.5 * dot} L${1.3 * dot} ${-1.2 * dot} Z`} fill="#22d3ee" stroke="#0e7490" strokeWidth={0.35} />
            </g>
          ) : null,
        )}
        {/* the way to the mission marker */}
        {route && <polyline points={route} fill="none" stroke="#a855f7" strokeWidth={big ? 2.6 : 1.6} strokeLinecap="round" strokeLinejoin="round" opacity={0.9} />}
        {/* you, on the full map (which stays still) */}
        {big && (
          <g transform={`translate(${player.x} ${player.z}) rotate(${(-player.heading * 180) / Math.PI})`}>
            <path d={`M0 ${2.2 * dot} L${-1.5 * dot} ${-1.4 * dot} L0 ${-0.6 * dot} L${1.5 * dot} ${-1.4 * dot} Z`} fill="#facc15" stroke="#1e1b4b" strokeWidth={0.4} />
          </g>
        )}
      </g>
      </g>
      {/* you, on the corner map: always in the middle, always pointing up */}
      {!big && <path data-you d="M0 -3.1 L2.2 2 L0 .9 L-2.2 2 Z" fill="#facc15" stroke="#1e1b4b" strokeWidth={0.55} strokeLinejoin="round" />}
      {/* mission markers, drawn upright on top of everything */}
      {storySite.others.map((m, i) => (big || m.icon === '?' || m.icon === 'A') && pin(m, big ? 5 : 1.9, false, i))}
      {goal && pin(goal, big ? 7 : 2.4, true, 'goal')}
      {/* the corner map turns, so it shows where north is (the top of the town) */}
      {!big && (
        <g data-pin data-x={player.x} data-z={player.z - 4000}>
          <circle r={2.1} fill="#0f172a" opacity={0.85} />
          <text textAnchor="middle" dominantBaseline="central" fontSize={2.7} fontWeight={900} fill="#f8fafc">
            N
          </text>
        </g>
      )}
      {/* zone labels (drawn un-rotated so text stays upright) */}
      {big &&
        ZONES.map((z) => {
          const cx = (Math.max(z.x0, -W) + Math.min(z.x1, W)) / 2
          const cz = (Math.max(z.z0, -W) + Math.min(z.z1, WORLD_MAX_Z)) / 2
          const sx = k * (cx - cz)
          const sy = k * (cx + cz)
          const seen = s.visitedZones.includes(z.id)
          // places you have not found yet stay a secret
          return (
            <g key={z.id} opacity={seen ? 1 : 0.55}>
              <image href={iconUrl(iconKey(seen ? z.emoji : '❔') ?? '❔')} x={sx - 6} y={sy - (seen ? 17 : 8)} width={12} height={12} />
              {seen && (
                <text x={sx} y={sy + 3} textAnchor="middle" fontSize={9} fontWeight={800} fill="#1e1b4b" stroke="#fff" strokeWidth={2.2} paintOrder="stroke">
                  {z.name}
                </text>
              )}
            </g>
          )
        })}
    </svg>
  )
}

/** what the marker is and how far away, under the corner map */
function MarkerLabel() {
  useTicker(500)
  const goal = storySite.beacon
  if (!goal) return null
  const metres = Math.round(Math.hypot(goal.x - player.x, goal.z - player.z))
  return (
    <div className="flex max-w-20 items-center gap-1 px-0.5 pt-1 text-[9px] font-bold text-amber-200 sm:max-w-36 sm:text-[10px] md:max-w-44" data-testid="mission-marker">
      <span className="min-w-0 flex-1 truncate">
        {goal.icon} {goal.label}
      </span>
      <span className="shrink-0 tabular-nums text-white">{metres} m</span>
    </div>
  )
}

export function MiniMap() {
  const toggle = useGame((s) => s.toggleBigMap)
  return (
    <div className="glass relative overflow-hidden p-1 sm:p-1.5 shadow-lg">
      <button
        onClick={() => toggle(true)}
        className="block h-16 w-20 sm:h-24 sm:w-36 md:h-28 md:w-44 overflow-hidden rounded-lg sm:rounded-xl bg-sky-200 transition-transform active:scale-95"
        title="Open map (M)"
      >
        <MapSvg />
      </button>

      {/* Mini zoom controls (visible on sm+) */}
      <div className="hidden sm:flex absolute top-2 right-2 flex-col gap-1">
        {[
          ['+', 1.15],
          ['−', 1 / 1.15],
        ].map(([t, f]) => (
          <button
            key={t as string}
            onClick={() => (view.zoom = Math.min(view.maxZoom, Math.max(view.minZoom, view.zoom * (f as number))))}
            className="flex h-5 w-5 sm:h-6 sm:w-6 items-center justify-center rounded-lg bg-slate-900/55 text-xs sm:text-base leading-none font-medium text-white backdrop-blur hover:bg-slate-900/75"
          >
            {t}
          </button>
        ))}
      </div>

      {/* Map expand indicator badge for mobile */}
      <div className="sm:hidden absolute bottom-1 right-1 flex h-4 w-4 items-center justify-center rounded bg-slate-900/65 text-[9px] text-white pointer-events-none">
        ⤢
      </div>

      <MarkerLabel />

      <div className="hidden sm:flex justify-center gap-2 pt-1 pb-0.5 text-[9px] sm:text-[10px] font-medium text-white/70">
        <span>▲ you</span>
        <span className="text-red-300">● litter</span>
        <span>M · full map</span>
      </div>
    </div>
  )
}

const LEGEND = [
  ['#facc15', '▲ You'],
  ['#22d3ee', '▲ Other players'],
  ['#ef4444', 'Litter'],
  ['#a3e635', 'Tree spot'],
  ['#38bdf8', 'Thirsty garden'],
  ['#22d3ee', 'Leaking tap'],
  ['#facc15', 'Wasted lights (yellow house)'],
  ['#fbbf24', 'Eco-coin'],
  ['#facc15', 'Mission marker'],
  ['#a855f7', 'Route to the marker'],
]

export function BigMap() {
  const open = useGame((s) => s.bigMap)
  const toggle = useGame((s) => s.toggleBigMap)
  const visited = useGame((s) => s.visitedZones.length)
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="pointer-events-auto absolute inset-0 z-40 flex items-center justify-center bg-indigo-950/50 p-3 sm:p-4 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => toggle(false)}>
          <motion.div initial={{ scale: 0.94 }} animate={{ scale: 1 }} className="hud-card flex w-[min(96vw,68rem)] max-h-[92vh] overflow-y-auto flex-col gap-3 p-3.5 sm:p-4 md:flex-row rounded-2xl sm:rounded-3xl shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="aspect-square max-h-[86vh] min-h-[14rem] flex-1 overflow-hidden rounded-xl sm:rounded-2xl bg-sky-200">
              <MapSvg big />
            </div>
            <div className="w-full shrink-0 md:w-48 text-xs sm:text-sm">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <h2 className="text-base sm:text-lg font-bold">Town Map</h2>
                <button onClick={() => toggle(false)} className="flex h-6 w-6 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100">✕</button>
              </div>
              <div className="mt-1.5 text-xs font-semibold text-slate-500">
                Explored {visited}/{ZONES.length} zones
              </div>
              <ul className="mt-2.5 space-y-1 text-xs font-semibold">
                {LEGEND.map(([c, t]) => (
                  <li key={t} className="flex items-center gap-1.5">
                    <span className="h-3 w-3 shrink-0 rounded-full ring-1 ring-white" style={{ background: c }} />
                    <span className="truncate">{t}</span>
                  </li>
                ))}
                {Object.values(BIN_DEFS).map((b) => (
                  <li key={b.kind} className="flex items-center gap-1.5">
                    <span className="h-3 w-3 shrink-0 rounded-full ring-1 ring-white" style={{ background: b.color }} />
                    <span className="truncate">{b.label} bin</span>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-[11px] text-slate-400">Tap anywhere outside to close.</p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
