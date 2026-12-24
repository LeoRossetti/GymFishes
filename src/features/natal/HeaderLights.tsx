import { Lights } from './Lights'
import { isNatal } from './natal'
import { GARLAND } from './strand'

/** Christmas lights along the top edge, above every tab. They hang in a strip of their own, so no name or number lies under them. */
export function HeaderLights() {
  if (!isNatal()) return null
  return (
    <div aria-hidden="true" className="pointer-events-none relative h-[18px] shrink-0">
      <Lights strand={GARLAND} className="absolute left-0 top-0" svgHeight={22} />
    </div>
  )
}
