import { useState } from 'react'
import { motion } from 'framer-motion'
import { PUBLIC_ROOM, ROOM_CODE_LENGTH, cleanRoom, invitedRoom, newRoomCode, useMode } from '../../state/mode'
import { useAuth } from '../../state/auth'
import { requestFullscreenSafe } from '../../utils/fullscreen'

const CARD = 'flex flex-col rounded-2xl border-2 p-4 text-left'

/** The main menu: play the story alone, or join a room with other players */
export function ModeMenu() {
  const playCampaign = useMode((s) => s.playCampaign)
  const playMultiplayer = useMode((s) => s.playMultiplayer)
  const name = useAuth((a) => a.user?.username)
  const [code, setCode] = useState(() => invitedRoom())

  const join = (room: string) => {
    requestFullscreenSafe()
    playMultiplayer(room)
  }

  return (
    <motion.div className="pointer-events-auto absolute inset-0 z-50 flex items-start justify-center overflow-y-auto bg-gradient-to-br from-emerald-900/60 via-slate-900/70 to-sky-900/60 p-4 backdrop-blur-md sm:items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <motion.div initial={{ scale: 0.97, y: 14 }} animate={{ scale: 1, y: 0 }} className="w-full max-w-3xl">
        <div className="mb-3 text-center text-white">
          <div className="text-[11px] font-semibold tracking-[0.3em] text-emerald-300 uppercase">Eco-munity</div>
          <h1 className="text-2xl font-extrabold sm:text-3xl">How do you want to play{name ? `, ${name}` : ''}?</h1>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          <section className={`${CARD} border-amber-500/70 bg-stone-900/95 text-stone-100`} aria-labelledby="mode-campaign">
            <div className="text-4xl">📓</div>
            <h2 id="mode-campaign" className="mt-1 font-serif text-xl font-bold text-amber-300">
              Campaign
            </h2>
            <div className="text-xs font-bold text-amber-500">Single player · story</div>
            <p className="mt-2 text-sm leading-snug text-stone-300">
              <b>The Lost Chronicles of Thorne.</b> Sixteen levels of clues, 3D puzzles, phone calls and the road into the Ancient Valley. Only you, at your own pace.
            </p>
            <p className="mt-2 text-xs text-stone-400">Your story is saved and carries on where you left off.</p>
            <button
              onClick={() => {
                requestFullscreenSafe()
                playCampaign()
              }}
              className="mt-auto w-full rounded-xl bg-amber-500 py-2.5 text-sm font-extrabold text-stone-950 transition hover:bg-amber-400 active:scale-[0.98]"
            >
              ▶ Play the story
            </button>
          </section>

          <section className={`${CARD} border-sky-500/70 bg-slate-900/95 text-slate-100`} aria-labelledby="mode-multi">
            <div className="text-4xl">🌍</div>
            <h2 id="mode-multi" className="mt-1 text-xl font-bold text-sky-300">
              Multiplayer
            </h2>
            <div className="text-xs font-bold text-sky-500">Rooms · many players</div>
            <p className="mt-2 text-sm leading-snug text-slate-300">Share a town: chat, talk, give gifts and do eco jobs as a team. The mystery places are open to explore, but their machines only work in the Campaign.</p>

            <button onClick={() => join(newRoomCode())} className="mt-3 w-full rounded-xl bg-sky-500 py-2.5 text-sm font-extrabold text-slate-950 transition hover:bg-sky-400 active:scale-[0.98]">
              ➕ Create a new room
            </button>
            <form
              className="mt-2 flex gap-2"
              onSubmit={(e) => {
                e.preventDefault()
                if (cleanRoom(code)) join(code)
              }}
            >
              <input value={code} onChange={(e) => setCode(cleanRoom(e.target.value))} placeholder="Room code" aria-label="Room code" maxLength={32} autoCapitalize="characters" autoComplete="off" spellCheck={false} className="min-w-0 flex-1 rounded-xl border border-slate-600 bg-slate-950 px-3 py-2 text-center text-sm font-bold tracking-widest text-white uppercase placeholder:font-medium placeholder:tracking-normal placeholder:text-slate-500 placeholder:normal-case focus:border-sky-400 focus:outline-none" />
              <button type="submit" disabled={code.length < Math.min(3, ROOM_CODE_LENGTH)} className="rounded-xl bg-slate-700 px-4 text-sm font-bold hover:bg-slate-600 disabled:opacity-40">
                Join
              </button>
            </form>
            <button onClick={() => join(PUBLIC_ROOM)} className="mt-2 w-full rounded-xl border border-slate-600 py-2 text-xs font-bold text-slate-300 hover:bg-white/10">
              🏙️ Join the open Town Square
            </button>
          </section>
        </div>
      </motion.div>
    </motion.div>
  )
}
