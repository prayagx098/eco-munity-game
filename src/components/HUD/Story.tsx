import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useGame } from '../../state/gameStore'
import { CHAPTERS, SPEAKERS, progressOf, useStory } from '../../state/story'

/** Small goal tracker under the profile: what the current mystery chapter asks for */
export function StoryTracker() {
  const stage = useStory((s) => s.stage)
  const chapter = useStory((s) => s.chapter)
  const base = useStory((s) => s.base)
  const seen = useStory((s) => s.seen)
  const puzzles = useStory((s) => s.puzzles)
  const completed = useStory((s) => s.completed.length)
  const setBook = useStory((s) => s.setBook)
  const stats = useGame((s) => s.stats)
  const delivered = useGame((s) => s.delivered)
  const [open, setOpen] = useState(true)
  void base
  void seen
  void puzzles
  void stats
  void delivered

  if (stage !== 'active' && stage !== 'outro') return null
  const ch = CHAPTERS[chapter]
  if (!ch) return null
  const prog = progressOf(ch)

  return (
    <div className="pointer-events-auto w-[min(65vw,16rem)] sm:w-64 rounded-xl glass shadow-lg overflow-hidden border border-amber-500/20">
      <button onClick={() => setOpen((o) => !o)} className="flex w-full items-center gap-1.5 px-2.5 py-1.5 text-left bg-slate-900/40">
        <span className="text-base leading-none">{ch.emoji}</span>
        <span className="min-w-0 flex-1">
          <span className="block text-[9px] font-bold tracking-wide text-amber-300 uppercase">
            Chapter {chapter + 1}/{CHAPTERS.length} · {completed}/{CHAPTERS.length} finds
          </span>
          <span className="block truncate text-xs font-bold text-white">{ch.title}</span>
        </span>
        <span className="text-[10px] text-white/60">{open ? '▾' : '▸'}</span>
      </button>
      {open && (
        <ul className="space-y-1 px-2.5 py-2">
          {prog.map(({ obj, have, need, done }) => (
            <li key={obj.id} className="flex items-start gap-1.5 text-[11px] leading-tight">
              <span className={`mt-px ${done ? 'text-amber-400 font-bold' : 'text-white/40'}`}>
                {done ? '✦' : '○'}
              </span>
              <span className={`min-w-0 flex-1 ${done ? 'text-white/40 line-through' : 'text-white'}`}>
                {obj.text}
                {need > 1 && <b className="ml-1 text-amber-300">{have}/{need}</b>}
                {obj.where && !done && <span className="block text-[10px] text-amber-200/80">📍 {obj.where}</span>}
              </span>
            </li>
          ))}
        </ul>
      )}
      <button
        onClick={() => setBook(true)}
        className="w-full border-t border-white/10 py-1 text-[10px] font-semibold text-amber-200/90 hover:bg-white/10 transition-colors"
      >
        📜 Open Thorne's journal (J)
      </button>
    </div>
  )
}

/** Cutscene: speaker portrait and typed-out line, advanced with a tap, Space, Enter, or E */
export function StoryDialog() {
  const dialog = useStory((s) => s.dialog)
  const advance = useStory((s) => s.advance)
  const skip = useStory((s) => s.skip)
  const [shown, setShown] = useState(0)
  const line = dialog ? dialog.lines[dialog.i] : null
  const text = line?.text ?? ''
  const key = dialog ? `${dialog.then}-${dialog.i}` : ''

  useEffect(() => {
    setShown(0)
    if (!key) return
    const t = window.setInterval(() => setShown((n) => (n >= 400 ? n : n + 2)), 20)
    return () => window.clearInterval(t)
  }, [key])

  const next = () => {
    if (shown < text.length) setShown(text.length)
    else advance()
  }

  useEffect(() => {
    if (!dialog) return
    const onKey = (e: KeyboardEvent) => {
      if (['Space', 'Enter', 'KeyE', 'NumpadEnter'].includes(e.code)) {
        e.preventDefault()
        e.stopImmediatePropagation()
        if (!e.repeat) next()
      } else if (e.code === 'Escape') {
        e.preventDefault()
        e.stopImmediatePropagation()
        skip()
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  })

  const sp = line ? SPEAKERS[line.who] ?? SPEAKERS.narrator : SPEAKERS.narrator

  return (
    <AnimatePresence>
      {dialog && line && (
        <motion.div
          className="pointer-events-auto absolute inset-0 z-50 flex items-end justify-center bg-slate-950/45 p-2 pb-3 sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={next}
        >
          <motion.div
            key={key}
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="relative w-full max-w-2xl cursor-pointer rounded-2xl border-2 bg-stone-900/95 text-amber-50 p-3 pl-24 shadow-2xl sm:p-4 sm:pl-28 backdrop-blur-md"
            style={{ borderColor: sp.color, minHeight: '5.5rem' }}
          >
            <div
              className="absolute -top-6 left-3 flex h-20 w-20 items-center justify-center rounded-full border-4 bg-stone-950 text-5xl shadow-lg sm:-top-8 sm:h-24 sm:w-24 sm:text-6xl"
              style={{ borderColor: sp.color }}
            >
              {sp.emoji}
            </div>
            <div className="text-xs font-extrabold tracking-wide uppercase sm:text-sm" style={{ color: sp.color }}>
              {sp.name}
            </div>
            <p className="mt-0.5 text-sm leading-snug font-medium text-stone-200 sm:text-base font-serif">
              {text.slice(0, shown)}
              <span className="opacity-0">{text.slice(shown)}</span>
            </p>
            <div className="mt-2 flex items-center justify-between text-[11px] text-stone-400">
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  skip()
                }}
                className="rounded px-1.5 py-0.5 hover:bg-white/10 text-stone-300"
              >
                Skip ⏩
              </button>
              <span className="animate-pulse font-semibold text-amber-300">
                {dialog.i + 1}/{dialog.lines.length} · tap or press Space ▶
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

/** Thorne's Field Journal: Ancient relics, illustrated notes, and clues */
export function StoryBook() {
  const open = useStory((s) => s.bookOpen)
  const setBook = useStory((s) => s.setBook)
  const chapter = useStory((s) => s.chapter)
  const stage = useStory((s) => s.stage)
  const completed = useStory((s) => s.completed)
  const restart = useStory((s) => s.restart)
  const name = useGame((s) => s.profile.name)
  const saved = useStory((s) => s.saved)
  const [confirm, setConfirm] = useState(false)
  const finished = stage === 'finished'

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="pointer-events-auto absolute inset-0 z-40 flex items-center justify-center bg-slate-950/65 p-3 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setBook(false)}
        >
          <motion.div
            initial={{ scale: 0.94, y: 10 }}
            animate={{ scale: 1, y: 0 }}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[85vh] w-[min(94vw,32rem)] flex-col overflow-hidden rounded-2xl p-4 shadow-2xl sm:rounded-3xl border-2 border-amber-600/40 bg-stone-900 text-stone-100 font-serif"
          >
            {/* Header */}
            <div className="mb-2 flex items-center justify-between border-b border-amber-600/30 pb-2">
              <div>
                <h2 className="text-lg font-bold sm:text-xl text-amber-300 flex items-center gap-2">
                  <span>📜</span> Thorne's Journal
                </h2>
                <div className="text-[11px] font-sans text-stone-400">
                  The Keeper of the Quiet Spring · {completed.length}/{CHAPTERS.length} finds ·{' '}
                  {saved === 'offline' ? '⚠️ offline mode' : saved === 'error' ? '⚠️ save error' : saved === 'saving' || saved === 'loading' ? '☁️ saving…' : '☁️ synced'}
                </div>
              </div>
              <button
                onClick={() => setBook(false)}
                className="flex h-7 w-7 items-center justify-center rounded-full text-stone-400 hover:bg-stone-800"
              >
                ✕
              </button>
            </div>

            {/* Relic collection row */}
            <div className="mb-2 flex items-center justify-center gap-2 rounded-xl bg-stone-950 py-2 border border-stone-800">
              {CHAPTERS.map((c) => {
                const has = completed.includes(c.id)
                return (
                  <span
                    key={c.id}
                    className={`flex h-8 w-8 items-center justify-center rounded-full text-lg transition-all ${
                      has ? 'shadow-[0_0_12px] ring-2 ring-amber-300 scale-105' : 'opacity-25 grayscale'
                    }`}
                    style={{ background: c.relic.color, boxShadow: has ? `0 0 14px ${c.relic.color}` : undefined }}
                    title={c.relic.name}
                  >
                    {c.relic.emoji}
                  </span>
                )
              })}
            </div>

            {/* Certificate if finished */}
            {finished && (
              <div className="mb-2 rounded-xl border-2 border-amber-400 bg-gradient-to-br from-amber-950/80 to-stone-900 p-3 text-center shadow-inner">
                <div className="text-3xl">🏆</div>
                <div className="text-sm font-extrabold text-amber-300 tracking-wide uppercase font-sans">
                  Keeper of the Quiet Spring
                </div>
                <div className="text-xs text-stone-300 mt-0.5">
                  <b>{name}</b> found the truth about Professor Thorne, woke the Quiet Spring and became its newest keeper.
                </div>
              </div>
            )}

            {/* Chapters list */}
            <ul className="min-h-0 flex-1 space-y-2 overflow-y-auto pr-1 font-sans">
              {CHAPTERS.map((c, i) => {
                const done = completed.includes(c.id)
                const current = !finished && i === chapter
                const locked = !done && !current
                return (
                  <li
                    key={c.id}
                    className={`flex items-start gap-2.5 rounded-xl p-2.5 border transition-all ${
                      done
                        ? 'bg-stone-800/80 border-emerald-600/40 text-stone-200'
                        : current
                        ? 'bg-amber-950/40 border-amber-400 ring-1 ring-amber-400'
                        : 'bg-stone-950/50 border-stone-800 opacity-50'
                    }`}
                  >
                    <span className="text-2xl mt-0.5">{locked ? '🔒' : c.emoji}</span>
                    <div className="min-w-0 flex-1 leading-tight">
                      <div className="text-xs font-bold text-amber-200 flex items-center justify-between">
                        <span>
                          Chapter {i + 1}: {c.title}
                        </span>
                        {done && <span className="text-emerald-400 font-bold text-xs">✓ SOLVED</span>}
                      </div>
                      {!locked && (
                        <div className="mt-1 text-[11px] text-stone-300 space-y-0.5">
                          {done ? (
                            <>
                              {/* what this chapter revealed stays readable, so the mystery can be pieced together */}
                              {c.outro
                                .filter((l) => l.who === 'thorne')
                                .map((l) => (
                                  <div key={l.text} className="font-serif text-amber-100 italic">✒️ “{l.text}”</div>
                                ))}
                              <div className="font-serif text-emerald-300/90">💡 <b>Keeper's note:</b> {c.fact}</div>
                            </>
                          ) : (
                            c.objectives.map((o) => (
                              <div key={o.id} className="flex items-center gap-1">
                                <span className="text-amber-400">•</span>
                                <span>{o.text}</span>
                                {o.where && <span className="text-stone-400">({o.where})</span>}
                              </div>
                            ))
                          )}
                        </div>
                      )}
                    </div>
                  </li>
                )
              })}
            </ul>

            {/* Restart footer */}
            <div className="mt-2 flex justify-end font-sans">
              {confirm ? (
                <span className="flex items-center gap-1.5 text-[11px] text-stone-400">
                  Restart the story from chapter 1?
                  <button
                    className="rounded bg-rose-600 px-2 py-0.5 font-bold text-white hover:bg-rose-500"
                    onClick={() => {
                      restart()
                      setConfirm(false)
                    }}
                  >
                    Yes
                  </button>
                  <button
                    className="rounded bg-stone-700 px-2 py-0.5 font-bold text-white hover:bg-stone-600"
                    onClick={() => setConfirm(false)}
                  >
                    No
                  </button>
                </span>
              ) : (
                <button
                  className="text-[11px] font-semibold text-stone-500 hover:text-stone-300"
                  onClick={() => setConfirm(true)}
                >
                  ↺ Restart story
                </button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
