import { DEFAULT_ROOM, ROOM } from '../../state/room'
import { useGame } from '../../state/gameStore'

/** Under the time pill, in a room named by the web address: its code, and a button to copy the invite link */
export function RoomChip() {
  if (ROOM === DEFAULT_ROOM) return null

  const invite = async () => {
    const toast = useGame.getState().pushToast
    try {
      await navigator.clipboard.writeText(window.location.href)
      toast({ kind: 'good', emoji: '🔗', title: 'Invite link copied', text: `Friends who open it join room ${ROOM.toUpperCase()}.` })
    } catch {
      toast({ kind: 'info', emoji: '🔗', title: `Room: ${ROOM.toUpperCase()}`, text: 'Share the address of this page with your friends.' })
    }
  }

  return (
    <button onClick={invite} className="glass pointer-events-auto flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold text-sky-300 shadow-lg hover:text-sky-200 sm:text-[11px]" title="Copy the invite link">
      🌍 Room <span className="font-mono tracking-widest text-white">{ROOM.toUpperCase()}</span> 🔗
    </button>
  )
}
