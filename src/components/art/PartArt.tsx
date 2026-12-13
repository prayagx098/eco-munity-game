/** What each part really looks like, drawn on a 64 × 64 grid: used in the shop, the parts list and on the wiring board */
import type { ReactNode } from 'react'

const leg = (d: string) => <path d={d} fill="none" stroke="#9ca3af" strokeWidth="2.6" strokeLinecap="round" />
const legs = (
  <>
    {leg('M25 44v16')}
    {leg('M39 44v16')}
  </>
)
/** a little circuit module: the board most sensors come on */
const board = (colour: string, top: ReactNode) => (
  <>
    {leg('M22 50v12M32 50v12M42 50v12')}
    <rect x="10" y="14" width="44" height="38" rx="4" fill={colour} />
    <rect x="10" y="14" width="44" height="38" rx="4" fill="none" stroke="#000" strokeOpacity="0.25" />
    {[16, 48].map((x) => (
      <circle key={x} cx={x} cy="20" r="2.4" fill="#e5e7eb" />
    ))}
    <path d="M14 46h10l4-4M50 46h-9l-4-4" stroke="#fff" strokeOpacity="0.35" fill="none" />
    {top}
  </>
)
const dome = (colour: string) => (
  <>
    {legs}
    <path d="M18 34V24a14 14 0 0 1 28 0v10Z" fill={colour} />
    <rect x="15" y="34" width="34" height="11" rx="3" fill={colour} />
    <rect x="15" y="34" width="34" height="11" rx="3" fill="#000" fillOpacity="0.18" />
    <path d="M24 20q4-6 10-5" stroke="#fff" strokeOpacity="0.8" strokeWidth="3" fill="none" strokeLinecap="round" />
  </>
)
const can = (label: ReactNode) => (
  <>
    <rect x="16" y="14" width="32" height="44" rx="5" fill="#1f2937" />
    <rect x="16" y="14" width="32" height="13" rx="4" fill="#f59e0b" />
    <rect x="21" y="7" width="8" height="8" rx="2" fill="#d1d5db" />
    <rect x="35" y="9" width="8" height="6" rx="2" fill="#9ca3af" />
    {label}
  </>
)

const ART: Record<string, ReactNode> = {
  battery: can(
    <>
      <path d="M22 40h10M27 35v10" stroke="#fde68a" strokeWidth="3" />
      <path d="M36 50h8" stroke="#93c5fd" strokeWidth="3" />
    </>,
  ),
  coincell: (
    <>
      <circle cx="32" cy="34" r="24" fill="#9ca3af" />
      <circle cx="32" cy="31" r="23" fill="#e5e7eb" />
      <circle cx="32" cy="31" r="17" fill="none" stroke="#cbd5e1" strokeWidth="2" />
      <path d="M24 31h16M32 23v16" stroke="#6b7280" strokeWidth="3.5" />
    </>
  ),
  usb: (
    <>
      <path d="M32 40c0 14 20 6 20 20" stroke="#334155" strokeWidth="5" fill="none" />
      <rect x="18" y="20" width="28" height="22" rx="5" fill="#334155" />
      <rect x="23" y="6" width="18" height="15" rx="2" fill="#cbd5e1" />
      <path d="M28 11v5M36 11v5" stroke="#475569" strokeWidth="3" />
    </>
  ),
  solar: (
    <>
      <path d="M32 46v12M22 58h20" stroke="#64748b" strokeWidth="4" />
      <path d="M12 10h40l6 36H6Z" fill="#cbd5e1" />
      <path d="M15 13h34l5 30H10Z" fill="#1d4ed8" />
      <path d="M26 13l-3 30M38 13l3 30M13 23h38M11.5 33h41" stroke="#93c5fd" strokeWidth="1.5" fill="none" />
    </>
  ),
  windgen: (
    <>
      <path d="M29 30l-3 30h12l-3-30Z" fill="#cbd5e1" />
      <path d="M32 28L30 4q9 4 4 24ZM32 28l22 12q-9 6-23-10ZM32 28L10 40q0-11 21-14Z" fill="#f8fafc" stroke="#94a3b8" />
      <circle cx="32" cy="28" r="4.5" fill="#64748b" />
    </>
  ),
  crank: (
    <>
      <rect x="10" y="28" width="36" height="28" rx="6" fill="#0ea5e9" />
      <circle cx="28" cy="42" r="9" fill="#0c4a6e" />
      <path d="M28 42l18-22h8" stroke="#64748b" strokeWidth="5" fill="none" strokeLinecap="round" />
      <rect x="49" y="10" width="9" height="16" rx="4" fill="#f97316" />
    </>
  ),
  led: dome('#ef4444'),
  rgb: (
    <>
      {dome('#e2e8f0')}
      <circle cx="26" cy="27" r="5" fill="#ef4444" />
      <circle cx="38" cy="27" r="5" fill="#22c55e" />
      <circle cx="32" cy="35" r="5" fill="#3b82f6" />
    </>
  ),
  bulb: (
    <>
      <circle cx="32" cy="24" r="19" fill="#fef9c3" stroke="#eab308" strokeWidth="2" />
      <path d="M26 40l-2-14 8 7 8-7-2 14" stroke="#b45309" strokeWidth="2" fill="none" />
      <rect x="23" y="41" width="18" height="15" rx="3" fill="#9ca3af" />
      <path d="M23 46h18M23 51h18" stroke="#6b7280" strokeWidth="2" />
      <rect x="28" y="56" width="8" height="5" rx="2" fill="#475569" />
    </>
  ),
  strip: (
    <>
      <path d="M4 44C18 8 40 62 60 24" stroke="#f8fafc" strokeWidth="14" fill="none" />
      <path d="M4 44C18 8 40 62 60 24" stroke="#cbd5e1" strokeWidth="1" fill="none" />
      {[
        [9, 34, '#f43f5e'],
        [21, 27, '#facc15'],
        [33, 37, '#22c55e'],
        [45, 41, '#38bdf8'],
        [55, 31, '#a855f7'],
      ].map(([x, y, c]) => (
        <circle key={x} cx={x as number} cy={y as number} r="4.5" fill={c as string} />
      ))}
    </>
  ),
  display: board(
    '#166534',
    <>
      <rect x="14" y="22" width="36" height="18" rx="2" fill="#0f172a" />
      <path d="M18 28h18M18 34h26" stroke="#86efac" strokeWidth="2.5" />
    </>,
  ),
  buzzer: (
    <>
      {legs}
      <rect x="12" y="18" width="40" height="28" rx="6" fill="#111827" />
      <ellipse cx="32" cy="18" rx="20" ry="8" fill="#374151" />
      <ellipse cx="32" cy="18" rx="6" ry="2.6" fill="#000" />
      <path d="M17 26v14" stroke="#fff" strokeOpacity="0.25" strokeWidth="3" />
    </>
  ),
  speaker: (
    <>
      <circle cx="32" cy="32" r="27" fill="#475569" />
      <circle cx="32" cy="32" r="21" fill="#1f2937" />
      <circle cx="32" cy="32" r="13" fill="#4b5563" />
      <circle cx="32" cy="32" r="5" fill="#9ca3af" />
      {[8, 56].map((x) => (
        <circle key={x} cx={x} cy="32" r="2" fill="#e5e7eb" />
      ))}
    </>
  ),
  motor: (
    <>
      <rect x="28" y="6" width="8" height="12" fill="#d1d5db" />
      <rect x="14" y="16" width="36" height="40" rx="10" fill="#9ca3af" />
      <rect x="14" y="30" width="36" height="14" fill="#f59e0b" />
      <path d="M21 20v32" stroke="#fff" strokeOpacity="0.5" strokeWidth="4" />
      <path d="M24 56v6M40 56v6" stroke="#b45309" strokeWidth="3" />
    </>
  ),
  servo: (
    <>
      <rect x="10" y="26" width="44" height="32" rx="4" fill="#2563eb" />
      <rect x="4" y="34" width="8" height="8" fill="#1d4ed8" />
      <rect x="52" y="34" width="8" height="8" fill="#1d4ed8" />
      <circle cx="24" cy="26" r="8" fill="#1e3a8a" />
      <path d="M22 22l30-14 4 8-30 14Z" fill="#f8fafc" />
      <circle cx="24" cy="26" r="3" fill="#94a3b8" />
    </>
  ),
  pump: (
    <>
      <rect x="6" y="28" width="30" height="28" rx="8" fill="#1f2937" />
      <circle cx="42" cy="40" r="17" fill="#e5e7eb" />
      <circle cx="42" cy="40" r="7" fill="#64748b" />
      <rect x="37" y="8" width="10" height="18" rx="3" fill="#38bdf8" />
      <path d="M58 40h6" stroke="#38bdf8" strokeWidth="9" />
    </>
  ),
  vibrator: (
    <>
      <circle cx="32" cy="30" r="20" fill="#9ca3af" />
      <circle cx="32" cy="30" r="12" fill="#f59e0b" />
      <path d="M27 48c-4 6-8 4-10 12M37 48c4 6 8 4 10 12" stroke="#ef4444" strokeWidth="3" fill="none" />
    </>
  ),
  resistor: (
    <>
      {leg('M2 32h14M48 32h14')}
      <path d="M16 24q6-4 10 2h12q4-6 10-2v16q-6 4-10-2H26q-4 6-10 2Z" fill="#e7c38f" />
      {[
        [23, '#92400e'],
        [29, '#111827'],
        [35, '#ef4444'],
        [43, '#eab308'],
      ].map(([x, c]) => (
        <rect key={x} x={x as number} y="24.5" width="3.5" height="15" fill={c as string} />
      ))}
    </>
  ),
  button: (
    <>
      {leg('M16 48v12M48 48v12')}
      <rect x="10" y="20" width="44" height="30" rx="5" fill="#d1d5db" />
      <ellipse cx="32" cy="24" rx="16" ry="9" fill="#991b1b" />
      <ellipse cx="32" cy="19" rx="16" ry="9" fill="#ef4444" />
      <ellipse cx="27" cy="16" rx="5" ry="2.5" fill="#fff" fillOpacity="0.6" />
    </>
  ),
  switch: (
    <>
      {leg('M20 48v12M32 48v12M44 48v12')}
      <rect x="8" y="30" width="48" height="20" rx="4" fill="#9ca3af" />
      <rect x="16" y="34" width="32" height="8" rx="2" fill="#1f2937" />
      <rect x="33" y="14" width="13" height="24" rx="3" fill="#111827" />
    </>
  ),
  magnet: (
    <>
      <rect x="6" y="14" width="22" height="42" rx="5" fill="#f1f5f9" stroke="#94a3b8" />
      <rect x="36" y="14" width="22" height="42" rx="5" fill="#f1f5f9" stroke="#94a3b8" />
      <rect x="11" y="24" width="12" height="22" rx="2" fill="#ef4444" />
      <rect x="41" y="24" width="12" height="22" rx="2" fill="#3b82f6" />
    </>
  ),
  level: (
    <>
      <path d="M32 4v30" stroke="#64748b" strokeWidth="5" />
      <rect x="24" y="4" width="16" height="7" rx="2" fill="#334155" />
      <rect x="4" y="40" width="56" height="20" rx="4" fill="#7dd3fc" fillOpacity="0.6" />
      <ellipse cx="32" cy="40" rx="17" ry="11" fill="#f97316" />
      <ellipse cx="26" cy="36" rx="5" ry="3" fill="#fff" fillOpacity="0.5" />
    </>
  ),
  ldr: board(
    '#1e40af',
    <>
      <circle cx="32" cy="30" r="10" fill="#fca5a5" />
      <path d="M25 27h12l-10 3h11l-9 4h8" stroke="#7f1d1d" strokeWidth="1.8" fill="none" />
    </>,
  ),
  pir: board(
    '#166534',
    <>
      <circle cx="32" cy="31" r="15" fill="#f8fafc" />
      <path d="M17 31h30M32 16v30M22 21q10 10 0 20M42 21q-10 10 0 20" stroke="#cbd5e1" fill="none" />
    </>,
  ),
  temp: board(
    '#b91c1c',
    <>
      <path d="M22 36V26a10 10 0 0 1 20 0v10Z" fill="#111827" />
      <path d="M26 27h12M26 32h12" stroke="#6b7280" />
    </>,
  ),
  rainsensor: (
    <>
      <rect x="8" y="16" width="48" height="40" rx="5" fill="#b91c1c" />
      <path d="M14 22h34M18 29h34M14 36h34M18 43h34M14 50h34" stroke="#e5e7eb" strokeWidth="3" />
      <path d="M44 2q7 9 7 13a7 7 0 0 1-14 0q0-4 7-13Z" fill="#38bdf8" />
    </>
  ),
  soil: (
    <>
      <rect x="14" y="4" width="36" height="20" rx="4" fill="#1e40af" />
      <circle cx="32" cy="14" r="4" fill="#fbbf24" />
      <path d="M18 24v28l6 9 4-9V24ZM36 24v28l4 9 6-9V24Z" fill="#d4a017" />
      <path d="M4 46h56" stroke="#92400e" strokeWidth="4" strokeDasharray="8 4" />
    </>
  ),
  mic: board(
    '#7c2d12',
    <>
      <circle cx="32" cy="30" r="12" fill="#cbd5e1" />
      <circle cx="32" cy="30" r="8" fill="#1f2937" />
      <path d="M27 27h10M26 31h12M27 35h10" stroke="#6b7280" />
    </>,
  ),
  smoke: board(
    '#1d4ed8',
    <>
      <circle cx="32" cy="31" r="15" fill="#d1d5db" />
      <circle cx="32" cy="31" r="10" fill="#6b7280" />
      <path d="M24 27l16 8M24 35l16-8M32 22v18" stroke="#9ca3af" />
    </>,
  ),
  windsensor: (
    <>
      <path d="M32 26v34M22 60h20" stroke="#64748b" strokeWidth="4" />
      <path d="M32 22L12 16M32 22l20-6M32 22v14" stroke="#94a3b8" strokeWidth="3" />
      <circle cx="10" cy="16" r="8" fill="#0ea5e9" />
      <circle cx="54" cy="16" r="8" fill="#0ea5e9" />
      <circle cx="32" cy="40" r="8" fill="#0284c7" />
      <circle cx="32" cy="22" r="5" fill="#334155" />
    </>
  ),
  touch: board(
    '#be123c',
    <>
      <circle cx="32" cy="31" r="14" fill="none" stroke="#fecdd3" strokeWidth="2.5" />
      <circle cx="32" cy="31" r="8" fill="#fecdd3" />
    </>,
  ),
  micro: (
    <>
      {[12, 20, 28, 36, 44, 52].map((y) => (
        <path key={y} d={`M4 ${y}h10M50 ${y}h10`} stroke="#d1d5db" strokeWidth="3" />
      ))}
      <rect x="11" y="5" width="42" height="54" rx="5" fill="#0f766e" />
      <rect x="24" y="1" width="16" height="10" rx="2" fill="#cbd5e1" />
      <rect x="20" y="22" width="24" height="24" rx="2" fill="#111827" />
      <circle cx="25" cy="27" r="1.8" fill="#9ca3af" />
      <circle cx="18" cy="52" r="2.4" fill="#22c55e" />
    </>
  ),
  pcb: (
    <>
      <rect x="6" y="10" width="52" height="44" rx="4" fill="#15803d" />
      <path d="M12 18h16l6 8h16M12 46h12l8-10h20M20 30h10" stroke="#86efac" strokeWidth="2" fill="none" />
      <rect x="32" y="22" width="14" height="14" fill="#111827" />
      {[12, 28, 52].map((x) => (
        <circle key={x} cx={x} cy="46" r="3" fill="#fbbf24" />
      ))}
    </>
  ),
  breadboard: (
    <>
      <rect x="4" y="14" width="56" height="36" rx="3" fill="#f8fafc" stroke="#cbd5e1" />
      <path d="M8 19h48" stroke="#ef4444" />
      <path d="M8 45h48" stroke="#3b82f6" />
      {[25, 30, 35, 40].map((y) => (
        <path key={y} d={`M10 ${y}h46`} stroke="#64748b" strokeWidth="2.4" strokeDasharray="0.1 6" strokeLinecap="round" />
      ))}
    </>
  ),
  wire: (
    <>
      <circle cx="32" cy="32" r="24" fill="none" stroke="#dc2626" strokeWidth="6" />
      <circle cx="32" cy="32" r="17" fill="none" stroke="#ef4444" strokeWidth="6" />
      <path d="M50 46l10 10" stroke="#d97706" strokeWidth="4" strokeLinecap="round" />
    </>
  ),
  tape: (
    <>
      <circle cx="32" cy="32" r="25" fill="#1f2937" />
      <circle cx="32" cy="32" r="11" fill="#d6d3d1" />
      <circle cx="32" cy="32" r="7" fill="#fff" />
      <path d="M32 57h28v-14Z" fill="#374151" />
    </>
  ),
  clips: (
    <>
      <path d="M8 56C22 60 30 40 34 34" stroke="#ef4444" strokeWidth="6" fill="none" />
      <path d="M30 34L48 8l6 2-12 26ZM34 40l24-20 4 4-20 22Z" fill="#cbd5e1" stroke="#64748b" />
      <circle cx="36" cy="37" r="4" fill="#475569" />
    </>
  ),
  screws: (
    <>
      {[0, 1].map((i) => (
        <g key={i} transform={`translate(${i * 24} ${i * 6})`}>
          <path d="M8 8h20l-4 9h-12Z" fill="#9ca3af" />
          <path d="M13 17h10v30l-5 8-5-8Z" fill="#cbd5e1" />
          <path d="M13 24l10 4M13 32l10 4M13 40l10 4" stroke="#64748b" strokeWidth="2" />
        </g>
      ))}
    </>
  ),
  sticks: (
    <>
      {[-24, 0, 26].map((a) => (
        <rect key={a} x="27" y="4" width="10" height="56" rx="4" fill="#d9a05b" stroke="#92400e" transform={`rotate(${a} 32 32)`} />
      ))}
    </>
  ),
  cardboard: (
    <>
      <path d="M6 22l30-12 22 12-30 14Z" fill="#d6a76c" />
      <path d="M6 22v10l22 14V36ZM28 36v10l30-14V22Z" fill="#b98a52" />
    </>
  ),
  wheels: (
    <>
      {[20, 46].map((x) => (
        <g key={x}>
          <circle cx={x} cy={x === 20 ? 26 : 42} r="17" fill="#1f2937" />
          <circle cx={x} cy={x === 20 ? 26 : 42} r="8" fill="#facc15" />
          <circle cx={x} cy={x === 20 ? 26 : 42} r="2.5" fill="#475569" />
        </g>
      ))}
    </>
  ),
  tube: <path d="M8 56V34c0-30 48-30 48 0v6c0 14-24 14-24 2" stroke="#7dd3fc" strokeWidth="9" fill="none" strokeLinecap="round" />,
  bucket: (
    <>
      <path d="M14 22a18 16 0 0 1 36 0" stroke="#64748b" strokeWidth="3" fill="none" />
      <path d="M10 22h44l-7 36H17Z" fill="#0ea5e9" />
      <ellipse cx="32" cy="22" rx="22" ry="6" fill="#bae6fd" />
    </>
  ),
  glue: (
    <>
      <path d="M26 6h12l-2 12H28Z" fill="#f97316" />
      <rect x="18" y="18" width="28" height="42" rx="8" fill="#f8fafc" stroke="#cbd5e1" />
      <rect x="18" y="32" width="28" height="16" fill="#2563eb" />
    </>
  ),
  bottle: (
    <>
      <rect x="25" y="4" width="14" height="8" rx="2" fill="#2563eb" />
      <path d="M26 12h12v7l8 9v28a5 5 0 0 1-5 5H23a5 5 0 0 1-5-5V28l8-9Z" fill="#a5f3fc" fillOpacity="0.85" stroke="#38bdf8" />
      <rect x="18" y="34" width="28" height="14" fill="#fff" fillOpacity="0.85" />
    </>
  ),
  case: (
    <>
      <path d="M8 22l12-10h36l-10 10Z" fill="#94a3b8" />
      <path d="M46 22l10-10v30L46 54Z" fill="#475569" />
      <rect x="8" y="22" width="38" height="32" rx="2" fill="#64748b" />
      {[15, 27, 39].map((x) => (
        <circle key={x} cx={x} cy="32" r="3" fill="#1f2937" />
      ))}
    </>
  ),
  fanblade: (
    <>
      {[0, 90, 180, 270].map((a) => (
        <path key={a} d="M32 32C20 22 24 4 34 6s10 18-2 26Z" fill="#38bdf8" stroke="#0369a1" transform={`rotate(${a} 32 32)`} />
      ))}
      <circle cx="32" cy="32" r="6" fill="#0c4a6e" />
    </>
  ),
  mirror: (
    <>
      <rect x="14" y="4" width="36" height="52" rx="16" fill="#b45309" />
      <rect x="19" y="9" width="26" height="42" rx="12" fill="#bae6fd" />
      <path d="M24 26l12-12M26 38l16-16" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
}

export const hasPartArt = (good: string) => good in ART

/** the picture of a part; `x`/`y` place it when it is used inside another drawing */
export function PartArt({ good, size = 48, x, y, className }: { good: string; size?: number; x?: number; y?: number; className?: string }) {
  return (
    <svg x={x} y={y} width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden>
      {ART[good] ?? <rect x="10" y="10" width="44" height="44" rx="8" fill="#94a3b8" />}
    </svg>
  )
}
