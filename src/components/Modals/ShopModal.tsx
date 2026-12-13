import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useGame } from '../../state/gameStore'
import { CATS, ITEMS, ITEM_BY_ID, type Cat } from '../../state/shop'
import { Icon } from '../UI/Icons'
import { HeroPreview } from './HeroPreview'

function Card({ id, onTry }: { id: string; onTry: (id: string | null) => void }) {
  const item = ITEM_BY_ID[id]
  const wallet = useGame((s) => s.wallet)
  const buy = useGame((s) => s.buyItem)
  const equip = useGame((s) => s.equipItem)
  const unequip = useGame((s) => s.unequip)
  const owned = wallet.owned.includes(id)
  const worn = wallet.equipped[item.cat] === id
  const missing = item.price - wallet.coins
  const note = item.cap ? `Carries ${item.cap} more` : item.fx === 'sparkle' ? '✨ Sparkles' : item.fx === 'steps' ? '💫 Lights up' : (item.fabric ?? '')
  const button = 'flex w-full items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-bold transition active:scale-95'
  return (
    <div
      data-item={id}
      onPointerEnter={() => onTry(id)}
      onPointerLeave={() => onTry(null)}
      onClick={() => onTry(id)}
      className={`relative flex min-w-0 flex-col items-center gap-1.5 rounded-2xl border-2 p-2.5 text-center transition hover:-translate-y-0.5 hover:shadow-md ${worn ? 'border-emerald-400 bg-emerald-50' : 'border-slate-200 bg-white hover:border-slate-400'}`}
    >
      {owned && <span className="absolute top-1.5 right-1.5 rounded-full bg-emerald-500 px-1.5 text-[9px] font-bold text-white">{worn ? 'ON' : 'OWNED'}</span>}
      <div className="flex h-16 w-full items-center justify-center rounded-xl text-4xl" style={{ background: item.color ? `${item.color}26` : '#f1f5f9' }}>
        {item.icon}
      </div>
      <div className="w-full min-w-0 leading-tight">
        <div className="line-clamp-2 min-h-[2lh] text-xs font-bold text-slate-900">{item.name}</div>
        <div className="flex items-center justify-center gap-1 text-[10px] font-medium text-slate-500 capitalize">
          {item.color && <span className="h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-black/10" style={{ background: item.color }} />}
          {item.color2 && <span className="h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-black/10" style={{ background: item.color2 }} />}
          <span className="truncate">{note}</span>
        </div>
      </div>
      {worn ? (
        <button onClick={() => unequip(item.cat)} className={`${button} bg-emerald-500 text-white hover:bg-emerald-600`}>
          Take off
        </button>
      ) : owned ? (
        <button onClick={() => equip(id)} className={`${button} bg-slate-900 text-white hover:bg-slate-700`}>
          Wear it
        </button>
      ) : (
        <button onClick={() => buy(id)} disabled={missing > 0} className={`${button} ${missing > 0 ? 'cursor-not-allowed bg-slate-100 text-slate-400' : 'bg-amber-400 text-slate-900 hover:bg-amber-300'}`}>
          <Icon name="coin" size={13} />
          {item.price}
          {missing > 0 && <span className="font-medium">· {missing} short</span>}
        </button>
      )}
    </div>
  )
}

/** The shop: spend the coins you earn from finishing tasks on clothes, shoes, hats and more */
export function ShopModal() {
  const open = useGame((s) => s.shopOpen)
  const setShop = useGame((s) => s.setShop)
  const coins = useGame((s) => s.wallet.coins)
  const owned = useGame((s) => s.wallet.owned)
  const [cat, setCat] = useState<Cat>('shirt')
  const [mine, setMine] = useState(false)
  const [trying, setTrying] = useState<string | null>(null)
  const list = ITEMS.filter((i) => i.cat === cat && (!mine || owned.includes(i.id))).sort((a, b) => a.price - b.price)
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="pointer-events-auto absolute inset-0 z-40 flex items-center justify-center bg-slate-950/50 p-2 backdrop-blur-sm sm:p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShop(false)}>
          <motion.div initial={{ scale: 0.96, y: 12 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.96, opacity: 0 }} onClick={(e) => e.stopPropagation()} className="flex h-[90vh] max-h-[44rem] w-full max-w-4xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl" role="dialog" aria-label="Shop">
            <div className="flex items-center justify-between gap-2 bg-slate-900 px-4 py-3 text-white">
              <div className="min-w-0">
                <div className="truncate text-sm font-bold sm:text-base">Counter 1 · Fashion &amp; Bags</div>
                <div className="truncate text-[11px] text-slate-400">CYBERSQUARE Store · {owned.length} items owned</div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <div className="flex items-center gap-1 rounded-full bg-amber-400 px-3 py-1 text-sm font-bold text-slate-900">
                  <Icon name="coin" size={14} />
                  {coins}
                </div>
                <button onClick={() => setShop(false)} className="flex h-8 w-8 items-center justify-center rounded-full text-slate-300 hover:bg-white/10" aria-label="Close">
                  <Icon name="x" size={16} />
                </button>
              </div>
            </div>
            <div className="flex min-h-0 flex-1 flex-col md:flex-row">
              <div className="flex shrink-0 items-center justify-center gap-4 border-b border-slate-100 bg-gradient-to-b from-sky-100 to-emerald-50 py-2 md:w-64 md:flex-col md:border-r md:border-b-0">
                <HeroPreview trying={trying} />
                <div className="rounded-full bg-white/80 px-3 py-1 text-center text-[11px] font-bold text-slate-600">{trying ? `Trying: ${ITEM_BY_ID[trying].name}` : 'Point at an item to try it · drag to turn'}</div>
              </div>
              <div className="flex min-h-0 min-w-0 flex-1 flex-col">
                <div className="flex shrink-0 flex-wrap items-center gap-1 border-b border-slate-100 px-3 py-2">
                  {CATS.map((c) => (
                    <button key={c.id} onClick={() => setCat(c.id)} className={`flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-bold transition ${cat === c.id ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
                      <span className="text-sm">{c.icon}</span>
                      {c.name}
                    </button>
                  ))}
                  <label className="ml-auto flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                    <input type="checkbox" checked={mine} onChange={(e) => setMine(e.target.checked)} />
                    Mine only
                  </label>
                </div>
                <div className="min-h-0 flex-1 overflow-y-auto bg-slate-50 p-3">
                  {!list.length && <div className="p-6 text-center text-sm text-slate-400">You do not own anything on this shelf yet.</div>}
                  <div className="grid content-start gap-2.5 [grid-template-columns:repeat(auto-fill,minmax(8.25rem,1fr))]">
                    {list.map((i) => (
                      <Card key={i.id} id={i.id} onTry={setTrying} />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
