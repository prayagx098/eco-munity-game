import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { CHAPTERS, SONG_LEAD, chapterOfPuzzle, hintsReady, pagesOf, songSeconds, useStory, type Play } from '../../state/story'
import { PUZZLES, needsCheck, pipeFlow, pipeOpenings, slideAt, torque, traceBeam, type PuzzleDef } from '../../state/puzzles'
import type { PuzzleKey } from '../../state/storySites'

interface Button {
  face: string
  label: string
  on?: boolean
  off?: boolean
  /** draw the face large (channel shapes) */
  big?: boolean
}

/** openings (north 1, east 2, south 4, west 8) as line drawings */
const CHANNEL: Record<number, string> = { 5: '┃', 10: '━', 3: '┗', 6: '┏', 12: '┓', 9: '┛', 7: '┣', 14: '┳', 13: '┫', 11: '┻' }

/** the same pieces as the 3D machine, as buttons: for keyboards, small screens and screen readers */
function buttons(def: PuzzleDef, state: number[]): { items: Button[]; columns: number } {
  switch (def.type) {
    case 'wheels':
      return { columns: def.wheels.length, items: def.wheels.map((w, i) => ({ face: w[state[i]], label: `Drum ${i + 1}, showing ${w[state[i]]}` })) }
    case 'rotors':
      return { columns: def.pieces.length > 3 ? 2 : 1, items: def.pieces.map((p, i) => ({ face: `${p.icon} ${p.label}: ${def.faces[state[i]]}`, label: `Turn ${p.label}, now ${def.faces[state[i]]}` })) }
    case 'sequence':
      return { columns: 2, items: def.pieces.map((p, i) => ({ face: `${state.includes(i) ? `${state.indexOf(i) + 1}. ` : ''}${p.icon} ${p.label}`, label: p.label, on: state.includes(i) })) }
    case 'memory':
      return { columns: 3, items: def.pieces.map((p) => ({ face: p.icon ?? '', label: p.label })) }
    case 'pipes': {
      const wet = pipeFlow(def, state).wet
      // each button draws its channel the way it is turned now
      return { columns: def.size, items: state.map((_, i) => ({ face: CHANNEL[pipeOpenings(def, state, i)] ?? '·', label: `Turn the stone in row ${Math.floor(i / def.size) + 1}, column ${(i % def.size) + 1}${wet.includes(i) ? ', wet' : ''}`, on: wet.includes(i), big: true })) }
    }
    case 'mirrors':
      return { columns: 3, items: def.mirrors.map((m, i) => ({ face: `${i + 1}  ${state[i] === 0 ? '╱' : '╲'}`, label: `Swing the mirror in row ${m.r + 1}, column ${m.c + 1}` })) }
    case 'lights':
      return { columns: def.size, items: state.map((v, i) => ({ face: v ? '🔥' : '⚫', label: `Brazier row ${Math.floor(i / def.size) + 1}, column ${(i % def.size) + 1}, ${v ? 'lit' : 'dark'}`, on: !!v })) }
    case 'hanoi':
      return {
        columns: 3,
        items: ['Plinth I', 'Plinth II', 'Plinth ★'].map((name, peg) => ({ face: `${name}\n${state.slice(0, def.discs).map((p, d) => (p === peg && state[def.discs] !== d ? '▬▭▫▪'[d] : '')).join(' ') || '–'}`, label: name })),
      }
    case 'jars':
      return { columns: 3, items: def.sizes.map((size, i) => ({ face: `${state[i]} of ${size}`, label: `${def.pieces[i].label} holding ${state[i]}`, on: state[def.sizes.length] === i })) }
    case 'slide':
      return { columns: def.size, items: state.map((piece, i) => ({ face: piece === def.size * def.size - 1 ? '' : String(piece + 1), label: `Slide tile ${piece + 1}`, off: !slideAt(def.size, state, i) })) }
    case 'levers':
      return {
        columns: 2,
        items: def.weights.map((w, i) => {
          const slot = state[i] ? def.slots[state[i] - 1] : 0
          return { face: `🪨 ${w}: ${slot ? `${slot < 0 ? '⬅' : '➡'} ${Math.abs(slot)}` : 'on the floor'}`, label: `Move the stone of weight ${w}`, on: !!state[i] }
        }),
      }
  }
}

/** a line that says what the machine is doing */
function status(def: PuzzleDef, play: Play, key: PuzzleKey, now: number): string {
  const s = play.state
  if (play.winning) return '✨ Something is happening…'
  switch (def.type) {
    case 'sequence':
      return `${s.length} of ${def.answer.length} chosen`
    case 'memory': {
      const round = def.rounds[s[0]]
      if (!round) return ''
      const singing = now < play.songAt + (SONG_LEAD + songSeconds(key, s)) * 1000 - 500
      return `Song ${s[0] + 1} of ${def.rounds.length} · ${singing ? '👂 listen…' : `your turn${round.backwards ? ', BACKWARDS' : ''}: ${s[1]} of ${round.song.length}`}`
    }
    case 'pipes': {
      const f = pipeFlow(def, s)
      return `Gates running: ${f.fed.filter(Boolean).length} of ${f.fed.length} · spills: ${f.leaks}`
    }
    case 'mirrors':
      return `Crystals awake: ${traceBeam(def, s).lit.filter(Boolean).length} of ${def.targets.length}`
    case 'lights':
      return `Braziers lit: ${s.filter(Boolean).length} of ${s.length}`
    case 'hanoi':
      return `Moves: ${Math.floor(play.moves / 2)}${s[def.discs] >= 0 ? ' · stone in the air' : ''}`
    case 'jars':
      return s[def.sizes.length] >= 0 ? 'Now choose where to pour' : 'Choose an urn to pour from'
    case 'levers': {
      const t = torque(def, s)
      return t === 0 ? 'The beam is level' : `The beam leans ${t < 0 ? 'left' : 'right'}`
    }
    default:
      return ''
  }
}

function Panel({ puzzle }: { puzzle: PuzzleKey }) {
  const play = useStory((s) => s.play)
  const found = useStory((s) => s.found)
  const { tap, check, resetPuzzle, replaySong, showHint, closePuzzle } = useStory.getState()
  const [now, setNow] = useState(() => Date.now())
  const [perf, setPerf] = useState(() => performance.now())
  const [folded, setFolded] = useState(false)
  const [wrong, setWrong] = useState(false)
  const def = PUZZLES[puzzle]
  const chapter = chapterOfPuzzle(puzzle)

  useEffect(() => {
    const t = window.setInterval(() => (setNow(Date.now()), setPerf(performance.now())), 300)
    return () => window.clearInterval(t)
  }, [])
  const missAt = play?.missAt ?? 0
  useEffect(() => {
    if (!missAt) return
    setWrong(true)
    const t = window.setTimeout(() => setWrong(false), 1800)
    return () => window.clearTimeout(t)
  }, [missAt])
  useEffect(() => () => void (document.body.style.cursor = ''), [])

  // number keys tap pieces, Enter pulls the lock, R starts over
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const digit = /^(?:Digit|Numpad)([1-9])$/.exec(e.code)
      if (digit) tap(Number(digit[1]) - 1 < buttons(def, useStory.getState().play?.state ?? []).items.length ? Number(digit[1]) - 1 : 0)
      else if (e.code === 'KeyR') resetPuzzle()
      else if (e.code === 'Enter' && needsCheck(def) && (e.target as HTMLElement).tagName !== 'BUTTON') check()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [def, tap, resetPuzzle, check])

  if (!play) return null
  const { items, columns } = buttons(def, play.state)
  const ready = hintsReady(play, now)
  const pages = chapter ? pagesOf(chapter, found, true) : []
  const line = status(def, play, puzzle, perf)

  return (
    <motion.div
      className="pointer-events-auto absolute inset-x-1.5 bottom-1.5 z-30 flex max-h-[46vh] flex-col overflow-hidden rounded-2xl border-2 border-amber-600/60 bg-stone-900/94 text-stone-100 shadow-2xl backdrop-blur md:inset-x-auto md:top-3 md:right-3 md:bottom-3 md:max-h-none md:w-[22rem]"
      initial={{ opacity: 0, x: 40 }}
      animate={{ opacity: 1, x: wrong ? [0, -9, 8, -5, 0] : 0 }}
      exit={{ opacity: 0, x: 40 }}
      role="dialog"
      aria-label={def.title}
    >
      <div className="flex items-start gap-2 border-b border-amber-600/30 px-3 py-2">
        <div className="min-w-0 flex-1">
          <div className="text-[10px] font-bold tracking-widest text-amber-500 uppercase">
            Level {chapter ? CHAPTERS.indexOf(chapter) + 1 : ''} of {CHAPTERS.length}
          </div>
          <h2 className="font-serif text-lg leading-tight font-bold text-amber-300">{def.title}</h2>
        </div>
        <button onClick={() => setFolded((f) => !f)} className="rounded-lg px-2 py-1 text-xs text-stone-300 hover:bg-white/10 md:hidden">
          {folded ? 'Show clue' : 'Hide clue'}
        </button>
        <button onClick={closePuzzle} aria-label="Leave the puzzle" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-stone-400 hover:bg-stone-800">
          ✕
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-3 py-2">
        <div className={folded ? 'hidden md:block' : ''}>
          <p className="rounded-xl bg-amber-950/50 p-2.5 font-serif text-sm leading-snug text-amber-100 italic">{def.clue}</p>
          {pages.length > 0 && (
            <div className="journal-page mt-2 rounded-lg p-2">
              <div className="text-[10px] font-bold tracking-widest text-amber-900/80 uppercase">Your journal pages</div>
              {pages.map((p) => (
                <p key={p.text} className="handwritten mt-1 text-[13px] leading-snug text-indigo-950">
                  📜 {p.text}
                </p>
              ))}
            </div>
          )}
          <p className="mt-2 text-[11px] leading-snug text-stone-400">
            {def.how} Tap the pieces in the world, or use these buttons (keys 1–9).
          </p>
        </div>

        <div className="mt-2 grid gap-1.5" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
          {items.map((b, i) => (
            <button
              key={i}
              aria-label={b.label}
              disabled={b.off || play.winning}
              onClick={() => tap(i)}
              className={`min-h-9 rounded-lg border-2 px-1 py-1 text-center font-bold ${b.big ? 'font-mono text-2xl leading-none' : 'text-xs'} whitespace-pre-line transition active:scale-95 disabled:opacity-35 ${b.on ? (b.big ? 'border-sky-400 bg-sky-900/60 text-sky-200' : 'border-amber-400 bg-amber-900/60') : 'border-stone-700 bg-stone-800 hover:border-amber-400'}`}
            >
              {b.face}
            </button>
          ))}
        </div>

        <p className="mt-2 min-h-4 text-center text-xs font-bold text-sky-300" aria-live="polite">
          {line}
        </p>
        {wrong && <p className="text-center text-xs font-bold text-rose-300">{def.type === 'memory' ? 'A wrong note. The stones will sing it again.' : def.type === 'sequence' ? 'The stones go dark. That was not the order.' : 'It will not budge. Something is not right.'}</p>}

        {def.hints.slice(0, play.hintsShown).map((h, i) => (
          <p key={h} className="mt-1.5 rounded-lg bg-sky-950/70 p-2 text-xs leading-snug text-sky-100">
            💡 <b>Hint {i + 1}:</b> {h}
          </p>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-1.5 border-t border-white/10 px-3 py-2">
        {needsCheck(def) && (
          <button onClick={check} disabled={play.winning} className="w-full rounded-xl bg-amber-500 py-2 text-sm font-extrabold text-stone-950 hover:bg-amber-400 disabled:opacity-40">
            🔓 Pull the lock
          </button>
        )}
        {play.hintsShown < 3 && (
          <button onClick={showHint} disabled={ready <= play.hintsShown} className="flex-1 rounded-lg border border-sky-700 py-1.5 text-xs font-bold text-sky-300 hover:bg-white/10 disabled:border-stone-700 disabled:text-stone-500">
            {ready > play.hintsShown ? `💡 Read hint ${play.hintsShown + 1}` : '💡 Keep trying to earn a hint'}
          </button>
        )}
        {def.type === 'memory' && (
          <button onClick={replaySong} className="rounded-lg border border-stone-700 px-2.5 py-1.5 text-xs font-bold hover:bg-white/10">
            🔁 Hear it again
          </button>
        )}
        <button onClick={resetPuzzle} className="rounded-lg border border-stone-700 px-2.5 py-1.5 text-xs font-bold text-stone-300 hover:bg-white/10">
          ↺ Reset
        </button>
      </div>
    </motion.div>
  )
}

export function PuzzlePanel() {
  const puzzle = useStory((s) => s.openPuzzle)
  return <AnimatePresence>{puzzle && <Panel key={puzzle} puzzle={puzzle} />}</AnimatePresence>
}
