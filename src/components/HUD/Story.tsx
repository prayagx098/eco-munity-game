import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useGame } from '../../state/gameStore'
import { ACTS, CHAPTERS, SPEAKERS, hackComplete, pagesOf, pendingMeet, progressOf, settingOf, useStory, type Setting } from '../../state/story'
import { GUIDES } from '../../state/world'
import { sfx } from '../../audio/audio'

/** a key pressed while writing a chat message belongs to the message, never to the story */
const typing = (e: KeyboardEvent) => e.target instanceof HTMLElement && !!e.target.closest('input, textarea')

const CARD = 'pointer-events-auto w-[min(65vw,16rem)] sm:w-64 rounded-xl glass shadow-lg'

/** testing only: adding ?hack to the address puts "Complete" buttons on the mission card */
const HACK = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('hack')

/** shows when the pointer is over its task (and always on touch screens, which cannot hover) */
function HackButton({ id, label = 'Complete' }: { id?: string; label?: string }) {
  if (!HACK) return null
  return (
    <button onClick={() => hackComplete(id)} className="shrink-0 rounded bg-fuchsia-600 px-1.5 py-0.5 text-[9px] font-extrabold text-white opacity-0 transition-opacity group-hover:opacity-100 hover:bg-fuchsia-500 focus-visible:opacity-100 pointer-coarse:opacity-100">
      {label}
    </button>
  )
}

/** The mission card under the profile: what to do next, and pausing or resuming your own mission */
export function StoryTracker() {
  const stage = useStory((s) => s.stage)
  const chapter = useStory((s) => s.chapter)
  const paused = useStory((s) => s.paused)
  const jobs = useStory((s) => s.jobs)
  const puzzles = useStory((s) => s.puzzles)
  const found = useStory((s) => s.found)
  const ready = useStory((s) => s.ready)
  const completed = useStory((s) => s.completed.length)
  const setBook = useStory((s) => s.setBook)
  const pause = useStory((s) => s.pause)
  const resume = useStory((s) => s.resume)
  const [open, setOpen] = useState(true)
  void jobs
  void found
  void puzzles

  const ch = CHAPTERS[chapter]
  if (!ready || !ch || stage === 'finished') return null

  if (stage === 'new')
    return (
      <div className={`${CARD} group border border-amber-400/60 px-2.5 py-2`}>
        <div className="text-[9px] font-bold tracking-wide text-amber-300 uppercase">A mystery in town</div>
        <div className="mt-0.5 text-xs font-bold text-white">❗ Something has been found</div>
        <div className="mt-0.5 text-[11px] text-amber-100/80">
          Talk to <b>Nila</b> at the Old School Library (<b>?</b> on the map), or to the archaeologists at the Centre (<b>A</b>). Or just play until you are ready.
        </div>
        <HackButton label="Complete" />
      </div>
    )

  if (paused)
    return (
      <div className={`${CARD} border border-white/20 px-2.5 py-2`}>
        <div className="text-[9px] font-bold tracking-wide text-white/60 uppercase">Free play · mission paused</div>
        <div className="mt-0.5 truncate text-xs font-bold text-white">
          {ch.emoji} Level {chapter + 1}: {ch.title}
        </div>
        <button onClick={resume} className="mt-1.5 w-full rounded-lg bg-amber-500 py-1 text-[11px] font-extrabold text-stone-950 hover:bg-amber-400">
          ▶ Resume mission
        </button>
      </div>
    )

  const meet = pendingMeet({ stage, chapter })
  const prog = stage === 'active' || stage === 'outro' ? progressOf(ch) : []

  return (
    <div className={`${CARD} overflow-hidden border border-amber-500/20`}>
      {HACK && (
        <div className="group flex items-center justify-between bg-fuchsia-950/60 px-2.5 py-1 text-[9px] font-bold tracking-wide text-fuchsia-200 uppercase">
          <span>Test mode</span>
          <HackButton label={stage === 'active' ? 'Complete mission' : 'Complete this step'} />
        </div>
      )}
      <button onClick={() => setOpen((o) => !o)} className="flex w-full items-center gap-1.5 bg-slate-900/40 px-2.5 py-1.5 text-left">
        <span className="text-base leading-none">{ch.emoji}</span>
        <span className="min-w-0 flex-1">
          <span className="block text-[9px] font-bold tracking-wide text-amber-300 uppercase">
            {stage === 'return' ? 'One last walk' : `Mission ${chapter + 1}/${CHAPTERS.length} · ${completed} relics`}
          </span>
          <span className="block truncate text-xs font-bold text-white">{ch.title}</span>
        </span>
        <span className="text-[10px] text-white/60">{open ? '▾' : '▸'}</span>
      </button>
      {open &&
        (meet ? (
          <div className="px-2.5 py-2 text-[11px] text-amber-100/90">
            <b className="text-white">🏛️ Go to the Archaeology Centre.</b> Talk to {GUIDES.filter((g) => meet.includes(g.id)).map((g) => g.name).join(' or ')} (press E). It is marked <b>A</b> on the map.
          </div>
        ) : stage === 'intro' ? (
          <div className="px-2.5 py-2 text-[11px] text-amber-100/90">📱 News is on the way. Your phone will ring shortly.</div>
        ) : (
          <ul className="space-y-1 px-2.5 py-2">
            {prog.map(({ obj, have, need, done }) => (
              <li key={obj.id} className="group flex items-start gap-1.5 text-[11px] leading-tight">
                <span className={`mt-px ${done ? 'font-bold text-amber-400' : 'text-white/40'}`}>{done ? '✦' : '○'}</span>
                <span className={`min-w-0 flex-1 ${done ? 'text-white/40 line-through' : 'text-white'}`}>
                  {obj.text}
                  {need > 1 && (
                    <b className="ml-1 text-amber-300">
                      {have}/{need}
                    </b>
                  )}
                  {obj.where && !done && <span className="block text-[10px] text-amber-200/80">📍 {obj.where}</span>}
                </span>
                {!done && stage === 'active' && <HackButton id={obj.id} />}
              </li>
            ))}
          </ul>
        ))}
      <div className="flex divide-x divide-white/10 border-t border-white/10 text-[10px] font-semibold">
        <button onClick={() => setBook(true)} className="flex-1 py-1 text-amber-200/90 transition-colors hover:bg-white/10">
          📜 Journal (J)
        </button>
        <button onClick={pause} className="flex-1 py-1 text-white/70 transition-colors hover:bg-white/10">
          ⏸ Pause mission
        </button>
      </div>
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
      if (typing(e)) return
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
  const setting: Setting = dialog && line ? settingOf(dialog, line.who) : 'scene'

  return (
    <AnimatePresence>
      {dialog && line && (
        <motion.div
          className={`pointer-events-auto absolute inset-0 z-50 flex p-2 pb-3 sm:p-6 ${setting === 'phone' ? 'items-end justify-center sm:items-center sm:justify-end sm:pr-[6vw]' : setting === 'journal' ? 'items-end justify-center bg-slate-950/35 sm:items-center' : 'items-end justify-center'}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={next}
          role="dialog"
          aria-label={`${sp.name} says`}
        >
          {setting === 'phone' ? (
            <PhoneCard key="phone" name={sp.name} emoji={sp.emoji} color={sp.color} controls={<Controls i={dialog.i} total={dialog.lines.length} skip={skip} />}>
              <Typed text={text} shown={shown} />
            </PhoneCard>
          ) : setting === 'journal' ? (
            <motion.div key={key} initial={{ rotateY: -35, opacity: 0, y: 14 }} animate={{ rotateY: 0, opacity: 1, y: 0 }} transition={{ type: 'spring', damping: 18 }} className="journal-page w-full max-w-lg cursor-pointer rounded-xl border-4 border-amber-900/70 p-4 shadow-2xl sm:p-6" style={{ transformPerspective: 900 }}>
              <div className="font-serif text-[11px] font-bold tracking-widest text-amber-900/80 uppercase">📓 Reading Thorne’s journal</div>
              <p className="handwritten mt-2 text-lg leading-relaxed text-indigo-950 sm:text-xl">
                <Typed text={text} shown={shown} />
              </p>
              <Controls i={dialog.i} total={dialog.lines.length} skip={skip} dark />
            </motion.div>
          ) : setting === 'person' ? (
            <motion.div key={key} initial={{ y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="relative w-full max-w-2xl cursor-pointer rounded-2xl border-2 bg-stone-900/92 p-3 pl-24 text-stone-100 shadow-2xl backdrop-blur-md sm:p-4 sm:pl-28" style={{ borderColor: sp.color, minHeight: '5.5rem' }}>
              <div className="absolute -top-6 left-3 flex h-20 w-20 items-center justify-center rounded-full border-4 bg-stone-950 text-5xl shadow-lg sm:-top-8 sm:h-24 sm:w-24 sm:text-6xl" style={{ borderColor: sp.color }}>
                {sp.emoji}
              </div>
              <div className="text-xs font-extrabold tracking-wide uppercase sm:text-sm" style={{ color: sp.color }}>
                {sp.name}
              </div>
              <p className="mt-0.5 font-serif text-sm leading-snug font-medium sm:text-base">
                <Typed text={text} shown={shown} />
              </p>
              <Controls i={dialog.i} total={dialog.lines.length} skip={skip} />
            </motion.div>
          ) : (
            <motion.div key={key} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="w-full max-w-3xl cursor-pointer rounded-2xl bg-slate-950/80 px-5 py-3 text-center shadow-2xl backdrop-blur-sm">
              <p className="font-serif text-base leading-relaxed text-amber-50 italic sm:text-lg">
                <Typed text={text} shown={shown} />
              </p>
              <Controls i={dialog.i} total={dialog.lines.length} skip={skip} />
            </motion.div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  )
}

const Typed = ({ text, shown }: { text: string; shown: number }) => (
  <>
    {text.slice(0, shown)}
    <span className="opacity-0">{text.slice(shown)}</span>
  </>
)

function Controls({ i, total, skip, dark }: { i: number; total: number; skip: () => void; dark?: boolean }) {
  return (
    <div className="mt-2 flex items-center justify-between gap-3 font-sans text-[11px]">
      <button
        onClick={(e) => {
          e.stopPropagation()
          skip()
        }}
        className={`rounded px-1.5 py-0.5 ${dark ? 'text-amber-900 hover:bg-amber-900/10' : 'text-stone-300 hover:bg-white/10'}`}
      >
        Skip ⏩
      </button>
      <span className={`animate-pulse font-semibold ${dark ? 'text-amber-900' : 'text-amber-300'}`}>
        {i + 1}/{total} · tap or press Space ▶
      </span>
    </div>
  )
}

/** a call in progress: the caller, the call timer and a little moving voice line */
function PhoneCard({ name, emoji, color, controls, children }: { name: string; emoji: string; color: string; controls: React.ReactNode; children: React.ReactNode }) {
  const [seconds, setSeconds] = useState(0)
  useEffect(() => {
    const t = window.setInterval(() => setSeconds((n) => n + 1), 1000)
    return () => window.clearInterval(t)
  }, [])
  return (
    <motion.div initial={{ y: 90, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', damping: 20 }} className="w-full max-w-[20rem] cursor-pointer rounded-[2rem] border-[6px] border-slate-800 bg-gradient-to-b from-slate-900 to-slate-950 p-4 text-slate-100 shadow-2xl">
      <div className="mx-auto mb-2 h-1.5 w-16 rounded-full bg-slate-700" />
      <div className="flex items-center gap-3">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-4 bg-slate-800 text-3xl" style={{ borderColor: color }}>
          {emoji}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm leading-tight font-extrabold">{name}</span>
          <span className="block text-[11px] font-semibold text-emerald-400">
            📞 On a call · {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}
          </span>
        </span>
      </div>
      <div className="my-2 flex h-5 items-center justify-center gap-0.5" aria-hidden>
        {Array.from({ length: 22 }, (_, i) => (
          <motion.span key={i} className="w-1 rounded-full" style={{ background: color }} animate={{ height: [4, 5 + ((i * 7) % 14), 4] }} transition={{ repeat: Infinity, duration: 0.5 + (i % 5) * 0.09 }} />
        ))}
      </div>
      <p className="min-h-[5.5rem] text-sm leading-snug font-medium">{children}</p>
      {controls}
    </motion.div>
  )
}

/** The phone ringing. The player chooses when to answer, so nothing interrupts what they are doing */
export function IncomingCall() {
  const ringing = useStory((s) => s.ringing)
  const answer = useStory((s) => s.answer)
  const later = useStory((s) => s.later)
  const sp = ringing ? (SPEAKERS[ringing.caller] ?? SPEAKERS.narrator) : null

  useEffect(() => {
    if (!ringing) return
    const ring = () => {
      sfx('bike-bell')
      navigator.vibrate?.(180)
    }
    ring()
    const t = window.setInterval(ring, 2600)
    const onKey = (e: KeyboardEvent) => {
      if (typing(e) || (e.code !== 'KeyF' && e.code !== 'Enter')) return
      e.preventDefault()
      e.stopImmediatePropagation()
      answer()
    }
    window.addEventListener('keydown', onKey, true)
    return () => {
      window.clearInterval(t)
      window.removeEventListener('keydown', onKey, true)
    }
  }, [ringing, answer])

  return (
    <AnimatePresence>
      {ringing && sp && (
        <motion.div className="pointer-events-auto absolute right-2 bottom-24 z-40 w-64 rounded-3xl border-4 border-slate-800 bg-slate-950/95 p-3 text-white shadow-2xl sm:right-4 sm:bottom-6" initial={{ x: 120, opacity: 0 }} animate={{ x: 0, opacity: 1, rotate: [0, -2.5, 2.5, -2, 2, 0, 0, 0, 0] }} exit={{ x: 120, opacity: 0 }} transition={{ rotate: { repeat: Infinity, duration: 1.3 } }} role="alertdialog" aria-label={`${sp.name} is calling`}>
          <div className="text-center text-[10px] font-bold tracking-widest text-emerald-400 uppercase">Incoming call</div>
          <div className="mt-1.5 flex items-center gap-2.5">
            <span className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-slate-800 text-2xl">
              <span className="absolute inset-0 animate-ping rounded-full border-2" style={{ borderColor: sp.color }} />
              {sp.emoji}
            </span>
            <span className="text-sm leading-tight font-extrabold">{sp.name}</span>
          </div>
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            <button onClick={later} className="rounded-full bg-slate-700 py-2 text-xs font-bold hover:bg-slate-600">
              ⏰ In a bit
            </button>
            <button onClick={answer} className="rounded-full bg-emerald-600 py-2 text-xs font-extrabold hover:bg-emerald-500">
              📞 Answer (F)
            </button>
          </div>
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
  const found = useStory((s) => s.found)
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
              <div className="mb-2 grid grid-cols-8 gap-1 border-b border-dashed border-amber-900/40 pb-2">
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
                      <span className="sr-only">{has ? c.relic.name : 'Not found yet'}</span>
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
                      Awarded to <b>{name}</b>, who completed all sixteen levels and woke the Sunken Sanctuary.
                    </div>
                  </div>
                )}

                <ul className="space-y-2.5">
                  {CHAPTERS.map((c, i) => {
                    const done = completed.includes(c.id)
                    const current = !finished && i === chapter
                    const actTitle = i === 0 || CHAPTERS[i - 1].act !== c.act ? <div className="mb-1.5 border-b-2 border-amber-900/50 pt-1 font-serif text-xs font-extrabold tracking-widest text-amber-900 uppercase">{ACTS[c.act]}</div> : null
                    if (!done && !current)
                      return (
                        <li key={c.id}>
                          {actTitle}
                          <div className="flex items-center gap-2 px-1 text-xs text-amber-950/45">
                            <span>🔒</span>
                            <span className="font-serif">Level {i + 1} · pages stuck together</span>
                          </div>
                        </li>
                      )
                    // Thorne's own words: the clue that opens the chapter, and what he wrote once it was solved
                    const notes = [...c.intro, ...(done ? c.outro : [])].filter((l) => l.who === 'thorne')
                    return (
                      <li key={c.id}>
                        {actTitle}
                        <div className={`rounded-md p-2 ${current ? 'border-2 border-amber-800/60 bg-amber-200/45' : 'border-b border-amber-900/20'}`}>
                        <div className="flex items-center justify-between gap-2 font-serif text-sm font-bold text-amber-950">
                          <span>
                            {c.emoji} Level {i + 1}: {c.title}
                          </span>
                          {done && <span className="shrink-0 -rotate-6 rounded border-2 border-emerald-800 px-1 text-[9px] font-extrabold tracking-widest text-emerald-800">SOLVED</span>}
                        </div>
                        {notes.map((l) => (
                          <p key={l.text} className="handwritten mt-1 text-[13px] leading-snug text-indigo-950">“{l.text}”</p>
                        ))}
                        {pagesOf(c, found, done)
                          .filter((p) => p.got)
                          .map((p) => (
                            <p key={p.text} className="handwritten mt-1 text-[12px] leading-snug text-indigo-900/90">📜 {p.text}</p>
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
                        </div>
                      </li>
                    )
                  })}
                </ul>
              </div>
            </div>

            <div className="mt-1.5 flex justify-end px-1">
              {confirm ? (
                <span className="flex items-center gap-1.5 text-[11px] text-amber-100/80">
                  Restart the chronicle from the very beginning?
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
