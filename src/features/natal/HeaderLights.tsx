import { Lights } from './Lights'
import { isNatal } from './natal'
import { HEADER_STRAND } from './strand'

/**
 * The lights over a tab's title: from one edge of the screen to the other, in the header's empty corners. They
 * float over the header (its parent is `relative`), so nothing moves when the event starts or ends.
 */
export function HeaderLights() {
  if (!isNatal()) return null
  return (
    <div aria-hidden className="pointer-events-none absolute -inset-x-3 -top-2 h-11">
      <Lights strand={HEADER_STRAND} className="absolute left-0 top-0" svgHeight={44} />
    </div>
  )
}
