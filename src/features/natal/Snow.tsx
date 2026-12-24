import { smooth, type Pt } from '../aquarium/art/prims'
import { SNOW } from './hat'
import { isNatal } from './natal'

/** The tab bar's drift in a 393 × 16 box whose y = 10 is the bar's top edge: banked against the round button. */
const TOP: readonly Pt[] = [
  [0, 3.4], [18, 2], [38, 4.8], [58, 7], [80, 5], [104, 7.6], [128, 6.2], [147, 3.4], [165, 0.4], [197, 2], [229, 0.4], [247, 3.4], [264, 6.6], [288, 4.2], [307, 1.6], [329, 5], [350, 7.4], [372, 4], [393, 2.4],
]
const FOOT: readonly Pt[] = [
  [393, 11], [386, 11.8], [378, 14.2], [369, 11.4], [340, 10.8], [323, 11.2], [313, 15], [302, 11.6], [286, 11], [250, 11.2], [241, 13.4], [230, 11.4], [197, 11], [162, 11.2], [150, 11], [100, 10.8], [88, 11.4], [78, 14.8], [67, 11.2], [36, 10.8], [16, 11.4], [7, 13.8], [0, 12],
]
const lift = (pts: readonly Pt[], dy: number) => pts.map(([x, y]): Pt => [x, y - dy])
const drift = (top: readonly Pt[], foot: readonly Pt[]) =>
  `M${top[0]?.join(' ')}${smooth(top)} L${foot[0]?.join(' ')}${smooth(foot)} Z`
const DRIFT = drift(TOP, FOOT)
const DRIFT_SHADE = drift(lift([...FOOT].reverse(), 2.2), FOOT)

/** Snow settled along the tab bar's top edge. It lies on the border and lets every touch through. */
export function TabBarSnow() {
  if (!isNatal()) return null
  return (
    <svg
      aria-hidden
      data-natal="neve"
      viewBox="0 0 393 16"
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-x-0 -top-[11px] h-4 w-full"
    >
      <path d={DRIFT} fill={SNOW.base} />
      <path d={DRIFT_SHADE} fill={SNOW.shade} />
    </svg>
  )
}

const CAP_TOP = 'M4.4 13.8 C7 6.4 14.6 1 24 0.3 C35.6 -0.4 44.6 5.4 47.6 13.4'
const CAP_FOOT = 'C46.6 15.4 44.2 14.6 42.6 12.6 C40.6 10.4 37.6 10.8 36.4 13 C35.4 15 33.4 14.6 32.4 12.4 C30.8 9.4 25.4 9 22 10.4 C20.4 11.2 20.2 16.4 17.8 16.4 C15.4 16.4 15.6 12.2 13.4 11.6 C10.4 11 6.6 17 4.4 13.8 Z'
const CAP = `${CAP_TOP} ${CAP_FOOT}`
/** The cap's lower edge, a band about 2 px deep. */
const CAP_SHADE = `M4.4 13.8 C6.4 14.4 10 8.6 13.6 9.2 C16 9.8 16 14 17.8 14 C19.6 14 19.6 8.8 21.6 8.2 C25.4 6.8 31.4 7 33.2 10.2 C34 12 35 12.4 35.8 10.8 C37.2 8.2 41.4 8.2 43.4 10.4 C44.8 12 46.4 13.4 47.6 13.4 ${CAP_FOOT}`

/** The little cap of snow on the round button. The press drops the button from under it. */
export function PlusSnow() {
  if (!isNatal()) return null
  return (
    <svg
      aria-hidden
      data-natal="neve"
      viewBox="0 0 52 18"
      className="natal-neve-mais pointer-events-none absolute -top-[3px] left-0 h-[18px] w-[52px]"
    >
      <path d={CAP} fill={SNOW.base} />
      <path d={CAP_SHADE} fill={SNOW.shade} />
    </svg>
  )
}
