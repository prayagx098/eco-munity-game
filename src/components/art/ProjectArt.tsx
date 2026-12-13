/** A picture of each project: the thing it makes, standing in the place it is used */
import type { ReactNode } from 'react'
import type { ProjectDef } from '../../state/projects'
import { PartArt } from './PartArt'

const INK = '#334155'
const dots = (pts: number[][], r: number, fill: string) => pts.map(([x, y]) => <circle key={`${x},${y}`} cx={x} cy={y} r={r} fill={fill} />)
const glow = (x: number, y: number, r: number, c = '#fde047') => (
  <>
    <circle cx={x} cy={y} r={r * 1.7} fill={c} opacity="0.22" />
    <circle cx={x} cy={y} r={r * 1.2} fill={c} opacity="0.35" />
  </>
)
const rays = (d: string, c = '#fbbf24') => <path d={d} stroke={c} strokeWidth="3" strokeLinecap="round" fill="none" />
const bulb = (x: number, y: number, r: number, c = '#fef08a') => (
  <>
    {glow(x, y, r, c)}
    <circle cx={x} cy={y} r={r} fill={c} />
    <rect x={x - r / 2} y={y + r - 2} width={r} height={r * 0.7} rx="2" fill="#94a3b8" />
  </>
)
const fanHead = (x: number, y: number, r: number) => (
  <>
    <circle cx={x} cy={y} r={r} fill="#f8fafc" opacity="0.55" stroke="#64748b" strokeWidth="2" />
    {[25, 115, 205, 295].map((a) => (
      <path key={a} d={`M${x} ${y}c${-r * 0.4} ${-r * 0.3} ${-r * 0.26} ${-r * 0.87} ${r * 0.1} ${-r * 0.83}s${r * 0.3} ${r * 0.57} ${-r * 0.1} ${r * 0.83}Z`} fill="#0ea5e9" transform={`rotate(${a} ${x} ${y})`} />
    ))}
    <circle cx={x} cy={y} r={r * 0.2} fill="#1e293b" />
  </>
)
const siren = (x: number, y: number) => (
  <>
    {rays(`M${x - 24} ${y - 14}l-10-5M${x - 24} ${y}h-12M${x + 24} ${y - 14}l10-5M${x + 24} ${y}h12`, '#f87171')}
    <path d={`M${x - 14} ${y + 6}v-14a14 14 0 0 1 28 0v14Z`} fill="#ef4444" />
    <rect x={x - 19} y={y + 5} width="38" height="9" rx="3" fill={INK} />
    <path d={`M${x - 7} ${y - 9}q2-6 8-7`} stroke="#fecaca" strokeWidth="3" fill="none" strokeLinecap="round" />
  </>
)
const sound = (x: number, y: number, c = '#7c3aed') => rays(`M${x + 6} ${y - 9}q8 9 0 18M${x + 13} ${y - 15}q14 15 0 30M${x - 46} ${y - 9}q-8 9 0 18`, c)
const barrier = (
  <>
    <rect x="42" y="50" width="14" height="38" rx="3" fill="#475569" />
    <path d="M50 56l68-28" stroke="#f8fafc" strokeWidth="9" strokeLinecap="round" />
    <path d="M50 56l68-28" stroke="#f97316" strokeWidth="9" strokeDasharray="11 11" />
    <circle cx="49" cy="57" r="6" fill="#facc15" />
  </>
)
const panel = (lines: ReactNode, w = 64) => (
  <>
    <path d="M80 62v26M66 88h28" stroke={INK} strokeWidth="5" />
    <rect x={80 - w / 2} y="20" width={w} height="44" rx="6" fill={INK} />
    <rect x={86 - w / 2} y="26" width={w - 12} height="32" rx="2" fill="#14532d" />
    {lines}
  </>
)
const drops = (pts: number[][]) => dots(pts, 2.6, '#0284c7')

const GADGETS = {
  led: (
    <>
      {glow(80, 42, 20, '#fb7185')}
      <path d="M72 62v26M88 62v26" stroke="#64748b" strokeWidth="4" />
      <path d="M62 58V40a18 18 0 0 1 36 0v18Z" fill="#ef4444" />
      <rect x="58" y="56" width="44" height="10" rx="3" fill="#b91c1c" />
      <path d="M70 34q5-8 13-7" stroke="#fecaca" strokeWidth="4" fill="none" strokeLinecap="round" />
    </>
  ),
  torch: (
    <>
      <path d="M96 40l52-22v62L96 62Z" fill="#fde047" opacity="0.55" />
      <rect x="34" y="42" width="48" height="20" rx="6" fill="#0ea5e9" />
      <path d="M80 40l18-8v40l-18-8Z" fill={INK} />
      <rect x="52" y="38" width="12" height="6" rx="2" fill="#ef4444" />
      <path d="M44 46v12M50 46v12" stroke="#0369a1" strokeWidth="3" />
    </>
  ),
  street: (
    <>
      {glow(108, 32, 15)}
      <path d="M108 36L84 88h52Z" fill="#fde047" opacity="0.25" />
      <path d="M74 88V26q0-8 8-8h20" stroke={INK} strokeWidth="5" fill="none" />
      <path d="M96 20h24l-4 12h-16Z" fill="#475569" />
      <ellipse cx="108" cy="33" rx="8" ry="4" fill="#fef08a" />
    </>
  ),
  desk: (
    <>
      <path d="M92 40L68 82h60Z" fill="#fde047" opacity="0.45" />
      <path d="M58 80l-6-30 30-20" stroke="#2563eb" strokeWidth="6" fill="none" strokeLinejoin="round" />
      <path d="M74 26l20-6 14 22-30 8Z" fill="#1d4ed8" />
      <rect x="42" y="78" width="34" height="9" rx="4" fill="#1e3a8a" />
      <rect x="10" y="87" width="140" height="6" fill="#92400e" />
    </>
  ),
  badge: (
    <>
      <path d="M60 8l20 26 20-26" stroke="#2563eb" strokeWidth="7" fill="none" />
      <circle cx="80" cy="58" r="28" fill="#facc15" />
      <circle cx="80" cy="58" r="22" fill="#fef9c3" />
      {glow(80, 58, 9, '#fb7185')}
      <path d="M80 44l4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1Z" fill="#ef4444" />
    </>
  ),
  twin: (
    <>
      <rect x="40" y="68" width="80" height="20" rx="6" fill={INK} />
      {bulb(58, 46, 12, '#fef08a')}
      {bulb(102, 46, 12, '#fef08a')}
      <path d="M58 60v8M102 60v8" stroke="#94a3b8" strokeWidth="4" />
    </>
  ),
  string: (
    <>
      <path d="M6 20q37 34 74 4t74-4" stroke={INK} strokeWidth="2" fill="none" />
      {[
        [24, 38, '#f43f5e'],
        [46, 44, '#facc15'],
        [66, 35, '#22c55e'],
        [94, 34, '#38bdf8'],
        [114, 43, '#a855f7'],
        [136, 36, '#fb923c'],
      ].map(([x, y, c]) => (
        <g key={x}>
          {glow(x as number, (y as number) + 5, 6, c as string)}
          <ellipse cx={x} cy={(y as number) + 5} rx="5" ry="7" fill={c as string} />
        </g>
      ))}
    </>
  ),
  porch: (
    <>
      <path d="M42 46l38-30 38 30Z" fill="#b91c1c" />
      <rect x="50" y="46" width="60" height="42" fill="#fde68a" />
      <rect x="68" y="60" width="24" height="28" rx="2" fill="#92400e" />
      {bulb(101, 58, 6)}
    </>
  ),
  beacon: (
    <>
      <path d="M62 88l6-34h24l6 34Z" fill={INK} />
      {glow(80, 42, 16, '#fbbf24')}
      <path d="M66 54V40a14 14 0 0 1 28 0v14Z" fill="#f59e0b" />
      {rays('M52 40H38M108 40h14M58 22l-9-9M102 22l9-9M80 16V5')}
    </>
  ),
  lighthouse: (
    <>
      <path d="M94 22l60-14v34L94 32Z" fill="#fde047" opacity="0.5" />
      <path d="M66 88l7-56h14l7 56Z" fill="#f8fafc" />
      <path d="M71.5 46h17l1.2 10H70.3ZM69 66h22l1.3 10H67.7Z" fill="#ef4444" />
      <rect x="71" y="20" width="18" height="13" fill="#fef08a" />
      <path d="M68 20l12-11 12 11Z" fill="#b91c1c" />
      <path d="M20 88q10-8 20 0t20 0M104 90q10-8 20 0t20 0" stroke="#38bdf8" strokeWidth="4" fill="none" />
    </>
  ),
  bike: (
    <>
      <path d="M116 46l40-12v34l-40-12Z" fill="#fde047" opacity="0.55" />
      <circle cx="52" cy="70" r="18" fill="none" stroke="#0f172a" strokeWidth="5" />
      <circle cx="108" cy="70" r="18" fill="none" stroke="#0f172a" strokeWidth="5" />
      <path d="M52 70l18-28h30l8 28M70 42l12 28 18-28M52 70h30M64 36h14M100 42l-4-10h12" stroke="#2563eb" strokeWidth="4" fill="none" strokeLinejoin="round" />
      <circle cx="113" cy="50" r="6" fill="#fef08a" stroke={INK} strokeWidth="2" />
    </>
  ),
  fan: (
    <>
      <path d="M80 56v32M66 88h28" stroke="#475569" strokeWidth="5" />
      {fanHead(80, 42, 25)}
    </>
  ),
  mixer: (
    <>
      <path d="M44 46h72l-8 42H52Z" fill="#166534" />
      <ellipse cx="80" cy="46" rx="36" ry="8" fill="#78350f" />
      <path d="M80 12v36M66 48h28M70 40l20 14" stroke="#cbd5e1" strokeWidth="5" />
      <rect x="70" y="6" width="20" height="14" rx="3" fill="#f59e0b" />
      {dots([[62, 45], [98, 47], [88, 43]], 3, '#84cc16')}
    </>
  ),
  rover: (
    <>
      <rect x="46" y="48" width="66" height="28" rx="8" fill="#64748b" />
      <rect x="64" y="28" width="30" height="22" rx="7" fill="#94a3b8" />
      {dots([[73, 39], [87, 39]], 4, '#22d3ee')}
      <path d="M79 28V16" stroke={INK} strokeWidth="3" />
      {dots([[79, 14]], 4, '#ef4444')}
      {[56, 80, 104].map((x) => (
        <g key={x}>
          <circle cx={x} cy="80" r="10" fill="#0f172a" />
          <circle cx={x} cy="80" r="4" fill="#facc15" />
        </g>
      ))}
    </>
  ),
  doorbell: (
    <>
      <rect x="48" y="14" width="42" height="74" rx="3" fill="#92400e" />
      <circle cx="81" cy="54" r="3" fill="#fde047" />
      <rect x="100" y="38" width="18" height="30" rx="5" fill="#f8fafc" stroke={INK} strokeWidth="2" />
      <circle cx="109" cy="53" r="5" fill="#ef4444" />
      {rays('M124 42q7 11 0 22M132 36q12 17 0 34')}
    </>
  ),
  alarm: (
    <>
      <rect x="62" y="56" width="36" height="32" rx="5" fill="#f1f5f9" />
      {dots([[72, 74], [80, 74], [88, 74]], 2.4, INK)}
      {siren(80, 42)}
    </>
  ),
  door: (
    <>
      <path d="M46 88V16h44v72" fill="#1e293b" />
      <path d="M50 18l26 8v56l-26 6Z" fill="#b45309" />
      <circle cx="70" cy="55" r="3" fill="#fde047" />
      {siren(114, 34)}
    </>
  ),
  tank: (
    <>
      <rect x="40" y="30" width="54" height="58" rx="5" fill="#e2e8f0" stroke="#64748b" strokeWidth="3" />
      <rect x="43" y="40" width="48" height="45" fill="#38bdf8" />
      <path d="M43 40q8-6 16 0t16 0 16 0" stroke="#0284c7" strokeWidth="3" fill="none" />
      <path d="M67 8v18" stroke="#64748b" strokeWidth="7" />
      {drops([[67, 30], [67, 38]])}
      {siren(122, 50)}
    </>
  ),
  fridge: (
    <>
      <rect x="56" y="10" width="44" height="78" rx="6" fill="#f8fafc" stroke="#94a3b8" strokeWidth="3" />
      <path d="M56 38h44" stroke="#94a3b8" strokeWidth="3" />
      <path d="M92 20v12M92 46v18" stroke={INK} strokeWidth="4" strokeLinecap="round" />
      {rays('M108 30l14-7M108 44h16M108 58l14 7', '#f87171')}
    </>
  ),
  medicine: (
    <>
      <rect x="46" y="24" width="68" height="64" rx="8" fill="#f8fafc" stroke="#94a3b8" strokeWidth="3" />
      <path d="M72 36h16v12h12v16H88v12H72V64H60V48h12Z" fill="#ef4444" />
      <rect x="120" y="28" width="9" height="42" rx="4" fill="#e2e8f0" stroke={INK} strokeWidth="2" />
      <circle cx="124.5" cy="72" r="9" fill="#38bdf8" stroke={INK} strokeWidth="2" />
    </>
  ),
  oven: (
    <>
      <rect x="46" y="44" width="68" height="44" rx="5" fill="#cbd5e1" />
      <rect x="56" y="58" width="48" height="22" rx="3" fill="#1e293b" />
      <rect x="66" y="30" width="30" height="16" rx="3" fill={INK} />
      {rays('M72 26q-6-7 0-12t0-10M88 26q-6-7 0-12t0-10', '#e2e8f0')}
      {dots([[58, 51], [70, 51]], 3, '#ef4444')}
    </>
  ),
  barrier,
  welcome: (
    <>
      <path d="M36 88V30q44-30 88 0v58" stroke="#92400e" strokeWidth="7" fill="none" />
      <rect x="44" y="50" width="33" height="34" rx="3" fill="#d97706" />
      <path d="M116 50l-28 10v34l28-10Z" fill="#b45309" />
      <rect x="56" y="24" width="48" height="14" rx="4" fill="#fef3c7" />
      <path d="M64 31h32" stroke="#92400e" strokeWidth="3" />
    </>
  ),
  shelter: (
    <>
      <path d="M42 42v46M118 42v46" stroke="#475569" strokeWidth="6" />
      <path d="M26 44q54-34 108 0Z" fill="#f97316" />
      <path d="M53 33q-8 6-9 11M80 27v17M107 33q8 6 9 11" stroke="#fff7ed" strokeWidth="3" fill="none" />
      <rect x="54" y="70" width="52" height="6" rx="2" fill="#92400e" />
    </>
  ),
  greenhouse: (
    <>
      <path d="M38 88V44l42-24 42 24v44Z" fill="#e0f2fe" opacity="0.75" stroke="#64748b" strokeWidth="3" />
      <path d="M80 20v68M38 58h84M38 44h84" stroke="#64748b" strokeWidth="2" />
      <path d="M80 20l24-18 30 16" fill="none" stroke="#38bdf8" strokeWidth="6" />
      {dots([[52, 76], [66, 70], [94, 74], [108, 68]], 7, '#22c55e')}
    </>
  ),
  window: (
    <>
      <rect x="40" y="16" width="80" height="66" rx="4" fill="#7dd3fc" stroke="#f8fafc" strokeWidth="6" />
      <path d="M80 16v66" stroke="#f8fafc" strokeWidth="4" />
      {[22, 30, 38, 46].map((y) => (
        <rect key={y} x="42" y={y} width="76" height="5" rx="2" fill="#f59e0b" />
      ))}
    </>
  ),
  feeder: (
    <>
      <path d="M80 58v30" stroke="#92400e" strokeWidth="6" />
      <path d="M46 34l34-22 34 22Z" fill="#b91c1c" />
      <path d="M56 34v24M104 34v24" stroke="#92400e" strokeWidth="5" />
      <rect x="48" y="56" width="64" height="8" rx="3" fill="#d97706" />
      {dots([[70, 53], [78, 54], [86, 53]], 3, '#fde047')}
      <circle cx="96" cy="48" r="8" fill="#2563eb" />
      <path d="M103 46l8 2-8 3Z" fill="#f59e0b" />
      {dots([[98, 46]], 1.6, '#fff')}
    </>
  ),
  washing: (
    <>
      <path d="M22 22v66M138 22v66M22 26q58 14 116 0" stroke={INK} strokeWidth="3" fill="none" />
      <path d="M36 30l8-2 8 3 9 9-7 5-3-4v24H37V41l-3 4-7-5Z" fill="#f43f5e" />
      <path d="M72 33h24v34H72Z" fill="#38bdf8" />
      <path d="M108 30h20l3 34h-9l-4-18-4 18h-9Z" fill="#facc15" />
    </>
  ),
  turbine: (
    <>
      <path d="M77 36l-4 52h14l-4-52Z" fill="#f1f5f9" />
      <path d="M80 34L76 4q14 8 8 29ZM80 34l27 16q-12 8-29-13ZM80 34L52 48q0-14 27-18Z" fill="#fff" stroke="#94a3b8" strokeWidth="1.5" />
      <circle cx="80" cy="34" r="5" fill="#64748b" />
    </>
  ),
  solar: (
    <>
      <path d="M80 52v36M68 88h24" stroke="#475569" strokeWidth="5" />
      <path d="M44 48l62-26 12 20-62 26Z" fill="#1d4ed8" stroke="#e2e8f0" strokeWidth="3" />
      <path d="M66 39l12 20M87 30l12 20M50 58l62-26" stroke="#93c5fd" strokeWidth="1.4" />
    </>
  ),
  sprinkler: (
    <>
      <path d="M36 62h28l-4 26H40Z" fill="#0ea5e9" />
      <path d="M50 60V34q0-6 8-6h30" stroke="#475569" strokeWidth="5" fill="none" />
      {drops([[94, 34], [101, 44], [108, 56], [94, 50], [112, 68], [100, 66]])}
      <path d="M106 88c0-10-8-12-12-10M106 88c0-12 10-13 13-10M106 88V76" stroke="#166534" strokeWidth="3" fill="none" />
    </>
  ),
  pipe: (
    <>
      <path d="M10 34h60q14 0 14 14v12" stroke="#94a3b8" strokeWidth="14" fill="none" />
      <path d="M58 24v20M98 24v20" stroke="#475569" strokeWidth="4" />
      {drops([[84, 70], [80, 78], [90, 80]])}
      <ellipse cx="84" cy="90" rx="24" ry="4" fill="#38bdf8" />
      {siren(126, 56)}
    </>
  ),
  shower: (
    <>
      <path d="M40 88V16q0-8 8-8h28v10" stroke="#64748b" strokeWidth="5" fill="none" />
      <path d="M62 26q14-14 28 0Z" fill="#94a3b8" />
      {drops([[66, 36], [76, 34], [86, 36], [62, 48], [76, 50], [90, 48], [66, 62], [80, 64], [92, 62], [72, 76], [86, 78]])}
      <rect x="112" y="40" width="30" height="20" rx="4" fill={INK} />
      <path d="M117 50h20" stroke="#86efac" strokeWidth="4" strokeDasharray="4 3" />
    </>
  ),
  fish: (
    <>
      <rect x="28" y="28" width="104" height="60" rx="6" fill="#7dd3fc" stroke="#f8fafc" strokeWidth="4" />
      <path d="M58 56q14-14 28 0-14 14-28 0ZM86 56l12-9v18Z" fill="#f97316" />
      {dots([[65, 53]], 2, '#1e293b')}
      <path d="M38 86q-6-16 2-30M46 86q8-14 0-22M118 86q6-18-2-28" stroke="#16a34a" strokeWidth="4" fill="none" />
      {dots([[104, 44], [110, 36], [100, 34]], 3, '#e0f2fe')}
    </>
  ),
  bin: (
    <>
      <path d="M58 38h44l-5 50H63Z" fill="#16a34a" />
      <rect x="53" y="28" width="54" height="10" rx="4" fill="#166534" />
      <rect x="72" y="22" width="16" height="7" rx="2" fill="#166534" />
      <path d="M72 70l8-14 8 14Z" fill="none" stroke="#dcfce7" strokeWidth="4" strokeLinejoin="round" />
    </>
  ),
  talkbin: (
    <>
      <path d="M46 38h44l-5 50H51Z" fill="#0ea5e9" />
      <rect x="41" y="28" width="54" height="10" rx="4" fill="#0369a1" />
      {dots([[60, 55], [76, 55]], 4, '#fff')}
      <path d="M58 68q10 9 20 0" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M104 22h40v28h-26l-10 10 2-10h-6Z" fill="#fff" />
      {dots([[115, 36], [124, 36], [133, 36]], 2.8, INK)}
    </>
  ),
  screen: panel(<path d="M58 34h30M58 42h44M58 50h20" stroke="#86efac" strokeWidth="4" />),
  hush: panel(
    <>
      <text x="80" y="47" textAnchor="middle" fontSize="17" fontWeight="800" fill="#86efac">
        SHH…
      </text>
    </>,
  ),
  meter: panel(
    <>
      {[10, 18, 26, 20, 30, 14].map((h, i) => (
        <rect key={i} x={54 + i * 9} y={56 - h} width="6" height={h} fill={h > 22 ? '#f87171' : '#86efac'} />
      ))}
    </>,
    70,
  ),
  eco: panel(
    <>
      <path d="M80 54c-16-2-18-18-14-22 14-2 24 4 22 14-2 6-8 8-8 8Zm0 0q-2-10-8-16" fill="#4ade80" stroke="#14532d" strokeWidth="2" />
    </>,
  ),
  stretch: (
    <>
      <circle cx="56" cy="26" r="9" fill="#f59e0b" />
      <path d="M56 36v30M56 44L38 26M56 44l20-16M56 66L44 88M56 66l12 22" stroke="#2563eb" strokeWidth="7" strokeLinecap="round" fill="none" />
      <circle cx="112" cy="42" r="22" fill="#fff" stroke={INK} strokeWidth="4" />
      <path d="M112 28v14l10 6" stroke={INK} strokeWidth="4" fill="none" strokeLinecap="round" />
    </>
  ),
  crossing: (
    <>
      <path d="M14 88l20-14h92l20 14Z" fill="#475569" />
      <path d="M38 80h12M60 80h12M82 80h12M104 80h12" stroke="#fff" strokeWidth="6" />
      <path d="M112 74V46" stroke={INK} strokeWidth="5" />
      <rect x="100" y="8" width="24" height="42" rx="7" fill={INK} />
      {glow(112, 37, 6, '#4ade80')}
      {dots([[112, 20]], 7, '#7f1d1d')}
      {dots([[112, 37]], 7, '#4ade80')}
    </>
  ),
  flag: (
    <>
      <path d="M46 48h40l-4 40H50Z" fill="#64748b" />
      <rect x="42" y="40" width="48" height="9" rx="3" fill="#475569" />
      {dots([[56, 36], [68, 32], [78, 37]], 7, '#a3a3a3')}
      <path d="M108 88V14" stroke={INK} strokeWidth="4" />
      <path d="M108 16h34l-9 11 9 11h-34Z" fill="#ef4444" />
    </>
  ),
  station: (
    <>
      <path d="M80 30v58M64 88h32" stroke="#475569" strokeWidth="5" />
      <path d="M58 30h44" stroke="#475569" strokeWidth="3" />
      {dots([[56, 30], [104, 30]], 7, '#0ea5e9')}
      <path d="M80 16l18 6-18 6Z" fill="#ef4444" />
      <rect x="62" y="44" width="36" height="24" rx="4" fill="#f8fafc" stroke={INK} strokeWidth="2" />
      <path d="M68 52h24M68 60h16" stroke="#16a34a" strokeWidth="3" />
    </>
  ),
  speaker: (
    <>
      <rect x="58" y="34" width="44" height="54" rx="7" fill={INK} />
      <circle cx="80" cy="68" r="14" fill="#1e293b" stroke="#94a3b8" strokeWidth="3" />
      {dots([[80, 68]], 5, '#94a3b8')}
      {dots([[80, 45]], 4, '#94a3b8')}
      {sound(102, 58)}
    </>
  ),
  quiz: (
    <>
      <rect x="34" y="66" width="92" height="22" rx="7" fill="#7c3aed" />
      <ellipse cx="80" cy="66" rx="28" ry="9" fill="#991b1b" />
      <path d="M52 64q0-28 28-28t28 28q-28 10-56 0Z" fill="#ef4444" />
      <path d="M64 48q6-8 16-8" stroke="#fecaca" strokeWidth="4" fill="none" strokeLinecap="round" />
      {rays('M40 40l-12-8M120 40l12-8M80 26V14')}
    </>
  ),
  bird: (
    <>
      <path d="M20 78q50-8 122 2" stroke="#92400e" strokeWidth="7" fill="none" />
      <ellipse cx="68" cy="56" rx="24" ry="19" fill="#f97316" />
      <circle cx="86" cy="42" r="14" fill="#f97316" />
      <path d="M98 40l13 3-12 6Z" fill="#facc15" />
      {dots([[89, 38]], 2.8, '#1e293b')}
      <path d="M50 52q14 20 32 4-14-14-32-4ZM46 54L26 44l8 20Z" fill="#c2410c" />
      {rays('M118 26v-12l8-3M128 38v-12l8-3', '#7c3aed')}
      {dots([[115, 27], [125, 39]], 3.5, '#7c3aed')}
    </>
  ),
  timer: (
    <>
      {rays('M42 34q-8 16 0 32M32 28q-12 22 0 44M118 34q8 16 0 32M128 28q12 22 0 44', '#c026d3')}
      <rect x="56" y="16" width="48" height="72" rx="10" fill={INK} />
      <circle cx="80" cy="50" r="17" fill="#f8fafc" />
      <path d="M80 40v10l8 4" stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round" />
    </>
  ),
  clock: (
    <>
      <circle cx="80" cy="56" r="28" fill="#f8fafc" stroke="#ef4444" strokeWidth="7" />
      <path d="M80 38v18l13 8" stroke={INK} strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M50 32q2-18 20-14ZM110 32q-2-18-20-14Z" fill="#ef4444" />
      <path d="M62 80l-8 9M98 80l8 9" stroke={INK} strokeWidth="5" strokeLinecap="round" />
    </>
  ),
  stage: (
    <>
      {[36, 80, 124].map((x, i) => (
        <g key={x}>
          <path d={`M${x - 17} 60h34l-4 28h-26Z`} fill={['#2563eb', '#7c3aed', '#059669'][i]} />
          <ellipse cx={x} cy="56" rx="12" ry="7" fill="#ef4444" />
        </g>
      ))}
      {glow(80, 30, 9)}
      <path d="M80 18l4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1Z" fill="#facc15" />
    </>
  ),
  scarecrow: (
    <>
      <path d="M62 88V40M34 52h56" stroke="#92400e" strokeWidth="6" />
      <path d="M46 48h32l4 28H42Z" fill="#dc2626" />
      <circle cx="62" cy="34" r="12" fill="#fde68a" />
      <path d="M44 26h36l-10-4-3-12H57l-3 12Z" fill="#b45309" />
      {dots([[58, 33], [66, 33]], 1.8, INK)}
      <rect x="100" y="48" width="24" height="30" rx="5" fill={INK} />
      {dots([[112, 66]], 7, '#94a3b8')}
      {rays('M130 52q8 11 0 22M138 46q13 17 0 34')}
    </>
  ),
} satisfies Record<string, ReactNode>

type Scene = 'day' | 'night' | 'rain' | 'room' | 'garden' | 'sunset'
type Pic = [keyof typeof GADGETS, Scene]

const PICS: Record<string, Pic> = {
  'first-circuit': ['led', 'room'], torch: ['torch', 'night'], 'switch-lamp': ['street', 'sunset'], 'desk-lamp': ['desk', 'room'], 'eco-fan': ['fan', 'day'], doorbell: ['doorbell', 'day'], 'coin-badge': ['badge', 'room'], 'wind-light': ['turbine', 'sunset'], 'crank-torch': ['torch', 'sunset'], 'door-buzzer': ['door', 'room'], 'tank-alarm': ['tank', 'day'], 'two-lamps': ['twin', 'room'], 'series-lights': ['string', 'sunset'], 'safety-press': ['fan', 'room'], 'two-doorbell': ['doorbell', 'sunset'], 'flash-buzz': ['alarm', 'room'], 'fan-light': ['fan', 'sunset'], 'smart-lamp': ['street', 'night'], 'porch-hello': ['porch', 'night'], 'heat-fan': ['fan', 'day'], 'rain-warn': ['alarm', 'rain'], 'smoke-alarm': ['alarm', 'room'], 'touch-light': ['desk', 'night'], 'noise-light': ['meter', 'room'], 'blink-beacon': ['beacon', 'night'],
  'motion-light': ['porch', 'sunset'], 'solar-tracker': ['solar', 'day'], 'party-lights': ['string', 'night'], 'plant-waterer': ['sprinkler', 'garden'], 'cool-room': ['fan', 'room'], 'shop-gate': ['welcome', 'day'], 'rain-shelter': ['shelter', 'rain'], 'quiz-buzzer': ['quiz', 'room'], 'fridge-guard': ['fridge', 'room'], 'bin-full': ['flag', 'day'], 'tank-saver': ['tank', 'garden'], 'night-guard': ['alarm', 'night'], 'garage-light': ['porch', 'night'], 'wind-guard': ['barrier', 'sunset'], 'library-hush': ['hush', 'room'], 'morning-bird': ['bird', 'sunset'], 'pocket-shaker': ['timer', 'room'], greenhouse: ['greenhouse', 'day'], 'compost-turner': ['mixer', 'garden'], crossing: ['crossing', 'day'], 'bike-light': ['bike', 'night'], 'pet-feeder': ['feeder', 'garden'], 'leak-spotter': ['pipe', 'room'], 'cool-alert': ['alarm', 'sunset'], 'desk-reminder': ['stretch', 'room'],
  'door-alarm': ['door', 'night'], 'street-pro': ['street', 'night'], 'auto-garden': ['sprinkler', 'garden'], 'climate-room': ['fan', 'room'], 'parking-gate': ['barrier', 'day'], 'fire-station': ['alarm', 'sunset'], 'flood-watch': ['tank', 'rain'], 'smart-blind': ['window', 'room'], 'weather-station': ['station', 'rain'], 'recycle-helper': ['bin', 'garden'], 'noise-monitor': ['meter', 'night'], lighthouse: ['lighthouse', 'night'], 'smart-bin': ['talkbin', 'day'], 'safety-oven': ['oven', 'room'], 'cold-chain': ['medicine', 'room'], 'dry-line': ['washing', 'rain'], 'rover-guard': ['rover', 'night'], 'game-show': ['stage', 'room'], 'fish-tank': ['fish', 'room'], 'eco-classroom': ['eco', 'room'], 'farm-guard': ['scarecrow', 'sunset'], 'smart-shower': ['shower', 'room'], 'wake-up': ['clock', 'sunset'], 'storm-shelter': ['shelter', 'rain'], 'green-home': ['porch', 'garden'],
}

const SKY: Record<Scene, [string, string]> = { day: ['#7dd3fc', '#e0f2fe'], night: ['#1e1b4b', '#4338ca'], rain: ['#64748b', '#cbd5e1'], room: ['#fef3c7', '#fde68a'], garden: ['#a7f3d0', '#ecfdf5'], sunset: ['#fb923c', '#fde68a'] }

function Backdrop({ scene }: { scene: Scene }) {
  if (scene === 'room')
    return (
      <>
        <path d="M20 0v78M60 0v78M100 0v78M140 0v78" stroke="#fcd34d" strokeOpacity="0.35" strokeWidth="8" />
        <path d="M0 80h160v20H0Z" fill="#d97706" />
        <path d="M0 88h160M40 80v8M110 80v8M80 88v12" stroke="#b45309" strokeWidth="1.5" />
      </>
    )
  const night = scene === 'night'
  return (
    <>
      {night && (
        <>
          <path d="M138 12a11 11 0 1 0 8 18 13 13 0 0 1-8-18Z" fill="#fef9c3" />
          {dots([[18, 14], [42, 26], [60, 9], [124, 46], [28, 44]], 1.2, '#fff')}
        </>
      )}
      {scene === 'rain' && <path d="M20 8l-4 12M44 14l-4 12M70 4l-4 12M96 16l-4 12M124 6l-4 12M148 18l-4 12M30 34l-4 12M134 40l-4 12" stroke="#f0f9ff" strokeWidth="2" strokeLinecap="round" />}
      {(scene === 'day' || scene === 'garden') && (
        <>
          <circle cx="140" cy="18" r="9" fill="#fde047" />
          <path d="M16 24a9 9 0 0 1 17-3 7 7 0 0 1 8 11H18a5 5 0 0 1-2-8Z" fill="#fff" opacity="0.85" />
        </>
      )}
      {scene === 'sunset' && <circle cx="134" cy="66" r="18" fill="#fef08a" opacity="0.9" />}
      <path d="M0 82q40-10 80-2t80-4v24H0Z" fill={night ? '#14532d' : '#4ade80'} />
      <path d="M0 90q50-6 100 0t60-2v12H0Z" fill={night ? '#052e16' : '#22c55e'} />
      {scene === 'garden' && dots([[14, 86], [24, 92], [140, 88], [150, 94]], 2.6, '#f472b6')}
    </>
  )
}

export function ProjectArt({ project: p, className }: { project: ProjectDef; className?: string }) {
  const [gadget, scene] = PICS[p.id] ?? ['screen', 'day']
  const id = `sky-${scene}`
  // the part that best says how it works, shown close up in the corner
  const star = ['magnet', 'level', 'soil', 'smoke', 'temp', 'rainsensor', 'mic', 'touch', 'pir', 'windsensor', 'button', 'switch', 'ldr', 'solar', 'windgen', 'crank', 'coincell', 'speaker', 'buzzer', 'motor', 'strip', 'bulb', 'led'].find((g) => p.needs.some((n) => n.ids[0] === g)) ?? 'battery'
  return (
    <svg viewBox="0 0 160 100" className={className} preserveAspectRatio="xMidYMid slice" role="img" aria-label={p.name}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={SKY[scene][0]} />
          <stop offset="1" stopColor={SKY[scene][1]} />
        </linearGradient>
      </defs>
      <rect width="160" height="100" fill={`url(#${id})`} />
      <Backdrop scene={scene} />
      {GADGETS[gadget]}
      <rect x="4" y="66" width="30" height="30" rx="8" fill="#fff" opacity="0.92" />
      <PartArt good={star} x={6} y={68} size={26} />
    </svg>
  )
}
