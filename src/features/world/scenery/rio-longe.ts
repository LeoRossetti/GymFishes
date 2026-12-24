// The flooded forest behind: trunks that melt into the water. One dark tone, thinner where the light comes in.
import { band, curve, fill, Sheet, stroke, type P, type W } from './kit'
import { FAR, MUD } from './palette'

type Toe = readonly [from: number, reach: number, w: number]
type Trunk = { x: number; w: number; lean: number; foot: number; toes?: readonly Toe[]; arms?: readonly (readonly W[])[] }

/** A trunk from above the water down to its flared foot; `foot` is the ground's y. */
function trunk({ x, w, lean, foot, toes = [], arms = [] }: Trunk): string {
  const at = (y: number) => x + lean * (1 - y / foot) ** 1.3
  const body: W[] = [
    [at(0) + lean * 0.2, -240, w * 0.84], [at(0), 0, w * 0.84], [at(foot * 0.3) + w * 0.12, foot * 0.3, w * 0.8], [at(foot * 0.58) - w * 0.1, foot * 0.58, w * 0.92],
    [at(foot * 0.8), foot * 0.8, w * 1.08], [at(foot * 0.92), foot * 0.92, w * 1.5], [x, foot + 6, w * 2.4],
  ]
  return [body, ...toes.map(([from, reach, tw]): W[] => {
    const y = foot * from, d = foot - y
    return [[at(y) + Math.sign(reach) * w * 0.12, y, tw * 0.5], [at(y + d * 0.5) + reach * 0.16, y + d * 0.5, tw], [x + reach * 0.5, foot - d * 0.13, tw * 0.8], [x + reach, foot + 4, tw * 0.3]]
  }), ...arms].map((b) => band(b, -1, 1, 3)).join('')
}

/** The mud they stand in: seen when the near ground lies deeper than the screen. */
const bed = (top: readonly P[], right: number) => `${curve(top)}L${right} 910L-10 910Z`

/** Tall enough for a water deeper than the screen: drawn from 220 px above its zero. */
const HIGH = 220
export const LONGE = { width: 740, height: 900 + HIGH }
/** The furthest plane: a group, a clearing where the light comes down, another group. */
export function longe(): string {
  const s = new Sheet(LONGE, 0, -HIGH)
  const ground = 806
  const a = [
    trunk({ x: 30, w: 13, lean: 10, foot: ground, toes: [[0.86, 26, 8]] }),
    trunk({ x: 62, w: 24, lean: -10, foot: ground, toes: [[0.76, 58, 14], [0.8, -40, 12]] }),
    trunk({ x: 118, w: 8, lean: 22, foot: ground }),
    trunk({ x: 330, w: 17, lean: 26, foot: ground, toes: [[0.82, -44, 10]] }),
    trunk({ x: 368, w: 9, lean: -16, foot: ground }),
    trunk({ x: 548, w: 30, lean: 12, foot: ground, toes: [[0.72, -70, 17], [0.78, 60, 15]] }),
    trunk({ x: 606, w: 10, lean: -30, foot: ground }),
    trunk({ x: 640, w: 14, lean: 6, foot: ground, toes: [[0.84, -30, 9]] }),
    trunk({ x: 708, w: 20, lean: 14, foot: ground, toes: [[0.8, 40, 12]] }),
  ].join('')
  // one tree that fell against its neighbour, and two lianas: what makes it a forest and not a fence
  const fallen = band([[196, ground + 4, 13], [246, 640, 11], [300, 420, 9], [340, 250, 6]], -1, 1, 3)
  const lianas = curve([[74, -230], [84, 130], [112, 300], [128, 200], [130, -230]]) + curve([[566, -230], [540, 160], [456, 350], [386, 230], [372, -40]])
  const haze = s.fade([-HIGH, FAR, 0], [-150, FAR, 0.12], [120, FAR, 0.12], [300, FAR, 0.2], [640, FAR, 0.3], [820, FAR, 0.34])
  return s.svg(fill(a + fallen + bed([[-10, 800], [110, 790], [250, 806], [400, 798], [560, 788], [680, 800], [750, 796]], 750), haze) + stroke(lianas, haze, 2.4))
}

export const MEIO = { width: 1100, height: 900 + HIGH }
/** Nearer trunks, with a side turned away from the light. */
export function meio(): string {
  const s = new Sheet(MEIO, 0, -HIGH)
  const g = 822
  const list: Trunk[] = [
    { x: 338, w: 46, lean: -22, foot: g, toes: [[0.66, 118, 26], [0.74, 58, 22], [0.7, -92, 24]] },
    { x: 640, w: 22, lean: 40, foot: g, toes: [[0.8, 52, 13], [0.84, -36, 11]], arms: [[[668, 300, 12], [630, 262, 9], [596, 204, 6], [588, 150, 3]], [[626, 256, 5], [596, 250, 4], [566, 226, 2]]] },
    { x: 700, w: 12, lean: -10, foot: g, toes: [[0.88, 26, 7]] },
    { x: 894, w: 38, lean: 16, foot: g, toes: [[0.68, -104, 22], [0.76, -50, 19], [0.74, 80, 20]] },
    { x: 1046, w: 18, lean: -24, foot: g, toes: [[0.84, -40, 11], [0.8, 46, 12]] },
    { x: 132, w: 15, lean: 30, foot: g, toes: [[0.86, -30, 9], [0.88, 24, 8]] },
  ]
  const tone = s.fade([-HIGH, FAR, 0], [-150, FAR, 0.18], [60, FAR, 0.18], [330, FAR, 0.34], [700, FAR, 0.5], [830, FAR, 0.56])
  const dark = s.fade([-HIGH, FAR, 0], [0, FAR, 0.06], [400, FAR, 0.2], [830, FAR, 0.3])
  const side = list.filter((t) => t.w > 20).map(({ x, w, lean }) => band([[x + lean * 1.2, -240, w * 0.8], [x + lean, 0, w * 0.8], [x + lean * 0.62, g * 0.3, w * 0.8], [x + lean * 0.3, g * 0.6, w], [x, g * 0.9, w * 1.7], [x - w * 0.3, g + 20, w * 3]], -1, -0.2, 3)).join('')
  return s.svg(fill(list.map(trunk).join('') + bed([[-10, 812], [180, 818], [340, 802], [520, 820], [700, 810], [890, 804], [1110, 816]], 1110), tone) + fill(side, dark))
}

export const MARGEM = { width: 1240, height: 210 }
/** The far bank: ground, drowned stumps and grass, still in the haze. */
export function margem(): string {
  const s = new Sheet(MARGEM)
  const line = curve([[-10, 74], [90, 58], [210, 70], [330, 92], [470, 96], [600, 82], [720, 62], [850, 74], [980, 88], [1120, 70], [1250, 64]])
  const blades = ([[246, 92, 10], [256, 122, 18], [268, 80, 24], [277, 104, 30], [742, 74, 12], [752, 108, 20], [765, 90, 30], [1010, 86, -4], [1022, 60, 6]] as const)
    .map(([x, h, lean]): W[] => [[x, 100, 6], [x + lean * 0.2, 100 - h * 0.5, 5.4], [x + lean, 100 - h, 1.6]])
  const stump = band([[560, 100, 40], [566, 66, 27], [572, 44, 24]], -1, 1, 3) + band([[566, 70, 8], [588, 48, 6], [604, 40, 3]], -1, 1, 3)
  const tone = s.fade([0, '#0B2B33', 0.55], [90, '#0B2B33', 0.7], [210, MUD.deep, 1])
  return s.svg(fill(`${line}L1250 210L-10 210Z` + blades.map((b) => band(b, -1, 1, 3)).join('') + stump, tone))
}
