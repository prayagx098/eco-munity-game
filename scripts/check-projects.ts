/** Checks every maker project: its answer wires up, its program passes its own tests and its parts can be bought (npm run check:projects) */
import { PROJECTS, judgeWiring, linkKey, runTests } from '../src/state/projects'
import { GOOD_BY_ID, pickMaterials } from '../src/state/goods'

let bad = 0
const fail = (id: string, why: string) => {
  bad++
  console.log('FAIL', id, why)
}
const keys = (l: [string, string][]) => l.map(([a, b]) => linkKey(a, b))
const ids = new Set<string>()
for (const p of PROJECTS) {
  if (ids.has(p.id)) fail(p.id, 'id used twice')
  ids.add(p.id)
  const terms = new Set(p.parts.flatMap((c) => [...(c.l ?? []), ...(c.r ?? [])].map((t) => `${c.id}.${t}`)))
  if (p.variants.some((v) => v.flat().some((t) => !terms.has(t)))) fail(p.id, 'wire to a terminal that is not on the board')
  if (p.variants.some((v) => !judgeWiring(p, keys(v)).ok)) fail(p.id, 'a listed wiring is rejected')
  if (judgeWiring(p, []).ok) fail(p.id, 'empty board accepted')
  if (p.links.some((_, i) => judgeWiring(p, keys(p.links.filter((__, j) => j !== i))).ok)) fail(p.id, 'accepted with a wire missing')
  const src = p.sources[0]
  if (judgeWiring(p, [...keys(p.links), linkKey(`${src}.+`, `${src}.−`)]).ok) fail(p.id, 'short circuit accepted')
  if (p.tests) {
    if (runTests(p, p.solution).some((r) => !r.ok)) fail(p.id, 'its own answer fails a test')
    if (runTests(p, { rules: [], every: 2 }).every((r) => r.ok)) fail(p.id, 'an empty program passes')
    if (p.solution.rules.some((r) => [r.when, r.and].some((c) => c !== 'none' && !p.conds!.includes(c as never)))) fail(p.id, 'answer uses a missing block')
    if (p.solution.rules.some((r) => [r.then, r.also].some((a) => a && a !== 'none' && !p.acts!.includes(a)))) fail(p.id, 'answer uses a missing action')
    if (!p.twin && p.solution.rules.some((r) => r.also && r.also !== 'none')) fail(p.id, 'needs two actions')
  }
  for (const n of p.needs) for (const g of n.ids) if (!GOOD_BY_ID[g]) fail(p.id, `nothing sells "${g}"`)
  const stock = Object.fromEntries(p.needs.map((n) => [n.ids[0], 9]))
  const used = pickMaterials(p.needs, stock)
  const slots = used?.reduce((a, g) => a + (GOOD_BY_ID[g]?.size ?? 1), 0) ?? 99
  const limit = [0, 6, 12, 24][p.level]
  if (slots > limit) fail(p.id, `needs ${slots} slots (limit ${limit})`)
}
for (const l of [1, 2, 3]) console.log(`level ${l}: ${PROJECTS.filter((p) => p.level === l).length} projects`)
console.log(bad ? `${bad} problems` : `all ${PROJECTS.length} projects check out`)
process.exit(bad ? 1 : 0)
