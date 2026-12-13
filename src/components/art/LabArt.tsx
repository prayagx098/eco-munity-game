/** Pictures for the chemistry lab: the jars on the shelf and the safety gear */
import type { Substance } from '../../state/lab'

/** a shelf jar: liquids in bottles, solids in wide tubs */
export function Jar({ sub, className }: { sub: Substance; className?: string }) {
  const lab = sub.group === 'Acids & bases' || sub.group === 'Salts & solutions'
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden>
      {sub.solid ? (
        <>
          <rect x="11" y="6" width="26" height="6" rx="2" fill="#64748b" />
          <rect x="8" y="12" width="32" height="32" rx="6" fill="#e0f2fe" fillOpacity="0.25" stroke="#cbd5e1" />
          {sub.group === 'Metals' && !['nail', 'filings'].includes(sub.id) ? (
            <>
              {[
                [12, 31, 12],
                [23, 33, 13],
                [18, 23, 11],
              ].map(([x, y, w]) => (
                <rect key={x} x={x} y={y} width={w} height={w - 3} rx="3" fill={sub.color} stroke="#475569" transform={`rotate(${x} ${x + w / 2} ${y + w / 2})`} />
              ))}
            </>
          ) : sub.id === 'nail' ? (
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

