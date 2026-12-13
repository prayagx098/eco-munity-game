/** Pictures for the chemistry lab: the jars on the shelf, the safety gear and the beaker with everything in it */
import { SUB, type Action, type Fx, type Substance } from '../../state/lab'

/** a shelf jar: liquids in bottles, solids in wide tubs */
export function Jar({ sub, className }: { sub: Substance; className?: string }) {
  const lab = sub.group === 'Lab bottles'
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden>
      {sub.solid ? (
        <>
          <rect x="11" y="6" width="26" height="6" rx="2" fill="#64748b" />
          <rect x="8" y="12" width="32" height="32" rx="6" fill="#e0f2fe" fillOpacity="0.25" stroke="#cbd5e1" />
          {sub.id === 'nail' ? (
            <path d="M15 40l16-22M28 16l7 5" stroke="#d4d4d8" strokeWidth="4" strokeLinecap="round" />
          ) : sub.id === 'potato' ? (
            <ellipse cx="24" cy="33" rx="12" ry="8" fill="#fde68a" stroke="#a16207" strokeWidth="2" />
          ) : sub.id === 'chalk' ? (
            <path d="M14 39l18-16 5 5-18 14Z" fill={sub.color} />
          ) : (
            <path d="M10 40q14-20 28 0v-1q0 4-6 4H16q-6 0-6-3Z" fill={sub.color} />
          )}
        </>
      ) : (
        <>
          <rect x="19" y="3" width="10" height="7" rx="2" fill={lab ? '#f59e0b' : '#64748b'} />
          <path d="M20 9h8v6l8 8v17a4 4 0 0 1-4 4H16a4 4 0 0 1-4-4V23l8-8Z" fill="#e0f2fe" fillOpacity="0.2" stroke="#cbd5e1" />
          <path d="M13.5 26h21v14a2.5 2.5 0 0 1-2.5 2.5H16a2.5 2.5 0 0 1-2.5-2.5Z" fill={sub.color} />
          {lab && <path d="M24 29l7 11H17Z" fill="#fde047" stroke="#1f2937" />}
        </>
      )}
    </svg>
  )
}

export function SafetyArt({ kind, className }: { kind: 'goggles' | 'gloves' | 'coat'; className?: string }) {
  return (
    <svg viewBox="0 0 96 96" className={className} aria-hidden>
      {kind === 'goggles' && (
        <>
          <path d="M6 44h10M80 44h10" stroke="#f59e0b" strokeWidth="9" strokeLinecap="round" />
          <rect x="12" y="30" width="72" height="34" rx="16" fill="#38bdf8" fillOpacity="0.45" stroke="#e2e8f0" strokeWidth="5" />
          <path d="M42 64q6-10 12 0M22 40h16" stroke="#e2e8f0" strokeWidth="4" fill="none" strokeLinecap="round" />
        </>
      )}
      {kind === 'gloves' && (
        <g fill="#22d3ee" stroke="#0e7490" strokeWidth="3" strokeLinejoin="round">
          <path d="M14 88V60L6 46q4-8 11 2l3 4V18q6-7 9 0v26-32q7-6 10 0v32-28q7-6 9 0v30l2 1V28q7-5 9 2v34L48 76v12Z" transform="translate(8 0) scale(0.95)" />
          <path d="M14 80h34" transform="translate(8 0) scale(0.95)" />
        </g>
      )}
      {kind === 'coat' && (
        <>
          <path d="M32 10L14 20 6 52l12 4 4-14v46h52V42l4 14 12-4-8-32-18-10-16 18Z" fill="#f8fafc" stroke="#94a3b8" strokeWidth="3" strokeLinejoin="round" />
          <path d="M32 10l16 30 16-30M48 40v48" stroke="#94a3b8" strokeWidth="3" fill="none" />
          <rect x="56" y="62" width="12" height="14" rx="2" fill="none" stroke="#94a3b8" strokeWidth="3" />
        </>
      )}
    </svg>
  )
}

/** the beaker, drawn on a 240 × 260 grid: liquid, solids, and whatever the reaction does */
export function Beaker({ items, color, fx, action, className }: { items: string[]; color: string; fx: Fx[]; action?: Action; className?: string }) {
  const has = (f: Fx) => fx.includes(f)
  const liquids = items.filter((i) => !SUB[i].solid)
  const solids = items.filter((i) => SUB[i].solid)
  const height = liquids.length ? Math.min(150, 60 + liquids.length * 30) : 0
  const top = 220 - height
  // heaviest first: what settles to the bottom
  const layers = (['honey', 'water', 'oil'] as const).filter((i) => items.includes(i))
  const dissolved = ['salt', 'sugar', 'soda'].filter((i) => items.includes(i) && liquids.length && !has('crystals'))
  const lumps = solids.filter((i) => !dissolved.includes(i))
  const filtered = has('filtered')
  return (
    <svg viewBox="0 0 240 260" className={className} role="img" aria-label="Beaker">
      <defs>
        <clipPath id="beaker">
          <path d="M50 40h140v168a12 12 0 0 1-12 12H62a12 12 0 0 1-12-12Z" />
        </clipPath>
      </defs>
      <rect x="10" y="232" width="220" height="10" rx="5" fill="#334155" />
      <g clipPath="url(#beaker)">
        {has('layers') && layers.length > 1 ? (
          layers.map((l, i) => {
            const h = 150 / layers.length
            return <rect key={l} x="50" y={220 - h * (i + 1)} width="140" height={h + 1} fill={SUB[l].color} opacity="0.9" />
          })
        ) : (
          <rect x="50" y={top} width="140" height={height} fill={color} opacity={has('cloudy') ? 1 : 0.82} style={{ transition: 'all .5s' }} />
        )}
        {has('cloudy') && <rect x="50" y={top} width="140" height={height} fill="#fff" opacity="0.45" />}
        {height > 0 && <ellipse cx="120" cy={top} rx="70" ry="6" fill="#fff" opacity="0.25" />}
        {!filtered &&
          lumps.map((s, n) => {
            const x = 72 + ((n * 37) % 96)
            if (s === 'nail')
              return (
                <path key={s} d="M80 214l60-70M132 138l16 14" stroke={has('copper') ? '#b45309' : has('rust') ? '#c2410c' : '#a1a1aa'} strokeWidth="9" strokeLinecap="round" />
              )
            if (s === 'potato') return <ellipse key={s} cx={x} cy="206" rx="26" ry="13" fill={items.includes('iodine') ? '#312e81' : '#fde68a'} stroke="#a16207" strokeWidth="3" />
            if (s === 'chalk') return <rect key={s} x={x - 20} y="200" width="44" height="14" rx="6" fill="#f5f5f4" transform={`rotate(-12 ${x} 207)`} />
            return (
              <g key={s} fill={SUB[s].color}>
                {Array.from({ length: 22 }, (_, i) => (
                  <circle key={i} cx={58 + ((i * 31 + n * 13) % 124)} cy={216 - ((i * 7) % 13) - n * 8} r="4" />
                ))}
              </g>
            )
          })}
        {has('curds') &&
          Array.from({ length: 24 }, (_, i) => <circle key={i} cx={60 + ((i * 41) % 120)} cy={filtered ? 214 - (i % 3) * 7 : top + 16 + ((i * 29) % Math.max(20, height - 30))} r={5 + (i % 4)} fill="#fefce8" stroke="#e7e5e4" />)}
        {has('rust') && Array.from({ length: 16 }, (_, i) => <circle key={i} cx={78 + ((i * 17) % 76)} cy={212 - ((i * 23) % 62)} r={2 + (i % 3)} fill="#9a3412" />)}
        {has('crystals') && Array.from({ length: 14 }, (_, i) => <path key={i} d={`M${62 + i * 9} ${214 - (i % 3) * 5}l6-11 6 11-6 7Z`} fill="#fff" stroke="#bae6fd" />)}
        {(has('bubbles') || has('foam')) &&
          Array.from({ length: 16 }, (_, i) => (
            <circle key={i} cx={60 + ((i * 47) % 120)} cy="214" r={3 + (i % 4)} fill="#fff" opacity="0.75">
              <animate attributeName="cy" from="214" to={top} dur={`${0.9 + (i % 5) * 0.25}s`} repeatCount="indefinite" />
              <animate attributeName="opacity" values="0.8;0.8;0" dur={`${0.9 + (i % 5) * 0.25}s`} repeatCount="indefinite" />
            </circle>
          ))}
        {action === 'stir' && (
          <path d="M150 30L100 205" stroke="#e2e8f0" strokeWidth="7" strokeLinecap="round">
            <animateTransform attributeName="transform" type="rotate" values="-8 130 40;8 130 40;-8 130 40" dur="0.5s" repeatCount="6" />
          </path>
        )}
      </g>
      {/* foam climbs out over the top */}
      {has('foam') &&
        Array.from({ length: 26 }, (_, i) => (
          <circle key={i} cx={52 + ((i * 53) % 138)} cy={top - ((i * 19) % (top - 30))} r={12 + (i % 5) * 3} fill={color} stroke="#fff" strokeWidth="2">
            <animate attributeName="r" from="0" to={12 + (i % 5) * 3} dur={`${0.4 + (i % 8) * 0.18}s`} fill="freeze" />
          </circle>
        ))}
      {/* the glass itself */}
      <path d="M38 36q12 0 12 12v160a12 12 0 0 0 12 12h116a12 12 0 0 0 12-12V40h12" fill="none" stroke="#e2e8f0" strokeWidth="5" strokeLinecap="round" />
      {[80, 115, 150, 185].map((y) => (
        <path key={y} d={`M50 ${y}h18`} stroke="#e2e8f0" strokeWidth="2.5" opacity="0.7" />
      ))}
      <path d="M62 60v130" stroke="#fff" strokeWidth="7" strokeLinecap="round" opacity="0.18" />
      {has('steam') &&
        [90, 120, 150].map((x, i) => (
          <path key={x} d={`M${x} ${top - 6}q-14-14 0-28t0-28`} stroke="#e2e8f0" strokeWidth="6" fill="none" strokeLinecap="round" opacity="0.6">
            <animate attributeName="opacity" values="0;0.75;0" dur="1.8s" begin={`${i * 0.5}s`} repeatCount="indefinite" />
          </path>
        ))}
      {action === 'heat' && (
        <>
          <path d="M96 252q-6-16 8-26 0 12 10 8 0-10 8-16 16 16 12 34Z" fill="#f97316">
            <animate attributeName="opacity" values="1;0.65;1" dur="0.3s" repeatCount="indefinite" />
          </path>
          <path d="M110 252q-2-10 8-16 12 8 10 16Z" fill="#fde047" />
        </>
      )}
      {action === 'blow' && <path d="M222 6L130 190" stroke="#f472b6" strokeWidth="8" strokeLinecap="round" />}
      {action === 'paper' && (
        <g>
          <rect x="102" y="20" width="36" height="180" rx="3" fill="#fefce8" stroke="#e7e5e4" />
          {has('chroma') &&
            [
              ['#facc15', 60],
              ['#ec4899', 100],
              ['#06b6d4', 140],
            ].map(([c, y]) => (
              <ellipse key={c} cx="120" cy="180" rx="14" ry="11" fill={c as string} opacity="0.85">
                <animate attributeName="cy" from="180" to={y} dur="1.8s" fill="freeze" />
              </ellipse>
            ))}
          <ellipse cx="120" cy="182" rx="10" ry="7" fill="#111827" />
        </g>
      )}
      {filtered && (
        <g>
          <path d="M70 8h100l-38 54v24h-24V62Z" fill="#f8fafc" opacity="0.92" stroke="#cbd5e1" strokeWidth="3" />
          {Array.from({ length: has('curds') ? 14 : 24 }, (_, i) => <circle key={i} cx={92 + ((i * 23) % 56)} cy={16 + ((i * 11) % 20)} r={has('curds') ? 7 : 3.5} fill={has('curds') ? '#fef9c3' : '#a16207'} />)}
          <path d="M120 90v18" stroke={color} strokeWidth="5" strokeLinecap="round">
            <animate attributeName="opacity" values="1;0;1" dur="0.7s" repeatCount="indefinite" />
          </path>
        </g>
      )}
    </svg>
  )
}
