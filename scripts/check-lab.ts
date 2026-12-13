/** Every experiment must be reachable with what is on the shelf, and nothing it asks for may be refused as unsafe */
import { EXPERIMENTS, SUB, findExperiment, unsafe, unsafeMix } from '../src/state/lab'

const problems: string[] = []
for (const e of EXPERIMENTS) {
  // every way of choosing between the alternatives
  const ways = e.needs.reduce<string[][]>((acc, n) => acc.flatMap((a) => n.split('|').map((x) => [...a, x])), [[]])
  for (const items of ways) {
    const missing = items.filter((i) => !SUB[i])
    if (missing.length) problems.push(`${e.id}: not on the shelf: ${missing}`)
    if (unsafeMix(items)) problems.push(`${e.id}: mix is refused`)
    if (e.action && unsafe(items, e.action)) problems.push(`${e.id}: refused as unsafe`)
    const got = findExperiment(items, e.action)
    // lemon juice is also an acid, so it may perform the more detailed experiment
    if (got?.id !== e.id && (got?.needs.length ?? 0) <= e.needs.length) problems.push(`${e.id}: ${items.join(' + ')} gives ${got?.id ?? 'nothing'}`)
  }
}
if (new Set(EXPERIMENTS.map((e) => e.id)).size !== EXPERIMENTS.length) problems.push('two experiments share an id')

console.log(problems.length ? problems.join('\n') : `all ${EXPERIMENTS.length} experiments check out`)
process.exit(problems.length ? 1 : 0)
