/** The Maker Workshop's workbench, full screen. */
import { AnimatePresence } from 'framer-motion'
import { useGame } from '../../state/gameStore'
import { Shell } from './StoreModals'
import { Workbench } from './Workbench'

export function WorkshopModal() {
  const open = useGame((s) => s.workshopOpen)
  const close = useGame((s) => s.setWorkshop)
  const goShelf = () => {
    const s = useGame.getState()
    close(false)
    s.setInvTab('shelf')
    s.setInv(true)
  }
  return (
    <AnimatePresence>
      {open && (
        <Shell onClose={() => close(false)} title="Maker Workshop" sub="Wire it, program it, build it" screen>
          <div className="h-full min-h-0 flex-1 overflow-hidden bg-slate-100">
            <Workbench goShelf={goShelf} />
          </div>
        </Shell>
      )}
    </AnimatePresence>
  )
}
