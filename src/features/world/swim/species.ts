// How each animal swims: the screen values of PESQUISA.md §2.1 (tail amplitudes with their ×1.4 already in), plus how
// thick it is and what it is like. An unknown animal gets DEFAULT and still swims.
import type { Habit } from './habits'
import type { Gait } from './spine'

/** How thick: half-width over half-height at the widest, how full the cross-section is (0.5 round, 1 lens), where the widest point is; `beak`: a small mouth on a big face, the art units behind the lips where the face widens slowly; `calm`: how far behind the lips its skin is plain enough to stretch over that face. */
export type Girth = { width: number; full: number; widest: number; beak?: number; calm?: number }

export type Species = {
  /** px of the whole drawing in the phone-sized aquarium. */
  size: number
  gait: Gait
  /** Average cruise in lengths per second, share of it spent sliding with a straight body, and beats per second flat out. */
  speed: number
  glide: number
  burst: number
  /**
   * A half turn at its ease: seconds, and how much way it keeps on (0 turns on the spot, 1 swims through it). `bend`: the share of it
   * the tail waits for the head, how deep the C is; `bank`: radians it leans into it.
   * `slide`: tail held still as a rudder.
   */
  turn: { seconds: number; carry: number; bend: number; bank: number; slide?: boolean }
  /** Seconds between the head and the tail taking a slightly new direction. */
  follow: number
  girth: Girth
  /** Pectorals: strokes per second in a hover, swing in the plane and opening off the body (radians). */
  row: { hz: number; swing: number; open: number }
  /** Soft fins: how much they float behind the body. */
  flow: number
  /** Dorsal and anal: degrees they rise when it turns, shows off or is startled, degrees they lie back when it sprints, how flat they then are. */
  sail: { rise: number; lay: number; flat: number }
  /** How far down they are at cruising speed, 0..1. */
  lay: number
  /** A first dorsal that folds into its groove on its own hinge: degrees. */
  groove: number
  /** Where it lives, 0 surface to 1 floor. */
  roam: readonly [number, number]
  /** Steepest climb of an ordinary trip, radians. */
  climb: number
  /** Share of its time staying about. 0 never stops. */
  still: number
  /** Rolls with every beat (a fat goldfish waddles), radians. */
  waddle: number
  /** What a tap does to it, and how much new things attract it (0..1). */
  startle: 'dart' | 'puff' | 'flare' | 'shrug'
  /** Rows with its dorsal and anal fins (a pufferfish), and goes about full of water. */
  oars: boolean
  /** Colour of the eyelid, where the skin around the eye would mislead. */
  lid?: string
  puffed: number
  bold: number
  habits: readonly Habit[]
}

export const DEFAULT: Species = {
  size: 110, gait: { amp: 0.14, wave: 0.95, from: 0.42 }, speed: 0.5, glide: 0.45, burst: 5, turn: { seconds: 1.5, carry: 0.25, bend: 0.5, bank: 0.3 }, follow: 0.36,
  girth: { width: 0.55, full: 0.8, widest: 0.32 }, row: { hz: 1.6, swing: 0.35, open: 0.6 }, flow: 0.25, sail: { rise: 5, lay: 9, flat: 0.12 }, lay: 0.2, groove: 0, roam: [0.2, 0.8], climb: 0.34, still: 0.5,
  waddle: 0, oars: false, puffed: 0, startle: 'dart', bold: 0.5, habits: [],
}

const SPECIES: Record<string, Partial<Species>> = {
  // she swims by herself (features/cats); here is only how big she is among the others
  nina: { size: 165 },
  guppy: {
    sail: { rise: 5, lay: 8, flat: 0.1 },
    size: 54, gait: { amp: 0.15, wave: 0.9, from: 0.35 }, speed: 0.9, glide: 0.5, burst: 6.5, turn: { seconds: 1.2, carry: 0.25, bend: 0.6, bank: 0.3 }, follow: 0.24,
    girth: { width: 0.6, full: 0.7, widest: 0.3 }, row: { hz: 3.5, swing: 0.3, open: 0.8 }, flow: 0.75, roam: [0.05, 0.6], climb: 0.6, still: 0.35, bold: 0.95,
    habits: ['shimmy', 'peck'],
  },
  betta: {
    sail: { rise: 8, lay: 8, flat: 0.2 },
    size: 78, gait: { amp: 0.13, wave: 0.85, from: 0.35 }, speed: 0.35, glide: 0.5, burst: 5, turn: { seconds: 1.7, carry: 0.15, bend: 0.6, bank: 0.3 }, follow: 0.44,
    girth: { width: 0.5, full: 0.8, widest: 0.3 }, row: { hz: 2.5, swing: 0.35, open: 0.8 }, flow: 0.95, lay: 0.3, roam: [0.05, 0.55], climb: 0.6, still: 0.6,
    startle: 'flare', bold: 0.85, habits: ['flare', 'gulp'],
  },
  goldfish: {
    size: 84, gait: { amp: 0.15, wave: 0.9, from: 0.45 }, speed: 0.35, glide: 0.5, burst: 3.5, turn: { seconds: 1.8, carry: 0.15, bend: 0.5, bank: 0.3 }, follow: 0.44,
    girth: { width: 0.88, full: 0.55, widest: 0.34 }, row: { hz: 1.8, swing: 0.4, open: 0.7 }, flow: 0.85, roam: [0.35, 0.95], climb: 0.6, still: 0.5,
    waddle: 0.09, bold: 0.9, habits: ['forage', 'beg'],
  },
  neon: {
    lid: '#D2E6E2', size: 46, gait: { amp: 0.14, wave: 0.95, from: 0.4 }, speed: 1.1, glide: 0.55, burst: 7, turn: { seconds: 1.15, carry: 0.3, bend: 0.55, bank: 0.3 }, follow: 0.17,
    girth: { width: 0.45, full: 0.8, widest: 0.32 }, row: { hz: 3, swing: 0.3, open: 0.6 }, flow: 0.12, roam: [0.35, 0.7], climb: 0.35, still: 0.4, bold: 0.35,
    habits: ['flit'],
  },
  clownfish: {
    sail: { rise: 5, lay: 5, flat: 0.06 },
    size: 66, gait: { amp: 0.15, wave: 0.9, from: 0.25 }, speed: 0.35, glide: 0.2, burst: 5, turn: { seconds: 1.25, carry: 0.2, bend: 0.55, bank: 0.35 }, follow: 0.32,
    girth: { width: 0.5, full: 0.7, widest: 0.32 }, row: { hz: 3, swing: 0.55, open: 0.9 }, flow: 0.2, lay: 0.1, roam: [0.45, 0.9], climb: 0.6, still: 0.55, bold: 0.7,
    habits: ['waggle', 'waggle', 'flit'],
  },
  pufferfish: {
    size: 76, gait: { amp: 0.03, wave: 1.3, from: 0.8 }, speed: 0.3, glide: 0.2, burst: 4, turn: { seconds: 1.9, carry: 0, bend: 0.08, bank: 0.25 }, follow: 0.1,
    girth: { width: 0.95, full: 0.5, widest: 0.36, beak: 17, calm: 12 }, row: { hz: 3.2, swing: 0.3, open: 0.9 }, flow: 0.08, lay: 0, roam: [0.35, 0.95], climb: 0.25, still: 0.6,
    oars: true, puffed: 1, startle: 'puff', bold: 1, habits: ['puff', 'peer', 'blink'],
  },
  tucunare: {
    sail: { rise: 10, lay: 14, flat: 0.25 },
    size: 120, gait: { amp: 0.14, wave: 0.95, from: 0.45 }, speed: 0.55, glide: 0.4, burst: 6, turn: { seconds: 1.55, carry: 0.35, bend: 0.55, bank: 0.35 }, follow: 0.36,
    girth: { width: 0.5, full: 0.8, widest: 0.3 }, row: { hz: 1.5, swing: 0.4, open: 0.8 }, flow: 0.22, lay: 0.35, roam: [0.15, 0.7], still: 0.45, bold: 0.7,
    habits: ['ambush', 'yawn'],
  },
  tambaqui: {
    size: 132, gait: { amp: 0.13, wave: 1, from: 0.5 }, speed: 0.45, glide: 0.4, burst: 4.5, turn: { seconds: 1.75, carry: 0.35, bend: 0.55, bank: 0.35 }, follow: 0.42,
    girth: { width: 0.4, full: 0.85, widest: 0.34 }, row: { hz: 1.2, swing: 0.4, open: 0.7 }, flow: 0.15, roam: [0.1, 0.7], climb: 0.32, still: 0.4, bold: 0.6,
    habits: ['fruit'],
  },
  dourado: {
    size: 130, gait: { amp: 0.14, wave: 1, from: 0.5 }, speed: 0.9, glide: 0.25, burst: 6.5, turn: { seconds: 1.45, carry: 0.45, bend: 0.5, bank: 0.4 }, follow: 0.3,
    girth: { width: 0.5, full: 0.8, widest: 0.32 }, row: { hz: 1, swing: 0.3, open: 0.5 }, flow: 0.12, lay: 0.3, roam: [0.1, 0.6], still: 0.15, habits: ['dash', 'current'],
  },
  barracuda: {
    sail: { rise: 10, lay: 16, flat: 0.3 },
    size: 152, gait: { amp: 0.12, wave: 0.95, from: 0.55 }, speed: 0.35, glide: 0.5, burst: 7, turn: { seconds: 1.9, carry: 0.4, bend: 0.55, bank: 0.35 }, follow: 0.4,
    girth: { width: 0.8, full: 0.6, widest: 0.34 }, row: { hz: 1.2, swing: 0.22, open: 0.45 }, flow: 0.05, lay: 0.6, roam: [0.1, 0.5], climb: 0.25, still: 0.7,
    startle: 'shrug', bold: 0.6, habits: ['ambush', 'yawn'],
  },
  mahimahi: {
    sail: { rise: 5, lay: 5, flat: 0.12 },
    size: 160, gait: { amp: 0.14, wave: 1, from: 0.45 }, speed: 0.8, glide: 0.02, burst: 5, turn: { seconds: 1.6, carry: 0.7, bend: 0.45, bank: 0.5 }, follow: 0.32,
    girth: { width: 0.36, full: 0.85, widest: 0.24 }, row: { hz: 0, swing: 0.15, open: 0.6 }, flow: 0.25, lay: 0.35, roam: [0, 0.4], climb: 0.24, still: 0, bold: 0.4,
    habits: ['lean', 'dash', 'yawn'],
  },
  grouper: {
    size: 152, gait: { amp: 0.13, wave: 0.95, from: 0.45 }, speed: 0.3, glide: 0.45, burst: 4, turn: { seconds: 2.3, carry: 0.25, bend: 0.5, bank: 0.3 }, follow: 0.6,
    girth: { width: 0.68, full: 0.65, widest: 0.32 }, row: { hz: 0.9, swing: 0.5, open: 0.8 }, flow: 0.2, roam: [0.6, 1], climb: 0.35, still: 0.7,
    startle: 'shrug', bold: 0.6, habits: ['yawn', 'settle', 'shake'],
  },
  pintado: {
    size: 152, gait: { amp: 0.14, wave: 0.8, from: 0.35 }, speed: 0.4, glide: 0.35, burst: 3.5, turn: { seconds: 2.1, carry: 0.3, bend: 0.6, bank: 0.2 }, follow: 0.62,
    girth: { width: 1.05, full: 0.6, widest: 0.22 }, row: { hz: 0.6, swing: 0.2, open: 0.6 }, flow: 0.1, roam: [0.85, 1], climb: 0.2, still: 0.6,
    startle: 'shrug', bold: 0.3, habits: ['settle', 'forage'],
  },
  pirarara: {
    size: 150, gait: { amp: 0.14, wave: 0.85, from: 0.38 }, speed: 0.4, glide: 0.4, burst: 4, turn: { seconds: 2.1, carry: 0.3, bend: 0.55, bank: 0.2 }, follow: 0.55,
    girth: { width: 1, full: 0.6, widest: 0.24 }, row: { hz: 0.6, swing: 0.25, open: 0.7 }, flow: 0.15, roam: [0.7, 1], climb: 0.25, still: 0.8,
    startle: 'shrug', bold: 0.55, habits: ['yawn', 'forage', 'settle'],
  },
  pirarucu: {
    lid: '#6C7450', size: 220, gait: { amp: 0.15, wave: 0.75, from: 0.35 }, speed: 0.35, glide: 0.25, burst: 3, turn: { seconds: 2.7, carry: 0.35, bend: 0.62, bank: 0.3 }, follow: 0.8,
    girth: { width: 0.85, full: 0.6, widest: 0.3 }, row: { hz: 0.5, swing: 0.3, open: 0.5 }, flow: 0.3, lay: 0.1, roam: [0.05, 0.7], climb: 0.5, still: 0.3,
    startle: 'shrug', bold: 0.5, habits: ['gulp'],
  },
  tuna: {
    sail: { rise: 1, lay: 2, flat: 0 }, groove: 60,
    size: 188, gait: { amp: 0.13, wave: 1.17, from: 0.65 }, speed: 1.1, glide: 0.05, burst: 5, turn: { seconds: 1.5, carry: 0.95, bend: 0.16, bank: 0.6, slide: true }, follow: 0.15,
    girth: { width: 0.78, full: 0.6, widest: 0.36 }, row: { hz: 0, swing: 0.06, open: 0.5 }, flow: 0, lay: 0.2, roam: [0.1, 0.6], climb: 0.22, still: 0, bold: 0.3,
    habits: ['dash'],
  },
  sailfish: {
    sail: { rise: 0, lay: 3, flat: 0.87 },
    size: 208, gait: { amp: 0.13, wave: 1.15, from: 0.95 }, speed: 0.8, glide: 0.15, burst: 4, turn: { seconds: 1.9, carry: 0.85, bend: 0.24, bank: 0.55 }, follow: 0.28,
    girth: { width: 0.5, full: 0.7, widest: 0.42 }, row: { hz: 0, swing: 0.08, open: 0.4 }, flow: 0.12, lay: 0.65, roam: [0, 0.5], climb: 0.25, still: 0, bold: 0.3,
    startle: 'flare', habits: ['sail', 'slash'],
  },
  shark: {
    sail: { rise: 0, lay: 0, flat: 0 },
    size: 240, gait: { amp: 0.13, wave: 1.1, from: 0.45 }, speed: 0.35, glide: 0.1, burst: 1.8, turn: { seconds: 3.1, carry: 0.9, bend: 0.4, bank: 0.4 }, follow: 0.62,
    girth: { width: 0.9, full: 0.55, widest: 0.38 }, row: { hz: 0, swing: 0.04, open: 0.22 }, flow: 0, lay: 0, roam: [0.15, 0.85], climb: 0.22, still: 0, bold: 0.5,
    startle: 'shrug', habits: ['bank', 'yawn'],
  },
  whale: {
    sail: { rise: 0, lay: 0, flat: 0 },
    size: 300, gait: { amp: 0.11, wave: 1.2, from: 0.5, vertical: true }, speed: 0.22, glide: 0.4, burst: 0.7, turn: { seconds: 4.5, carry: 0.8, bend: 0.3, bank: 0.35 }, follow: 1,
    girth: { width: 0.85, full: 0.55, widest: 0.34 }, row: { hz: 0.12, swing: 0.4, open: 0.5 }, flow: 0, lay: 0, roam: [0.05, 0.6], climb: 0.3, still: 0.15, bold: 0.5,
    startle: 'shrug', habits: ['bank', 'gulp'],
  },
  corydora: {
    sail: { rise: 12, lay: 22, flat: 0.15 },
    size: 52, gait: { amp: 0.14, wave: 0.9, from: 0.4 }, speed: 0.7, glide: 0.6, burst: 7, turn: { seconds: 1.05, carry: 0.15, bend: 0.45, bank: 0.2 }, follow: 0.2,
    girth: { width: 0.75, full: 0.6, widest: 0.32 }, row: { hz: 2, swing: 0.3, open: 0.7 }, flow: 0.1, roam: [0.93, 1], climb: 0.3, still: 0.5, bold: 0.5,
    habits: ['forage', 'sip', 'wink'],
  },
  colisa: {
    sail: { rise: 4, lay: 7, flat: 0.1 },
    size: 62, gait: { amp: 0.13, wave: 0.9, from: 0.45 }, speed: 0.35, glide: 0.5, burst: 5, turn: { seconds: 1.45, carry: 0.2, bend: 0.58, bank: 0.3 }, follow: 0.34,
    girth: { width: 0.38, full: 0.85, widest: 0.34 }, row: { hz: 2.2, swing: 0.35, open: 0.8 }, flow: 0.3, roam: [0.05, 0.5], climb: 0.6, still: 0.6, bold: 0.85,
    habits: ['touch', 'gulp'],
  },
  pleco: {
    sail: { rise: 4, lay: 16, flat: 0.38 },
    size: 100, gait: { amp: 0.14, wave: 0.85, from: 0.35 }, speed: 0.5, glide: 0.5, burst: 5, turn: { seconds: 1.35, carry: 0.2, bend: 0.6, bank: 0.15 }, follow: 0.34,
    girth: { width: 1, full: 0.6, widest: 0.24 }, row: { hz: 0, swing: 0.1, open: 0.8 }, flow: 0.15, lay: 0.5, roam: [0.96, 1], climb: 0.25, still: 0.9, bold: 0.2,
    startle: 'shrug', habits: ['settle', 'settle', 'graze'],
  },
  fred: {
    size: 34, gait: { amp: 0.14, wave: 0.9, from: 0.4 }, speed: 0.7, glide: 0.6, burst: 6, turn: { seconds: 1.15, carry: 0.1, bend: 0.5, bank: 0.3 }, follow: 0.26,
    girth: { width: 0.75, full: 0.55, widest: 0.34 }, row: { hz: 1.6, swing: 0.25, open: 0.8 }, flow: 0.15, roam: [0.2, 0.8], climb: 0.5, still: 0.6, bold: 0.8,
    habits: ['peer'],
  },
}
SPECIES.gourami = SPECIES.colisa!

/** A second design of a fish (`pufferfish2`) swims like the first. */
export const speciesOf = (id: string): Species => ({ ...DEFAULT, ...(SPECIES[id] ?? SPECIES[id.replace(/\d+$/, '')]) })
