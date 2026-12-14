/** Every experiment must be reachable with what is on the shelf, and nothing it asks for may be refused as unsafe */
import { ALKALI, EXPERIMENTS, REACTIVE, SUB, findExperiment, stagesOf, unsafe, unsafeMix } from '../src/state/lab'

const problems: string[] = []
for (const e of EXPERIMENTS) {
  // every way of choosing between the alternatives
  const ways = e.needs.reduce<string[][]>((acc, n) => acc.flatMap((a) => n.split('|').map((x) => [...a, x])), [[]])
  for (const items of ways) {
    const missing = items.filter((i) => !SUB[i])
    if (missing.length) problems.push(`${e.id}: not on the shelf: ${missing}`)
    if (unsafeMix(items)) problems.push(`${e.id}: mix is refused`)
    if (e.action && unsafe(items, e.action)) problems.push(`${e.id}: refused as unsafe`)
    // what it says must be something the beaker can show: two dry things have no liquid to cloud, colour or bubble
    const dry = items.every((i) => SUB[i]?.solid) && e.action !== 'burn' && !e.fx?.some((f) => f === 'char' || f === 'melt' || f === 'skate')
    if (dry && (e.color || e.fx?.some((f) => ['bubbles', 'cloudy', 'precip', 'foam', 'steam'].includes(f)))) problems.push(`${e.id}: ${items.join(' + ')} has no liquid to show it in`)
    const got = findExperiment(items, e.action)
    // lemon juice is also an acid, so it may perform the more detailed experiment
    if (got?.id !== e.id && (got?.needs.length ?? 0) <= e.needs.length) problems.push(`${e.id}: ${items.join(' + ')} gives ${got?.id ?? 'nothing'}`)
  }
}
for (const e of EXPERIMENTS) {
  if (e.fx?.includes('char') && !e.deposit) problems.push(`${e.id}: turns into a solid with no colour`)
  const said = stagesOf(e).map(([, t]) => t).join(' ')
  if (said.includes('colour change.') && !e.color) problems.push(`${e.id}: speaks of a colour change it does not have`)
  if (/thermometer (climbs|drops)/.test(said) && !said.includes(`${e.temp} °C`)) problems.push(`${e.id}: says a temperature the thermometer does not read`)
}
for (const metal of REACTIVE)
  for (const indicator of Object.keys(ALKALI)) if (!findExperiment([metal, 'water', indicator])) problems.push(`${metal} does not react in water holding ${indicator}`)
if (new Set(EXPERIMENTS.map((e) => e.id)).size !== EXPERIMENTS.length) problems.push('two experiments share an id')

console.log(problems.length ? problems.join('\n') : `all ${EXPERIMENTS.length} experiments check out`)
process.exit(problems.length ? 1 : 0)
