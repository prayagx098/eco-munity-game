/**
 * "Fix it": circuits that somebody else wired wrongly. The parts stay put; the student finds the fault and re-lays the
 * wires. Judged by what the circuit does (see circuit.ts), so any repair that really works is accepted.
 */
import { analyse, type FreePart } from './freeBuild'
import { measure } from './circuit'
import { linkKey } from './projects'

export interface Fault {
  id: string
  title: string
  /** what the person who brought it in says */
  story: string
  parts: (FreePart & { x: number; z: number })[]
  /** the wiring as it arrives */
  wires: string[]
  /** one repair that works (used by the checks and by "Show me") */
  answer: string[]
  /** what "working" means, in the student's words */
  goal: string
  hint: string
  /** what was wrong, told once it is fixed */
  why: string
}

export const FIX_COINS = 10

const part = (id: string, good: string, x: number, z: number) => ({ id, good, x, z })
const w = (...list: string[]) => list.map((s) => linkKey(...(s.split(' ') as [string, string])))

export const FAULTS: Fault[] = [
  {
    id: 'torch',
    title: 'The dark torch',
    story: 'I switch my torch on and nothing happens. Nothing at all.',
    parts: [part('battery', 'battery', -0.9, 0.36), part('switch', 'switch', 0, 0.02), part('bulb', 'bulb', 0.9, 0.36)],
    wires: w('battery.+ switch.a', 'switch.b bulb.+'),
    answer: w('battery.+ switch.a', 'switch.b bulb.+', 'bulb.− battery.−'),
    goal: 'The bulb lights when the switch is on, and only then.',
    hint: 'Follow the path with your finger: from battery +, can you get all the way back to battery −?',
    why: 'A wire was missing. Current only flows round a complete loop: out of + and all the way back to −.',
  },
  {
    id: 'backwards',
    title: 'The shy warning light',
    story: 'The battery is new and every wire is in, but my red light stays off.',
    parts: [part('battery', 'battery', -0.9, 0.36), part('resistor', 'resistor', 0, 0.02), part('led', 'led', 0.9, 0.36)],
    wires: w('battery.+ resistor.a', 'resistor.b led.−', 'led.+ battery.−'),
    answer: w('battery.+ resistor.a', 'resistor.b led.+', 'led.− battery.−'),
    goal: 'The LED shines, safely.',
    hint: 'Look at the two ends of the LED. Which one is facing the battery’s +?',
    why: 'The LED was in backwards. An LED only lets current through one way: in at + and out at −.',
  },
  {
    id: 'short',
    title: 'The hot battery',
    story: 'When I press the button the lamp stays dark and the battery gets warm!',
    parts: [part('battery', 'battery', -0.9, 0.36), part('button', 'button', 0, 0.02), part('bulb', 'bulb', 0.9, 0.36)],
    wires: w('battery.+ button.a', 'button.b bulb.+', 'bulb.− battery.−', 'bulb.+ bulb.−'),
    answer: w('battery.+ button.a', 'button.b bulb.+', 'bulb.− battery.−'),
    goal: 'The bulb lights while the button is down, and the battery stays cool.',
    hint: 'Is there a wire that lets the current skip past the bulb altogether?',
    why: 'One wire joined both sides of the bulb. Current took that easy road instead: a short circuit, which heats the battery.',
  },
  {
    id: 'stuck',
    title: 'The fan that will not stop',
    story: 'My fan runs all day. The switch does nothing!',
    parts: [part('battery', 'battery', -0.9, 0.36), part('switch', 'switch', 0, 0.02), part('motor', 'motor', 0.9, 0.36)],
    wires: w('battery.+ switch.a', 'switch.b motor.+', 'motor.− battery.−', 'switch.a switch.b'),
    answer: w('battery.+ switch.a', 'switch.b motor.+', 'motor.− battery.−'),
    goal: 'The fan spins when the switch is on, and stops when it is off.',
    hint: 'Can the current get from one side of the switch to the other without going through it?',
    why: 'A wire bridged the switch, so it made no difference whether the switch was open or shut.',
  },
  {
    id: 'burnt',
    title: 'The LED that keeps burning out',
    story: 'This is my third LED. It flashes very bright and then dies.',
    parts: [part('battery', 'battery', -0.9, 0.36), part('resistor', 'resistor', 0, 0.02), part('led', 'led', 0.9, 0.36)],
    wires: w('battery.+ led.+', 'led.− battery.−'),
    answer: w('battery.+ resistor.a', 'resistor.b led.+', 'led.− battery.−'),
    goal: 'The LED shines without taking too much current. Clip the meter on it to check.',
    hint: 'There is a part on the bench that is not doing anything. What is it for?',
    why: 'With nothing to hold it back, far too much current went through the LED. A resistor in the same loop limits it.',
  },
  {
    id: 'gloomy',
    title: 'The gloomy lanterns',
    story: 'Both my lanterns work, but they are so dim I cannot read by them.',
    parts: [part('battery', 'battery', -0.9, 0.36), part('bulb1', 'bulb', 0.3, 0.06), part('bulb2', 'bulb', 0.9, 0.62)],
    wires: w('battery.+ bulb1.+', 'bulb1.− bulb2.+', 'bulb2.− battery.−'),
    answer: w('battery.+ bulb1.+', 'battery.+ bulb2.+', 'bulb1.− battery.−', 'bulb2.− battery.−'),
    goal: 'Both bulbs shine brightly.',
    hint: 'The two bulbs are sharing the battery’s push. Can each have its own path from + to −?',
    why: 'They were in series, one after the other, so each got half the voltage. Side by side (in parallel) each gets all of it.',
  },
  {
    id: 'doorbell',
    title: 'The double trouble doorbell',
    story: 'My doorbell should buzz and flash. It does neither.',
    parts: [part('battery', 'battery', -1.15, 0.36), part('button', 'button', -0.35, 0.02), part('buzzer', 'buzzer', 0.55, 0.06), part('resistor', 'resistor', 0.2, 0.7), part('led', 'led', 1.15, 0.6)],
    wires: w('battery.+ button.a', 'button.b buzzer.+', 'button.b resistor.a', 'resistor.b led.−', 'led.+ battery.−'),
    answer: w('battery.+ button.a', 'button.b buzzer.+', 'button.b resistor.a', 'resistor.b led.+', 'led.− battery.−', 'buzzer.− battery.−'),
    goal: 'Pressing the button buzzes the buzzer and lights the LED.',
    hint: 'There are two faults. Check that each part has a way back to −, and that each is the right way round.',
    why: 'Two faults at once: the buzzer had no wire home, and the LED was backwards. Test one branch at a time.',
  },
]

/** does it work the way it should now? */
export function fixed(f: Fault, links: string[]) {
  const switches = Object.fromEntries(f.parts.filter((p) => p.good in { button: 1, switch: 1 }).map((p) => [p.id, true]))
  if (analyse(f.parts, links, {}).short || analyse(f.parts, links, switches).short) return false
  const on = measure(f.parts, links, switches)
  const off = measure(f.parts, links, {})
  return f.parts
    .filter((p) => !['battery', 'button', 'switch', 'resistor'].includes(p.good))
    .every((p) => on[p.id].level >= 0.6 && !on[p.id].over && (!Object.keys(switches).length || off[p.id].level < 0.02))
}
