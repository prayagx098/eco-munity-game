import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { cinematic } from '../../state/sceneRegistry'

export function CinematicOverlay() {
  const [active, setActive] = useState(false)
  const [title, setTitle] = useState('')
  const [subtitle, setSubtitle] = useState('')

  useEffect(() => {
    const check = setInterval(() => {
      if (cinematic.active !== active || cinematic.title !== title) {
        setActive(cinematic.active)
        setTitle(cinematic.title)
        setSubtitle(cinematic.subtitle)
      }
    }, 60)
    return () => clearInterval(check)
  }, [active, title])

  const skip = () => {
    cinematic.elapsed = cinematic.duration
  }

  return (
    <AnimatePresence>
      {active && (
        <div className="pointer-events-none fixed inset-0 z-40 flex flex-col justify-between overflow-hidden">
          {/* Top cinematic widescreen bar */}
          <motion.div
            initial={{ height: 0 }}
            animate={{ height: '3.5rem' }}
            exit={{ height: 0 }}
            transition={{ duration: 0.4 }}
            className="w-full bg-slate-950/85 backdrop-blur-xs flex items-center justify-between px-6"
          >
            <div className="flex items-center gap-2 text-amber-300 font-mono text-[11px] uppercase tracking-widest">
              <span className="inline-block w-2 h-2 rounded-full bg-amber-400 animate-ping" />
              <span>Ancient Discovery</span>
            </div>
            <button
              onClick={skip}
              className="pointer-events-auto text-[11px] text-white/50 hover:text-white px-2 py-1 rounded hover:bg-white/10"
            >
              Skip ⏩
            </button>
          </motion.div>

          {/* Center relic banner */}
          {title && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ delay: 0.2, duration: 0.4 }}
              className="mt-auto mb-4 self-center text-center px-6 py-3 rounded-2xl bg-slate-950/75 border border-amber-400/40 shadow-2xl backdrop-blur-sm max-w-lg mx-4"
            >
              <div className="text-[10px] uppercase font-bold tracking-widest text-amber-300">
                ✦ Artifact Discovered ✦
              </div>
              <h2 className="text-lg sm:text-2xl font-extrabold text-white tracking-wide mt-0.5 drop-shadow">
                {title}
              </h2>
              {subtitle && (
                <p className="text-xs sm:text-sm text-amber-100/90 font-medium mt-0.5">
                  {subtitle}
                </p>
              )}
            </motion.div>
          )}

          {/* Bottom cinematic widescreen bar */}
          <motion.div
            initial={{ height: 0 }}
            animate={{ height: '3.5rem' }}
            exit={{ height: 0 }}
            transition={{ duration: 0.4 }}
            className="w-full bg-slate-950/85 backdrop-blur-xs flex items-center justify-center"
          >
            <span className="text-[11px] text-white/40 tracking-wider">
              The Lost Chronicles of Thorne
            </span>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
