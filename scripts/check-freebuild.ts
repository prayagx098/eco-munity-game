/** The invention bench must behave like real circuits */
import { advice, analyse, projectDef, encodeCustom, running, wiringProgram, type FreePart } from '../src/state/freeBuild'
import { linkKey } from '../src/state/projects'
import { measure, solve } from '../src/state/circuit'
import { FAULTS, fixed } from '../src/state/fixit'
import { PROJECTS } from '../src/state/projects'
import { LOADS, SWITCHES } from '../src/state/freeBuild'

const parts = (...goods: string[]): FreePart[] => goods.map((good) => ({ id: good, good }))
const wires = (...w: string[]) => w.map((x) => linkKey(...(x.split(' ') as [string, string])))
const problems: string[] = []
const check = (what: string, ok: boolean) => ok || problems.push(what)

const loop = parts('battery', 'switch', 'led')
const loopWires = wires('battery.+ switch.a', 'switch.b led.+', 'led.− battery.−')
check('open switch keeps the light off', !analyse(loop, loopWires, {}).direct.length)
check('closed switch lights it', analyse(loop, loopWires, { switch: true }).direct.includes('led'))
check('the program follows the switch', wiringProgram(loop, loopWires).rules[0]?.when === 'on')
check('a backwards LED stays dark', !analyse(parts('battery', 'led'), wires('battery.+ led.−', 'led.+ battery.−'), {}).direct.length)
check('a bulb works either way round', analyse(parts('battery', 'bulb'), wires('battery.+ bulb.−', 'bulb.+ battery.−'), {}).direct.length === 1)
check('plus to minus is a short', analyse(parts('battery'), wires('battery.+ battery.−'), {}).short)
check('series bulb and buzzer both work', analyse(parts('battery', 'bulb', 'buzzer'), wires('battery.+ bulb.+', 'bulb.− buzzer.+', 'buzzer.− battery.−'), {}).direct.length === 2)
check('half a loop does nothing', !analyse(parts('battery', 'motor'), wires('battery.+ motor.+'), {}).direct.length)
check('a bare LED gets resistor advice', advice(parts('battery', 'led'), wires('battery.+ led.+', 'led.− battery.−')).text.includes('resistor'))

const smart = parts('battery', 'micro', 'ldr', 'motor')
const smartWires = wires('battery.+ micro.V+', 'battery.− micro.GND', 'battery.+ ldr.VCC', 'battery.− ldr.GND', 'ldr.OUT micro.IN1', 'micro.OUT1 motor.+', 'motor.− battery.−')
const code = { rules: [{ when: 'dark' as const, and: 'none' as const, then: 'spin' as const }], every: 2 }
check('the controller sees the sensor', analyse(smart, smartWires, {}).inputs.map((p) => p.good).join() === 'ldr')
check('motor rests by day', !running(smart, smartWires, {}, code, {}).live.has('motor'))
check('motor spins at night', running(smart, smartWires, {}, code, { dark: true }).live.has('motor'))
check('no power to the controller, no action', !running(smart, smartWires.slice(1), {}, code, { dark: true }).live.has('motor'))

const saved = encodeCustom('fan', 'My | fan', ['battery', 'motor'])
const def = projectDef(saved)
check('an invention can be read back', def?.name === 'My  fan' && def.parts.length === 2 && def.look === 'fan')
check('an unknown shape is ignored', projectDef('custom|nope|x|led') === undefined)

const two = parts('battery', 'bulb').concat({ id: 'bulb2', good: 'bulb' })
const series = measure(two, wires('battery.+ bulb.+', 'bulb.− bulb2.+', 'bulb2.− battery.−'), {})
const side = measure(two, wires('battery.+ bulb.+', 'battery.+ bulb2.+', 'bulb.− battery.−', 'bulb2.− battery.−'), {})
check('bulbs in series are dim', series.bulb.level < 0.3 && series.bulb.level > 0.2 && Math.abs(series.bulb.volts - series.bulb2.volts) < 0.01)
check('bulbs side by side are bright', side.bulb.level > 0.85 && side.bulb2.level > 0.85)
// every correct set project must run without overloading or starving anything, now that overloads burn out
for (const p of PROJECTS) {
  const shutAll = Object.fromEntries(p.parts.map((x) => [x.id, x.good in SWITCHES]))
  const r = solve(p.parts, p.links.map(([a, b]) => linkKey(a, b)), shutAll, !!p.tests).readings
  check(`${p.id}: nothing overloaded`, !p.parts.some((x) => r[x.id]?.over))
  check(`${p.id}: every output works`, p.parts.every((x) => !(x.good in LOADS) || (r[x.id]?.level ?? 0) > 0.02))
}
check('a short circuit overheats the supply', measure(parts('battery'), wires('battery.+ battery.−'), {}).battery.over)
check('a loaded supply is not a short', !measure(parts('battery', 'motor'), wires('battery.+ motor.+', 'motor.− battery.−'), {}).battery.over)
check('a motor turns either way round', measure(parts('battery', 'motor'), wires('battery.+ motor.−', 'motor.+ battery.−'), {}).motor.level > 0.5)
check('a bare LED takes too much', measure(parts('battery', 'led'), wires('battery.+ led.+', 'led.− battery.−'), {}).led.over)
const safe = measure(parts('battery', 'led', 'resistor'), wires('battery.+ resistor.a', 'resistor.b led.+', 'led.− battery.−'), {})
check('a resistor protects the LED', !safe.led.over && safe.led.level > 0.6)
check('a backwards LED carries nothing', measure(parts('battery', 'led'), wires('battery.+ led.−', 'led.+ battery.−'), {}).led.amps < 1)
check('an open switch carries nothing', measure(loop, loopWires, {}).led.amps < 1)

const one = measure(parts('battery', 'bulb'), wires('battery.+ bulb.+', 'bulb.− battery.−'), {})
check('two bulbs side by side draw more than one', side.battery.amps > one.battery.amps * 1.6 && series.battery.amps < one.battery.amps * 0.6)
const flow = solve(parts('battery', 'bulb'), wires('battery.+ bulb.+', 'bulb.− battery.−'), {}).flows
check('current runs from + round to −', flow[linkKey('battery.+', 'bulb.+')] * (linkKey('battery.+', 'bulb.+').startsWith('battery') ? 1 : -1) > 100)
for (const f of FAULTS) {
  check(`${f.id} arrives broken`, !fixed(f, f.wires))
  check(`${f.id} can be repaired`, fixed(f, f.answer))
}

console.log(problems.length ? problems.join('\n') : 'the invention bench behaves')
process.exit(problems.length ? 1 : 0)
