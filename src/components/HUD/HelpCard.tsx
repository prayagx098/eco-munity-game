import { BIN_LIST } from '../../state/gameData'

const CONTROLS: [string, string][] = [
  ['W A S D', 'Walk (A/D turn in 3D views)'],
  ['Shift', 'Run / ride faster'],
  ['E · Space', 'Interact · hop on / off'],
  ['Q', 'Put down what you carry'],
  ['C', 'Chat with a nearby player'],
  ['V', 'Switch camera'],
  ['F', 'Full screen'],
  ['T · I · M · B', 'Tasks · backpack · map · badges'],
]

/** The controls and what there is to do, shown in the settings window */
export function HelpGuide() {
  return (
    <>
    <ul className="space-y-1">
      {CONTROLS.map(([k, v]) => (
        <li key={k} className="flex items-center justify-between gap-2 text-[11px]">
          <kbd className="rounded-md bg-slate-100 px-1.5 py-0.5 font-bold text-slate-700">{k}</kbd>
          <span className="text-right text-slate-600">{v}</span>
        </li>
      ))}
    </ul>
    <div className="mt-3 mb-1 text-[10px] font-bold tracking-wide text-slate-400 uppercase">Things to do</div>
    <p className="leading-snug text-slate-600 text-[11px]">Sort litter · 🌱 plant trees · 💧 water plants · 🚰 fix taps · 🌾 feed animals · 🪱 turn compost · 🚲 ride eco vehicles · 🦘 hop & jump · ⚽ play football · 🐶 make friends</p>
    <div className="mt-2.5 grid grid-cols-3 gap-1 text-center text-[10px] font-bold text-white">
      {BIN_LIST.map((b) => (
        <div key={b.kind} className="rounded-xl px-1 py-1.5" style={{ background: b.color }}>
          <div className="text-lg">{b.emoji}</div>
          {b.label}
          <div className="font-medium opacity-90">{b.holds}</div>
        </div>
      ))}
    </div>
    </>
  )
}
