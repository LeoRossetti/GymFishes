import type { Sheet } from '../sheet'
import { back, front } from './body'
import { head } from './head'
import { MODES, ninaPose, type NinaMode } from './modes'
import { movesOf, react, STILL } from './pose'
import type { Rig, RigPart } from './rig'
import type { Group } from './turn'

export const nina: Rig = { view: [160, 100], parts: [...back, ...head, ...front] }

const byId = new Map(nina.parts.map((p) => [p.id, p]))
/** Every part some pose moves; the others ride on one of these. */
const moving = new Set(
  (Object.keys(MODES) as NinaMode[]).flatMap((mode) => Object.keys(movesOf(react(ninaPose(0, mode), {})))).concat(Object.keys(movesOf(STILL))),
)
const carrier = (id: string | undefined): RigPart | undefined => {
  const p = id === undefined ? undefined : byId.get(id)
  return !p || moving.has(p.id) ? p : carrier(p.parent)
}
/** What a frame has to work out: the moving parts alone, each hung from the next one up. */
export const JOINTS: readonly RigPart[] = nina.parts.filter((p) => moving.has(p.id)).map((p) => ({ ...p, parent: carrier(p.parent)?.id }))

const GROUPS: Readonly<Record<string, Group>> = { head: 'skull', tail0: 'tail', legFNu: 'FN', legFFu: 'FF', legHNu: 'HN', legHFu: 'HF' }
export const groupOf = (id: string | undefined): Group => (id === undefined ? 'trunk' : (GROUPS[id] ?? groupOf(byId.get(id)?.parent)))

export type NinaSheet = Sheet & {
  /** The joint it rides on, and, for something behind a window, the joint that moves it there. */
  joint: string
  own?: RigPart
  group: Group
}
const same = (a: NinaSheet, b: NinaSheet) => !a.window && !b.window && a.joint === b.joint && a.group === b.group && (!a.clip || !b.clip || a.clip === b.clip)

function sheets(parts: readonly RigPart[]): NinaSheet[] {
  const out: NinaSheet[] = []
  for (const p of parts) {
    if (!p.layers.length) continue
    const own = p.window ? p : undefined
    const joint = carrier(own ? p.parent : p.id)?.id ?? 'root'
    const next: NinaSheet = { layers: p.layers, clip: p.clip, window: p.window, joint, own, group: groupOf(p.id) }
    const last = out.at(-1)
    if (last && same(last, next)) out[out.length - 1] = { ...last, clip: last.clip ?? next.clip, layers: [...last.layers, ...next.layers] }
    else out.push(next)
  }
  return out
}
/** Neighbours on the same joint: one transform moves them all. */
export type NinaRun = { joint: string; group: Group; sheets: readonly NinaSheet[] }
const runs = (all: readonly NinaSheet[]): NinaRun[] =>
  all.reduce<NinaRun[]>((out, sheet) => {
    const last = out.at(-1)
    if (last && last.joint === sheet.joint && last.group === sheet.group) out[out.length - 1] = { ...last, sheets: [...last.sheets, sheet] }
    else out.push({ joint: sheet.joint, group: sheet.group, sheets: [sheet] })
    return out
  }, [])
/** Her tail, body and legs; then her face and near forearm, so Fred can lie between the two. */
export const BACK = runs(sheets(back))
export const FACE = runs(sheets(head))
export const ARM = runs(sheets(front))
