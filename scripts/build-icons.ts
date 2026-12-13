/**
 * Makes the game's icons from Microsoft's Fluent Emoji set (MIT licence): every picture character written anywhere in the
 * game gets an SVG file in public/icons, and src/icons/art.ts says which is which. Run after adding one: npm run icons
 */
import fs from 'node:fs'
import path from 'node:path'

const json = (p: string) => JSON.parse(fs.readFileSync(path.join('node_modules', p), 'utf8'))
const set = json('@iconify-json/fluent-emoji/icons.json')
const names: Record<string, { name: string }> = json('unicode-emoji-json/data-by-emoji.json')
/** characters the set calls by another name */
const OTHER: Record<string, string> = { '🦸': 'person-superhero' }

const plain = (s: string) => s.replace(/️/g, '')
const byChar = new Map(Object.entries(names).map(([ch, v]) => [plain(ch), v.name]))
const slug = (n: string) => n.toLowerCase().replace(/['’.:()“”!]/g, '').replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

const files: string[] = ['index.html']
const walk = (dir: string) => {
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, f.name)
    if (f.isDirectory()) walk(p)
    else if (/\.tsx?$/.test(f.name) && !p.startsWith(path.join('src', 'icons'))) files.push(p)
  }
}
walk('src')
const found = /(?:\p{Extended_Pictographic}|[⬅⬆➡▪▫▶])(?:️|\p{Emoji_Modifier})*(?:‍\p{Extended_Pictographic}(?:️|\p{Emoji_Modifier})*)*/gu
const chars = new Set<string>()
for (const f of files)
  for (const m of fs.readFileSync(f, 'utf8').matchAll(found)) if (!/^[©®™‼⁉↔-↪✓✔✕✖◀✦✧❯❮]/u.test(m[0])) chars.add(plain(m[0]))

const out = path.join('public', 'icons')
fs.rmSync(out, { recursive: true, force: true })
fs.mkdirSync(out, { recursive: true })
const table: [string, string][] = []
const missing: string[] = []
for (const ch of [...chars].sort()) {
  const bare = ch.replace(/\p{Emoji_Modifier}/gu, '')
  const name = OTHER[ch] ?? byChar.get(ch) ?? byChar.get(bare)
  const id = name ? slug(name) : ''
  const icon = set.icons[id] ?? set.icons[set.aliases?.[id]?.parent]
  if (!icon) {
    missing.push(`${ch} ${id}`)
    continue
  }
  fs.writeFileSync(path.join(out, `${id}.svg`), `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 ${set.width} ${set.height}">${icon.body}</svg>`)
  table.push([ch, id])
}
fs.writeFileSync(
  path.join('src', 'icons', 'art.ts'),
  `/** Made by scripts/build-icons.ts (npm run icons): which drawing in public/icons stands for each picture character. */\nexport const ART: Record<string, string> = {\n${table.map(([c, id]) => `  '${c}': '${id}',`).join('\n')}\n}\n`,
)
console.log(`${table.length} icons written`)
if (missing.length) console.log('no drawing for:', missing.join(', '))
