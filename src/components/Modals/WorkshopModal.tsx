/** The workbench at a trial table in the Physics Lab, full screen. */
import { AnimatePresence } from 'framer-motion'
import { useGame } from '../../state/gameStore'
import { Shell } from './StoreModals'
import { Workbench } from './Workbench'

export function WorkshopModal() {
  const open = useGame((s) => s.workshopOpen)
  const table = useGame((s) => s.table)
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
        <Shell onClose={() => close(false)} title={`Physics Lab · Table ${table}`} sub="Wire it, program it, build it" screen seated>
          <div className="h-full min-h-0 flex-1 overflow-hidden bg-slate-100">
            <Workbench goShelf={goShelf} />
          </div>
        </Shell>
      )}
    </AnimatePresence>
  )
}
