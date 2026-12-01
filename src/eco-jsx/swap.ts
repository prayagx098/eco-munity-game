/**
 * Swaps the icon characters in the game's text for its own drawings. This runs as each piece of the page is
 * described, so every screen, bubble and floating label gets the custom icons without any of them having to ask.
 */
import { createElement, type ReactNode } from 'react'
import { motion } from 'framer-motion'
import { iconUrl, splitIcons, stripIcons, type Part } from '../icons'

/** places that can hold only plain words */
const WORDS_ONLY = new Set(['option', 'textarea', 'title', 'text', 'tspan', 'style', 'script'])
/** animated versions of page elements; they show their words just like the elements themselves */
const ANIMATED = new Set<unknown>([motion.div, motion.span, motion.button, motion.p, motion.li, motion.ul, motion.h2, motion.section])
/** the words a reader sees or hears about an element */
const SPOKEN = ['title', 'placeholder'] as const

const draw = (parts: Part[]) =>
  parts.map((p, i) => (typeof p === 'string' ? p : createElement('img', { key: i, className: 'eco-icon', src: iconUrl(p.key), alt: p.ch, draggable: false })))

/** a run of words with icons in it stays together as one piece, so rows and spacing stay as they were */
function run(text: string, key?: string): ReactNode {
  const parts = splitIcons(text)
  if (!parts) return text
  if (parts.length === 1) return createElement('img', { key, className: 'eco-icon', src: iconUrl((parts[0] as { key: string }).key), alt: (parts[0] as { ch: string }).ch, draggable: false })
  return createElement('span', { key, className: 'eco-run' }, ...draw(parts))
}

function children(value: unknown): unknown {
  if (typeof value === 'string') return run(value)
  if (!Array.isArray(value) || !value.some((c) => typeof c === 'string' && splitIcons(c))) return value
  // words and numbers that sit side by side are one stretch of text
  const out: unknown[] = []
  let words = ''
  const flush = () => {
    if (words) out.push(run(words, `eco-${out.length}`))
    words = ''
  }
  for (const c of value) {
    if (typeof c === 'string' || typeof c === 'number') words += c
    else {
      flush()
      out.push(c)
    }
  }
  flush()
  return out
}

export function withIcons<P>(type: unknown, props: P): P {
  const host = typeof type === 'string'
  if (!props || (!host && !ANIMATED.has(type))) return props
  const p = props as Record<string, unknown>
  let next: Record<string, unknown> | null = null
  const set = (name: string, value: unknown) => ((next ??= { ...p })[name] = value)

  if (host)
    for (const name of SPOKEN) {
      const v = p[name]
      if (typeof v === 'string' && splitIcons(v)) set(name, stripIcons(v))
    }

  const kids = p.children
  if (kids !== undefined) {
    if (host && WORDS_ONLY.has(type as string)) {
      const clean = (c: unknown) => (typeof c === 'string' && splitIcons(c) ? stripIcons(c) : c)
      const v = Array.isArray(kids) ? kids.map(clean) : clean(kids)
      if (v !== kids && (!Array.isArray(kids) || (v as unknown[]).some((c, i) => c !== kids[i]))) set('children', v)
    } else {
      const v = children(kids)
      if (v !== kids) set('children', v)
    }
  }
  return (next ?? props) as P
}
