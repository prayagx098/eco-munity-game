/**
 * The workbench screen: the 3D bench fills it, with the job card floating on the left and a drawer (program, parts,
 * finishing touches) on the right. Small screens stack them instead. The camera is told how much is covered, so the
 * bench stays in the clear part.
 */
import { useEffect, useState, type ReactNode } from 'react'

export interface Inset {
  left: number
  right: number
}
const CARD = 272
const DRAWER = 420

function useWide() {
  const [wide, setWide] = useState(() => window.matchMedia('(min-width: 1024px)').matches)
  useEffect(() => {
    const q = window.matchMedia('(min-width: 1024px)')
    const on = () => setWide(q.matches)
    q.addEventListener('change', on)
    return () => q.removeEventListener('change', on)
  }, [])
  return wide
}

export function Stage({ card, cardName, drawer, children }: { card: ReactNode; cardName: string; drawer?: ReactNode; children: (inset: Inset) => ReactNode }) {
  const wide = useWide()
  const [shut, setShut] = useState(false)
  const inset = wide ? { left: shut ? 0 : CARD, right: drawer ? DRAWER : 0 } : { left: 0, right: 0 }
  return (
    <div className="relative flex h-full min-h-0 flex-col overflow-y-auto bg-slate-900 lg:block lg:overflow-hidden">
      {/* the job card */}
      <aside className={`shrink-0 space-y-2.5 bg-white/95 p-3 lg:absolute lg:top-12 lg:left-2 lg:z-20 lg:max-h-[calc(100%-9rem)] lg:w-64 lg:overflow-y-auto lg:rounded-2xl lg:shadow-2xl lg:ring-1 lg:ring-black/10 lg:backdrop-blur ${shut ? 'lg:hidden' : ''}`}>
        <div className="hidden items-center justify-between lg:flex">
          <span className="text-[10px] font-extrabold tracking-widest text-orange-600 uppercase">{cardName}</span>
          <button onClick={() => setShut(true)} className="rounded-full bg-slate-100 px-2 text-[11px] font-bold text-slate-500 hover:bg-slate-200">
            Hide
          </button>
        </div>
        {card}
      </aside>
      {shut && (
        <button onClick={() => setShut(false)} className="absolute top-12 left-2 z-20 hidden rounded-xl bg-orange-500 px-3 py-2 text-xs font-extrabold text-white shadow-lg lg:block">
          {cardName} ▸
        </button>
      )}
      <div className="relative flex min-h-[28rem] min-w-0 flex-1 flex-col lg:h-full lg:min-h-0">{children(inset)}</div>
      {drawer && <aside className="shrink-0 bg-slate-100 p-3 lg:absolute lg:top-2 lg:right-2 lg:z-20 lg:max-h-[calc(100%-8rem)] lg:w-[25.5rem] lg:overflow-y-auto lg:rounded-2xl lg:shadow-2xl">{drawer}</aside>}
    </div>
  )
}
