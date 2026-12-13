/** The research notebook as a real book: chapters by level, one experiment to a spread, and room for your own notes. */
import { useState } from 'react'
import { sfx } from '../../audio/audio'
import { ACTIONS, EXPERIMENTS, EXPERIMENT_COINS, SUB, stagesOf, type Experiment, type Substance } from '../../state/lab'
import { Jar } from '../art/LabArt'
import { Book } from './Book'

const CHAPTERS = [
  { id: '1', label: 'Starter', color: '#86efac' },
  { id: '2', label: 'Explorer', color: '#7dd3fc' },
  { id: '3', label: 'Expert', color: '#f9a8d4' },
]
const INKS = [
  { id: 'blue', color: '#1d4ed8' },
  { id: 'black', color: '#111827' },
  { id: 'red', color: '#b91c1c' },
]
const PER_INDEX = 14

const NOTES_KEY = 'eco-lab-notes'
const loadNotes = (): Record<string, string> => {
  try {
    return JSON.parse(localStorage.getItem(NOTES_KEY) ?? '{}')
  } catch {
    return {}
  }
}

export function LabBook({ done, onSetUp, onClose }: { done: string[]; onSetUp: (e: Experiment) => void; onClose: () => void }) {
  const [mark, setMark] = useState('contents')
  const [page, setPage] = useState(0)
  const [help, setHelp] = useState<string[]>([])
  const [notes, setNotes] = useState(loadNotes)
  const [ink, setInk] = useState(INKS[0].color)

  const chapter = EXPERIMENTS.filter((e) => String(e.level) === mark)
  /** the first pages of a chapter are its index, then one spread for each experiment */
  const indexPages = Math.ceil(chapter.length / (PER_INDEX * 2))
  const pages = mark === 'contents' ? 1 : indexPages + chapter.length
  const exp = mark !== 'contents' && page >= indexPages ? chapter[page - indexPages] : undefined
  const open = (e: Experiment) => {
    const list = EXPERIMENTS.filter((x) => x.level === e.level)
    sfx('plant')
    setMark(String(e.level))
    setPage(Math.ceil(list.length / (PER_INDEX * 2)) + list.indexOf(e))
  }
  const write = (id: string, text: string) => {
    const next = { ...notes, [id]: text }
    setNotes(next)
    try {
      localStorage.setItem(NOTES_KEY, JSON.stringify(next))
    } catch {
      /* private mode: the note stays for this visit */
    }
  }

  const bar = (list: Experiment[]) => {
    const got = list.filter((e) => done.includes(e.id)).length
    return (
      <>
        <div className="h-2.5 overflow-hidden rounded-full bg-amber-200">
          <div className="h-full bg-emerald-500" style={{ width: `${(got / list.length) * 100}%` }} />
        </div>
        <div className="mt-0.5 text-[11px] font-bold text-slate-500">
          {got} of {list.length} discovered
        </div>
      </>
    )
  }
  const index = (half: number) => (
    <ol start={page * PER_INDEX * 2 + half * PER_INDEX + 1}>
      {chapter.slice(page * PER_INDEX * 2 + half * PER_INDEX, page * PER_INDEX * 2 + (half + 1) * PER_INDEX).map((e) => (
        <li key={e.id}>
          <button data-entry={e.id} onClick={() => open(e)} className="flex h-7 w-full items-center gap-2 text-left text-[13px] hover:text-cyan-700">
            <span className={`w-4 text-center font-extrabold ${done.includes(e.id) ? 'text-emerald-600' : 'text-slate-300'}`}>{done.includes(e.id) ? '✓' : '○'}</span>
            <span className="truncate font-semibold">{done.includes(e.id) ? e.name : e.ask}</span>
          </button>
        </li>
      ))}
    </ol>
  )

  let left
  let right
  if (mark === 'contents') {
    left = (
      <>
        <div className="font-serif text-2xl font-bold text-amber-950">My research notebook</div>
        <p className="mt-2 text-sm leading-7">A scientist asks a question, tries it, watches carefully and writes down what happened. Pick a chapter, choose a question and set it up on your table.</p>
        <div className="mt-4">{bar(EXPERIMENTS)}</div>
        <p className="mt-4 text-sm leading-7 text-slate-600">Turn pages with the buttons, the arrow keys or a swipe. Pick up a pen at the side to change your ink.</p>
      </>
    )
    right = (
      <>
        <div className="font-serif text-lg font-bold text-amber-950">Contents</div>
        {CHAPTERS.map((c) => (
          <button key={c.id} onClick={() => (setMark(c.id), setPage(0))} className="mt-3 block w-full rounded-xl p-3 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md" style={{ background: `${c.color}55` }}>
            <div className="mb-1.5 text-sm font-extrabold">{c.label}</div>
            {bar(EXPERIMENTS.filter((e) => String(e.level) === c.id))}
          </button>
        ))}
      </>
    )
  } else if (!exp) {
    left = (
      <>
        <div className="mb-1 font-serif text-lg font-bold text-amber-950">{CHAPTERS.find((c) => c.id === mark)!.label} questions</div>
        {index(0)}
      </>
    )
    right = index(1)
  } else {
    const found = done.includes(exp.id)
    const show = found || help.includes(exp.id)
    const ids = exp.needs.map((n) => n.split('|'))
    left = (
      <>
        <div className="flex items-center justify-between text-[11px] font-extrabold tracking-wide uppercase">
          <span className="text-slate-400">Experiment {page - indexPages + 1}</span>
          {found ? <span className="rotate-3 rounded border-2 border-emerald-600 px-2 text-emerald-700">Discovered</span> : <span className="text-amber-700">{EXPERIMENT_COINS[exp.level]} coins</span>}
        </div>
        <div className="mt-1 font-serif text-xl leading-snug font-bold text-amber-950">{found ? exp.name : exp.ask}</div>
        {found && <div className="text-sm italic text-slate-600">{exp.ask}</div>}
        <div className="mt-3 text-[11px] font-extrabold tracking-wide text-cyan-800 uppercase">You need</div>
        {show ? (
          <>
            <div className="mt-1 flex flex-wrap items-end gap-2">
              {ids.map((n) => (
                <div key={n[0]} className="w-20 rounded-lg bg-slate-800 p-1.5 text-center">
                  <Jar sub={SUB[n[0]] as Substance} className="mx-auto h-10 w-10" />
                  <div className="text-[10px] leading-tight font-semibold text-white">{n.map((i) => SUB[i].name).join(' or ')}</div>
                </div>
              ))}
            </div>
            {exp.action && <div className="mt-1.5 text-sm font-bold">Then: {ACTIONS.find((a) => a.id === exp.action)!.name.toLowerCase()}</div>}
          </>
        ) : (
          <button onClick={() => setHelp([...help, exp.id])} className="mt-1 text-sm font-bold text-cyan-700 underline">
            Show me what to use
          </button>
        )}
        {exp.demo && <div className="mt-2 inline-block rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-extrabold text-rose-700">Teacher demonstration only</div>}
        <button data-setup onClick={() => onSetUp(exp)} className="mt-4 block rounded-xl bg-cyan-600 px-4 py-2.5 text-sm font-extrabold text-white shadow hover:bg-cyan-700">
          Set it up on the bench
        </button>
      </>
    )
    right = (
      <>
        <div className="text-[11px] font-extrabold tracking-wide text-cyan-800 uppercase">What happens and why</div>
        {found ? (
          <>
            <ol className="mt-1 list-decimal pl-4 text-[13px] leading-7">
              {stagesOf(exp).map(([, text]) => (
                <li key={text}>{text}</li>
              ))}
            </ol>
            <p className="mt-1 text-[13px] leading-7 font-semibold">{exp.why}</p>
          </>
        ) : (
          <p className="mt-1 text-[13px] leading-7 text-slate-400">Try it first. This page fills itself in once you have seen it happen.</p>
        )}
        <label className="mt-3 block text-[11px] font-extrabold tracking-wide text-cyan-800 uppercase" htmlFor="lab-note">
          My notes
        </label>
        <textarea
          id="lab-note"
          data-note
          value={notes[exp.id] ?? ''}
          onChange={(e) => write(exp.id, e.target.value)}
          onKeyDown={(e) => e.stopPropagation()}
          maxLength={400}
          rows={5}
          placeholder="I think that… / I saw…"
          className="mt-1 w-full resize-none bg-transparent font-serif text-[15px] leading-7 italic outline-none placeholder:text-slate-300"
          style={{ color: ink }}
        />
      </>
    )
  }

  return (
    <Book
      cover="#0e7490"
      title="Research notebook"
      marks={[{ id: 'contents', label: 'Contents', color: '#fde68a' }, ...CHAPTERS]}
      mark={mark}
      onMark={(id) => (setMark(id), setPage(0))}
      page={page}
      pages={pages}
      onPage={(n) => (sfx('switch'), setPage(n))}
      onClose={onClose}
      left={left}
      right={right}
      beside={INKS.map((p) => (
        <button key={p.id} data-pen={p.id} aria-label={`${p.id} pen`} aria-pressed={ink === p.color} onClick={() => (sfx('plant'), setInk(p.color))} className={`flex h-32 w-5 flex-col items-center transition-transform ${ink === p.color ? '-translate-x-2 -rotate-12' : 'rotate-3 hover:-translate-x-1'}`}>
          <span className="h-3 w-3 rounded-t-full bg-slate-200" />
          <span className="w-4 flex-1 rounded-sm shadow-lg" style={{ background: `linear-gradient(90deg, ${p.color}, #ffffff55, ${p.color})` }} />
          <span className="h-0 w-0 border-x-8 border-t-[14px] border-x-transparent border-t-amber-200" />
          <span className="h-1.5 w-1 rounded-b-full" style={{ background: p.color }} />
        </button>
      ))}
    />
  )
}
