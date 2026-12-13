/** An open book lying over the scene: bookmarks to jump between chapters, two pages, and a page that turns. */
import { useEffect, useRef, type ReactNode } from 'react'
import { motion } from 'framer-motion'
import { useSettings } from '../../state/settings'
import { Icon } from '../UI/Icons'

export interface Bookmark {
  id: string
  label: string
  color: string
}

const paper = { backgroundColor: '#fffaf0', backgroundImage: 'repeating-linear-gradient(transparent, transparent 27px, rgba(14,116,144,0.11) 28px)' }

export function Book({
  cover,
  title,
  marks,
  mark,
  onMark,
  page,
  pages,
  onPage,
  onClose,
  tools,
  beside,
  left,
  right,
}: {
  /** colour of the binding */
  cover: string
  title: string
  marks: Bookmark[]
  mark: string
  onMark: (id: string) => void
  page: number
  pages: number
  onPage: (n: number) => void
  onClose: () => void
  /** search box and filters above the pages */
  tools?: ReactNode
  /** things lying beside the book */
  beside?: ReactNode
  left: ReactNode
  right: ReactNode
}) {
  const calm = useSettings((s) => s.access.reducedMotion)
  /** which way the last turn went, so the page falls the right way */
  const way = useRef(1)
  const swipe = useRef<number | null>(null)
  const turn = (by: number) => {
    const n = page + by
    if (n < 0 || n >= pages) return
    way.current = by
    onPage(n)
  }
  const keys = useRef(turn)
  useEffect(() => {
    keys.current = turn
  })
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA') return
      if (e.code === 'ArrowRight') keys.current(1)
      if (e.code === 'ArrowLeft') keys.current(-1)
    }
    window.addEventListener('keydown', down)
    return () => window.removeEventListener('keydown', down)
  }, [])

  const leaf = (side: 'left' | 'right', body: ReactNode) => (
    <motion.div
      key={`${mark}-${page}-${side}`}
      initial={calm ? false : { rotateY: (side === 'right') === way.current > 0 ? (side === 'right' ? -75 : 75) : 0, opacity: 0.35 }}
      animate={{ rotateY: 0, opacity: 1 }}
      transition={{ duration: 0.42, ease: 'easeOut' }}
      style={{ ...paper, transformOrigin: side === 'right' ? 'left center' : 'right center' }}
      className={`relative min-w-0 p-4 text-slate-800 md:h-full md:overflow-y-auto ${side === 'left' ? 'rounded-l-lg shadow-[inset_-18px_0_22px_-18px_rgba(0,0,0,0.35)]' : 'rounded-r-lg shadow-[inset_18px_0_22px_-18px_rgba(0,0,0,0.35)]'}`}
    >
      {body}
    </motion.div>
  )

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-2 backdrop-blur-sm sm:p-5" onClick={onClose}>
      <div className="flex h-full max-h-[42rem] w-full max-w-6xl items-stretch justify-center gap-3" onClick={(e) => e.stopPropagation()}>
        <motion.div initial={calm ? false : { scale: 0.85, y: 40, rotateX: 25 }} animate={{ scale: 1, y: 0, rotateX: 0 }} transition={{ type: 'spring', stiffness: 160, damping: 20 }} className="flex min-w-0 flex-1 flex-col rounded-2xl p-2 shadow-2xl ring-1 ring-black/30 sm:p-3" style={{ background: `linear-gradient(135deg, ${cover}, #0f172a)` }} data-book>
          <div className="flex items-center justify-between gap-2 px-1 pb-1.5">
            <div className="hidden truncate text-sm font-extrabold tracking-wide text-white sm:block">{title}</div>
            <div className="flex min-w-0 items-end gap-1 overflow-x-auto">
              {marks.map((m) => (
                <button key={m.id} data-mark={m.id} onClick={() => (onMark(m.id), (way.current = 1))} className={`shrink-0 rounded-t-lg px-3 text-[11px] font-extrabold whitespace-nowrap text-slate-900 transition-all ${mark === m.id ? 'py-2' : 'py-1 opacity-70 hover:opacity-100'}`} style={{ background: m.color }}>
                  {m.label}
                </button>
              ))}
              <button onClick={onClose} aria-label="Close the book" className="ml-1 shrink-0 rounded-full bg-white/15 p-1.5 text-white hover:bg-white/30">
                <Icon name="x" size={14} />
              </button>
            </div>
          </div>
          {tools && <div className="flex flex-wrap items-center gap-1.5 px-1 pb-2">{tools}</div>}
          <div
            className="grid min-h-0 flex-1 grid-cols-1 gap-px overflow-y-auto rounded-lg md:grid-cols-2 md:overflow-hidden"
            style={{ perspective: 1800 }}
            onPointerDown={(e) => (swipe.current = e.pointerType === 'touch' ? e.clientX : null)}
            onPointerUp={(e) => {
              const from = swipe.current
              swipe.current = null
              if (from !== null && Math.abs(e.clientX - from) > 70) turn(e.clientX < from ? 1 : -1)
            }}
          >
            {leaf('left', left)}
            {leaf('right', right)}
          </div>
          <div className="flex items-center justify-between px-1 pt-2 text-xs font-bold text-white">
            <button data-turn="back" disabled={page === 0} onClick={() => turn(-1)} className="rounded-lg bg-white/15 px-3 py-1.5 hover:bg-white/25 disabled:opacity-30">
              ← Turn back
            </button>
            <span className="text-white/70">
              Page {page + 1} of {pages}
            </span>
            <button data-turn="on" disabled={page >= pages - 1} onClick={() => turn(1)} className="rounded-lg bg-white/15 px-3 py-1.5 hover:bg-white/25 disabled:opacity-30">
              Turn page →
            </button>
          </div>
        </motion.div>
        {beside && <div className="hidden w-14 shrink-0 flex-col items-center justify-end gap-3 pb-6 lg:flex">{beside}</div>}
      </div>
    </motion.div>
  )
}
