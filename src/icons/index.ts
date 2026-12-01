/**
 * Finds the icon characters in a piece of text and gives the game's own drawing for each. Used by the page text
 * (see eco-jsx), by the signs and labels painted in 3D, and by the map.
 */
import { ART, INK } from './art'

/** one icon character, with any style marks, skin tone or joined parts that belong to it */
const ICON = /(?:\p{Extended_Pictographic}|[⬅⬆➡▪▫▶])(?:️|\p{Emoji_Modifier})*(?:‍\p{Extended_Pictographic}(?:️|\p{Emoji_Modifier})*)*/gu

const plain = (s: string) => s.replace(/️/g, '')
const table = new Map(Object.entries(ART).map(([k, v]) => [plain(k), v]))

/** the table key for an icon character, or null when it is not one of ours */
export function iconKey(ch: string): string | null {
  const full = plain(ch)
  if (table.has(full)) return full
  const base = full.replace(/\p{Emoji_Modifier}/gu, '')
  return table.has(base) ? base : null
}

const urls = new Map<string, string>()
export function iconUrl(key: string) {
  let url = urls.get(key)
  if (!url) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="-1 -1 34 34"><g stroke="${INK}" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round">${table.get(key)}</g></svg>`
    url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
    urls.set(key, url)
  }
  return url
}

export interface IconPart {
  key: string
  /** the character as it was written */
  ch: string
}
export type Part = string | IconPart

/** split text into plain words and our icons; null when there is no icon in it (nearly always) */
export function splitIcons(text: string): Part[] | null {
  // `search` always starts at the beginning (`test` would move the shared pattern past the first icon)
  if (text.search(ICON) < 0) return null
  const out: Part[] = []
  let last = 0
  for (const m of text.matchAll(ICON)) {
    const key = iconKey(m[0])
    if (!key) continue
    if (m.index > last) out.push(text.slice(last, m.index))
    out.push({ key, ch: m[0] })
    last = m.index + m[0].length
  }
  if (!out.length) return null
  if (last < text.length) out.push(text.slice(last))
  return out
}

/** text with every icon character taken out, for places that can only show plain words (tooltips, drop-down lists) */
export const stripIcons = (text: string) =>
  splitIcons(text)
    ?.filter((p): p is string => typeof p === 'string')
    .join('')
    .replace(/\s{2,}/g, ' ')
    .trim() ?? text

/* ------------------------------------------------------------------ */
/* Painting on a canvas (3D signs and labels)                           */
/* ------------------------------------------------------------------ */

const images = new Map<string, HTMLImageElement>()
function image(key: string) {
  let img = images.get(key)
  if (!img) {
    img = new Image()
    img.src = iconUrl(key)
    images.set(key, img)
  }
  return img
}

/** how wide an icon is drawn beside letters of this size */
const ICON_W = 1.18

export function richWidth(g: CanvasRenderingContext2D, text: string, px: number) {
  const parts = splitIcons(text)
  if (!parts) return g.measureText(text).width
  return parts.reduce((w, p) => w + (typeof p === 'string' ? g.measureText(p).width : px * ICON_W), 0)
}

/**
 * Draw one line centred on (x, y), with `px` as the letter size. Icons that are still loading are drawn later:
 * `later` is then called once, so the picture can be painted again.
 */
export function drawRich(g: CanvasRenderingContext2D, text: string, x: number, y: number, px: number, later: () => void) {
  const parts = splitIcons(text)
  g.textBaseline = 'middle'
  if (!parts) {
    g.textAlign = 'center'
    g.fillText(text, x, y)
    return
  }
  g.textAlign = 'left'
  let at = x - richWidth(g, text, px) / 2
  for (const p of parts) {
    if (typeof p === 'string') {
      g.fillText(p, at, y)
      at += g.measureText(p).width
      continue
    }
    const img = image(p.key)
    if (img.complete && img.naturalWidth) g.drawImage(img, at, y - (px * ICON_W) / 2, px * ICON_W, px * ICON_W)
    else img.addEventListener('load', later, { once: true })
    at += px * ICON_W
  }
}
