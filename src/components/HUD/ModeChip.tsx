import { useState } from 'react'
import { backToMenu, roomName, useMode } from '../../state/mode'
import { useGame } from '../../state/gameStore'

/** Under the time pill: which mode you are in, the room code to share, and the way back to the main menu */
export function ModeChip() {
  const mode = useMode((s) => s.mode)
  const room = useMode((s) => s.room)
  const [confirm, setConfirm] = useState(false)

  const invite = async () => {
    const url = new URL(window.location.href)
    url.searchParams.set('room', room)
    const toast = useGame.getState().pushToast
    try {
      await navigator.clipboard.writeText(url.toString())
      toast({ kind: 'good', emoji: '🔗', title: 'Invite link copied', text: `Friends can also type the code ${roomName(room)}.` })
    } catch {
      toast({ kind: 'info', emoji: '🔗', title: `Room code: ${roomName(room)}`, text: 'Tell your friends this code.' })
    }
  }

  return (
    <div className="glass pointer-events-auto flex items-center gap-1.5 rounded-full py-0.5 pr-0.5 pl-2.5 text-[10px] font-bold shadow-lg sm:text-[11px]">
      {mode === 'campaign' ? (
        <span className="text-amber-300">📓 Campaign</span>
      ) : (
        <button onClick={invite} className="flex items-center gap-1 text-sky-300 hover:text-sky-200" title="Copy the invite link">
          🌍 Room <span className="font-mono tracking-widest text-white">{roomName(room)}</span> 🔗
        </button>
      )}
      {confirm ? (
        <span className="flex items-center gap-1">
          <button onClick={backToMenu} className="rounded-full bg-rose-600 px-2 py-0.5 hover:bg-rose-500">
            Leave
          </button>
          <button onClick={() => setConfirm(false)} className="rounded-full bg-white/15 px-2 py-0.5 hover:bg-white/25">
            Stay
          </button>
        </span>
      ) : (
        <button onClick={() => setConfirm(true)} className="rounded-full bg-white/15 px-2 py-0.5 hover:bg-white/25">
          🏠 Menu
        </button>
      )}
    </div>
  )
}
