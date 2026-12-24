import { useEffect, useRef, type CSSProperties } from 'react'
import { animate, useReducedMotion } from 'motion/react'
import { THEMES } from '@/features/theme/themes'
import { useTheme } from '@/features/theme/useTheme'
import { CHEST, chestSvg } from '@/features/world/scenery/chest'
import { STRINGS } from '@/lib/strings'

/** x from the mouth and size, how far each rises and drifts, and when. */
const BUBBLES = [
  [-14, 9, -92, -6, 80],
  [10, 6, -70, 8, 120],
  [-2, 13, -124, 3, 150],
  [-22, 6, -64, -10, 190],
  [18, 10, -106, 10, 220],
  [-8, 7, -84, -3, 260],
] as const

/** The way to the list: a chest in the sand, pinned to the screen while the water goes by. */
export function Chest({ open, onOpen }: { open: boolean; onOpen: () => void }) {
  const art = useRef<HTMLSpanElement>(null)
  const lid = useRef(0)
  const reduced = useReducedMotion() ?? false
  const ground = THEMES[useTheme().theme].bg

  useEffect(() => {
    const to = open ? 1 : 0
    const draw = (at: number) => {
      lid.current = at
      if (art.current) art.current.innerHTML = chestSvg(at, ground)
    }
    if (reduced || lid.current === to) return draw(to)
    const move = animate(lid.current, to, { duration: open ? 0.26 : 0.2, ease: [0.23, 1, 0.32, 1], onUpdate: draw })
    return () => move.stop()
  }, [open, reduced, ground])

  return (
    <button
      type="button"
      aria-haspopup="dialog"
      aria-expanded={open}
      onClick={onOpen}
      className="group absolute right-3 bottom-1.5 z-10 flex min-h-11 flex-col items-center rounded-control px-2"
    >
      <span className="relative block origin-bottom transition-transform duration-150 ease-out group-active:scale-[0.96]">
        <span ref={art} aria-hidden="true" className="block" style={{ width: CHEST.width, height: CHEST.height }} />
        {open
          ? BUBBLES.map(([x, size, rise, drift, delay]) => (
              <span
                key={x}
                className="chest-bubble absolute rounded-full border-[1.5px] border-ink/70 bg-ink/15"
                style={
                  {
                    left: CHEST.mouth[0] + x - size / 2,
                    top: CHEST.mouth[1] - size,
                    width: size,
                    height: size,
                    animationDelay: `${delay}ms`,
                    '--rise': `${rise}px`,
                    '--drift': `${drift}px`,
                  } as CSSProperties
                }
              />
            ))
          : null}
      </span>
      <span className="text-[15px] leading-5 font-extrabold">{STRINGS.aquario.conquistas}</span>
    </button>
  )
}
