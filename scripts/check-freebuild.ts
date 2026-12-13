/** The invention bench must behave like real circuits */
import { advice, analyse, projectDef, encodeCustom, running, wiringProgram, type FreePart } from '../src/state/freeBuild'
import { linkKey } from '../src/state/projects'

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

console.log(problems.length ? problems.join('\n') : 'the invention bench behaves')
process.exit(problems.length ? 1 : 0)
