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
            Chapter {chapter + 1}/{CHAPTERS.length} · {completed}/{CHAPTERS.length} relics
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

/** Thorne's Field Journal: a leather book of parchment pages, with the relics, his clues and the trophy */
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
            initial={{ scale: 0.94, y: 10, rotateX: 12 }}
            animate={{ scale: 1, y: 0, rotateX: 0 }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label="Thorne's Field Journal"
            className="journal-leather flex max-h-[88vh] w-[min(94vw,34rem)] flex-col rounded-2xl p-2.5 shadow-2xl sm:p-3.5"
          >
            {/* cover title */}
            <div className="mb-2 flex items-center justify-between gap-2 px-1">
              <div className="min-w-0">
                <h2 className="font-serif text-base font-bold tracking-wide text-amber-200 sm:text-xl">📓 The Lost Chronicles of Thorne</h2>
                <div className="text-[11px] text-amber-100/70">
                  Secrets of the Sunken Sanctuary · {completed.length}/{CHAPTERS.length} relics ·{' '}
                  {saved === 'offline' ? '⚠️ offline mode' : saved === 'error' ? '⚠️ save error' : saved === 'saving' || saved === 'loading' ? '☁️ saving…' : '☁️ synced'}
                </div>
              </div>
              <button onClick={() => setBook(false)} aria-label="Close journal" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-amber-100/70 hover:bg-black/20">
                ✕
              </button>
            </div>

            <div className="journal-page flex min-h-0 flex-1 flex-col rounded-lg p-2.5 sm:p-3.5">
              {/* relic collection */}
              <div className="mb-2 grid grid-cols-7 gap-1 border-b border-dashed border-amber-900/40 pb-2">
                {CHAPTERS.map((c) => {
                  const has = completed.includes(c.id)
                  return (
                    <div key={c.id} className="flex flex-col items-center gap-0.5 text-center" title={has ? c.relic.name : 'Not found yet'}>
                      <span
                        className={`flex h-9 w-9 items-center justify-center rounded-full border-2 text-lg ${has ? 'border-amber-900' : 'border-dashed border-amber-900/35 opacity-45 grayscale'}`}
                        style={has ? { background: c.relic.color, boxShadow: `0 0 10px ${c.relic.color}` } : undefined}
                      >
                        {has ? c.relic.emoji : '?'}
                      </span>
                      <span className="hidden text-[9px] leading-tight text-amber-950/75 sm:block">{has ? c.relic.name.replace(/^The /, '') : '···'}</span>
                    </div>
                  )
                })}
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto pr-1">
                {finished && (
                  <div className="mb-2.5 rounded-lg border-4 border-double border-amber-700 bg-amber-100/70 p-3 text-center">
                    <div className="text-4xl">🏆</div>
                    <div className="font-serif text-base font-extrabold tracking-widest text-amber-900 uppercase">Master Explorer Trophy</div>
                    <div className="handwritten mt-1 text-sm text-amber-950">
                      Awarded to <b>{name}</b>, who found all seven relics and woke the Sunken Sanctuary.
                    </div>
                  </div>
                )}

                <ul className="space-y-2.5">
                  {CHAPTERS.map((c, i) => {
                    const done = completed.includes(c.id)
                    const current = !finished && i === chapter
                    if (!done && !current)
                      return (
                        <li key={c.id} className="flex items-center gap-2 px-1 text-xs text-amber-950/45">
                          <span>🔒</span>
                          <span className="font-serif">Chapter {i + 1} · pages stuck together</span>
                        </li>
                      )
                    // Thorne's own words: the clue that opens the chapter, and what he wrote once it was solved
                    const notes = [...c.intro, ...(done ? c.outro : [])].filter((l) => l.who === 'thorne')
                    return (
                      <li key={c.id} className={`rounded-md p-2 ${current ? 'border-2 border-amber-800/60 bg-amber-200/45' : 'border-b border-amber-900/20'}`}>
                        <div className="flex items-center justify-between gap-2 font-serif text-sm font-bold text-amber-950">
                          <span>
                            {c.emoji} Chapter {i + 1}: {c.title}
                          </span>
                          {done && <span className="shrink-0 -rotate-6 rounded border-2 border-emerald-800 px-1 text-[9px] font-extrabold tracking-widest text-emerald-800">SOLVED</span>}
                        </div>
                        {notes.map((l) => (
                          <p key={l.text} className="handwritten mt-1 text-[13px] leading-snug text-indigo-950">“{l.text}”</p>
                        ))}
                        {done ? (
                          <p className="mt-1 text-[11px] text-emerald-900">💡 <b>Field note:</b> {c.fact}</p>
                        ) : (
                          <ul className="mt-1.5 space-y-0.5 text-[11px] text-amber-950">
                            {c.objectives.map((o) => (
                              <li key={o.id}>
                                ▫️ {o.text}
                                {o.where && <span className="text-amber-900/70"> ({o.where})</span>}
                              </li>
                            ))}
                          </ul>
                        )}
                      </li>
                    )
                  })}
                </ul>
              </div>
            </div>

            <div className="mt-1.5 flex justify-end px-1">
              {confirm ? (
                <span className="flex items-center gap-1.5 text-[11px] text-amber-100/80">
                  Restart the chronicle from chapter 1?
                  <button
                    className="rounded bg-rose-700 px-2 py-0.5 font-bold text-white hover:bg-rose-600"
                    onClick={() => {
                      restart()
                      setConfirm(false)
                    }}
                  >
                    Yes
                  </button>
                  <button className="rounded bg-black/30 px-2 py-0.5 font-bold text-white" onClick={() => setConfirm(false)}>
                    No
                  </button>
                </span>
              ) : (
                <button className="text-[11px] font-semibold text-amber-100/50 hover:text-amber-100" onClick={() => setConfirm(true)}>
                  ↺ Restart chronicle
                </button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
