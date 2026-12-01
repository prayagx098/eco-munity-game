/** Checks that every icon character written anywhere in the game has its own drawing (npm run check:icons) */
import fs from 'node:fs'
import path from 'node:path'
import { iconKey } from '../src/icons'

const files: string[] = ['index.html']
const walk = (dir: string) => {
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, f.name)
    if (f.isDirectory()) walk(p)
    else if (/\.tsx?$/.test(f.name) && !p.startsWith(path.join('src', 'icons'))) files.push(p)
  }
}
walk('src')
// pictures only: plain text symbols such as ticks, crosses and arrows in a sentence are left alone
const found = /\p{Extended_Pictographic}(?:️|\p{Emoji_Modifier})*(?:‍\p{Extended_Pictographic}️?)*/gu
const missing = new Map<string, string>()
const seen = new Set<string>()
for (const f of files)
  for (const m of fs.readFileSync(f, 'utf8').matchAll(found)) {
    if (/^[©®™‼⁉↔-↪✓✔✕✖◀✦✧❯❮]/u.test(m[0])) continue
    seen.add(m[0])
    if (!iconKey(m[0])) missing.set(m[0], f)
  }
console.log(`${seen.size} icon characters used in ${files.length} files`)
if (missing.size) {
  console.log(`MISSING ${missing.size}:`, [...missing].map(([c, f]) => `${c} (${f})`).join(', '))
  process.exit(1)
}
console.log('every one has its own drawing')
